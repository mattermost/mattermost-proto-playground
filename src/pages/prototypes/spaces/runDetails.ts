/**
 * What a playbook run page shows: summary, the status update clock,
 * checklists, and the Info panel. Shaped after the run details page in
 * mattermost-plugin-playbooks. Illustrative fixtures only.
 */
import type { PackRun, PackTask } from './spacePacks';

export type RunItemState = 'open' | 'done' | 'skipped';

export interface RunChecklistItem {
  id: string;
  title: string;
  assigneeId?: string;
  due?: string;
  /** Slash command the item runs, e.g. /sitrep post. */
  command?: string;
  state: RunItemState;
  /** Help text under the title. */
  description?: string;
  /** Blocked or waiting, shown under the title in red. */
  note?: string;
  /** When it was checked off or skipped, e.g. "2h ago". */
  doneAt?: string;
  /** Due date chip turns red. */
  dueOverdue?: boolean;
}

export interface RunChecklist {
  title: string;
  items: RunChecklistItem[];
}

export type RunActivityKind =
  'checklist' | 'summary' | 'update' | 'owner' | 'started';

export interface RunDetail {
  /** Run number shown in the Info panel, e.g. 00104. */
  sequence: string;
  playbook: string;
  channel: string;
  started: string;
  summary: string;
  summaryEdited: string;
  update: { text: string; time: string; overdue?: boolean };
  participantIds: string[];
  followerIds: string[];
  checklists: RunChecklist[];
  activity: { at: string; text: string; kind: RunActivityKind }[];
}

