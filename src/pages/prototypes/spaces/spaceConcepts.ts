/**
 * The "what is a Space" layer for each use case: the type template, phases
 * with the lead's override, measures, and tasks the Space owns itself.
 * Illustrative fixtures for the cross-pod discussion, not product decisions.
 * Sources are summarised in docs/spaces-feedback.md.
 */
import type { UseCaseId } from './environments';
import type { Health, TaskStatus } from './spacesData';
import type { MeasureKind } from './spaceTemplates';

export interface PhaseOverride {
  phase: string;
  byId: string;
  at: string;
  reason: string;
}

export interface SpacePhases {
  /** Overrides the pack's lifecycle when the concept needs more phases. */
  lifecycle?: readonly string[];
  /** Furthest phase where work has started. */
  auto: string;
  /** Set by the lead. Wins over `auto` until it is reset. */
  override?: PhaseOverride;
  /** Closed so the Space could move on. Not counted as done. */
  skipped?: { phase: string; byId: string; reason: string }[];
}

export type MeasureResult = 'met' | 'missed' | 'running' | 'no-data';

export interface SpaceMeasure {
  id: string;
  /** Org-level name, defined once. */
  name: string;
  /** Optional industry label a team can add. Never the comparison key. */
  label?: string;
  /** Timing when omitted. */
  kind?: MeasureKind;
  /** Timing: this playbook's two points. Other kinds: what it counts. */
  binding: string;
  target: string;
  median?: string;
  p90?: string;
  /** Readout for count, progress and freshness measures. */
  value?: string;
  /** 0–100, progress measures only. */
  progress?: number;
  result: MeasureResult;
}

export interface SpaceOwnedTask {
  id: string;
  title: string;
  ownerId: string;
  status: TaskStatus;
  note: string;
}

export interface SpaceTemplate {
  /** The template the Space was opened from. */
  name: string;
  /** Nesting, top down, in this type's own words. */
  levels: string[];
  /** Overview widgets this type turns on. */
  widgets: string[];
}

export interface SpaceConcept {
  template: SpaceTemplate;
  phases: SpacePhases;
  measures: SpaceMeasure[];
  ownedTasks: SpaceOwnedTask[];
  /** Records are members too: an ATO, a custody record, an exception. */
  records: { title: string; note: string }[];
  /** Standing Spaces this one points at. Referenced, never contained. */
  references: { spaceId: string; name: string; version?: string }[];
}

export const MEASURE_RESULT_LABEL: Record<MeasureResult, string> = {
  met: 'Met',
  missed: 'Missed',
  running: 'Running',
  'no-data': 'No data yet',
};

export const MEASURE_RESULT_TAG: Record<
  MeasureResult,
  'success' | 'danger' | 'info' | 'default'
> = {
  met: 'success',
  missed: 'danger',
  running: 'info',
  'no-data': 'default',
};

export const TASK_STATUS_TAG: Record<
  TaskStatus,
  { label: string; type: 'default' | 'info' | 'danger' | 'success' }
> = {
  todo: { label: 'To do', type: 'default' },
  'in-progress': { label: 'In progress', type: 'info' },
  blocked: { label: 'Blocked', type: 'danger' },
  done: { label: 'Done', type: 'success' },
};

