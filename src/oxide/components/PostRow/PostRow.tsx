import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import AlertCircleOutlineIcon from '@mattermost/compass-icons/components/alert-circle-outline';
import AlertOutlineIcon from '@mattermost/compass-icons/components/alert-outline';
import BookmarkIcon from '@mattermost/compass-icons/components/bookmark';
import CheckIcon from '@mattermost/compass-icons/components/check';
import ClockOutlineIcon from '@mattermost/compass-icons/components/clock-outline';
import PinIcon from '@mattermost/compass-icons/components/pin';
import { Icon } from '@mattermost/compass-ui/components/icon';
import {
  ReactionsRow,
  type ReactionItem,
} from '@mattermost/compass-ui/components/reactions-row';
import { Tag } from '@mattermost/compass-ui/components/tag';
import { ThreadFooter } from '@mattermost/compass-ui/components/thread-footer';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import type { OxideDelivery } from '../../types';
import { cx } from '../../utils/cx';
import { mentionText } from '../../utils/mentionText';
import { GatedImage } from '../GatedImage';
import styles from './PostRow.module.scss';

export interface PostRowThread {
  replyCount: number;
  participants: { name: string; avatarSrc?: string }[];
  unread?: boolean;
  following?: boolean;
  onFollowToggle?: () => void;
}

export interface PostRowProps {
  authorName: string;
  avatarSrc?: string;
  isBot?: boolean;
  time: string;
  /** Message text. `@username` mentions are drawn as links. */
  body: ReactNode;
  /**
   * Same author within 5 minutes: hide avatar and name (posts.rs). The
   * body stays aligned with a 46 spacer.
   */
  grouped?: boolean;
  /** Outbox state, for my own posts only. */
  delivery?: OxideDelivery;
  /** Failed: the trailing alert opens the failed-send sheet. */
  onFailedClick?: () => void;
  priority?: 'important' | 'urgent';
  edited?: boolean;
  pinned?: boolean;
  saved?: boolean;
  /** System message (join/leave): muted, no avatar. */
  system?: boolean;
  image?: { src?: string; name: string; size?: string };
  reactions?: ReactionItem[];
  onReactionClick?: (emoji: string) => void;
  onAddReaction?: () => void;
  /** Reply summary under a root post (not inside the thread view). */
  thread?: PostRowThread;
  /** Tap → the thread. */
  onOpenThread?: () => void;
  /** Long-press actions sheet. Right-click here. */
  onLongPress?: () => void;
}

function DeliveryMark({ delivery }: { delivery: OxideDelivery }) {
  if (delivery === 'failed') {
    return <span className={styles['post-row__not-sent']}>Not sent</span>;
  }
  const label =
    delivery === 'sent'
      ? 'Sent'
      : delivery === 'sending'
        ? 'Sending'
        : 'Queued';
  return (
    <span
      className={cx(
        styles['post-row__delivery'],
        styles[`post-row__delivery--${delivery}`],
      )}
      role="img"
      aria-label={label}
      key={delivery}
    >
      <Icon
        glyph={delivery === 'sent' ? <CheckIcon /> : <ClockOutlineIcon />}
        size="12"
      />
    </span>
  );
}

/**
 * One post in a channel or thread (PostRow.kt): 36 avatar, name 16/600,
 * time, outbox mark (Queued clock → Sending clock in primary → Sent check, or
 * "Not sent" with a retry button), priority pill, body, gated image, Compass
 * reactions and thread footer.
 *
 * Prototype-only: compass-proto `MobileMessage` has no delivery, priority or
 * grouped layout.
 */
