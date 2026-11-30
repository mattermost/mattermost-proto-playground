import { Chip } from '@mattermost/compass-ui/components/chip';
import { Icon } from '@mattermost/compass-ui/components/icon';
import EyeOutlineIcon from '@mattermost/compass-icons/components/eye-outline';
import LockOutlineIcon from '@mattermost/compass-icons/components/lock-outline';
import MagnifyIcon from '@mattermost/compass-icons/components/magnify';
import PoundIcon from '@mattermost/compass-icons/components/pound';
import { listeningTo, type SpaceAgent } from '../spaceAgents';
import styles from './ListeningTo.module.scss';

export interface ListeningToProps {
  agents: SpaceAgent[];
  /** Chips shown before "+N". Everything shows when omitted. */
  max?: number;
  /** The label and chips share one line instead of stacking. */
  inline?: boolean;
  /** A chip was chosen: a channel opens it, a topic opens the Agents page. */
  onOpen?: (item: { kind: 'channel' | 'topic'; name: string }) => void;
}

/**
 * The channels and topics the agents are monitoring across the workspace,
 * so people can see what is being read. Channels read as `# name`, private
 * channels get a lock, and topics read as a search for a phrase.
 */
export function ListeningTo({
  agents,
  max,
  inline = false,
  onOpen,
}: ListeningToProps) {
  const items = listeningTo(agents);
  if (items.length === 0) return null;
  const shown = max ? items.slice(0, max) : items;
  const rest = items.length - shown.length;
  return (
    <div
      className={`${styles['listening-to']} ${
        inline ? styles['listening-to--inline'] : ''
      }`}
    >
      <span className={styles['listening-to__label']}>
        <Icon glyph={<EyeOutlineIcon />} size="12" />
        Listening to
      </span>
      <ul className={styles['listening-to__list']}>
        {shown.map((item) => (
          <li key={`${item.kind}:${item.name}`}>
            <button
              type="button"
              className={styles['listening-to__chip']}
              title={`${item.by.join(', ')} ${item.by.length === 1 ? 'is' : 'are'} listening to ${
                item.kind === 'channel'
                  ? `the ${item.name} channel`
                  : `“${item.name}” across the workspace`
              }`}
              onClick={() => onOpen?.(item)}
            >
              <Chip
                size="small"
                compact
                leadingIcon={
                  item.kind === 'topic' ? (
                    <MagnifyIcon />
                  ) : item.private ? (
                    <LockOutlineIcon />
                  ) : (
                    <PoundIcon />
                  )
                }
              >
                {item.kind === 'topic' ? `“${item.name}”` : item.name}
              </Chip>
            </button>
          </li>
        ))}
        {rest > 0 ? (
          <li className={styles['listening-to__more']}>+{rest}</li>
        ) : null}
      </ul>
    </div>
  );
}