const DETAILS: Record<string, RunDetail> = {
  divert: {
    sequence: '00101',
    playbook: 'Divert',
    channel: 'msn-101-tanker',
    started: '14 Nov, 06:40Z',
    summary:
      'Tanker Track Alpha holds while the divert field clears. Two receivers are cycling through. Fuel offload is on plan.',
    summaryEdited: '18 min ago',
    update: { text: 'Update due in', time: '22 minutes' },
    participantIds: ['kchegg', 'jthomas', 'mcruz', 'hanas'],
    followerIds: ['jthomas', 'areid'],
    checklists: [
      {
        title: 'Declare',
        items: [
          {
            id: 'd1',
            title: 'Confirm the divert decision with the mission lead',
            assigneeId: 'jthomas',
            state: 'done',
            doneAt: '2h ago',
          },
          {
            id: 'd2',
            title: 'Notify the tanker crew and receivers',
            assigneeId: 'kchegg',
            command: '/notify msn-101',
            state: 'done',
            doneAt: '2h ago',
          },
        ],
      },
      {
        title: 'Recover',
        items: [
          {
            id: 'd3',
            title: 'Hold tanker track Alpha',
            assigneeId: 'jthomas',
            state: 'done',
            doneAt: '41m ago',
          },
          {
            id: 'd4',
            title: 'Clear the divert airfield',
            description:
              'Coordinate with base ops. Runway and taxiway both clear.',
            assigneeId: 'kchegg',
            due: 'Due in 25 min',
            state: 'open',
          },
          {
            id: 'd5',
            title: 'Confirm fuel state for both receivers',
            assigneeId: 'hanas',
            due: 'Due in 55 min',
            state: 'open',
          },
        ],
      },
      {
        title: 'Close',
        items: [
          {
            id: 'd6',
            title: 'Post the SITREP to the operation',
            assigneeId: 'kchegg',
            command: '/sitrep post',
            state: 'open',
          },
        ],
      },
    ],
    activity: [
      {
        at: '18 min ago',
        text: 'Koen Chegg edited the summary',
        kind: 'summary',
      },
      {
        at: '41 min ago',
        text: 'Jackson Thomas checked “Hold tanker track Alpha”',
        kind: 'checklist',
      },
      {
        at: '1 h ago',
        text: 'Koen Chegg posted a status update',
        kind: 'update',
      },
    ],
  },
  intercept: {
    sequence: '00102',
    playbook: 'Intercept',
    channel: 'msn-102-cas',
    started: '14 Nov, 07:15Z',
    summary:
      'CAS package is en route to the hold point. Join-up is on time. No contact yet.',
    summaryEdited: '35 min ago',
    update: { text: 'Update due in', time: '9 minutes' },
    participantIds: ['hanas', 'mcruz', 'rhull'],
    followerIds: ['jthomas'],
    checklists: [
      {
        title: 'Prepare',
        items: [
          {
            id: 'i1',
            title: 'Brief the package on the ROE',
            description: 'Use the current ROE card.',
            assigneeId: 'mcruz',
            state: 'done',
            doneAt: '50m ago',
          },
          {
            id: 'i2',
            title: 'Confirm the hold point with the controller',
            assigneeId: 'hanas',
            state: 'done',
            doneAt: '44m ago',
          },
        ],
      },
      {
        title: 'Execute',
        items: [
          {
            id: 'i3',
            title: 'Join the CAS package',
            assigneeId: 'mcruz',
            due: 'Due 5 min ago',
            dueOverdue: true,
            state: 'open',
          },
          {
            id: 'i4',
            title: 'Report contact or no contact',
            assigneeId: 'hanas',
            state: 'open',
          },
          {
            id: 'i5',
            title: 'Post the BDA',
            assigneeId: 'rhull',
            command: '/bda post',
            state: 'open',
          },
        ],
      },
    ],
    activity: [
      {
        at: '35 min ago',
        text: 'Huzaifa Anas edited the summary',
        kind: 'summary',
      },
      {
        at: '50 min ago',
        text: 'Mary Cruz checked “Brief the package on the ROE”',
        kind: 'checklist',
      },
    ],
  },
  csar: {
    sequence: '00103',
    playbook: 'Combat search and rescue',
    channel: 'msn-103-csar',
    started: 'Not started',
    summary: '',
    summaryEdited: '',
    update: { text: 'Update due in', time: '2 hours' },
    participantIds: ['amccall', 'aarthur'],
    followerIds: ['jthomas'],
    checklists: [
      {
        title: 'Standby',
        items: [
          {
            id: 'c1',
            title: 'Brief the CSAR crew',
            assigneeId: 'aarthur',
            due: 'Due in 2 hours',
            state: 'open',
          },
          {
            id: 'c2',
            title: 'Confirm the alert posture',
            assigneeId: 'amccall',
            state: 'open',
          },
        ],
      },
      {
        title: 'Launch',
        items: [
          {
            id: 'c3',
            title: 'Authenticate the survivor',
            description: 'Use the ISOPREP card on file.',
            state: 'open',
          },
          {
            id: 'c4',
            title: 'Hand off to medical',
            state: 'open',
          },
        ],
      },
    ],
    activity: [
      { at: '2 h ago', text: 'Adam McCall was set as owner', kind: 'owner' },
    ],
  },
  ife: {
    sequence: '00104',
    playbook: 'In-flight emergency',
    channel: 'msn-104-isr',
    started: '14 Nov, 08:02Z',
    summary:
      'ISR jet declared an emergency at 08:02Z and recovered safely. Maintenance has the aircraft. The orbit is uncovered until a spare launches.',
    summaryEdited: '6 min ago',
    update: { text: 'Update overdue by', time: '11 minutes', overdue: true },
    participantIds: ['admin', 'hstevens', 'wdaniel'],
    followerIds: ['jthomas', 'areid'],
    checklists: [
      {
        title: 'Recover the aircraft',
        items: [
          {
            id: 'f1',
            title: 'Clear the emergency runway',
            assigneeId: 'hstevens',
            state: 'done',
            doneAt: '1h ago',
          },
          {
            id: 'f2',
            title: 'Get Maintenance on the ISR jet',
            assigneeId: 'admin',
            note: 'Blocked. Waiting on Maintenance for 41 min.',
            state: 'open',
          },
        ],
      },
      {
        title: 'Restore the orbit',
        items: [
          {
            id: 'f3',
            title: 'Launch the spare ISR aircraft',
            assigneeId: 'wdaniel',
            due: 'Due 12 min ago',
            dueOverdue: true,
            state: 'open',
          },
          {
            id: 'f4',
            title: 'Tell the operation the orbit is uncovered',
            description:
              'Post to the operation channel and tag the mission lead.',
            assigneeId: 'admin',
            command: '/sitrep post',
            state: 'open',
          },
          {
            id: 'f5',
            title: 'File the safety report',
            assigneeId: 'hstevens',
            state: 'skipped',
            doneAt: '20m ago',
          },
        ],
      },
    ],
    activity: [
      {
        at: '6 min ago',
        text: 'Casey Patel edited the summary',
        kind: 'summary',
      },
      {
        at: '41 min ago',
        text: 'Casey Patel flagged “Get Maintenance on the ISR jet”',
        kind: 'checklist',
      },
      {
        at: '1 h ago',
        text: 'Run started from the In-flight emergency playbook',
        kind: 'started',
      },
    ],
  },
};