export default function PostRow({
  authorName,
  avatarSrc,
  isBot = false,
  time,
  body,
  grouped = false,
  delivery,
  onFailedClick,
  priority,
  edited = false,
  pinned = false,
  saved = false,
  system = false,
  image,
  reactions,
  onReactionClick,
  onAddReaction,
  thread,
  onOpenThread,
  onLongPress,
}: PostRowProps) {
  const failed = delivery === 'failed';
  const handleClick = (event: MouseEvent) => {
    if ((event.target as HTMLElement).closest('button, a')) return;
    onOpenThread?.();
  };
  const handleContextMenu = onLongPress
    ? (event: MouseEvent) => {
        event.preventDefault();
        onLongPress();
      }
    : undefined;
  // Keyboard parity: Enter opens the thread, the context-menu key (or
  // Shift+F10) opens the actions sheet, like a long press.
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' && onOpenThread) {
      event.preventDefault();
      onOpenThread();
    } else if (
      onLongPress &&
      (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))
    ) {
      event.preventDefault();
      onLongPress();
    }
  };
  const interactive = !!(onOpenThread || onLongPress);

  if (system) {
    return (
      <div className={cx(styles['post-row'], styles['post-row--system'])}>
        <span className={styles['post-row__gutter']} />
        <p className={styles['post-row__system']}>
          {authorName} {body}
        </p>
      </div>
    );
  }

  const preHeader =
    pinned && saved
      ? 'Pinned and Saved'
      : pinned
        ? 'Pinned'
        : saved
          ? 'Saved'
          : null;

  return (
    // A post is a focusable article: taps and long presses are shortcuts,
    // and handleKeyDown gives the same actions from the keyboard.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <article
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={interactive ? handleKeyDown : undefined}
      className={cx(
        styles['post-row'],
        grouped && styles['post-row--grouped'],
        (pinned || saved) && styles['post-row--flagged'],
        failed && styles['post-row--failed'],
      )}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      aria-label={`${authorName}, ${time}`}
    >
      {preHeader && !grouped ? (
        <div className={styles['post-row__pre-header']}>
          <span className={styles['post-row__pre-icons']}>
            {pinned ? <Icon glyph={<PinIcon />} size="12" /> : null}
            {saved ? <Icon glyph={<BookmarkIcon />} size="12" /> : null}
          </span>
          {preHeader}
        </div>
      ) : null}
      <div className={styles['post-row__main']}>
        <span className={styles['post-row__gutter']}>
          {grouped ? null : (
            <UserAvatar size="36" src={avatarSrc} alt="" name={authorName} />
          )}
        </span>
        <div className={styles['post-row__content']}>
          {grouped ? null : (
            <div className={styles['post-row__header']}>
              <span className={styles['post-row__name']}>{authorName}</span>
              {isBot ? <Tag label="BOT" casing="all-caps" /> : null}
              <span className={styles['post-row__time']}>{time}</span>
              {delivery ? <DeliveryMark delivery={delivery} /> : null}
              {priority ? (
                <span
                  className={cx(
                    styles['post-row__priority'],
                    styles[`post-row__priority--${priority}`],
                  )}
                >
                  <Icon
                    glyph={
                      priority === 'urgent' ? (
                        <AlertOutlineIcon />
                      ) : (
                        <AlertCircleOutlineIcon />
                      )
                    }
                    size="12"
                  />
                  {priority}
                </span>
              ) : null}
            </div>
          )}
          <div className={styles['post-row__body']}>
            {mentionText(body)}
            {edited ? (
              <span className={styles['post-row__edited']}> (edited)</span>
            ) : null}
            {grouped && delivery ? <DeliveryMark delivery={delivery} /> : null}
          </div>
          {image ? (
            <div className={styles['post-row__attachment']}>
              <GatedImage src={image.src} name={image.name} size={image.size} />
            </div>
          ) : null}
          {reactions?.length ? (
            <ReactionsRow
              className={styles['post-row__reactions']}
              reactions={reactions}
              showAddReaction
              onReactionClick={onReactionClick}
              onAddReaction={onAddReaction}
            />
          ) : null}
          {thread ? (
            <ThreadFooter
              className={styles['post-row__thread']}
              replyCount={thread.replyCount}
              avatars={thread.participants.map((p) => ({
                key: p.name,
                name: p.name,
                src: p.avatarSrc,
              }))}
              badge={thread.unread ? 'unread' : 'none'}
              following={thread.following}
              onReply={onOpenThread}
              onFollowToggle={thread.onFollowToggle}
            />
          ) : null}
        </div>
        {failed ? (
          <button
            type="button"
            className={styles['post-row__retry']}
            aria-label="Message not sent"
            onClick={onFailedClick}
          >
            <Icon glyph={<AlertCircleOutlineIcon />} size="24" />
          </button>
        ) : null}
      </div>
    </article>
  );
}
