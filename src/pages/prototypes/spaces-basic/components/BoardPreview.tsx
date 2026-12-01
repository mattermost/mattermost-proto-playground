import { Select } from '@mattermost/compass-ui/components/select';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { Icon } from '@mattermost/compass-ui/components/icon';
import CalendarOutlineIcon from '@mattermost/compass-icons/components/calendar-outline';
import LockOutlineIcon from '@mattermost/compass-icons/components/lock-outline';
import { person, type SpaceItem } from '../spacesBasicData';
import { BOARD_CARDS } from '../spaceWidgets';
import { StatusPill } from './StatusPicker';
import styles from './BoardPreview.module.scss';

export interface BoardPreviewProps {
  /** The linked board, or undefined before one is picked. */
  board?: SpaceItem;
  /** The viewer can't open the linked board. */
  locked: boolean;
  /** Boards the viewer can link, for the picker. */
  boards: SpaceItem[];
  canEdit: boolean;
  onLink: (boardId: string) => void;
}

/**
 * A board shown in full inside the Space: every column and card, scrolling
 * sideways when it's wider than the widget.
 */
export function BoardPreview({
  board,
  locked,
  boards,
  canEdit,
  onLink,
}: BoardPreviewProps) {
  if (locked) {
    return (
      <div className={styles['board-preview__pick']}>
        <p className={styles['board-preview__note']}>
          <Icon glyph={<LockOutlineIcon />} size="16" />
          This board isn’t shared with you.
        </p>
      </div>
    );
  }

  if (!board) {
    return canEdit ? (
      <div className={styles['board-preview__pick']}>
        <p className={styles['board-preview__note']}>
          Choose the board to show here.
        </p>
        <Select
          size="small"
          aria-label="Board to show"
          placeholder="Choose a board"
          className={styles['board-preview__picker']}
          zIndex={40}
          onChange={onLink}
          options={boards.map((item) => ({
            value: item.id,
            label: item.name,
            secondaryLabel: item.detail,
          }))}
        />
      </div>
    ) : (
      <div className={styles['board-preview__pick']}>
        <p className={styles['board-preview__note']}>No board linked yet.</p>
      </div>
    );
  }

  const columns = BOARD_CARDS[board.id] ?? [];
  return (
    <div
      className={styles['board-preview']}
      role="region"
      aria-label={`${board.name} board`}
      // A scrolling region needs a keyboard stop so arrow keys can scroll it.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
    >
      {columns.map((column) => (
        <div key={column.name} className={styles['board-preview__column']}>
          <p className={styles['board-preview__column-head']}>
            {column.name}
            <span className={styles['board-preview__count']}>
              {column.cards.length}
            </span>
          </p>
          <ul className={styles['board-preview__cards']}>
            {column.cards.map((card) => {
              const who = card.assignee ? person(card.assignee) : undefined;
              return (
                <li key={card.id} className={styles['board-preview__card']}>
                  <span className={styles['board-preview__card-title']}>
                    {card.title}
                  </span>
                  {card.label || card.due || who ? (
                    <span className={styles['board-preview__card-meta']}>
                      {card.label ? (
                        <StatusPill
                          color={card.label.color}
                          label={card.label.text}
                        />
                      ) : null}
                      {card.due ? (
                        <span className={styles['board-preview__due']}>
                          <Icon glyph={<CalendarOutlineIcon />} size="12" />
                          {card.due}
                        </span>
                      ) : null}
                      {who ? (
                        <UserAvatar
                          className={styles['board-preview__avatar']}
                          src={who.avatar}
                          alt={who.name}
                          size="20"
                        />
                      ) : null}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
