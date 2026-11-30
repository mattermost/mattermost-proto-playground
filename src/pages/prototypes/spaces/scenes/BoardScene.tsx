import { useMemo, useState } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Checkbox } from '@mattermost/compass-ui/components/checkbox';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { Tag } from '@mattermost/compass-ui/components/tag';
import { Toast } from '@mattermost/compass-ui/components/toast';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import {
  BoardToolbar,
  BoardViewTabs,
  type BoardViewTab,
  type BoardViewType,
} from '../components/BoardToolbar';
import { HealthDot } from '../components/HealthDot';
import type { PackRun, PackTask, PackWorkstream } from '../spacePacks';
import { PEOPLE, RUNS, WORKSTREAMS, type Task } from '../spacesData';
import {
  hardeningDone,
  runHealth,
  runProgress,
  visibleRuns,
  type StoryState,
} from '../spacesStory';
import shared from '../Spaces.module.scss';
import styles from './BoardScene.module.scss';

type GroupBy = 'status' | 'run' | 'workstream' | 'owner';
type SortBy = 'status' | 'title' | 'due';
type Field = 'status' | 'owner' | 'due';

const GROUP_OPTIONS = [
  { key: 'status', label: 'Status' },
  { key: 'run', label: 'Stage' },
  { key: 'owner', label: 'Owner' },
];
const SORT_OPTIONS = [
  { key: 'status', label: 'Status' },
  { key: 'title', label: 'Title' },
  { key: 'due', label: 'Due date' },
];
const FIELD_LABEL: Record<Field, string> = {
  status: 'Status',
  owner: 'Owner',
  due: 'Due date',
};

const STATUS_TAG: Record<
  Task['status'],
  { label: string; type: 'default' | 'info' | 'danger' | 'success' }
> = {
  todo: { label: 'To do', type: 'default' },
  'in-progress': { label: 'In progress', type: 'info' },
  blocked: { label: 'Blocked', type: 'danger' },
  done: { label: 'Done', type: 'success' },
};

const ORDER: Record<Task['status'], number> = {
  blocked: 0,
  'in-progress': 1,
  todo: 2,
  done: 3,
};

export interface BoardSceneProps {
  story: StoryState;
  onStoryChange: (update: Partial<StoryState>) => void;
  catalog?: {
    runs: PackRun[];
    tasks: PackTask[];
    workstreams: PackWorkstream[];
    onlyRunId?: string;
  };
}

