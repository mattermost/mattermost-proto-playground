import { useState } from 'react';
import { Checkbox } from '@mattermost/compass-ui/components/checkbox';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { Tag } from '@mattermost/compass-ui/components/tag';
import { MyTaskDue } from '../components/MyTasksPanel';
import type { MyTask } from '../myTasks';
import styles from './AssignedScene.module.scss';

const STATUS: Record<
  MyTask['status'],
  { label: string; type: 'default' | 'info' | 'danger' | 'success' }
> = {
  todo: { label: 'To do', type: 'default' },
  'in-progress': { label: 'In progress', type: 'info' },
  blocked: { label: 'Blocked', type: 'danger' },
  done: { label: 'Done', type: 'success' },
};

/** Everything assigned to me, from every Space, in one list. */
export default function AssignedScene({ tasks }: { tasks: MyTask[] }) {
  const [done, setDone] = useState<Record<string, boolean>>({});
  const open = tasks.filter((task) => !done[task.id]);
  return (
    <div className={styles['assigned']}>
      <header className={styles['assigned__header']}>
        <h1 className={styles['assigned__title']}>Assigned to me</h1>
        <span className={styles['assigned__count']}>
          {open.length} open across every Space
        </span>
      </header>
      <Scrollbar className={styles['assigned__scroll']}>
        <ul className={styles['assigned__list']}>
          {tasks.map((task) => {
            const checked = Boolean(done[task.id]);
            const status = STATUS[checked ? 'done' : task.status];
            return (
              <li key={task.id} className={styles['assigned__row']}>
                <Checkbox
                  size="small"
                  checked={checked}
                  onChange={() =>
                    setDone((prev) => ({ ...prev, [task.id]: !prev[task.id] }))
                  }
                  aria-label={task.title}
                />
                <div className={styles['assigned__main']}>
                  <span
                    className={`${styles['assigned__task']} ${
                      checked ? styles['assigned__task--done'] : ''
                    }`}
                  >
                    {task.title}
                  </span>
                  <span className={styles['assigned__meta']}>
                    {task.space} · {task.run}
                    {task.note ? ` · ${task.note}` : ''}
                  </span>
                </div>
                <Tag label={status.label} type={status.type} size="x-small" />
                <MyTaskDue task={task} />
              </li>
            );
          })}
        </ul>
      </Scrollbar>
    </div>
  );
}
