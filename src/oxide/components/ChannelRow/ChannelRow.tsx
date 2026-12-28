import type { MouseEvent } from 'react';
import AlertCircleOutlineIcon from '@mattermost/compass-icons/components/alert-circle-outline';
import ArchiveOutlineIcon from '@mattermost/compass-icons/components/archive-outline';
import BellOffOutlineIcon from '@mattermost/compass-icons/components/bell-off-outline';
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import LockOutlineIcon from '@mattermost/compass-icons/components/lock-outline';
import PhoneInTalkIcon from '@mattermost/compass-icons/components/phone-in-talk';
import PinOutlineIcon from '@mattermost/compass-icons/components/pin-outline';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MentionBadge } from '@mattermost/compass-ui/components/mention-badge';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import type { OxideChannelKind, OxidePresence } from '../../types';
import { cx } from '../../utils/cx';
import styles from './ChannelRow.module.scss';

export interface ChannelRowProps {
  name: string;
  kind?: OxideChannelKind;
  /** DM avatar. Falls back to initials. */
  avatarSrc?: string;
  presence?: OxidePresence;
  /** Other members in a group message (drawn in the leading box). */
  memberCount?: number;
  unread?: boolean;
  mentions?: number;
  /** Urgent mention: red badge. */
  urgent?: boolean;
  muted?: boolean;
  callActive?: boolean;
  /** A message in this channel is in the outbox as Failed. */
  failedSend?: boolean;
  /** Pinned for prefetch on slow links. */
  prefetch?: boolean;
  /** Open channel (tablet split / highlighted row). */
  selected?: boolean;
  onClick?: () => void;
  /** Long-press actions (Favorite, Mute, Mark as read…). Right-click here. */
  onLongPress?: () => void;
}

const PRESENCE: Record<
  OxidePresence,
  'online' | 'away' | 'do-not-disturb' | 'offline'
> = {
  online: 'online',
  away: 'away',
  dnd: 'do-not-disturb',
  offline: 'offline',
};

/**
 * Sidebar channel row (ChannelRow.kt): 40 tall, 20 inset, 24 leading slot.
 * Read rows sit at 64%, muted at 32% (raised to the 56% icon floor here),
 * unread rows are full and semibold. Trailing marks, in order: call, prefetch
 * pin, muted bell, failed send, then the mention badge or unread dot.
 *
 * Prototype-only: compass-proto `MobileChannelSidebarItem` has no outbox or
 * prefetch marks and uses webapp opacities.
 */
export default function ChannelRow({
  name,
  kind = 'public',
  avatarSrc,
  presence,
  memberCount = 2,
  unread = false,
  mentions = 0,
  urgent = false,
  muted = false,
  callActive = false,
  failedSend = false,
  prefetch = false,
  selected = false,
  onClick,
  onLongPress,
}: ChannelRowProps) {
  const emphasized = (unread || mentions > 0) && !muted;
  const isConversation = kind === 'direct' || kind === 'group';

  const handleContextMenu = onLongPress
    ? (event: MouseEvent) => {
        event.preventDefault();
        onLongPress();
      }
    : undefined;

  return (
    <button
      type="button"
      className={cx(
        styles['channel-row'],
        emphasized && styles['channel-row--emphasized'],
        unread && !muted && styles['channel-row--unread'],
        muted && styles['channel-row--muted'],
        selected && styles['channel-row--selected'],
      )}
      aria-current={selected ? 'page' : undefined}
      onClick={onClick}
      onContextMenu={handleContextMenu}
    >
      <span className={styles['channel-row__leading']}>
        {kind === 'direct' ? (
          <UserAvatar
            className={styles['channel-row__avatar']}
            size="24"
            src={avatarSrc}
            alt=""
            name={name}
            status={presence ? PRESENCE[presence] : undefined}
          />
        ) : kind === 'group' ? (
          <span className={styles['channel-row__group']}>{memberCount}</span>
        ) : (
          <Icon
            glyph={
              kind === 'private' ? (
                <LockOutlineIcon />
              ) : kind === 'archived' ? (
                <ArchiveOutlineIcon />
              ) : (
                <GlobeIcon />
              )
            }
            size="20"
          />
        )}
      </span>
      <span className={styles['channel-row__name']}>{name}</span>
      {callActive ? (
        <span
          className={styles['channel-row__mark']}
          aria-label="Call in progress"
        >
          <Icon glyph={<PhoneInTalkIcon />} size="16" />
        </span>
      ) : null}
      {prefetch ? (
        <span
          className={cx(
            styles['channel-row__mark'],
            styles['channel-row__mark--faint'],
          )}
          aria-label="Prefetched on slow links"
        >
          <Icon glyph={<PinOutlineIcon />} size="12" />
        </span>
      ) : null}
      {muted ? (
        <span
          className={cx(
            styles['channel-row__mark'],
            styles['channel-row__mark--faint'],
          )}
          aria-label="Muted"
        >
          <Icon glyph={<BellOffOutlineIcon />} size="12" />
        </span>
      ) : null}
      {failedSend ? (
        <span
          className={cx(
            styles['channel-row__mark'],
            styles['channel-row__mark--error'],
          )}
          aria-label="A message was not sent"
        >
          <Icon glyph={<AlertCircleOutlineIcon />} size="20" />
        </span>
      ) : null}
      <span className={styles['channel-row__indicator']}>
        {mentions > 0 ? (
          <MentionBadge
            className={cx(urgent && styles['channel-row__badge--urgent'])}
            count={mentions}
          />
        ) : unread && !isConversation && !muted ? (
          <span className={styles['channel-row__dot']} aria-label="Unread" />
        ) : null}
      </span>
    </button>
  );
}
