import { useMemo, useState } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Checkbox } from '@mattermost/compass-ui/components/checkbox';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { Tag } from '@mattermost/compass-ui/components/tag';
import CheckboxMarkedCircleOutlineIcon from '@mattermost/compass-icons/components/checkbox-marked-circle-outline';
import {
  BoardToolbar,
  BoardViewTabs,
  type BoardViewTab,
  type BoardViewType,
} from '../components/BoardToolbar';
import { MyTaskDue } from '../components/MyTasksPanel';
import type { MyTask } from '../myTasks';
import type { TaskStatus } from '../spacesData';
import boardStyles from './BoardScene.module.scss';
import styles from './AssignedScene.module.scss';

type GroupBy = 'status' | 'space';
type SortBy = 'status' | 'title';
type Field = 'space' | 'run' | 'due';

const STATUS: Record<
  TaskStatus,
  { label: string; type: 'default' | 'info' | 'danger' | 'success' }
> = {
  todo: { label: 'To do', type: 'default' },
  'in-progress': { label: 'In progress', type: 'info' },
  blocked: { label: 'Blocked', type: 'danger' },
  done: { label: 'Done', type: 'success' },
};
const STATUS_ORDER: TaskStatus[] = ['todo', 'in-progress', 'blocked', 'done'];
const GROUP_OPTIONS = [
  { key: 'status', label: 'Status' },
  { key: 'space', label: 'Space' },
];
const SORT_OPTIONS = [
  { key: 'status', label: 'Status' },
  { key: 'title', label: 'Title' },
];
const FIELD_LABEL: Record<Field, string> = {
  space: 'Space',
  run: 'Run',
  due: 'Due',
};

/**
 * Everything assigned to me, from every Space, as a board: a list view and a
 * kanban view, with the same view bar and toolbar as a Space's board.
 */
