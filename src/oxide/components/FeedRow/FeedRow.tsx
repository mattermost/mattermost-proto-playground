import type { ReactNode } from 'react';
import AlertCircleOutlineIcon from '@mattermost/compass-icons/components/alert-circle-outline';
import AtIcon from '@mattermost/compass-icons/components/at';
import MessageTextOutlineIcon from '@mattermost/compass-icons/components/message-text-outline';
import ReplyOutlineIcon from '@mattermost/compass-icons/components/reply-outline';
import SendOutlineIcon from '@mattermost/compass-icons/components/send-outline';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MentionBadge } from '@mattermost/compass-ui/components/mention-badge';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { cx } from '../../utils/cx';
import styles from './FeedRow.module.scss';

/** Activity kind badge on the avatar (ActivityRow.kt). */
export type FeedRowKind = 'mention' | 'direct' | 'thread' | 'sent';

const KIND_GLYPH: Record<FeedRowKind, ReactNode> = {
  mention: <AtIcon />,
  direct: <MessageTextOutlineIcon />,
  thread: <ReplyOutlineIcon />,
  sent: <SendOutlineIcon />,
};

export interface FeedRowProps {
  name: string;
  avatarSrc?: string;
  /** "now", "5m", "Yesterday", "9:41 AM". */
  time: string;
  /** Line under the name: "in Field Reports", "Mention in ~incident-response". */
  context?: ReactNode;
  /** Message text. Wrap @mentions in `<strong>` to draw them as links. */
  body: ReactNode;
  /** Activity only: the kind badge on the avatar. */
  kind?: FeedRowKind;
  unread?: boolean;
  mentions?: number;
  failedSend?: boolean;
  /** Under the body: thread summary or quoted root card. */
  footer?: ReactNode;
  onClick?: () => void;
}

/**
 * Feed row shared by Activity, Saved and Search results (FeedHitRow.kt /
 * ActivityRow.kt): 40 avatar, name + time, muted context line, up to three
 * lines of body. Rows are separated by a hairline.
 */
export default function FeedRow({
  name,
  avatarSrc,
  time,
  context,
  body,
  kind,
  unread = false,
  mentions = 0,
  failedSend = false,
  footer,
  onClick,
}: FeedRowProps) {
  return (
    <article
      className={cx(styles['feed-row'], unread && styles['feed-row--unread'])}
    >
      <span className={styles['feed-row__avatar']}>
        <UserAvatar size="40" src={avatarSrc} alt="" name={name} />
        {kind ? (
          <span className={styles['feed-row__kind']} aria-hidden>
            <Icon glyph={KIND_GLYPH[kind]} size="12" />
          </span>
        ) : null}
      </span>
      <div className={styles['feed-row__main']}>
        <div className={styles['feed-row__line']}>
          {/* The name is the row's one target; its ::after covers the row. */}
          <button
            type="button"
            className={styles['feed-row__name']}
            onClick={onClick}
          >
            {name}
          </button>
          {failedSend ? (
            <span
              className={styles['feed-row__failed']}
              aria-label="Message not sent"
            >
              <Icon glyph={<AlertCircleOutlineIcon />} size="20" />
            </span>
          ) : null}
          {mentions > 0 ? (
            <MentionBadge count={mentions} location="channel" />
          ) : unread ? (
            <span className={styles['feed-row__dot']} aria-label="Unread" />
          ) : null}
          <span className={styles['feed-row__time']}>{time}</span>
        </div>
        {context ? (
          <div className={styles['feed-row__context']}>{context}</div>
        ) : null}
        <div className={styles['feed-row__body']}>{body}</div>
        {footer ? (
          <div className={styles['feed-row__footer']}>{footer}</div>
        ) : null}
      </div>
    </article>
  );
}
