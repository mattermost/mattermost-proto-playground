import { useMemo, useState } from 'react';
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import DownloadOutlineIcon from '@mattermost/compass-icons/components/download-outline';
import Modal from '@/components/ui/Modal/Modal';
import Button from '@/components/ui/Button/Button';
import Select from '@/components/ui/Select/Select';
import SearchInput from '@/components/ui/SearchInput/SearchInput';
import Icon from '@/components/ui/Icon/Icon';
import ClassificationPill from '@/pages/attribute-system/ClassificationPill';
import {
  blocksLowering,
  lockLabel,
  pillId,
  plural,
  rankOf,
  type AfterRule,
  type ChannelRow,
  type Level,
} from './valueBoundsModel';
import styles from './BlockingChannelsModal.module.scss';

export interface BlockingChannelsModalProps {
  limitLevel: Level;
  channels: ChannelRow[];
  afterRule: AfterRule;
  onClose: () => void;
}

/**
 * Channels above the server level: a read-only list with their admins and a
 * CSV export. Save stays blocked until every one is lowered (#39856). Lowering
 * happens in each channel's Info, one at a time — never in bulk from here,
 * since lowering a classification has to be a deliberate change (design call,
 * 2026-11-12). Archiving doesn't help: the server still counts archived
 * channels. When the "Changing the value" rule stops lowering, the only path
 * is the spec's: make the value changeable, lower, lock again.
 */
export default function BlockingChannelsModal({
  limitLevel,
  channels,
  afterRule,
  onClose,
}: BlockingChannelsModalProps) {
  const limitRank = rankOf(limitLevel);
  const rows = useMemo(
    () => channels.filter((c) => rankOf(c.level) > limitRank),
    [channels, limitRank],
  );
  const [query, setQuery] = useState('');
  const [team, setTeam] = useState('all');

  const teams = useMemo(() => [...new Set(rows.map((r) => r.team))].sort(), [rows]);
  const visible = rows.filter(
    (r) =>
      (team === 'all' || r.team === team) &&
      r.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const lockedRule = blocksLowering(afterRule);
  const ruleName = lockLabel(afterRule) === 'Locked' ? "Locked after it's first set" : 'Can only be raised';

  return (
    <Modal
      size="Large"
      title={`Channels above ${limitLevel}`}
      subtitle={`${plural(rows.length, 'channel')} on this server`}
      onClose={onClose}
      headerDivider
      footerDivider
      footer={
        <>
          <Button
            emphasis="Tertiary"
            leadingIcon={<Icon size="16" glyph={<DownloadOutlineIcon />} />}
          >
            Export CSV
          </Button>
          <Button emphasis="Secondary" onClick={onClose}>
            Done
          </Button>
        </>
      }
    >
      <div className={styles['worklist']}>
        {lockedRule ? (
          <div className={styles['worklist__intro']}>
            <p>
              These channels are marked higher than {limitLevel}. Channels are set to
              &ldquo;{ruleName},&rdquo; so they can&apos;t be lowered. To lower them:
            </p>
            <ol className={styles['worklist__steps']}>
              <li>
                Under Channels, set Limit to &ldquo;No limit&rdquo; and Changing the value to
                &ldquo;Can be changed at any time,&rdquo; then save.
              </li>
              <li>Lower each channel in its Info panel.</li>
              <li>Set the limit and the &ldquo;{ruleName}&rdquo; rule again, then save.</li>
            </ol>
          </div>
        ) : (
          <p className={styles['worklist__intro']}>
            These channels are marked higher than {limitLevel}, the highest level this server
            allows. Each one has to be lowered to {limitLevel} or below before you can save.
            Their channel admins can change it in the channel&apos;s Info panel.
          </p>
        )}

        <div className={styles['worklist__toolbar']}>
          <SearchInput
            className={styles['worklist__search']}
            size="Medium"
            placeholder="Search channels"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClear={() => setQuery('')}
          />
          <Select
            size="Medium"
            width="fit"
            aria-label="Team"
            value={team}
            onChange={(e) => setTeam(e.target.value)}
          >
            <option value="all">All teams</option>
            {teams.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>

        <table className={styles['worklist__table']}>
          <thead>
            <tr>
              <th scope="col">Channel</th>
              <th scope="col">Classification</th>
              <th scope="col">Channel admins</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id}>
                <td>
                  <div className={styles['worklist__channel']}>
                    <Icon size="16" glyph={<GlobeIcon />} />
                    <div>
                      <a className={styles['worklist__channel-name']} href="#">
                        {row.name}
                      </a>
                      <div className={styles['worklist__channel-team']}>{row.team}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <ClassificationPill valueId={pillId(row.level)} label={row.level} />
                </td>
                <td className={styles['worklist__admins']}>{row.admins.join(', ')}</td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={3} className={styles['worklist__empty']}>
                  No channels match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
