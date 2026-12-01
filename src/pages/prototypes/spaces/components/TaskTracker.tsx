import { useState } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Spinner } from '@mattermost/compass-ui/components/spinner';
import CheckCircleIcon from '@mattermost/compass-icons/components/check-circle';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import ClockOutlineIcon from '@mattermost/compass-icons/components/clock-outline';
import PlaylistCheckIcon from '@mattermost/compass-icons/components/playlist-check';
import styles from './TaskTracker.module.scss';

export interface TrackedTask {
  label: string;
  done: boolean;
}

/**
 * The tasks an agent is tracking for a piece of work, as a disclosure inside
 * the conversation (after the agents-vision delegation card): a one-line
 * summary that opens to each task, done, running or waiting.
 */
export function TaskTracker({
  tasks,
  working,
  defaultOpen = false,
}: {
  tasks: TrackedTask[];
  /** The agent is mid-task, so the first unfinished one shows a spinner. */
  working: boolean;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const done = tasks.filter((task) => task.done).length;
  const runningIndex = working ? tasks.findIndex((task) => !task.done) : -1;
  const next = tasks.find((task) => !task.done);
  return (
    <div className={styles['task-tracker']}>
      <button
        type="button"
        className={styles['task-tracker__summary']}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon glyph={<PlaylistCheckIcon />} size="16" />
        <span className={styles['task-tracker__title']}>
          Tracking {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
        </span>
        <span className={styles['task-tracker__count']}>
          {done} of {tasks.length} done
          {!open && next ? ` · next: ${next.label}` : ''}
        </span>
        <Icon
          glyph={open ? <ChevronDownIcon /> : <ChevronRightIcon />}
          size="16"
        />
      </button>
      <div
        className={`${styles['task-tracker__collapse']} ${
          open ? styles['task-tracker__collapse--open'] : ''
        }`}
        aria-hidden={!open}
      >
        <ol className={styles['task-tracker__list']}>
          {tasks.map((task, index) => (
            <li
              key={task.label}
              className={`${styles['task-tracker__task']} ${
                task.done ? styles['task-tracker__task--done'] : ''
              }`}
            >
              <span className={styles['task-tracker__status']}>
                {task.done ? (
                  <Icon glyph={<CheckCircleIcon />} size="16" />
                ) : index === runningIndex ? (
                  <Spinner size="12" aria-label="In progress" />
                ) : (
                  <Icon glyph={<ClockOutlineIcon />} size="16" />
                )}
              </span>
              <span>{task.label}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
