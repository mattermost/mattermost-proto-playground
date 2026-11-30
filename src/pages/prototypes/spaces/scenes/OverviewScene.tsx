import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { ProgressBar } from '@mattermost/compass-ui/components/progress-bar';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { Tag } from '@mattermost/compass-ui/components/tag';
import { Toast } from '@mattermost/compass-ui/components/toast';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import FileTextOutlineIcon from '@mattermost/compass-icons/components/file-text-outline';
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import LinkVariantIcon from '@mattermost/compass-icons/components/link-variant';
import LockOutlineIcon from '@mattermost/compass-icons/components/lock-outline';
import PlayOutlineIcon from '@mattermost/compass-icons/components/play-outline';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import AlertOutlineIcon from '@mattermost/compass-icons/components/alert-outline';
import ChartLineIcon from '@mattermost/compass-icons/components/chart-line';
import CheckboxMarkedCircleOutlineIcon from '@mattermost/compass-icons/components/checkbox-marked-circle-outline';
import RobotHappyIcon from '@mattermost/compass-icons/components/robot-happy';
import TextBoxOutlineIcon from '@mattermost/compass-icons/components/text-box-outline';
import { AgentAvatar } from '../components/AgentAvatar';
import { AgentStrip } from '../components/AgentStrip';
import { AttentionList } from '../components/AttentionList';
import { MeasureRow, OwnedTasksList } from '../components/ConceptPanels';
import { Dashboard } from '../components/Dashboard';
import {
  placeAt,
  withoutId,
  type AddOption,
  type DashboardItem,
  type OverviewBoard,
  type Spot,
} from '../components/dashboardLayout';
import { textWidget } from '../components/textWidget';
import { AddMetric } from '../components/AddMetric';
import {
  CompactHeader,
  type CompactHeaderProps,
} from '../components/CompactHeader';
import { useScrolledPast } from '../components/useScrolledPast';
import { startingReadout } from '../metricReadout';
import { orgMeasure, type OrgMeasure } from '../spaceTemplates';
import {
  STATE_LABEL,
  STATE_TAG,
  waitingOnYou,
  type SpaceAgents,
} from '../spaceAgents';
import {
  HEALTH_LABEL,
  HEALTH_TAG,
  INC_1294_CHANNEL,
  PEOPLE,
  SPACE_CHANNELS,
  SPACE_LIBRARY,
  SPACE_PAGES,
  type Health,
} from '../spacesData';
import type { SpaceConcept } from '../spaceConcepts';
import type { SpacePack } from '../spacePacks';
import {
  needsAttention,
  runHealth,
  runProgress,
  visibleRuns,
  type AttentionItem,
  type StoryState,
} from '../spacesStory';
import styles from '../Spaces.module.scss';

/** Work that waits on a person comes first. */
const STATE_ORDER = {
  'needs-input': 0,
  ready: 1,
  working: 2,
  done: 3,
} as const;

const ORIGIN_LABEL = {
  template: 'From template',
  linked: 'Linked',
  auto: 'Joined automatically',
};

export interface OverviewSceneProps {
  story: StoryState;
  onStoryChange: (update: Partial<StoryState>) => void;
  onOpenDecision: () => void;
  onOpenBoard: () => void;
  pack?: SpacePack;
  concept?: SpaceConcept;
  showRestricted?: boolean;
  /** Where each widget sits, and any text widgets people added. */
  board: OverviewBoard;
  onBoardChange: (board: OverviewBoard) => void;
  /** Metrics defined with New metric in any Space. */
  addedMetrics?: OrgMeasure[];
  /** The Space header. It scrolls with the dashboard instead of staying fixed. */
  header?: ReactNode;
  /** The one-line header that slides in once the full one scrolls away. */
  compact?: Omit<CompactHeaderProps, 'visible' | 'children'>;
  /** Edit mode, switched from the Space header. */
  arranging: boolean;
  /** Agents working in the Space. */
  agents?: SpaceAgents;
  /** Opens the Agents page, on one item when given. */
  onOpenAgents?: (focus?: string | null) => void;
  onAddAgent?: () => void;
}

interface RunRowData {
  id: string;
  title: string;
  source: string;
  phase: string;
  ownerId: string;
  restricted?: boolean;
  done: number;
  total: number;
  health: Health;
  /** What the playbook calls its runs: Mission, Run, Cell… */
  kind: string;
  progress?: number;
}

