import { useMemo, useState, type ReactNode } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { CardButton } from '@mattermost/compass-ui/components/card-button';
import { EmptyState } from '@mattermost/compass-ui/components/empty-state';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { Tag } from '@mattermost/compass-ui/components/tag';
import { TextInput } from '@mattermost/compass-ui/components/text-input';
import ChartLineIcon from '@mattermost/compass-icons/components/chart-line';
import CheckIcon from '@mattermost/compass-icons/components/check';
import CloseIcon from '@mattermost/compass-icons/components/close';
import FileTextOutlineIcon from '@mattermost/compass-icons/components/file-text-outline';
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import LinkVariantIcon from '@mattermost/compass-icons/components/link-variant';
import LockOutlineIcon from '@mattermost/compass-icons/components/lock-outline';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import PencilOutlineIcon from '@mattermost/compass-icons/components/pencil-outline';
import PlayOutlineIcon from '@mattermost/compass-icons/components/play-outline';
import RefreshIcon from '@mattermost/compass-icons/components/refresh';
import TextBoxOutlineIcon from '@mattermost/compass-icons/components/text-box-outline';
import { MeasureRow } from '../components/ConceptPanels';
import { AddMetric } from '../components/AddMetric';
import { CompactHeader } from '../components/CompactHeader';
import { useScrolledPast } from '../components/useScrolledPast';
import { InlinePick } from '../components/InlinePick';
import { startingReadout } from '../metricReadout';
import { PhaseEditor } from '../components/PhaseEditor';
import { Dashboard, EditDashboardButton } from '../components/Dashboard';
import {
  placeAt,
  withoutId,
  type AddOption,
  type DashboardItem,
  type Spot,
} from '../components/dashboardLayout';
import { textWidget } from '../components/textWidget';
import type { SpaceMeasure } from '../spaceConcepts';
import { PEOPLE } from '../spacesData';
import {
  ADDABLE_COMPONENTS,
  ALL_PLAYBOOKS,
  COMPONENT_KINDS,
  DEFAULT_PHASES,
  STATUS_KINDS,
  orgMeasure,
  type ComponentKind,
  type CreatedSpace,
  type OrgMeasure,
  type SpaceComponent,
  type StatusKind,
} from '../spaceTemplates';
import dash from '../components/Dashboard.module.scss';
import headerStyles from '../components/SpaceHeader.module.scss';
import styles from '../Spaces.module.scss';

export interface CreatedSpaceSceneProps {
  space: CreatedSpace;
  /** Metrics defined with New metric in any Space. */
  addedMetrics?: OrgMeasure[];
  /** Channels in the team that can be linked into this Space. */
  linkableChannels?: { name: string; private?: boolean }[];
  /** Runs already in progress that can be linked into this Space. */
  linkableRuns?: { id: string; name: string; playbook: string; kind: string }[];
  onChange: (space: CreatedSpace) => void;
  onOpenRun: (runId: string) => void;
  onOpenChannel: (name: string) => void;
  /** Extra actions in the header, before Edit dashboard (e.g. Ask). */
  headerActions?: ReactNode;
}

const COMPONENT_GLYPH: Record<ComponentKind, ReactNode> = {
  text: <TextBoxOutlineIcon />,
  pages: <FileTextOutlineIcon />,
  runs: <PlayOutlineIcon />,
  channels: <GlobeIcon />,
  measures: <ChartLineIcon />,
  records: <FileTextOutlineIcon />,
};

const STATUS_GLYPH: Record<StatusKind, ReactNode> = {
  health: <ChartLineIcon />,
  freshness: <RefreshIcon />,
  none: <LayersOutlineIcon />,
};

/** The playbook decides what its runs are called: Mission, Incident, Triage… */
function runName(playbook: string) {
  return ALL_PLAYBOOKS.find((p) => p.name === playbook)?.runName ?? 'Run';
}

