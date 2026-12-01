import { useMemo, useState } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { ProgressBar } from '@mattermost/compass-ui/components/progress-bar';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import {
  BoardToolbar,
  BoardViewTabs,
  type BoardViewTab,
  type BoardViewType,
} from '../components/BoardToolbar';
import { HealthDot } from '../components/HealthDot';
import type { PackWorkstream } from '../spacePacks';
import { HEALTH_LABEL, PEOPLE, type Health } from '../spacesData';
import styles from './BoardScene.module.scss';

type GroupBy = 'stage' | 'lead' | 'health';
type SortBy = 'health' | 'title' | 'progress';
type Field = 'health' | 'progress' | 'lead';

interface MissionCard {
  id: string;
  title: string;
  stage: string;
  detail: string;
  health: Health;
  progress: number;
  leadId: string;
}

const HEALTH_ORDER: Health[] = ['critical', 'warning', 'nominal'];
const GROUP_OPTIONS = [
  { key: 'stage', label: 'Stage' },
  { key: 'lead', label: 'Lead' },
  { key: 'health', label: 'Health' },
];
const SORT_OPTIONS = [
  { key: 'health', label: 'Health' },
  { key: 'title', label: 'Title' },
  { key: 'progress', label: 'Progress' },
];
const FIELD_LABEL: Record<Field, string> = {
  health: 'Health',
  progress: 'Progress',
  lead: 'Lead',
};

/** "On station · Divert 3 of 6" → the stage, and what is left of the line. */
function toCard(mission: PackWorkstream): MissionCard {
  const [stage = '', ...rest] = mission.meta.split(' · ');
  return {
    id: mission.id,
    title: mission.label,
    stage,
    detail: rest.join(' · '),
    health: mission.health,
    progress: mission.progress ?? 0,
    leadId: mission.leadId,
  };
}

export interface MissionBoardProps {
  missions: PackWorkstream[];
  /** The stages a mission moves through, in order. */
  stages: readonly string[];
}

/**
 * The Space's missions as a board: one card per Mission playbook run,
 * in a column for the stage it is at. Same view bar and toolbar as Boards.
 */
