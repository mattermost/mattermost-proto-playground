import { Button } from '@mattermost/compass-ui/components/button';
import type { MyTask } from '../myTasks';
import shared from '../Spaces.module.scss';
import styles from './MyTasksPanel.module.scss';

/** "Due in 90 min" and "Today" read as time left; the rest is a date. */
function Due({ task }: { task: MyTask }) {
  return (
    <span
      className={`${styles['my-tasks__due']} ${
        task.dueSoon ? styles['my-tasks__due--soon'] : ''
      }`}
    >
      {task.due}
    </span>
  );
}

/** A few of the tasks assigned to me, across every Space, with a link to all of them. */
export function MyTasksPanel({
  tasks,
  max = 3,
  onViewAll,
}: {
  tasks: MyTask[];
  max?: number;
  onViewAll: () => void;
}) {
  const open = tasks.filter((task) => task.status !== 'done');
  return (
    <section
      className={shared['spaces__panel']}
      aria-labelledby="my-tasks-title"
    >
      {/* Not the shared header: this link stays at the top right in a narrow column. */}
      <div className={styles['my-tasks__header']}>
        <h2 id="my-tasks-title" className={shared['spaces__panel-title']}>
          My tasks
        </h2>
        <Button emphasis="link" size="x-small" onClick={onViewAll}>
          View all {open.length}
        </Button>
      </div>
      {open.length === 0 ? (
        <p className={styles['my-tasks__empty']}>Nothing is assigned to you.</p>
      ) : (
        <ul className={shared['spaces__list']}>
          {open.slice(0, max).map((task) => (
            <li key={task.id} className={shared['spaces__row']}>
              <div className={shared['spaces__row-main']}>
                <span
                  className={`${shared['spaces__row-title']} ${styles['my-tasks__title']}`}
                  title={task.title}
                >
                  {task.title}
                </span>
                <span className={shared['spaces__row-meta']}>
                  {task.space} · {task.run}
                </span>
              </div>
              <div className={shared['spaces__row-end']}>
                <Due task={task} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export { Due as MyTaskDue };
