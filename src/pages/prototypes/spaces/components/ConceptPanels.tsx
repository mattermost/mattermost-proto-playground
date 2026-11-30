import { ProgressBar } from '@mattermost/compass-ui/components/progress-bar';
import { Tag } from '@mattermost/compass-ui/components/tag';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import {
  MEASURE_RESULT_LABEL,
  MEASURE_RESULT_TAG,
  TASK_STATUS_TAG,
  type SpaceMeasure,
  type SpaceOwnedTask,
} from '../spaceConcepts';
import { PEOPLE } from '../spacesData';
import { MEASURE_KINDS } from '../spaceTemplates';
import styles from '../Spaces.module.scss';

/**
 * Measures are defined once for the org. This Space shows how its own
 * playbooks measure up against them; each playbook binds its own two points.
 */
export function MeasuresPanel({
  measures,
  aside = 'Org-wide names',
}: {
  measures: SpaceMeasure[];
  aside?: string;
}) {
  if (measures.length === 0) return null;
  return (
    <section className={styles['spaces__panel']} aria-labelledby="measures">
      <div className={styles['spaces__panel-header']}>
        <h2 id="measures" className={styles['spaces__panel-title']}>
          Metrics
        </h2>
        <span className={styles['spaces__panel-aside']}>{aside}</span>
      </div>
      <ul className={styles['spaces__list']}>
        {measures.map((m) => (
          <MeasureRow key={m.id} measure={m} />
        ))}
      </ul>
    </section>
  );
}

/** One measure, read out the way its kind needs. */
export function MeasureRow({ measure: m }: { measure: SpaceMeasure }) {
  const kind = m.kind ?? 'timing';
  let readout: string;
  if (kind === 'timing') {
    readout = m.median
      ? `Median ${m.median}${m.p90 ? ` · p90 ${m.p90}` : ''} · target ${m.target}`
      : `No finished runs yet · target ${m.target}`;
  } else if (kind === 'count') {
    readout = `${m.value ?? '0'} now · target ${m.target}`;
  } else {
    readout = `${m.value ?? '—'} · target ${m.target}`;
  }
  return (
    <li className={styles['spaces__row']}>
      <div className={styles['spaces__row-main']}>
        <span className={styles['spaces__row-title']}>
          {m.name} <Tag label={MEASURE_KINDS[kind].label} size="x-small" />
          {m.label ? (
            <>
              {' '}
              <Tag label={m.label} size="x-small" type="info-dim" />
            </>
          ) : null}
        </span>
        <span className={styles['spaces__row-meta']}>{m.binding}</span>
        {kind === 'progress' ? (
          <ProgressBar
            size="small"
            value={m.progress ?? 0}
            aria-label={`${m.name} progress`}
          />
        ) : null}
        <span className={styles['spaces__row-meta']}>{readout}</span>
      </div>
      <div className={styles['spaces__row-end']}>
        <Tag
          label={MEASURE_RESULT_LABEL[m.result]}
          type={MEASURE_RESULT_TAG[m.result]}
          size="x-small"
        />
      </div>
    </li>
  );
}

/**
 * One-off tasks that belong to the Space itself rather than a playbook run.
 * Flagged as an open question: Chris wants them on the operation, Daniel
 * points out a run can already hold one-off tasks.
 */
export function OwnedTasksPanel({
  tasks,
  type,
}: {
  tasks: SpaceOwnedTask[];
  type: string;
}) {
  if (tasks.length === 0) return null;
  return (
    <section className={styles['spaces__panel']} aria-labelledby="owned-tasks">
      <div className={styles['spaces__panel-header']}>
        <h2 id="owned-tasks" className={styles['spaces__panel-title']}>
          Owned by this {type.toLowerCase()}
        </h2>
        <Tag label="Open question" type="info-dim" size="x-small" />
        <span className={styles['spaces__panel-aside']}>
          Not from a playbook
        </span>
      </div>
      <OwnedTasksList tasks={tasks} />
    </section>
  );
}

/** The task rows alone, for a dashboard widget that draws its own header. */
export function OwnedTasksList({ tasks }: { tasks: SpaceOwnedTask[] }) {
  return (
    <ul className={styles['spaces__list']}>
      {tasks.map((task) => {
        const owner = PEOPLE[task.ownerId]!;
        const status = TASK_STATUS_TAG[task.status];
        return (
          <li key={task.id} className={styles['spaces__row']}>
            <div className={styles['spaces__row-main']}>
              <span className={styles['spaces__row-title']}>{task.title}</span>
              <span className={styles['spaces__row-meta']}>{task.note}</span>
            </div>
            <div className={styles['spaces__row-end']}>
              <Tag label={status.label} type={status.type} size="x-small" />
              <UserAvatar src={owner.avatar} alt={owner.name} size="24" />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