/** Fallback for runs without a hand-written fixture: one checklist from the pack's tasks. */
/** A Mission playbook's task lists are the mission's stages. */
const MISSION_STAGES = ['Planning', 'En route', 'On station', 'Over'];

function fromPack(run: PackRun, tasks: PackTask[]): RunDetail {
  const own = tasks.filter((task) => task.runId === run.id);
  const at = MISSION_STAGES.indexOf(run.phase);
  const stages =
    run.kind === 'Mission' && at >= 0
      ? MISSION_STAGES.map((stage, i) => ({
          title: stage,
          items: [
            {
              id: `${run.id}-${i}`,
              title: `${stage} reported`,
              assigneeId: run.ownerId,
              state: i < at ? ('done' as const) : ('open' as const),
              doneAt: i < at ? 'Earlier today' : undefined,
            },
          ],
        }))
      : null;
  return {
    sequence: '00100',
    playbook: run.playbook ?? run.title,
    channel: run.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    started: 'Today',
    summary: '',
    summaryEdited: '',
    update: { text: 'Update due in', time: '1 hour' },
    participantIds: [run.ownerId, ...own.map((task) => task.ownerId)].filter(
      (id, i, all) => all.indexOf(id) === i,
    ),
    followerIds: [],
    checklists: stages ?? [
      {
        title: 'Checklist',
        items: own.map((task) => ({
          id: task.id,
          title: task.title,
          assigneeId: task.ownerId,
          note: task.note,
          state: task.status === 'done' ? 'done' : 'open',
          doneAt: task.status === 'done' ? 'Earlier today' : undefined,
        })),
      },
    ],
    activity: [],
  };
}

export function runDetail(run: PackRun, tasks: PackTask[]): RunDetail {
  return DETAILS[run.id] ?? fromPack(run, tasks);
}

/** A run just started from a new Space's template: nothing done yet. */
export function newRunDetail(
  run: { id: string; playbook: string; tasks: string[] },
  space: { leadId: string; channels: string[] },
): RunDetail {
  return {
    sequence: '00105',
    playbook: run.playbook,
    channel: space.channels[0] ?? 'no-channel',
    started: 'Just now',
    summary: '',
    summaryEdited: '',
    update: { text: 'Update due in', time: '1 hour' },
    participantIds: [space.leadId],
    followerIds: [],
    checklists: [
      {
        title: 'Checklist',
        items: run.tasks.map((title, i) => ({
          id: `${run.id}-${i}`,
          title,
          assigneeId: space.leadId,
          state: 'open' as const,
        })),
      },
    ],
    activity: [
      {
        at: 'Just now',
        text: `Run started from the ${run.playbook} playbook`,
        kind: 'started',
      },
    ],
  };
}
