import { Checkbox } from '@mattermost/compass-ui/components/checkbox';
import { Chip } from '@mattermost/compass-ui/components/chip';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import CalendarOutlineIcon from '@mattermost/compass-icons/components/calendar-outline';
import { Button } from '@mattermost/compass-ui/components/button';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import type { RunChecklist, RunItemState } from '../runDetails';
import { PEOPLE } from '../spacesData';
import styles from './RunBoard.module.scss';

export interface RunBoardProps {
  checklists: RunChecklist[];
  states: Record<string, RunItemState>;
  onToggle: (itemId: string) => void;
}

/**
 * A run's checklists as a board: one column per checklist, one card per
 * task. Checking a card here checks it in the list view too.
 */
export function RunBoard({ checklists, states, onToggle }: RunBoardProps) {
  return (
    <div className={styles['run-board']}>
      {checklists.map((list) => {
        const counted = list.items.filter(
          (item) => states[item.id] !== 'skipped',
        );
        const done = counted.filter((item) => states[item.id] === 'done');
        return (
          <section
            key={list.title}
            className={styles['run-board__column']}
            aria-label={list.title}
          >
            <header className={styles['run-board__column-header']}>
              <h3 className={styles['run-board__column-title']}>
                {list.title}
              </h3>
              <span className={styles['run-board__count']}>
                {done.length} / {counted.length}
              </span>
            </header>
            <ul className={styles['run-board__cards']}>
              {list.items.map((item) => {
                const state = states[item.id];
                const person = item.assigneeId
                  ? PEOPLE[item.assigneeId]
                  : undefined;
                return (
                  <li key={item.id} className={styles['run-board__card']}>
                    <div className={styles['run-board__card-top']}>
                      <Checkbox
                        checked={state === 'done'}
                        disabled={state === 'skipped'}
                        onChange={() => onToggle(item.id)}
                        aria-label={item.title}
                      />
                      <span
                        className={`${styles['run-board__card-title']} ${
                          state !== 'open'
                            ? styles['run-board__card-title--closed']
                            : ''
                        }`}
                      >
                        {item.title}
                      </span>
                    </div>
                    {item.note && state === 'open' ? (
                      <span className={styles['run-board__note']}>
                        {item.note}
                      </span>
                    ) : null}
                    {person || item.due ? (
                      <div className={styles['run-board__card-meta']}>
                        {person ? (
                          <UserAvatar
                            size="24"
                            src={person.avatar}
                            name={person.name}
                            alt={person.name}
                          />
                        ) : null}
                        {item.due ? (
                          <Chip
                            size="small"
                            error={item.dueOverdue}
                            leadingIcon={
                              <Icon glyph={<CalendarOutlineIcon />} />
                            }
                          >
                            {item.due}
                          </Chip>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <Button
              emphasis="quaternary"
              size="small"
              leadingIcon={<Icon glyph={<PlusIcon />} />}
            >
              Add a task
            </Button>
          </section>
        );
      })}
    </div>
  );
}