/** "Missions" when every run shares a name, "Runs" when they're mixed. */
function runsTitle(rows: RunRowData[]) {
  const kinds = new Set(rows.map((run) => run.kind));
  const [only] = kinds;
  return kinds.size === 1 && only ? `${only}s` : 'Runs';
}

/** A run. Its playbook sets the name, e.g. a Mission playbook's runs are missions. */
function RunRow({ run, isNew }: { run: RunRowData; isNew: boolean }) {
  const owner = PEOPLE[run.ownerId]!;
  return (
    <li
      className={`${styles['spaces__row']} ${
        isNew ? styles['spaces__row--arrived'] : ''
      }`}
    >
      <span className={styles['spaces__row-lead']} aria-hidden>
        <Icon glyph={<PlayOutlineIcon />} size="16" />
      </span>
      <div className={styles['spaces__row-main']}>
        <span className={styles['spaces__row-title']}>
          {run.title}
          {run.restricted ? (
            <>
              {' '}
              <Icon
                glyph={<LockOutlineIcon />}
                size="12"
                aria-label="Restricted"
              />
            </>
          ) : null}
        </span>
        <span className={styles['spaces__row-meta']}>
          {run.kind} · {run.phase}
          {isNew ? ' · joined automatically: alert matched campaign IOCs' : ''}
        </span>
        {run.progress != null ? (
          <ProgressBar
            value={run.progress}
            size="small"
            aria-label={`${run.title} progress`}
          />
        ) : null}
      </div>
      <div className={styles['spaces__row-end']}>
        {run.total ? (
          <span className={styles['spaces__muted']}>
            {run.done}/{run.total}
          </span>
        ) : null}
        <Tag
          label={HEALTH_LABEL[run.health]}
          type={HEALTH_TAG[run.health]}
          size="x-small"
        />
        <UserAvatar src={owner.avatar} alt={owner.name} size="24" />
      </div>
    </li>
  );
}