export default function MissionBoard({ missions, stages }: MissionBoardProps) {
  const [views, setViews] = useState<BoardViewTab[]>([
    { id: 'board', title: 'Board', type: 'board' },
  ]);
  const [viewId, setViewId] = useState('board');
  const [fullScreen, setFullScreen] = useState(false);
  const [groupBy, setGroupBy] = useState<GroupBy>('stage');
  const [sortBy, setSortBy] = useState<SortBy>('health');
  const [search, setSearch] = useState('');
  const [healthFilter, setHealthFilter] = useState<Health[]>([]);
  const [fields, setFields] = useState<Field[]>(['health', 'progress', 'lead']);
  const view = views.find((item) => item.id === viewId) ?? views[0]!;

  const addView = (type: BoardViewType) => {
    const id = `${type}-${Date.now().toString(36)}`;
    setViews((prev) => [
      ...prev,
      { id, title: type === 'table' ? 'Table' : 'Board', type },
    ]);
    setViewId(id);
  };
  const toggleIn = <T,>(list: T[], item: T) =>
    list.includes(item)
      ? list.filter((value) => value !== item)
      : [...list, item];

  const all = useMemo(() => missions.map(toCard), [missions]);
  const query = search.trim().toLowerCase();
  const shown = all.filter(
    (card) =>
      (healthFilter.length === 0 || healthFilter.includes(card.health)) &&
      (!query || card.title.toLowerCase().includes(query)),
  );
  const sorted = (list: MissionCard[]) =>
    [...list].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'progress') return b.progress - a.progress;
      return HEALTH_ORDER.indexOf(a.health) - HEALTH_ORDER.indexOf(b.health);
    });

  const columns = useMemo(() => {
    if (groupBy === 'lead') {
      const leads = Array.from(new Set(all.map((card) => card.leadId)));
      return leads.map((id) => ({
        key: id,
        title: PEOPLE[id]!.name,
        health: undefined as Health | undefined,
        cards: sorted(shown.filter((card) => card.leadId === id)),
      }));
    }
    if (groupBy === 'health') {
      return HEALTH_ORDER.map((health) => ({
        key: health,
        title: HEALTH_LABEL[health],
        health: health as Health | undefined,
        cards: sorted(shown.filter((card) => card.health === health)),
      }));
    }
    return stages.map((stage) => ({
      key: stage,
      title: stage,
      health: undefined as Health | undefined,
      cards: sorted(shown.filter((card) => card.stage === stage)),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, shown, groupBy, sortBy, stages]);

  const filtered = all.length > 0 && shown.length === 0;
  const clearFilter = () => setHealthFilter([]);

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
        statuses={HEALTH_ORDER.map((key) => ({
          key,
          label: HEALTH_LABEL[key],
          checked: healthFilter.includes(key),
        }))}
        onStatus={(key) =>
          setHealthFilter((prev) => toggleIn(prev, key as Health))
        }
        onClearFilter={clearFilter}
        sort={sortBy}
        onSort={(key) => setSortBy(key as SortBy)}
        sortOptions={SORT_OPTIONS}
        search={search}
        onSearch={setSearch}
      />
      {filtered ? (
        <div className={styles['board-scene__empty']} role="status">
          <span>No missions match the filter and search.</span>
          {healthFilter.length ? (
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
      <Scrollbar className={styles['board-scene__scroll']}>
        {view.type === 'table' ? (
          <table className={styles['board-scene__table']}>
            <thead>
              <tr>
                <th scope="col">Mission</th>
                <th scope="col">Stage</th>
                <th scope="col">Health</th>
                <th scope="col">Progress</th>
                <th scope="col">Lead</th>
              </tr>
            </thead>
            <tbody>
              {sorted(shown).map((card) => (
                <tr key={card.id}>
                  <td>{card.title}</td>
                  <td>{card.stage}</td>
                  <td>
                    <span className={styles['board-scene__person']}>
                      <HealthDot health={card.health} />
                      {HEALTH_LABEL[card.health]}
                    </span>
                  </td>
                  <td>{card.progress}%</td>
                  <td>{PEOPLE[card.leadId]!.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className={styles['board-scene__lanes']}>
            {columns.map((column) => (
              <section
                key={column.key}
                className={styles['board-scene__lane']}
                aria-label={column.title}
              >
                <header className={styles['board-scene__lane-header']}>
                  {column.health ? <HealthDot health={column.health} /> : null}
                  <span className={styles['board-scene__lane-title']}>
                    {column.title}
                  </span>
                  <span className={styles['board-scene__lane-count']}>
                    {column.cards.length}
                  </span>
                </header>
                <ul className={styles['board-scene__cards']}>
                  {column.cards.map((card) => {
                    const lead = PEOPLE[card.leadId]!;
                    return (
                      <li key={card.id} className={styles['board-scene__card']}>
                        <div className={styles['board-scene__card-top']}>
                          {fields.includes('health') ? (
                            <span className={styles['board-scene__dot']}>
                              <HealthDot health={card.health} />
                            </span>
                          ) : null}
                          <span className={styles['board-scene__card-title']}>
                            {card.title}
                          </span>
                        </div>
                        {card.detail ? (
                          <span className={styles['board-scene__note-plain']}>
                            {card.detail}
                          </span>
                        ) : null}
                        {fields.includes('progress') ? (
                          <ProgressBar
                            value={card.progress}
                            size="small"
                            aria-label={`${card.title} progress`}
                          />
                        ) : null}
                        {fields.includes('lead') ? (
                          <div className={styles['board-scene__card-meta']}>
                            <UserAvatar
                              className={styles['board-scene__avatar']}
                              src={lead.avatar}
                              alt={lead.name}
                              size="20"
                            />
                          </div>
                        ) : null}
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