/** What each measure reads the moment the Space opens: nothing has happened yet. */
function startingMeasures(
  space: CreatedSpace,
  added: readonly OrgMeasure[],
): SpaceMeasure[] {
  const tasks = space.runs.reduce((sum, run) => sum + run.tasks.length, 0);
  return space.measures.flatMap((id) => {
    const org = orgMeasure(id, added);
    return org ? [startingReadout(org, tasks)] : [];
  });
}

/**
 * A Space made from a template, shown as a dashboard its members arrange.
 * Sections hold one to three columns; widgets go in any column, in any
 * order. A Space can hold only documents, runs and channels, or nothing
 * yet, and it can gain or drop a status at any time.
 */
export default function CreatedSpaceScene({
  space,
  addedMetrics = [],
  linkableChannels = [],
  linkableRuns = [],
  onChange,
  onOpenRun,
  onOpenChannel,
  headerActions,
}: CreatedSpaceSceneProps) {
  const lead = PEOPLE[space.leadId];
  const [headerRef, scrolled] = useScrolledPast<HTMLElement>();
  // Which ⋯ menu action is open: link a channel, link or start a run, add a page.
  const [linking, setLinking] = useState<
    'channel' | 'link-run' | 'start-run' | 'pages' | null
  >(null);
  const measures = useMemo(
    () => startingMeasures(space, addedMetrics),
    [space, addedMetrics],
  );
  const empty = space.components.length === 0;
  const [arranging, setArranging] = useState(empty);
  const [pickingStatus, setPickingStatus] = useState(false);
  const [editingPhases, setEditingPhases] = useState(false);
  const current = space.currentPhase ?? 0;
  const [editingText, setEditingText] = useState<string | null>(null);
  const runCount = space.runs.length;
  const rollup =
    runCount === 0
      ? 'Nothing to roll up yet'
      : `Rolls up from ${runCount} ${runCount === 1 ? 'run' : 'runs'}`;

  const has = (kind: ComponentKind) =>
    space.components.some((item) => item.kind === kind);

  const addComponent = (kind: ComponentKind, spot: Spot) => {
    const id = COMPONENT_KINDS[kind].repeatable
      ? `${kind}-${Date.now().toString(36)}`
      : kind;
    const item: SpaceComponent =
      kind === 'text' ? { id, kind, title: 'Notes', body: '' } : { id, kind };
    onChange({
      ...space,
      components: [...space.components, item],
      sections: placeAt(space.sections, id, spot),
    });
    if (kind === 'text') setEditingText(id);
  };

  const removeComponent = (id: string) =>
    onChange({
      ...space,
      components: space.components.filter((item) => item.id !== id),
      sections: withoutId(space.sections, id),
    });

  const updateComponent = (next: SpaceComponent) =>
    onChange({
      ...space,
      components: space.components.map((item) =>
        item.id === next.id ? next : item,
      ),
    });

  const setStatus = (status: StatusKind) => {
    onChange({ ...space, status });
    setPickingStatus(false);
  };

  const startPhases = () => {
    if (!space.phases) {
      onChange({ ...space, phases: DEFAULT_PHASES, currentPhase: 0 });
    }
    setEditingPhases(true);
  };

  const addOptions: AddOption[] = [
    ...ADDABLE_COMPONENTS.map((kind) => {
      const taken = !COMPONENT_KINDS[kind].repeatable && has(kind);
      return {
        key: kind,
        label: COMPONENT_KINDS[kind].label,
        detail: taken
          ? 'Already on the dashboard'
          : COMPONENT_KINDS[kind].detail,
        glyph: COMPONENT_GLYPH[kind],
        disabled: taken,
        onAdd: (spot: Spot) => addComponent(kind, spot),
      };
    }),
  ];

  const widget = (item: SpaceComponent): DashboardItem | null => {
    switch (item.kind) {
      case 'text':
        return textWidget(item, {
          editing: editingText === item.id,
          onEdit: () => setEditingText(item.id),
          onCancel: () => setEditingText(null),
          onSave: (next) => {
            updateComponent(next);
            setEditingText(null);
          },
        });
      case 'pages':
        return {
          id: item.id,
          title: 'Pages',
          aside: `${space.pages.length}`,
          body: (
            <>
              {space.pages.length ? (
                <ul className={styles['spaces__list']}>
                  {space.pages.map((page) => (
                    <li key={page.id} className={styles['spaces__row']}>
                      <span className={styles['spaces__row-lead']} aria-hidden>
                        <Icon glyph={<FileTextOutlineIcon />} size="16" />
                      </span>
                      <span className={styles['spaces__row-main']}>
                        <span className={styles['spaces__row-title']}>
                          {page.title}
                        </span>
                        <span className={styles['spaces__row-meta']}>
                          Edited {page.updated.toLowerCase()}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {linking === 'pages' ? (
                <InlineAdd
                  placeholder="Page title"
                  action="Add page"
                  onCancel={() => setLinking(null)}
                  onAdd={(pageTitle) => {
                    setLinking(null);
                    onChange({
                      ...space,
                      pages: [
                        ...space.pages,
                        {
                          id: `${space.id}-page-${Date.now().toString(36)}`,
                          title: pageTitle,
                          updated: 'Just now',
                        },
                      ],
                    });
                  }}
                />
              ) : null}
            </>
          ),
          actions: [
            {
              label: 'Add a page',
              glyph: <FileTextOutlineIcon />,
              onSelect: () => setLinking('pages'),
            },
          ],
        };
      case 'runs':
        return {
          id: item.id,
          title: 'Runs',
          aside:
            space.status === 'none'
              ? 'Each run reports its own status'
              : `${runCount} attached`,
          body: (
            <>
              {runCount ? (
                <ul className={styles['spaces__list']}>
                  {space.runs.map((run) => (
                    <li key={run.id}>
                      <button
                        type="button"
                        className={`${styles['spaces__row']} ${styles['spaces__row-button']}`}
                        onClick={() => onOpenRun(run.id)}
                      >
                        <span
                          className={styles['spaces__row-lead']}
                          aria-hidden
                        >
                          <Icon glyph={<PlayOutlineIcon />} size="16" />
                        </span>
                        <span className={styles['spaces__row-main']}>
                          <span className={styles['spaces__row-title']}>
                            {run.name}
                          </span>
                          <span className={styles['spaces__row-meta']}>
                            {run.kind ?? runName(run.playbook)} ·{' '}
                            {run.tasks.length
                              ? `${run.playbook} playbook · 0 of ${run.tasks.length} tasks done`
                              : 'Already in progress. Linked, not moved.'}
                          </span>
                        </span>
                        <span className={styles['spaces__row-end']}>
                          <Tag label="In progress" type="info" size="x-small" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <InlinePick
                action="Link a run"
                hint="Runs already in progress. Linking adds them here; they stay where they are."
                open={linking === 'link-run'}
                onClose={() => setLinking(null)}
                options={linkableRuns
                  .filter((run) => !space.runs.some((r) => r.id === run.id))
                  .map((run) => ({
                    value: run.id,
                    label: run.name,
                    secondaryLabel: `${run.kind} · ${run.playbook} playbook`,
                    icon: <Icon glyph={<PlayOutlineIcon />} />,
                  }))}
                onPick={(runId) => {
                  const run = linkableRuns.find((r) => r.id === runId);
                  if (!run) return;
                  onChange({
                    ...space,
                    runs: [
                      ...space.runs,
                      {
                        id: run.id,
                        name: run.name,
                        playbook: run.playbook,
                        kind: run.kind,
                        tasks: [],
                      },
                    ],
                  });
                }}
              />
              <InlinePick
                action="Start a run"
                open={linking === 'start-run'}
                onClose={() => setLinking(null)}
                hint="Pick a playbook. The run starts in this Space."
                options={ALL_PLAYBOOKS.map((playbook) => ({
                  value: playbook.id,
                  label: playbook.name,
                  secondaryLabel: `Runs are called ${playbook.runName.toLowerCase()}s · ${playbook.tasks.length} tasks`,
                  icon: <Icon glyph={<PlayOutlineIcon />} />,
                }))}
                onPick={(playbookId) => {
                  const playbook = ALL_PLAYBOOKS.find(
                    (p) => p.id === playbookId,
                  );
                  if (!playbook) return;
                  onChange({
                    ...space,
                    runs: [
                      ...space.runs,
                      {
                        id: `${space.id}-${playbook.id}-${Date.now().toString(36)}`,
                        name: playbook.name,
                        playbook: playbook.name,
                        tasks: playbook.tasks,
                      },
                    ],
                  });
                }}
              />
            </>
          ),
          actions: [
            {
              label: 'Link a run',
              glyph: <LinkVariantIcon />,
              onSelect: () => setLinking('link-run'),
            },
            {
              label: 'Start a run',
              glyph: <PlayOutlineIcon />,
              onSelect: () => setLinking('start-run'),
            },
          ],
        };
      case 'channels':
        return {
          id: item.id,
          title: 'Channels',
          aside: `${space.channels.length}`,
          body: (
            <>
              {space.channels.length ? (
                <ul className={styles['spaces__list']}>
                  {space.channels.map((channel) => (
                    <li key={channel}>
                      <button
                        type="button"
                        className={`${styles['spaces__row']} ${styles['spaces__row-button']}`}
                        onClick={() => onOpenChannel(channel)}
                      >
                        <span
                          className={styles['spaces__row-lead']}
                          aria-hidden
                        >
                          <Icon glyph={<GlobeIcon />} size="16" />
                        </span>
                        <span className={styles['spaces__row-main']}>
                          <span className={styles['spaces__row-title']}>
                            ~{channel}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <InlinePick
                action="Link a channel"
                hint="Channels stay where they are. Linking adds them to this Space."
                open={linking === 'channel'}
                onClose={() => setLinking(null)}
                options={linkableChannels
                  .filter((channel) => !space.channels.includes(channel.name))
                  .map((channel) => ({
                    value: channel.name,
                    label: channel.name,
                    icon: (
                      <Icon
                        glyph={
                          channel.private ? <LockOutlineIcon /> : <GlobeIcon />
                        }
                      />
                    ),
                  }))}
                onPick={(name) =>
                  onChange({ ...space, channels: [...space.channels, name] })
                }
              />
            </>
          ),
          actions: [
            {
              label: 'Link a channel',
              glyph: <LinkVariantIcon />,
              onSelect: () => setLinking('channel'),
            },
          ],
        };
      case 'measures':
        return {
          id: item.id,
          title: 'Metrics',
          body: (
            <>
              {measures.length ? (
                <ul className={styles['spaces__list']}>
                  {measures.map((measure) => (
                    <MeasureRow key={measure.id} measure={measure} />
                  ))}
                </ul>
              ) : null}
              <AddMetric
                taken={space.measures}
                added={addedMetrics}
                onAdd={(measureId) =>
                  onChange({
                    ...space,
                    measures: [...space.measures, measureId],
                  })
                }
                onCreate={(metric) =>
                  onChange({
                    ...space,
                    measures: [...space.measures, metric.id],
                    newMeasures: [...(space.newMeasures ?? []), metric],
                  })
                }
              />
            </>
          ),
        };
      case 'records':
        return space.seed
          ? {
              id: item.id,
              title: 'Records',
              body: (
                <ul className={styles['spaces__list']}>
                  <li className={styles['spaces__row']}>
                    <span className={styles['spaces__row-lead']} aria-hidden>
                      <Icon glyph={<FileTextOutlineIcon />} size="16" />
                    </span>
                    <span className={styles['spaces__row-main']}>
                      <span className={styles['spaces__row-title']}>
                        {space.seed}
                      </span>
                      <span className={styles['spaces__row-meta']}>
                        Seed record. The {space.word.toLowerCase()} was built
                        from it.
                      </span>
                    </span>
                  </li>
                </ul>
              ),
            }
          : null;
    }
  };

  const items: Record<string, DashboardItem> = {};
  for (const component of space.components) {
    const built = widget(component);
    if (built) items[component.id] = built;
  }

  return (
    <CompactHeader
      visible={scrolled}
      title={space.name}
      status={
        space.status === 'health'
          ? { label: 'On track', type: 'success' }
          : space.status === 'freshness'
            ? { label: 'Current', type: 'success' }
            : undefined
      }
      phase={space.phases?.[current]}
      lead={lead?.name}
      aside={
        <>
          {headerActions}
          <EditDashboardButton
            arranging={arranging}
            onToggle={() => setArranging((on) => !on)}
          />
        </>
      }
    >
      <Scrollbar className={styles['spaces__scroll']}>
        <header ref={headerRef} className={headerStyles['space-header']}>
          <div className={headerStyles['space-header__eyebrow']}>
            <Icon glyph={<LayersOutlineIcon />} size="16" />
            <span>
              Space · {space.word} · from the {space.templateName} template
            </span>
          </div>
          <div className={headerStyles['space-header__title-row']}>
            <h1 className={headerStyles['space-header__title']}>
              {space.name}
            </h1>
            {space.status === 'health' ? (
              <>
                <Tag label="On track" type="success" size="small" />
                <span className={headerStyles['space-header__because']}>
                  {rollup}
                </span>
              </>
            ) : null}
            {space.status === 'freshness' ? (
              <>
                <Tag label="Current" type="success" size="small" />
                <span className={headerStyles['space-header__because']}>
                  Next review in 90 days
                </span>
              </>
            ) : null}
            <div className={headerStyles['space-header__aside']}>
              {headerActions}
              <EditDashboardButton
                arranging={arranging}
                onToggle={() => setArranging((on) => !on)}
              />
            </div>
          </div>
          {space.phases?.length ? (
            <div className={headerStyles['space-header__phase-row']}>
              <ol
                className={headerStyles['space-header__lifecycle']}
                aria-label="Phases"
              >
                {space.phases.map((phase, i) => {
                  const state =
                    i < current
                      ? 'past'
                      : i === current
                        ? 'current'
                        : 'upcoming';
                  return (
                    <li
                      key={`${phase}-${i}`}
                      className={`${headerStyles['space-header__step']} ${
                        headerStyles[`space-header__step--${state}`] ?? ''
                      }`}
                      aria-current={i === current ? 'step' : undefined}
                    >
                      <button
                        type="button"
                        className={dash['dashboard__phase-button']}
                        aria-label={`Set phase to ${phase}`}
                        onClick={() => onChange({ ...space, currentPhase: i })}
                      >
                        <span
                          className={headerStyles['space-header__marker']}
                          aria-hidden
                        >
                          {state === 'past' ? (
                            <Icon glyph={<CheckIcon />} size="12" />
                          ) : (
                            i + 1
                          )}
                        </span>
                        <span
                          className={headerStyles['space-header__step-text']}
                        >
                          <span
                            className={headerStyles['space-header__step-label']}
                          >
                            {phase}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <Button
                emphasis="tertiary"
                size="small"
                leadingIcon={<Icon glyph={<PencilOutlineIcon />} />}
                aria-expanded={editingPhases}
                aria-controls="space-phase-editor"
                onClick={() => setEditingPhases((open) => !open)}
              >
                Edit phases
              </Button>
            </div>
          ) : null}
          <div className={headerStyles['space-header__meta']}>
            {lead ? (
              <span className={headerStyles['space-header__fact']}>
                Lead <strong>{lead.name}</strong>
              </span>
            ) : null}
            <span className={headerStyles['space-header__fact']}>
              Status <strong>{STATUS_KINDS[space.status].label}</strong>{' '}
              <Button
                emphasis="link"
                size="x-small"
                aria-expanded={pickingStatus}
                aria-controls="space-status-picker"
                onClick={() => setPickingStatus((open) => !open)}
              >
                {space.status === 'none' ? 'Add a status' : 'Change'}
              </Button>
            </span>
            {space.phases?.length ? null : (
              <span className={headerStyles['space-header__fact']}>
                Phases <strong>None</strong>{' '}
                <Button emphasis="link" size="x-small" onClick={startPhases}>
                  Add phases
                </Button>
              </span>
            )}
            <span className={headerStyles['space-header__fact']}>
              End date{' '}
              <strong>
                {space.tenure === 'standing' ? 'None' : 'Set when it closes'}
              </strong>
            </span>
          </div>
        </header>

        <div className={styles['spaces__body']}>
          {editingPhases && space.phases ? (
            <section
              id="space-phase-editor"
              className={`${dash['dashboard__tray']} ${dash['dashboard__status-tray']}`}
              aria-labelledby="phase-editor-title"
            >
              <div className={dash['dashboard__tray-header']}>
                <h2
                  id="phase-editor-title"
                  className={dash['dashboard__tray-title']}
                >
                  Phases
                </h2>
                <IconButton
                  size="x-small"
                  icon={<CloseIcon />}
                  aria-label="Close"
                  onClick={() => setEditingPhases(false)}
                />
              </div>
              <PhaseEditor
                phases={space.phases}
                onChange={(phases) => onChange({ ...space, phases })}
                current={current}
                onCurrentChange={(index) =>
                  onChange({ ...space, currentPhase: index })
                }
              />
              <div className={dash['dashboard__actions']}>
                <Button
                  emphasis="tertiary"
                  size="small"
                  onClick={() => {
                    onChange({
                      ...space,
                      phases: undefined,
                      currentPhase: undefined,
                    });
                    setEditingPhases(false);
                  }}
                >
                  Remove phases
                </Button>
                <Button
                  emphasis="secondary"
                  size="small"
                  onClick={() => setEditingPhases(false)}
                >
                  Done
                </Button>
              </div>
            </section>
          ) : null}

          {pickingStatus ? (
            <section
              id="space-status-picker"
              className={`${dash['dashboard__tray']} ${dash['dashboard__status-tray']}`}
              aria-labelledby="status-picker-title"
            >
              <div className={dash['dashboard__tray-header']}>
                <h2
                  id="status-picker-title"
                  className={dash['dashboard__tray-title']}
                >
                  Status for this {space.word.toLowerCase()}
                </h2>
                <IconButton
                  size="x-small"
                  icon={<CloseIcon />}
                  aria-label="Close"
                  onClick={() => setPickingStatus(false)}
                />
              </div>
              <div
                className={dash['dashboard__statuses']}
                role="radiogroup"
                aria-label="Status"
              >
                {(Object.keys(STATUS_KINDS) as StatusKind[]).map((kind) => (
                  <CardButton
                    key={kind}
                    role="radio"
                    aria-checked={space.status === kind}
                    selected={space.status === kind}
                    icon={<Icon glyph={STATUS_GLYPH[kind]} />}
                    title={STATUS_KINDS[kind].label}
                    description={STATUS_KINDS[kind].detail}
                    onClick={() => setStatus(kind)}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {empty && !arranging ? (
            <EmptyState
              title={`This ${space.word.toLowerCase()} is empty`}
              description="Add text, pages, runs, channels or metrics, in any mix and any layout. Some Spaces hold only documents."
              action={{
                children: 'Add a widget',
                onClick: () => setArranging(true),
              }}
            />
          ) : (
            <Dashboard
              items={items}
              sections={space.sections}
              onSectionsChange={(sections) => onChange({ ...space, sections })}
              arranging={arranging}
              addOptions={addOptions}
              onRemove={removeComponent}
              startAdding={empty}
            />
          )}
        </div>
      </Scrollbar>
    </CompactHeader>
  );
}

/** A text field and a button under a list: add a page, create a channel. */
function InlineAdd({
  placeholder,
  action,
  onAdd,
  onCancel,
}: {
  placeholder: string;
  action: string;
  onAdd: (value: string) => void;
  onCancel?: () => void;
}) {
  const [value, setValue] = useState('');
  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setValue('');
  };
  return (
    <form
      className={dash['dashboard__add']}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <TextInput
        className={dash['dashboard__add-field']}
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <Button type="submit" emphasis="tertiary" size="medium">
        {action}
      </Button>
      {onCancel ? (
        <Button emphasis="link" size="medium" onClick={onCancel}>
          Cancel
        </Button>
      ) : null}
    </form>
  );
}
