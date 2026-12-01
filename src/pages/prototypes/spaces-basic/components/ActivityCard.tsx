import { Icon } from '@mattermost/compass-ui/components/icon';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { UserAvatarGroup } from '@mattermost/compass-ui/components/user-avatar-group';
import CheckCircleIcon from '@mattermost/compass-icons/components/check-circle';
import ReplyOutlineIcon from '@mattermost/compass-icons/components/reply-outline';
import {
  KIND_LABEL,
  person,
  type ActivityPreview,
  type SpaceItem,
} from '../spacesBasicData';
import { ItemGlyph } from './itemGlyph';
import styles from './ActivityCard.module.scss';

export interface ActivityCardProps {
  /** What the activity is about. Without one, the card shows the item. */
  preview?: ActivityPreview;
  /** The channel, page tree, board or run it happened in. */
  item: SpaceItem;
  onOpen: () => void;
}

/**
 * The thing an activity points to, quoted under it: the message with its
 * replies, the run task, the page, or the board card. Opens its item.
 */
export function ActivityCard({ preview, item, onOpen }: ActivityCardProps) {
  const author = preview?.author ? person(preview.author) : undefined;
  const itemLine = (
    <span className={styles['activity-card__head']}>
      <ItemGlyph item={item} size="16" />
      <span className={styles['activity-card__head-name']}>{item.name}</span>
    </span>
  );

  let body;
  if (!preview) {
    body = (
      <>
        {itemLine}
        <span className={styles['activity-card__meta']}>
          {item.kind === 'channel' && item.private
            ? 'Private channel'
            : KIND_LABEL[item.kind].one}{' '}
          · {item.detail}
        </span>
      </>
    );
  } else if (preview.kind === 'post') {
    const participants = (preview.participants ?? []).map(person);
    body = (
      <>
        {author ? (
          <span className={styles['activity-card__head']}>
            <UserAvatar src={author.avatar} alt="" size="20" />
            <span className={styles['activity-card__head-name']}>
              {author.name}
            </span>
          </span>
        ) : null}
        <span className={styles['activity-card__text']}>{preview.text}</span>
        {preview.replies ? (
          <span className={styles['activity-card__footer']}>
            {participants.length ? (
              <UserAvatarGroup
                size="20"
                max={3}
                avatars={participants.map((who) => ({
                  key: who.id,
                  src: who.avatar,
                  name: who.name,
                }))}
              />
            ) : null}
            <span className={styles['activity-card__replies']}>
              <Icon glyph={<ReplyOutlineIcon />} size="16" />
              {preview.replies} {preview.replies === 1 ? 'reply' : 'replies'}
            </span>
          </span>
        ) : null}
      </>
    );
  } else if (preview.kind === 'task') {
    body = (
      <>
        {itemLine}
        <span className={styles['activity-card__task']}>
          <span className={styles['activity-card__done']}>
            <Icon glyph={<CheckCircleIcon />} size="16" />
          </span>
          <span className={styles['activity-card__title']}>
            {preview.title}
          </span>
        </span>
        {preview.meta ? (
          <span className={styles['activity-card__meta']}>{preview.meta}</span>
        ) : null}
      </>
    );
  } else {
    // A page or a board card.
    body = (
      <>
        {itemLine}
        <span className={styles['activity-card__title']}>{preview.title}</span>
        {preview.text ? (
          <span className={styles['activity-card__text']}>{preview.text}</span>
        ) : null}
        {preview.meta || author ? (
          <span className={styles['activity-card__footer']}>
            {preview.meta ? (
              <span className={styles['activity-card__meta']}>
                {preview.meta}
              </span>
            ) : null}
            {author ? (
              <UserAvatar
                className={styles['activity-card__assignee']}
                src={author.avatar}
                alt={author.name}
                size="20"
              />
            ) : null}
          </span>
        ) : null}
      </>
    );
  }

  return (
    <button type="button" className={styles['activity-card']} onClick={onOpen}>
      {body}
    </button>
  );
}