const CONCEPTS: Record<UseCaseId, SpaceConcept> = {
  a: {
    template: {
      name: 'Air operation',
      levels: ['Operation', 'Mission', 'Run', 'Task'],
      widgets: ['Needs attention', 'Missions', 'Metrics', 'SITREP agent'],
    },
    phases: { auto: 'En route' },
    measures: [
      {
        id: 'on-station',
        name: 'Time to on station',
        binding: 'Mission launched → On station reported',
        target: '45m',
        median: '38m',
        p90: '52m',
        result: 'met',
      },
      {
        id: 'ife',
        name: 'Time to clear an emergency',
        binding: 'IFE run started → Aircraft released',
        target: '30m',
        median: '41m',
        result: 'running',
      },
      {
        id: 'missions-complete',
        name: 'Missions complete',
        kind: 'progress',
        binding: 'Missions over out of all missions',
        target: 'all',
        value: '0 of 4 over',
        progress: 0,
        result: 'running',
      },
      {
        id: 'blocked',
        name: 'Blocked tasks',
        kind: 'count',
        binding: 'Tasks marked blocked, across every run',
        target: 'under 3',
        value: '1',
        result: 'met',
      },
      {
        id: 'status-updates',
        name: 'Status updates',
        kind: 'freshness',
        binding: 'Time since the last status update',
        target: 'every 2 hours',
        value: 'IFE update 11 min overdue',
        result: 'missed',
      },
    ],
    ownedTasks: [
      {
        id: 'fuel',
        title: 'Confirm tanker offload with Logistics',
        ownerId: 'admin',
        status: 'in-progress',
        note: 'One-off. No playbook covers it.',
      },
    ],
    records: [
      { title: 'ATO 1844', note: 'Seed record. The operation opened from it.' },
      { title: 'TPFDD card · logistics', note: 'Record on the operation' },
    ],
    references: [],
  },
  b: {
    template: {
      name: 'Coalition exercise',
      levels: ['Exercise', 'Cell', 'Run', 'Task'],
      widgets: ['Needs attention', 'Cells', 'Metrics', 'Exercise SITREP'],
    },
    phases: {
      lifecycle: ['Planning', 'Rehearsal', 'Execute', 'ENDEX', 'Closed'],
      auto: 'Execute',
      skipped: [
        {
          phase: 'Rehearsal',
          byId: 'jthomas',
          reason: 'The partner cell joined late. STARTEX held.',
        },
      ],
    },
    measures: [
      {
        id: 'inject',
        name: 'Time to respond to an inject',
        binding: 'Inject posted → First action logged',
        target: '15m',
        median: '12m',
        p90: '19m',
        result: 'met',
      },
    ],
    ownedTasks: [
      {
        id: 'release',
        title: 'Collect releasability sign-off from the partner',
        ownerId: 'jthomas',
        status: 'todo',
        note: 'One-off. Owned by the exercise.',
      },
    ],
    records: [{ title: 'EXORD v2', note: 'Seed record' }],
    references: [],
  },
  c: {
    template: {
      name: 'Ransomware case',
      levels: ['Case', 'Workstream', 'Run', 'Task'],
      widgets: ['Needs attention', 'Workstreams', 'Metrics', 'Case summary'],
    },
    phases: {
      auto: 'Eradication',
      override: {
        phase: 'Containment',
        byId: 'mcruz',
        at: '2h ago',
        reason:
          'Imaging started early, but we are not contained until Plant 7 is isolated.',
      },
    },
    measures: [
      {
        id: 'first-response',
        name: 'Time to first response',
        label: 'MTTA',
        binding: 'Run started → Alert acknowledged',
        target: '30m',
        median: '18m',
        p90: '26m',
        result: 'met',
      },
      {
        id: 'contain',
        name: 'Time to contain',
        label: 'MTTC',
        binding: 'Run started → Host isolated',
        target: '8h',
        median: '14h',
        result: 'running',
      },
      {
        id: 'blocked',
        name: 'Blocked tasks',
        kind: 'count',
        binding: 'Tasks marked blocked, across every run',
        target: 'under 3',
        value: '4',
        result: 'missed',
      },
      {
        id: 'tasks-done',
        name: 'Tasks done',
        kind: 'progress',
        binding: 'Done out of all tasks. Skipped tasks are left out.',
        target: 'all',
        value: '23 of 41',
        progress: 56,
        result: 'running',
      },
    ],
    ownedTasks: [
      {
        id: 'regulator',
        title: 'Notify the regulator within 72 hours',
        ownerId: 'jthomas',
        status: 'todo',
        note: 'Owned by the case, not by a playbook run.',
      },
    ],
    records: [
      {
        title: 'Chain-of-custody record',
        note: 'Sealed. Every action adds a hash to the chain.',
      },
    ],
    references: [],
  },
  d: {
    template: {
      name: 'Failover event',
      levels: ['Event', 'Workstream', 'Run', 'Task'],
      widgets: ['Needs attention', 'Workstreams', 'Metrics', 'Next procedure'],
    },
    phases: { auto: 'Failed over' },
    measures: [
      {
        id: 'failover',
        name: 'Time to fail over',
        binding: 'Event declared → Traffic on West-2',
        target: '2h',
        median: '1h 40m',
        result: 'met',
      },
      {
        id: 'restore',
        name: 'Time to restore a service',
        binding: 'Event declared → Identity back',
        target: '4h',
        median: '5h 10m',
        result: 'running',
      },
    ],
    ownedTasks: [
      {
        id: 'status-page',
        title: 'Post the status page update',
        ownerId: 'mcruz',
        status: 'in-progress',
        note: 'One-off. Owned by the event.',
      },
    ],
    records: [],
    references: [
      { spaceId: 'dr-library', name: 'DR Library', version: 'v2024.3' },
    ],
  },
  e: {
    template: {
      name: 'Security sprint',
      levels: ['Project', 'Workstream', 'Run', 'Task'],
      widgets: ['Needs attention', 'Workstreams', 'Metrics', 'Sprint agent'],
    },
    phases: { auto: 'In progress' },
    measures: [
      {
        id: 'triage',
        name: 'Time to triage a critical finding',
        binding: 'Finding opened → Severity set',
        target: '2d',
        median: '1.5d',
        result: 'met',
      },
      {
        id: 'patch',
        name: 'Time to patch',
        binding: 'Severity set → Fix released',
        target: '7d',
        median: '9d',
        result: 'missed',
      },
    ],
    ownedTasks: [
      {
        id: 'lodash',
        title: 'Exception for lodash',
        ownerId: 'ataylor',
        status: 'in-progress',
        note: 'Owned by the project. Points at the handbook.',
      },
    ],
    records: [],
    references: [{ spaceId: 'handbook', name: 'Security Handbook' }],
  },
};

export function spaceConcept(id: UseCaseId): SpaceConcept {
  return CONCEPTS[id];
}

export const HEALTH_RANK: Record<Health, number> = {
  nominal: 0,
  warning: 1,
  critical: 2,
};

/**
 * Status combines one way at every level: a blocked task puts its run at
 * risk, a group takes its worst run, and the Space takes its worst group.
 * Only what the viewer can see is counted.
 */
export function rollupHealth(groups: { label: string; health: Health }[]): {
  health: Health;
  because: string[];
} {
  let health: Health = 'nominal';
  for (const group of groups) {
    if (HEALTH_RANK[group.health] > HEALTH_RANK[health]) health = group.health;
  }
  return {
    health,
    because:
      health === 'nominal'
        ? []
        : groups.filter((g) => g.health === health).map((g) => g.label),
  };
}