export default function BoardScene({
  story,
  onStoryChange,
  catalog,
}: BoardSceneProps) {
  const [groupBy, setGroupBy] = useState<GroupBy>('run');
  const [toast, setToast] = useState<string | null>(null);
  const [views, setViews] = useState<BoardViewTab[]>([
    { id: 'board', title: 'Board', type: 'board' },
  ]);
  const [viewId, setViewId] = useState('board');
  const [fullScreen, setFullScreen] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('status');
  const [statusFilter, setStatusFilter] = useState<Task['status'][]>([]);
  const [fields, setFields] = useState<Field[]>(['status', 'owner', 'due']);
  const view = views.find((item) => item.id === viewId) ?? views[0]!;

  const addView = (type: BoardViewType) => {
    const id = `${type}-${Date.now().toString(36)}`;
    const title = type === 'table' ? 'Table' : 'Board';
    setViews((prev) => [...prev, { id, title, type }]);
    setViewId(id);
  };
  const toggleIn = <T,>(list: T[], item: T) =>
    list.includes(item)
      ? list.filter((value) => value !== item)
      : [...list, item];

  const catalogRuns = catalog
    ? catalog.runs.filter(
        (run) => !catalog.onlyRunId || run.id === catalog.onlyRunId,
      )
    : null;
  const runIds = new Set((catalogRuns ?? visibleRuns(story)).map((r) => r.id));
  const allTasks = (catalog ? catalog.tasks : story.tasks).filter((t) =>
    runIds.has(t.runId),
  );
  const query = search.trim().toLowerCase();
  const tasks = allTasks.filter(
    (task) =>
      (statusFilter.length === 0 || statusFilter.includes(task.status)) &&
      (!query || task.title.toLowerCase().includes(query)),
  );

  const groups = useMemo(() => {
    const sorted = (list: Task[]) =>
      [...list].sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'due') return (a.due ?? '~').localeCompare(b.due ?? '~');
        return ORDER[a.status] - ORDER[b.status];
      });
    if (groupBy === 'status') {
      return (['todo', 'in-progress', 'blocked', 'done'] as const).map(
        (status) => {
          const inColumn = tasks.filter((t) => t.status === status);
          return {
            key: status,
            title: STATUS_TAG[status].label,
            meta: `${inColumn.length === 1 ? '1 task' : `${inColumn.length} tasks`}`,
            health:
              status === 'blocked'
                ? ('critical' as const)
                : status === 'done'
                  ? ('nominal' as const)
                  : undefined,
            tasks: sorted(inColumn),
          };
        },
      );
    }
    if (groupBy === 'run') {
      if (catalogRuns) {
        // Lanes are for runs that have open work on the board.
        return catalogRuns
          .filter((run) => tasks.some((t) => t.runId === run.id))
          .map((run) => ({
            key: run.id,
            title: run.title,
            meta: `${run.kind ?? 'Run'} · ${run.done} of ${run.total} done`,
            health: run.health,
            tasks: sorted(tasks.filter((t) => t.runId === run.id)),
          }));
      }
      return visibleRuns(story)
        .filter((run) => !run.restricted)
        .map((run) => ({
          key: run.id,
          title: run.title,
          meta: `${runProgress(story, run.id).done} of ${runProgress(story, run.id).total} done · ${run.source}`,
          health: runHealth(story, run),
          tasks: sorted(tasks.filter((t) => t.runId === run.id)),
        }));
    }
    if (groupBy === 'workstream') {
      if (catalog) {
        return catalog.workstreams
          .filter(
            (stream) =>
              !catalog.onlyRunId ||
              catalogRuns?.some((run) => run.workstream === stream.id),
          )
          .map((w) => ({
            key: w.id,
            title: w.label,
            meta: w.meta,
            health: w.health,
            tasks: sorted(
              tasks.filter((t) =>
                catalogRuns?.some(
                  (run) => run.id === t.runId && run.workstream === w.id,
                ),
              ),
            ),
          }));
      }
      return WORKSTREAMS.map((w) => ({
        key: w.id,
        title: w.label,
        meta: `Lead ${PEOPLE[w.leadId]!.name}`,
        health: undefined,
        tasks: sorted(
          tasks.filter(
            (t) =>
              RUNS.find((r) => r.id === t.runId)?.workstream === w.id &&
              !RUNS.find((r) => r.id === t.runId)?.restricted,
          ),
        ),
      }));
    }
    const owners = Array.from(new Set(tasks.map((t) => t.ownerId)));
    return owners.map((id) => ({
      key: id,
      title: PEOPLE[id]!.name,
      meta: PEOPLE[id]!.role,
      health: undefined,
      tasks: sorted(
        tasks.filter(
          (t) =>
            t.ownerId === id && !RUNS.find((r) => r.id === t.runId)?.restricted,
        ),
      ),
    }));
  }, [catalog, catalogRuns, groupBy, sortBy, story, tasks]);

  const toggle = (task: Task) => {
    if (catalog || task.status === 'blocked') return;
    const next: Task['status'] =
      task.status === 'done' ? 'in-progress' : 'done';
    const nextTasks = story.tasks.map((t) =>
      t.id === task.id ? { ...t, status: next } : t,
    );
    const before = hardeningDone(story).done;
    const after = hardeningDone({ ...story, tasks: nextTasks }).done;
    onStoryChange({ tasks: nextTasks });
    if (after > before) {
      const run = RUNS.find((r) => r.id === task.runId)!;
      setToast(
        `${run.title.replace('Hardening · ', '')} is done. Hardening is at ${after} of 5 units.`,
      );
      window.setTimeout(() => setToast(null), 7000);
    }
  };

  const filtered = allTasks.length > 0 && tasks.length === 0;

  return (
    <div className={styles['board-scene']}>
      <BoardViewTabs
        views={views}
        activeId={view.id}
        onSelect={setViewId}
        onAdd={addView}
        fullScreen={fullScreen}
        onToggleFullScreen={() => setFullScreen((on) => !on)}
      />
      <BoardToolbar
        groupBy={groupBy}
        showGroupBy
        onGroupBy={(key) => setGroupBy(key as GroupBy)}
        groupOptions={GROUP_OPTIONS}
        fields={(Object.keys(FIELD_LABEL) as Field[]).map((key) => ({
          key,
          label: FIELD_LABEL[key],
          checked: fields.includes(key),
        }))}
        onField={(key) => setFields((prev) => toggleIn(prev, key as Field))}
        statuses={(Object.keys(STATUS_TAG) as Task['status'][]).map((key) => ({
          key,
          label: STATUS_TAG[key].label,
          checked: statusFilter.includes(key),
        }))}
        onStatus={(key) =>
          setStatusFilter((prev) => toggleIn(prev, key as Task['status']))
        }
        onClearFilter={() => setStatusFilter([])}
        sort={sortBy}
        onSort={(key) => setSortBy(key as SortBy)}
        sortOptions={SORT_OPTIONS}
        search={search}
        onSearch={setSearch}
      />
      {filtered ? (
        <div className={styles['board-scene__empty']} role="status">
          <span>
            {statusFilter.length && query
              ? 'No cards match the filter and search.'
              : statusFilter.length
                ? 'No cards match this view’s filter.'
                : `No cards match “${search.trim()}”.`}
          </span>
          {statusFilter.length ? (
            <Button
              emphasis="quaternary"
              size="small"
              onClick={() => setStatusFilter([])}
            >
              Clear filter
            </Button>
          ) : null}
          {query ? (
            <Button
              emphasis="quaternary"
              size="small"
              onClick={() => setSearch('')}
            >
              Clear search
            </Button>
          ) : null}
        </div>
      ) : null}
      {view.type === 'table' ? (
        <Scrollbar className={styles['board-scene__scroll']}>
          <table className={styles['board-scene__table']}>
            <thead>
              <tr>
                <th scope="col">Task</th>
                <th scope="col">Status</th>
                <th scope="col">Run</th>
                <th scope="col">Owner</th>
                <th scope="col">Due</th>
              </tr>
            </thead>
            <tbody>
              {groups
                .flatMap((group) => group.tasks)
                .map((task) => {
                  const owner = PEOPLE[task.ownerId]!;
                  const status = STATUS_TAG[task.status];
                  const runTitle =
                    catalogRuns?.find((item) => item.id === task.runId)
                      ?.title ??
                    RUNS.find((item) => item.id === task.runId)?.title;
                  return (
                    <tr key={task.id}>
                      <td>
                        <Checkbox
                          size="small"
                          checked={task.status === 'done'}
                          disabled={task.status === 'blocked' || owner.isBot}
                          onChange={() => toggle(task)}
                        >
                          <span className={styles['board-scene__card-title']}>
                            {task.title}
                          </span>
                        </Checkbox>
                      </td>
                      <td>
                        <Tag
                          label={status.label}
                          type={status.type}
                          size="x-small"
                        />
                      </td>
                      <td>{runTitle}</td>
                      <td>
                        <span className={styles['board-scene__person']}>
                          <UserAvatar src={owner.avatar} alt="" size="20" />
                          {owner.name}
                        </span>
                      </td>
                      <td>{task.due ?? ''}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </Scrollbar>
      ) : (
        <Scrollbar className={styles['board-scene__scroll']}>
          <div className={styles['board-scene__lanes']}>
            {groups.map((g) => (
              <section
                key={g.key}
                className={styles['board-scene__lane']}
                aria-label={g.title}
              >
                <header className={styles['board-scene__lane-header']}>
                  {g.health ? <HealthDot health={g.health} /> : null}
                  <span className={styles['board-scene__lane-title']}>
                    {g.title}
                  </span>
                  <span className={styles['board-scene__lane-count']}>
                    {g.tasks.length}
                  </span>
                </header>
                <ul className={styles['board-scene__cards']}>
                  {g.tasks.map((task) => {
                    const owner = PEOPLE[task.ownerId]!;
                    const runTitle =
                      catalogRuns?.find((item) => item.id === task.runId)
                        ?.title ??
                      RUNS.find((item) => item.id === task.runId)?.title;
                    const status = STATUS_TAG[task.status];
                    return (
                      <li
                        key={task.id}
                        className={`${styles['board-scene__card']} ${
                          task.status === 'done'
                            ? styles['board-scene__card--done']
                            : ''
                        } ${task.status === 'blocked' ? styles['board-scene__card--blocked'] : ''}`}
                      >
                        <div className={styles['board-scene__card-top']}>
                          <Checkbox
                            size="small"
                            checked={task.status === 'done'}
                            disabled={task.status === 'blocked' || owner.isBot}
                            onChange={() => toggle(task)}
                          >
                            <span className={styles['board-scene__card-title']}>
                              {task.title}
                            </span>
                          </Checkbox>
                        </div>
                        {task.note ? (
                          <span className={styles['board-scene__note']}>
                            {task.note}
                          </span>
                        ) : null}
                        <div className={styles['board-scene__card-meta']}>
                          {fields.includes('status') && groupBy !== 'status' ? (
                            <Tag
                              label={status.label}
                              type={status.type}
                              size="x-small"
                            />
                          ) : null}
                          {groupBy !== 'run' ? (
                            <span className={shared['spaces__muted']}>
                              {runTitle}
                            </span>
                          ) : null}
                          {task.due && fields.includes('due') ? (
                            <span className={shared['spaces__muted']}>
                              Due {task.due}
                            </span>
                          ) : null}
                          {fields.includes('owner') ? (
                            <UserAvatar
                              className={styles['board-scene__avatar']}
                              src={owner.avatar}
                              alt={owner.name}
                              size="20"
                            />
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </Scrollbar>
      )}
      {toast ? (
        <div className={shared['spaces__toast']} role="status">
          <Toast
            type="success"
            message={toast}
            onDismiss={() => setToast(null)}
          />
        </div>
      ) : null}
    </div>
  );
}
