/**
 * Space templates: what a new Space starts with. A template sets the word
 * people see (Operation, Case, Project), whether the Space has a status and
 * what kind, the runs and channels attached by default, and the measures it
 * tracks. Sources are in docs/spaces-feedback.md, round 2. Illustrative only.
 */
import type { Tenure } from './environments';

/**
 * Not every Space needs a status. Daniel: "a Playbook Run can have a Status,
 * not an Operation necessarily." Trevor: lifecycle is the core for episodic
 * work. Standing knowledge rolls up freshness instead.
 */
export type StatusKind = 'health' | 'freshness' | 'none';

export const STATUS_KINDS: Record<
  StatusKind,
  { label: string; detail: string }
> = {
  health: {
    label: 'Health',
    detail: 'On track, at risk or off track, rolled up from its runs.',
  },
  freshness: {
    label: 'Freshness',
    detail: 'Current, review due or stale. For standing Spaces with no end.',
  },
  none: {
    label: 'No status',
    detail: 'Groups the work and nothing more. Each run keeps its own status.',
  },
};

/** The kinds of number a Space can track. */
export type MeasureKind = 'timing' | 'count' | 'progress' | 'freshness';

export const MEASURE_KINDS: Record<
  MeasureKind,
  { label: string; detail: string }
> = {
  timing: {
    label: 'Elapsed time',
    detail:
      'Time between two points, against a target. Each playbook binds its own two points.',
  },
  count: {
    label: 'Count',
    detail: 'How many right now, against a threshold.',
  },
  progress: {
    label: 'Progress',
    detail: 'Done out of total.',
  },
  freshness: {
    label: 'Freshness',
    detail: 'Time since something was last updated or reviewed.',
  },
};

/**
 * Chris: one org-level list of measures, defined once and used everywhere.
 * MTTA, MTTC and MTTR are optional labels, never the comparison key.
 */
export interface OrgMeasure {
  id: string;
  name: string;
  kind: MeasureKind;
  /** What it counts or which two points it runs between. */
  definition: string;
  target: string;
  /** Optional industry label. */
  label?: string;
}

export const MEASURE_LIBRARY: OrgMeasure[] = [
  {
    id: 'first-response',
    name: 'Time to first response',
    kind: 'timing',
    definition: 'Run started → first response. Each playbook picks its step.',
    target: '30 min',
    label: 'MTTA',
  },
  {
    id: 'contain',
    name: 'Time to contain',
    kind: 'timing',
    definition: 'Run started → threat contained',
    target: '8 hours',
    label: 'MTTC',
  },
  {
    id: 'recover',
    name: 'Time to recover',
    kind: 'timing',
    definition: 'Run started → service restored',
    target: '1 day',
    label: 'MTTR',
  },
  // From Chris's metric definitions demo: one step transition each.
  {
    id: 'scoping',
    name: 'Scoping time',
    kind: 'timing',
    definition: 'Scoping started → hosts scoped',
    target: '2 hours',
  },
  {
    id: 'recovery-review',
    name: 'Recovery to review',
    kind: 'timing',
    definition: 'Recovery entered → lessons learned entered',
    target: '2 days',
  },
  {
    id: 'holding-statement',
    name: 'Time to holding statement',
    kind: 'timing',
    definition: 'Run started → holding statement drafted',
    target: '1 hour',
  },
  {
    id: 'legal-review',
    name: 'Legal review turnaround',
    kind: 'timing',
    definition: 'Draft sent to legal → legal signed off',
    target: '4 hours',
  },
  {
    id: 'exec-brief',
    name: 'Time to executive brief',
    kind: 'timing',
    definition: 'Run started → executive team briefed',
    target: '3 hours',
  },
  {
    id: 'disk-image',
    name: 'Time to disk image',
    kind: 'timing',
    definition: 'Run started → disk image captured',
    target: '6 hours',
  },
  {
    id: 'on-station',
    name: 'Time to on station',
    kind: 'timing',
    definition: 'Mission launched → on station reported',
    target: '45 min',
  },
  {
    id: 'first-value',
    name: 'Time to first value',
    kind: 'timing',
    definition: 'Kickoff → first workflow live',
    target: '14 days',
  },
  {
    id: 'patch',
    name: 'Time to patch',
    kind: 'timing',
    definition: 'Severity set → fix released',
    target: '7 days',
  },
  {
    id: 'blocked',
    name: 'Blocked tasks',
    kind: 'count',
    definition: 'Tasks marked blocked, across every run',
    target: 'Under 3',
  },
  {
    id: 'stale-runs',
    name: 'Quiet runs',
    kind: 'count',
    definition: 'Runs with no status update in 2 days',
    target: 'None',
  },
  {
    id: 'open-critical',
    name: 'Open critical findings',
    kind: 'count',
    definition: 'Critical findings not fixed yet',
    target: 'None by the end date',
  },
  {
    id: 'tasks-done',
    name: 'Tasks done',
    kind: 'progress',
    definition: 'Done out of all tasks. Skipped tasks are left out.',
    target: 'All',
  },
  {
    id: 'missions-complete',
    name: 'Missions complete',
    kind: 'progress',
    definition: 'Missions over out of all missions',
    target: 'All',
  },
  {
    id: 'findings-patched',
    name: 'Findings patched',
    kind: 'progress',
    definition: 'Findings fixed out of all findings',
    target: 'All criticals',
  },
  {
    id: 'acknowledged',
    name: 'Acknowledged',
    kind: 'progress',
    definition: 'People who acknowledged the current version',
    target: 'Everyone on call',
  },
  {
    id: 'status-updates',
    name: 'Status updates',
    kind: 'freshness',
    definition: 'Time since the last status update',
    target: 'Every 2 hours',
  },
  {
    id: 'last-review',
    name: 'Last review',
    kind: 'freshness',
    definition: 'Time since the content was last reviewed',
    target: 'Every 90 days',
  },
];

