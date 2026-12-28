import type { ReactNode } from 'react';
import AlertCircleOutlineIcon from '@mattermost/compass-icons/components/alert-circle-outline';
import CogOutlineIcon from '@mattermost/compass-icons/components/cog-outline';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import ForumOutlineIcon from '@mattermost/compass-icons/components/forum-outline';
import ProductPlaybooksIcon from '@mattermost/compass-icons/components/product-playbooks';
import SendOutlineIcon from '@mattermost/compass-icons/components/send-outline';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MentionBadge } from '@mattermost/compass-ui/components/mention-badge';
import { cx } from '../../utils/cx';
import styles from './ShortcutTiles.module.scss';

export type OxideShortcutId = 'threads' | 'drafts' | 'agents' | 'playbooks';

export interface OxideShortcut {
  id: OxideShortcutId;
  /** Mentions in followed threads (Threads). */
  mentions?: number;
  /** Unread followed threads (Threads, brightens the tile). */
  unread?: boolean;
  /** Unsent drafts (Drafts). */
  count?: number;
  /** A message failed to send in a thread (Threads). */
  failedSend?: boolean;
}

const META: Record<OxideShortcutId, { label: string; glyph: ReactNode }> = {
  threads: { label: 'Threads', glyph: <ForumOutlineIcon /> },
  drafts: { label: 'Drafts', glyph: <SendOutlineIcon /> },
  agents: { label: 'Agents', glyph: <CreationOutlineIcon /> },
  playbooks: { label: 'Playbooks', glyph: <ProductPlaybooksIcon /> },
};

export interface ShortcutTilesProps {
  /** Tiles in order. Default order is Threads, Drafts, Agents, Playbooks. */
  shortcuts: OxideShortcut[];
  onOpen?: (id: OxideShortcutId) => void;
  /** The square gear tile at the end. */
  onCustomize?: () => void;
}

/**
 * Shortcut tiles under the Find row (SidebarShortcutRows.kt): 58 tall,
 * radius 12, sidebar-text 8% fill. Tiles brighten with unread, mentions or
 * drafts; the row scrolls sideways when they don't fit, and always ends with
 * the Customize gear.
 */
export default function ShortcutTiles({
  shortcuts,
  onOpen,
  onCustomize,
}: ShortcutTilesProps) {
  return (
    <div
      className={styles['shortcut-tiles']}
      role="group"
      aria-label="Shortcuts"
    >
      {shortcuts.map((shortcut) => {
        const meta = META[shortcut.id];
        const emphasized =
          shortcut.unread || !!shortcut.mentions || !!shortcut.count;
        return (
          <button
            key={shortcut.id}
            type="button"
            className={cx(
              styles['shortcut-tiles__tile'],
              emphasized && styles['shortcut-tiles__tile--emphasized'],
            )}
            onClick={() => onOpen?.(shortcut.id)}
          >
            <Icon glyph={meta.glyph} size="20" />
            <span className={styles['shortcut-tiles__label']}>
              {meta.label}
            </span>
            <span className={styles['shortcut-tiles__badges']}>
              {shortcut.failedSend ? (
                <span
                  className={styles['shortcut-tiles__failed']}
                  aria-label="A message was not sent"
                >
                  <Icon glyph={<AlertCircleOutlineIcon />} size="16" />
                </span>
              ) : null}
              {shortcut.mentions ? (
                <MentionBadge count={shortcut.mentions} />
              ) : null}
              {shortcut.count ? (
                <span className={styles['shortcut-tiles__count']}>
                  {shortcut.count > 99 ? '99+' : shortcut.count}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
      <button
        type="button"
        className={cx(
          styles['shortcut-tiles__tile'],
          styles['shortcut-tiles__tile--square'],
        )}
        aria-label="Customize shortcuts"
        onClick={onCustomize}
      >
        <Icon glyph={<CogOutlineIcon />} size="20" />
      </button>
    </div>
  );
}