export default function OverviewScene({
  story,
  onStoryChange,
  onOpenDecision,
  onOpenBoard,
  pack,
  concept,
  showRestricted = false,
  board,
  onBoardChange,
  addedMetrics = [],
  header,
  compact,
  arranging,
  agents,
  onOpenAgents,
  onAddAgent,
}: OverviewSceneProps) {
  const [headerRef, scrolled] = useScrolledPast<HTMLDivElement>();
  const [arrived, setArrived] = useState(false);
  const [editingText, setEditingText] = useState<string | null>(null);
  const [toast, setToast] = useState(false);

  // Scripted live change (beat 4): a new alert matches the campaign's IOCs and
  // INC-1294 opens inside the Space a moment after the overview loads.
  useEffect(() => {
    if (pack || story.inc1294Joined) return;
    const timer = window.setTimeout(() => {
      onStoryChange({ inc1294Joined: true });
      setArrived(true);
      setToast(true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [pack, story.inc1294Joined, onStoryChange]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(false), 8000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const open = <T extends { restricted?: boolean }>(items: T[]) =>
    showRestricted ? items : items.filter((item) => !item.restricted);
  // The agent that runs the Space raises its questions here, next to blocked
  // work, so a person sees them without opening the Agents page.
  const leadAgent = agents?.agents.find((agent) => agent.lead);
  const agentAttention: AttentionItem[] =
    agents && leadAgent && pack
      ? agents.work
          .filter(
            (item) =>
              item.agentId === leadAgent.id && item.state === 'needs-input',
          )
          .map((item) => ({
            id: `agent:${item.id}`,
            kind: 'agent',
            title: item.title,
            detail: `${leadAgent.name} asks: ${item.question?.text ?? ''}`,
            ownerId: pack.leadId,
            waiting: `Asked ${item.updated}`,
          }))
      : [];
  const attention = [
    ...(pack ? open(pack.attention) : needsAttention(story)),
    ...agentAttention,
  ];
  const runs = visibleRuns(story);
  const channels = pack
    ? open(pack.channels)
    : story.inc1294Joined
      ? [...SPACE_CHANNELS, INC_1294_CHANNEL]
      : SPACE_CHANNELS;
  const packRuns = pack ? open(pack.runs) : null;
  const pages = pack ? pack.pages : SPACE_PAGES;
  const library = pack ? pack.library : SPACE_LIBRARY;

  const runRows: RunRowData[] = packRuns
    ? packRuns.map((run) => ({
        id: run.id,
        title: run.title,
        source: run.source,
        phase: run.phase,
        ownerId: run.ownerId,
        restricted: run.restricted,
        done: run.done,
        total: run.total,
        health: run.health,
        kind: run.kind ?? 'Run',
        progress: run.progress,
      }))
    : runs.map((run) => {
        const p = runProgress(story, run.id);
        return {
          id: run.id,
          title: run.title,
          source: run.source,
          phase: run.phase,
          ownerId: run.ownerId,
          restricted: run.restricted,
          done: p.done,
          total: p.total,
          health: runHealth(story, run),
          kind: 'Run',
        };
      });
  // One widget per kind of run: the Mission playbook's runs are missions,
  // the rest (divert, CSAR…) are incidents. Each title comes from the name
  // the playbook gives its runs.
  const mainRuns = pack?.groupPlaybook
    ? runRows.filter((run) => run.kind === pack.groupPlaybook)
    : runRows;
  const otherRuns = pack?.groupPlaybook
    ? runRows.filter((run) => run.kind !== pack.groupPlaybook)
    : [];
  const runList = (rows: RunRowData[]) => (
    <ul className={styles['spaces__list']} aria-live="polite">
      {rows.map((run) => (
        <RunRow
          key={run.id}
          run={run}
          isNew={run.id === 'inc-1294' && arrived}
        />
      ))}
    </ul>
  );

  // Metrics people added to this dashboard, read out as just started.
  const boardMetrics = (board.metrics ?? []).flatMap((id) => {
    const org = orgMeasure(id, [...addedMetrics, ...(board.newMetrics ?? [])]);
    return org ? [startingReadout(org)] : [];
  });

  const handleAttention = (item: AttentionItem) => {
    if (item.kind === 'agent' && item.id.startsWith('agent:'))
      onOpenAgents?.(item.id.slice('agent:'.length));
    else if (item.kind === 'decision' || item.kind === 'blocked')
      onOpenDecision();
    else if (item.kind === 'incident') onOpenBoard();
  };

  // Every panel is a widget people can move, remove or add back.
  const builtIns: (DashboardItem & { glyph: ReactNode; detail: string })[] = [
    {
      id: 'attention',
      title: 'Needs attention',
      titleExtra: (
        <Tag label={String(attention.length)} type="danger" size="x-small" />
      ),
      aside: 'Across this Space',
      glyph: <AlertOutlineIcon />,
      detail: 'Blocked work and decisions',
      body: (
        <AttentionList
          items={attention}
          onAction={handleAttention}
          actionLabel={(item) =>
            item.kind === 'decision'
              ? 'Open decision'
              : item.kind === 'incident'
                ? 'View tasks'
                : item.id.startsWith('agent:')
                  ? 'Answer'
                  : null
          }
        />
      ),
    },
    ...(concept && pack && concept.ownedTasks.length
      ? [
          {
            id: 'owned',
            title: `Owned by this ${pack.type.toLowerCase()}`,
            titleExtra: (
              <Tag label="Open question" type="info-dim" size="x-small" />
            ),
            aside: 'Not from a playbook',
            glyph: <CheckboxMarkedCircleOutlineIcon />,
            detail: 'One-off tasks the Space owns',
            body: <OwnedTasksList tasks={concept.ownedTasks} />,
          },
        ]
      : []),
    {
      id: 'missions',
      title: runsTitle(mainRuns),
      aside: (
        <Button emphasis="link" size="x-small" onClick={onOpenBoard}>
          Open board
        </Button>
      ),
      glyph: <PlayOutlineIcon />,
      detail: pack?.groupPlaybook
        ? `Runs of the ${pack.groupPlaybook} playbook`
        : 'Every run in the Space, named by its playbook',
      body: runList(mainRuns),
    },
    ...(otherRuns.length
      ? [
          {
            id: 'incidents',
            title: runsTitle(otherRuns),
            glyph: <PlayOutlineIcon />,
            detail: 'Runs from every other playbook',
            body: runList(otherRuns),
          },
        ]
      : []),
    agents
      ? {
          id: 'agent',
          title: 'Agents',
          titleExtra: waitingOnYou(agents) ? (
            <Tag
              label={`${waitingOnYou(agents)} need you`}
              type="warning"
              size="x-small"
            />
          ) : undefined,
          aside: onOpenAgents ? (
            <Button
              emphasis="link"
              size="x-small"
              onClick={() => onOpenAgents()}
            >
              Open agents
            </Button>
          ) : undefined,
          glyph: <RobotHappyIcon />,
          detail: 'What the agents in this Space are doing',
          actions: onAddAgent
            ? [
                {
                  label: 'Add an agent',
                  glyph: <PlusIcon />,
                  onSelect: onAddAgent,
                },
              ]
            : undefined,
          body: (
            <>
              <p className={styles['spaces__panel-lede']}>
                {agents.agents.length}{' '}
                {agents.agents.length === 1 ? 'agent' : 'agents'}
                {leadAgent ? (
                  <>
                    {' '}
                    · <strong>{leadAgent.name}</strong> runs the Space and hands
                    work to the others
                  </>
                ) : null}
              </p>
              <ul className={styles['spaces__list']}>
                {[...agents.work]
                  .sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state])
                  .slice(0, 4)
                  .map((item) => {
                    const agent = agents.agents.find(
                      (a) => a.id === item.agentId,
                    );
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={`${styles['spaces__row']} ${styles['spaces__row-button']}`}
                          onClick={() => onOpenAgents?.(item.id)}
                        >
                          {agent ? <AgentAvatar agent={agent} /> : null}
                          <span className={styles['spaces__row-main']}>
                            <span className={styles['spaces__row-title']}>
                              {item.title}
                            </span>
                            <span className={styles['spaces__row-meta']}>
                              {agent?.name} · {item.where.name} · {item.updated}
                            </span>
                          </span>
                          <span className={styles['spaces__row-end']}>
                            <Tag
                              label={STATE_LABEL[item.state]}
                              type={STATE_TAG[item.state]}
                              size="x-small"
                            />
                          </span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </>
          ),
        }
      : {
          id: 'agent',
          title: 'Agent work',
          glyph: <RobotHappyIcon />,
          detail: 'What the Space agent is doing',
          body: (
            <div className={styles['spaces__panel-body']}>
              <AgentStrip
                state={story.sitrep}
                title={pack?.agentTitle}
                meta={pack?.agentMeta}
                onAnswer={() => onStoryChange({ sitrep: 'ready' })}
              />
            </div>
          ),
        },
    ...(concept && concept.measures.length
      ? [
          {
            id: 'measures',
            title: 'Metrics',
            aside: 'From the metric library',
            glyph: <ChartLineIcon />,
            detail: 'Elapsed time, counts, progress, freshness',
            body: (
              <>
                <ul className={styles['spaces__list']}>
                  {[...concept.measures, ...boardMetrics].map((m) => (
                    <MeasureRow key={m.id} measure={m} />
                  ))}
                </ul>
                <AddMetric
                  taken={[
                    ...concept.measures.map((m) => m.name),
                    ...(board.metrics ?? []),
                  ]}
                  added={[...addedMetrics, ...(board.newMetrics ?? [])]}
                  onAdd={(id) =>
                    onBoardChange({
                      ...board,
                      metrics: [...(board.metrics ?? []), id],
                    })
                  }
                  onCreate={(metric) =>
                    onBoardChange({
                      ...board,
                      metrics: [...(board.metrics ?? []), metric.id],
                      newMetrics: [...(board.newMetrics ?? []), metric],
                    })
                  }
                />
              </>
            ),
          },
        ]
      : []),
    {
      id: 'channels',
      title: 'Channels',
      aside: `${channels.length}`,
      glyph: <GlobeIcon />,
      detail: 'Channels in this Space',
      body: (
        <ul className={styles['spaces__list']}>
          {channels.map((c) => (
            <li
              key={c.name}
              className={`${styles['spaces__row']} ${
                c.origin === 'auto' && arrived
                  ? styles['spaces__row--arrived']
                  : ''
              }`}
            >
              <span className={styles['spaces__row-lead']} aria-hidden>
                <Icon
                  glyph={
                    c.type === 'private' ? <LockOutlineIcon /> : <GlobeIcon />
                  }
                  size="16"
                />
              </span>
              <div className={styles['spaces__row-main']}>
                <span className={styles['spaces__row-title']}>{c.name}</span>
                <span className={styles['spaces__row-meta']}>
                  {ORIGIN_LABEL[c.origin]}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: 'pages',
      title: 'Pages',
      aside: `${pages.length + library.length}`,
      glyph: <FileTextOutlineIcon />,
      detail: 'Pages, and library documents this Space links to',
      body: (
        <ul className={styles['spaces__list']}>
          {pages.map((p) => (
            <li key={p.title} className={styles['spaces__row']}>
              <span className={styles['spaces__row-lead']} aria-hidden>
                <Icon glyph={<FileTextOutlineIcon />} size="16" />
              </span>
              <div className={styles['spaces__row-main']}>
                <span className={styles['spaces__row-title']}>{p.title}</span>
                <span className={styles['spaces__row-meta']}>
                  Updated {p.updated} by {PEOPLE[p.by]!.name}
                </span>
              </div>
            </li>
          ))}
          {library.map((f) => (
            <li key={f.title} className={styles['spaces__row']}>
              <span className={styles['spaces__row-lead']} aria-hidden>
                <Icon glyph={<LinkVariantIcon />} size="16" />
              </span>
              <div className={styles['spaces__row-main']}>
                <span className={styles['spaces__row-title']}>{f.title}</span>
                <span className={styles['spaces__row-meta']}>{f.from}</span>
              </div>
            </li>
          ))}
        </ul>
      ),
    },
  ];

  const items: Record<string, DashboardItem> = {};
  for (const item of builtIns) items[item.id] = item;
  for (const text of board.texts) {
    items[text.id] = textWidget(text, {
      editing: editingText === text.id,
      onEdit: () => setEditingText(text.id),
      onCancel: () => setEditingText(null),
      onSave: (next) => {
        onBoardChange({
          ...board,
          texts: board.texts.map((t) => (t.id === next.id ? next : t)),
        });
        setEditingText(null);
      },
    });
  }

  const placed = new Set(board.sections.flatMap((s) => s.columns.flat()));
  const addOptions: AddOption[] = [
    {
      key: 'text',
      label: 'Text',
      detail: 'An update, a brief or notes, with formatting',
      glyph: <TextBoxOutlineIcon />,
      onAdd: (spot) => {
        const id = `text-${Date.now().toString(36)}`;
        onBoardChange({
          sections: placeAt(board.sections, id, spot),
          texts: [
            ...board.texts,
            { id, kind: 'text', title: 'Update', body: '' },
          ],
        });
        setEditingText(id);
      },
    },
    ...builtIns
      .filter((item) => !placed.has(item.id))
      .map((item) => ({
        key: item.id,
        label: item.title,
        detail: item.detail,
        glyph: item.glyph,
        onAdd: (spot: Spot) =>
          onBoardChange({
            ...board,
            sections: placeAt(board.sections, item.id, spot),
          }),
      })),
  ];

  const scroll = (
    <Scrollbar className={styles['spaces__scroll']}>
      <div ref={headerRef}>{header}</div>
      <div className={styles['spaces__body']}>
        <Dashboard
          items={items}
          sections={board.sections}
          onSectionsChange={(sections) => onBoardChange({ ...board, sections })}
          arranging={arranging}
          addOptions={addOptions}
          onRemove={(id) =>
            onBoardChange({
              sections: withoutId(board.sections, id),
              texts: board.texts.filter((t) => t.id !== id),
            })
          }
        />
      </div>
    </Scrollbar>
  );

  return (
    <>
      {compact ? (
        <CompactHeader visible={scrolled} {...compact}>
          {scroll}
        </CompactHeader>
      ) : (
        scroll
      )}
      {toast ? (
        <div className={styles['spaces__toast']} role="status">
          <Toast
            type="info"
            message="INC-1294 joined this Space: its alert matched the campaign's IOCs"
            actionLabel="View tasks"
            onAction={onOpenBoard}
            onDismiss={() => setToast(false)}
          />
        </div>
      ) : null}
    </>
  );
}