/** Looks a metric up in the library, then in ones people defined since. */
export function orgMeasure(id: string, added: readonly OrgMeasure[] = []) {
  return (
    MEASURE_LIBRARY.find((measure) => measure.id === id) ??
    added.find((measure) => measure.id === id)
  );
}

export interface TemplatePlaybook {
  id: string;
  name: string;
  /** What this playbook calls its runs, e.g. Mission, Incident, Triage. */
  runName: string;
  /** Starts a run when the Space is created. */
  on: boolean;
  tasks: string[];
}

export interface TemplateChannel {
  /** `{slug}` is replaced with the Space's name. */
  name: string;
  purpose: string;
  on: boolean;
}

export interface SpaceTemplateDef {
  id: string;
  name: string;
  /** What people call this kind of Space. */
  word: string;
  audience: string;
  tenure: Tenure;
  description: string;
  status: StatusKind;
  phases?: string[];
  /** Trevor: an authoritative record can build the structure. */
  seed?: { label: string; options: string[] };
  placeholder: string;
  playbooks: TemplatePlaybook[];
  channels: TemplateChannel[];
  /** Work that already exists and can be attached instead of created. */
  existing: {
    runs: { id: string; name: string }[];
    channels: string[];
  };
  measures: string[];
  /** Pages the Space starts with. A Space can be mostly documents. */
  pages?: string[];
}