export default function AssignedScene({ tasks }: { tasks: MyTask[] }) {
  const [views, setViews] = useState<BoardViewTab[]>([
    { id: 'list', title: 'List', type: 'table' },
    { id: 'kanban', title: 'Board', type: 'board' },
  ]);
  const [viewId, setViewId] = useState('list');
  const [fullScreen, setFullScreen] = useState(false);
  const [groupBy, setGroupBy] = useState<GroupBy>('status');
  const [sortBy, setSortBy] = useState<SortBy>('status');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus[]>([]);
  const [fields, setFields] = useState<Field[]>(['space', 'run', 'due']);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const view = views.find((item) => item.id === viewId) ?? views[0]!;

  const statusOf = (task: MyTask): TaskStatus =>
    done[task.id] ? 'done' : task.status;
  const toggleIn = <T,>(list: T[], item: T) =>
    list.includes(item)
      ? list.filter((value) => value !== item)
      : [...list, item];
  const addView = (type: BoardViewType) => {
    const id = `${type}-${Date.now().toString(36)}`;
    setViews((prev) => [
      ...prev,
      { id, title: type === 'table' ? 'List' : 'Board', type },
    ]);
    setViewId(id);
  };

  const query = search.trim().toLowerCase();
  const shown = tasks.filter(
    (task) =>
      (statusFilter.length === 0 || statusFilter.includes(statusOf(task))) &&
      (!query || task.title.toLowerCase().includes(query)),
  );
  const sorted = (list: MyTask[]) =>
    [...list].sort((a, b) =>
      sortBy === 'title'
        ? a.title.localeCompare(b.title)
        : STATUS_ORDER.indexOf(statusOf(a)) - STATUS_ORDER.indexOf(statusOf(b)),
    );

  const columns = useMemo(() => {
    if (groupBy === 'space') {
      return Array.from(new Set(tasks.map((task) => task.space))).map(
        (space) => ({
          key: space,
          title: space,
          cards: sorted(shown.filter((task) => task.space === space)),
        }),
      );
    }
    return STATUS_ORDER.map((status) => ({
      key: status,
      title: STATUS[status].label,
      cards: sorted(shown.filter((task) => statusOf(task) === status)),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, shown, groupBy, sortBy, done]);

  const open = tasks.filter((task) => statusOf(task) !== 'done').length;
  const filtered = tasks.length > 0 && shown.length === 0;
  const clearFilter = () => setStatusFilter([]);

  return (
    <div className={boardStyles['board-scene']}>
      <header className={styles['assigned__header']}>
        <Icon
          className={styles['assigned__glyph']}
          glyph={<CheckboxMarkedCircleOutlineIcon />}
          size="16"
        />
        <h1 className={styles['assigned__title']}>Assigned to me</h1>
        <span className={styles['assigned__count']}>
          {open} open across every Space
        </span>
      </header>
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
        showGroupBy={view.type === 'board'}
        onGroupBy={(key) => setGroupBy(key as GroupBy)}
        groupOptions={GROUP_OPTIONS}
        fields={(Object.keys(FIELD_LABEL) as Field[]).map((key) => ({
          key,
          label: FIELD_LABEL[key],
          checked: fields.includes(key),
        }))}
        onField={(key) => setFields((prev) => toggleIn(prev, key as Field))}
        statuses={STATUS_ORDER.map((key) => ({
          key,
          label: STATUS[key].label,
          checked: statusFilter.includes(key),
        }))}
        onStatus={(key) =>
          setStatusFilter((prev) => toggleIn(prev, key as TaskStatus))
        }
        onClearFilter={clearFilter}
        sort={sortBy}
        onSort={(key) => setSortBy(key as SortBy)}
        sortOptions={SORT_OPTIONS}
        search={search}
        onSearch={setSearch}
      />
      {filtered ? (
        <div className={boardStyles['board-scene__empty']} role="status">
          <span>No tasks match the filter and search.</span>
          {statusFilter.length ? (
            <Button emphasis="quaternary" size="small" onClick={clearFilter}>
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
      <Scrollbar className={boardStyles['board-scene__scroll']}>
        {view.type === 'table' ? (
          <table className={boardStyles['board-scene__table']}>
            <thead>
              <tr>
                <th scope="col">Task</th>
                <th scope="col">Status</th>
                {fields.includes('space') ? <th scope="col">Space</th> : null}
                {fields.includes('run') ? <th scope="col">Run</th> : null}
                {fields.includes('due') ? <th scope="col">Due</th> : null}
              </tr>
            </thead>
            <tbody>
              {sorted(shown).map((task) => {
                const status = statusOf(task);
                return (
                  <tr key={task.id}>
                    <td>
                      <Checkbox
                        size="small"
                        checked={status === 'done'}
                        onChange={() =>
                          setDone((prev) => ({
                            ...prev,
                            [task.id]: !prev[task.id],
                          }))
                        }
                      >
                        <span
                          className={`${boardStyles['board-scene__card-title']} ${
                            status === 'done' ? styles['assigned__done'] : ''
                          }`}
                        >
                          {task.title}
                        </span>
                      </Checkbox>
                    </td>
                    <td>
                      <Tag
                        label={STATUS[status].label}
                        type={STATUS[status].type}
                        size="x-small"
                      />
                    </td>
                    {fields.includes('space') ? <td>{task.space}</td> : null}
                    {fields.includes('run') ? <td>{task.run}</td> : null}
                    {fields.includes('due') ? (
                      <td>
                        <MyTaskDue task={task} />
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className={boardStyles['board-scene__lanes']}>
            {columns.map((column) => (
              <section
                key={column.key}
                className={boardStyles['board-scene__lane']}
                aria-label={column.title}
              >
                <header className={boardStyles['board-scene__lane-header']}>
                  <span className={boardStyles['board-scene__lane-title']}>
                    {column.title}
                  </span>
                  <span className={boardStyles['board-scene__lane-count']}>
                    {column.cards.length}
                  </span>
                </header>
                <ul className={boardStyles['board-scene__cards']}>
                  {column.cards.map((task) => {
                    const status = statusOf(task);
                    return (
                      <li
                        key={task.id}
                        className={`${boardStyles['board-scene__card']} ${
                          status === 'done'
                            ? boardStyles['board-scene__card--done']
                            : ''
                        }`}
                      >
                        <div className={boardStyles['board-scene__card-top']}>
                          <Checkbox
                            size="small"
                            checked={status === 'done'}
                            onChange={() =>
                              setDone((prev) => ({
                                ...prev,
                                [task.id]: !prev[task.id],
                              }))
                            }
                          >
                            <span
                              className={boardStyles['board-scene__card-title']}
                            >
                              {task.title}
                            </span>
                          </Checkbox>
                        </div>
                        {fields.includes('space') || fields.includes('run') ? (
                          <span
                            className={boardStyles['board-scene__note-plain']}
                          >
                            {[
                              fields.includes('space') ? task.space : null,
                              fields.includes('run') ? task.run : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        ) : null}
                        <div className={boardStyles['board-scene__card-meta']}>
                          {groupBy !== 'status' ? (
                            <Tag
                              label={STATUS[status].label}
                              type={STATUS[status].type}
                              size="x-small"
                            />
                          ) : null}
                          {fields.includes('due') ? (
                            <MyTaskDue task={task} />
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Scrollbar>
    </div>
  );
}