export const SPACE_TEMPLATES: SpaceTemplateDef[] = [
  {
    id: 'air-operation',
    name: 'Air operation',
    word: 'Operation',
    audience: 'Mission ops',
    tenure: 'temporary',
    description:
      'Built from an ATO. Missions move through phases, and incidents start playbook runs.',
    status: 'health',
    phases: ['Planning', 'En route', 'On station', 'Over', 'Closed'],
    seed: {
      label: 'ATO',
      options: ['ATO 1845 · 21–28 Nov', 'ATO 1846 · 28 Nov–5 Dec'],
    },
    placeholder: 'Operation SILVER COAST',
    playbooks: [
      {
        id: 'op-planning',
        name: 'Operation planning',
        runName: 'Plan',
        on: true,
        tasks: [
          'Confirm the ATO window',
          'Assign mission leads',
          'Brief the floor',
        ],
      },
      {
        id: 'mission-launch',
        name: 'Mission launch',
        runName: 'Mission',
        on: true,
        tasks: ['Crew brief', 'Launch', 'Report on station'],
      },
      {
        id: 'ife',
        name: 'In-flight emergency',
        runName: 'Incident',
        on: false,
        tasks: ['Clear the emergency runway', 'Recover the aircraft'],
      },
      {
        id: 'divert',
        name: 'Divert',
        runName: 'Incident',
        on: false,
        tasks: ['Confirm the divert field', 'Notify the receivers'],
      },
      {
        id: 'csar',
        name: 'Combat search and rescue',
        runName: 'Incident',
        on: false,
        tasks: ['Brief the CSAR crew', 'Authenticate the survivor'],
      },
    ],
    channels: [
      { name: 'op-{slug}', purpose: 'Operation channel', on: true },
      { name: '{slug}-planning', purpose: 'Planning cell', on: true },
      { name: '{slug}-intel', purpose: 'Intel updates', on: false },
    ],
    existing: {
      runs: [{ id: 'wx-hold', name: 'Weather hold · Wing 3' }],
      channels: ['ops-center', 'weather'],
    },
    measures: ['on-station', 'missions-complete', 'blocked', 'status-updates'],
  },
  {
    id: 'incident-case',
    name: 'Incident case',
    word: 'Case',
    audience: 'Threat response',
    tenure: 'temporary',
    description:
      'One case per incident. Workstreams run their own playbooks, and phases follow the response.',
    status: 'health',
    phases: [
      'Triage',
      'Containment',
      'Eradication',
      'Recovery',
      'Lessons learned',
    ],
    placeholder: 'Ransomware case INC-1188',
    playbooks: [
      {
        id: 'cyber-ir',
        name: 'Cyber incident response',
        runName: 'Incident',
        on: true,
        tasks: ['Acknowledge the alert', 'Isolate the host', 'Collect logs'],
      },
      {
        id: 'forensics',
        name: 'Forensics',
        runName: 'Investigation',
        on: true,
        tasks: ['Image the disk', 'Hash and seal the image'],
      },
      {
        id: 'crisis-comms',
        name: 'Crisis comms',
        runName: 'Comms',
        on: false,
        tasks: ['Draft the holding statement', 'Legal review'],
      },
      {
        id: 'customer-notice',
        name: 'Customer notice',
        runName: 'Notice',
        on: false,
        tasks: ['Decide who to notify', 'Send the notice'],
      },
    ],
    channels: [
      { name: 'case-{slug}', purpose: 'Case channel', on: true },
      { name: '{slug}-legal', purpose: 'Legal and privacy', on: true },
      { name: '{slug}-comms', purpose: 'Comms drafts', on: false },
    ],
    existing: {
      runs: [{ id: 'phish-212', name: 'Phishing triage #212' }],
      channels: ['soc-alerts'],
    },
    measures: ['first-response', 'contain', 'blocked', 'tasks-done'],
  },
  {
    id: 'security-project',
    name: 'Security project',
    word: 'Project',
    audience: 'DevSecOps',
    tenure: 'temporary',
    description:
      'Planned work with an end date. Health rolls up from its runs, without phases.',
    status: 'health',
    placeholder: 'Dependency upgrade sprint',
    playbooks: [
      {
        id: 'dep-triage',
        name: 'Dependency triage',
        runName: 'Triage',
        on: true,
        tasks: ['Scan the repos', 'Set severity', 'Open fix tickets'],
      },
      {
        id: 'release-review',
        name: 'Release review',
        runName: 'Release',
        on: false,
        tasks: ['Review the changelog', 'Sign off'],
      },
    ],
    channels: [{ name: 'proj-{slug}', purpose: 'Project channel', on: true }],
    existing: {
      runs: [],
      channels: ['appsec'],
    },
    measures: ['findings-patched', 'open-critical', 'patch'],
  },
  {
    id: 'customer-onboarding',
    name: 'Customer onboarding',
    word: 'Engagement',
    audience: 'Post-sales',
    tenure: 'temporary',
    description:
      'Groups one customer’s runs and channels. No status of its own; each run reports its own.',
    status: 'none',
    placeholder: 'Acme onboarding',
    playbooks: [
      {
        id: 'onboarding',
        name: 'Onboarding',
        runName: 'Onboarding',
        on: true,
        tasks: ['Kickoff call', 'Connect SSO', 'First workflow live'],
      },
      {
        id: 'health-check',
        name: 'Health check',
        runName: 'Check',
        on: false,
        tasks: ['Review usage', 'Book the review'],
      },
    ],
    channels: [
      { name: 'cust-{slug}', purpose: 'Shared with the customer', on: true },
      { name: '{slug}-internal', purpose: 'Internal notes', on: false },
    ],
    existing: { runs: [], channels: [] },
    measures: ['first-value', 'tasks-done'],
  },
  {
    id: 'reference-library',
    name: 'Reference library',
    word: 'Library',
    audience: 'Any team',
    tenure: 'standing',
    description:
      'Standing knowledge with no end. Other Spaces reference it at a pinned version.',
    status: 'freshness',
    placeholder: 'DR procedures',
    playbooks: [],
    channels: [{ name: 'lib-{slug}', purpose: 'Library channel', on: true }],
    existing: { runs: [], channels: [] },
    measures: ['last-review', 'acknowledged'],
    pages: ['Start here', 'Failover runbook', 'Contacts and escalation'],
  },
  {
    id: 'blank',
    name: 'Blank Space',
    word: 'Space',
    audience: 'Any team',
    tenure: 'temporary',
    description: 'Nothing attached. Add runs, channels and metrics yourself.',
    status: 'none',
    placeholder: 'Untitled Space',
    playbooks: [],
    channels: [],
    existing: { runs: [], channels: [] },
    measures: [],
  },
];

/** What a Space's dashboard can show. Any mix, or nothing at all. */
export type ComponentKind =
  'text' | 'pages' | 'runs' | 'channels' | 'measures' | 'records';

export const COMPONENT_KINDS: Record<
  ComponentKind,
  { label: string; detail: string; repeatable?: boolean }
> = {
  text: {
    label: 'Text',
    detail: 'A brief, notes or the outcome, written here',
    repeatable: true,
  },
  pages: { label: 'Pages', detail: 'Documents that live in the Space' },
  runs: { label: 'Runs', detail: 'Start runs from playbooks or link them' },
  channels: { label: 'Channels', detail: 'Create channels or link them' },
  measures: {
    label: 'Metrics',
    detail: 'Elapsed time, counts, progress or freshness',
  },
  records: { label: 'Records', detail: 'The record the Space was built from' },
};

/** Components a person can add. Records only come from a seed. */
export const ADDABLE_COMPONENTS: ComponentKind[] = [
  'text',
  'pages',
  'runs',
  'channels',
  'measures',
];

export interface SpaceComponent {
  id: string;
  kind: ComponentKind;
  /** Text components only. */
  title?: string;
  body?: string;
}

/** Every playbook any template knows, for starting a run in any Space. */
export const ALL_PLAYBOOKS: TemplatePlaybook[] = SPACE_TEMPLATES.flatMap(
  (template) => template.playbooks,
).filter(
  (playbook, i, all) => all.findIndex((p) => p.id === playbook.id) === i,
);

/** Column widths a dashboard section can take. */
export type ColumnLayout = '1' | '2';

export const COLUMN_LAYOUTS: Record<
  ColumnLayout,
  { label: string; columns: number }
> = {
  '1': { label: 'One column', columns: 1 },
  '2': { label: 'Two columns', columns: 2 },
};

/** A row of the dashboard. Each column lists component ids, top to bottom. */
export interface DashboardSection {
  id: string;
  layout: ColumnLayout;
  columns: string[][];
  /** Two columns only: the left column's share of the width, 0.25–0.75. */
  split?: number;
}

export const DEFAULT_PHASES = [
  'Planning',
  'In progress',
  'Wrapping up',
  'Closed',
];

/** A Space made with the New Space flow. Lives in prototype state only. */
export interface CreatedSpace {
  id: string;
  name: string;
  templateId: string;
  templateName: string;
  word: string;
  tenure: Tenure;
  leadId: string;
  seed?: string;
  status: StatusKind;
  /** Optional, and separate from status. Any Space can add or drop them. */
  phases?: string[];
  /** Index into `phases`. */
  currentPhase?: number;
  runs: {
    id: string;
    name: string;
    playbook: string;
    tasks: string[];
    /** What the playbook calls its runs, for runs linked from elsewhere. */
    kind?: string;
  }[];
  channels: string[];
  measures: string[];
  /** Metrics defined from this Space with New metric. */
  newMeasures?: OrgMeasure[];
  pages: { id: string; title: string; updated: string }[];
  /** Every component on the dashboard, wherever it sits. */
  components: SpaceComponent[];
  /** Where the components sit: sections of columns. */
  sections: DashboardSection[];
}

const SIDE_KINDS: ComponentKind[] = ['measures', 'records'];

/**
 * Dashboards start with two columns: lists and text in a wide one, measures
 * and records in a narrow one.
 */
export function startingSections(
  components: SpaceComponent[],
): DashboardSection[] {
  const wide = components
    .filter((item) => !SIDE_KINDS.includes(item.kind))
    .map((item) => item.id);
  const side = components
    .filter((item) => SIDE_KINDS.includes(item.kind))
    .map((item) => item.id);
  // Always two columns. With no side widgets, split the list between them.
  if (!side.length) {
    const half = Math.ceil(wide.length / 2);
    return [
      {
        id: 'section-1',
        layout: '2',
        split: 0.5,
        columns: [wide.slice(0, half), wide.slice(half)],
      },
    ];
  }
  return [{ id: 'section-1', layout: '2', split: 0.64, columns: [wide, side] }];
}

/** The dashboard a new Space starts with: only what it actually holds. */
export function startingComponents(
  space: Omit<CreatedSpace, 'components' | 'sections'>,
): SpaceComponent[] {
  const out: SpaceComponent[] = [];
  if (space.pages.length) out.push({ id: 'pages', kind: 'pages' });
  if (space.runs.length) out.push({ id: 'runs', kind: 'runs' });
  if (space.channels.length) out.push({ id: 'channels', kind: 'channels' });
  if (space.measures.length) out.push({ id: 'measures', kind: 'measures' });
  if (space.seed) out.push({ id: 'records', kind: 'records' });
  return out;
}

export function slugify(name: string) {
  // An ID such as INC-1188 or MSN-104 makes the shortest readable slug.
  const id = name.match(/\b[A-Za-z]{2,5}-\d+\b/);
  if (id) return id[0].toLowerCase();
  return (
    name
      .toLowerCase()
      .replace(/^(operation|case|project|exercise)\s+/, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 24) || 'space'
  );
}
