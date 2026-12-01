/**
 * Data for the basic ("level 1") Spaces prototype. A Space only groups
 * things: channels, page trees, boards and playbook runs. It has no metrics
 * and no status roll-up. Every item keeps its own access, and the overview
 * has its own member list.
 *
 * People come from the Cyber Defense HQ sample team used by the full Spaces
 * prototype; the Spaces, items and activity are stand-in data.
 */
import { PEOPLE, type Person } from '../spaces/spacesData';

export type ItemKind = 'channel' | 'pages' | 'board' | 'run';

export type StatusColor = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** One status a Space can be in. Each Space keeps its own list. */
export interface StatusOption {
  id: string;
  label: string;
  color: StatusColor;
  /** The Space's work is done. Setting it offers to archive the Space. */
  finished?: boolean;
}

export interface SpaceItem {
  id: string;
  kind: ItemKind;
  name: string;
  /** Channels only. */
  private?: boolean;
  /** One line under the name, e.g. member count or progress. */
  detail: string;
  /** Page trees only: the pages, in order. Indented ones start with "  ". */
  pages?: string[];
  /** Playbook runs only: how the run is going, and who owns it. */
  run?: { status: RunStatus; ownerId: string };
  /** People who can open this item. Access is never inherited from a Space. */
  access: string[];
  /** The Space this item sits in. An item has at most one parent. */
  spaceId?: string;
}

export type RunStatus = 'on-track' | 'at-risk' | 'overdue' | 'finished';

export const RUN_STATUS: Record<
  RunStatus,
  { label: string; color: StatusColor }
> = {
  'on-track': { label: 'On track', color: 'success' },
  'at-risk': { label: 'At risk', color: 'warning' },
  overdue: { label: 'Overdue', color: 'danger' },
  finished: { label: 'Finished', color: 'neutral' },
};

export type AttentionKind = 'blocking' | 'mention' | 'waiting';

/**
 * Something in a Space that needs someone. In the product an agent would
 * gather these from the Space's channels, pages, boards and runs.
 */
export interface Attention {
  id: string;
  itemId: string;
  kind: AttentionKind;
  text: string;
  by?: string;
  at: string;
  /** Who it's for. Omit when it's for everyone who can open the item. */
  forIds?: string[];
  /** What the Space's agent says when asked about it. */
  ai?: string;
}

export interface Space {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  created: string;
  /** The current status, or null for none. */
  statusId: string | null;
  /** The statuses the owner set up for this Space. */
  statuses: StatusOption[];
  archived?: boolean;
  /** People who can open the overview. */
  memberIds: string[];
}

export interface Activity {
  id: string;
  itemId: string;
  by: string;
  text: string;
  at: string;
  /** Someone put the item in this Space. */
  added?: boolean;
}

/**
 * The thing an activity points to, shown as a card under it: the message,
 * the run task, the page or the board card.
 */
export interface ActivityPreview {
  kind: 'post' | 'task' | 'page' | 'card';
  /** Who wrote the message or owns the card. */
  author?: string;
  title?: string;
  text?: string;
  /** Messages only. */
  replies?: number;
  participants?: string[];
  /** One line of context: the run's stage, the board column, the page tree. */
  meta?: string;
}

export const ACTIVITY_PREVIEW: Record<string, ActivityPreview> = {
  a1: {
    kind: 'post',
    author: 'jthomas',
    text: 'Morning handoff: edge blocks held overnight, 3 new source IPs are in ir-leads, and 14 accounts still need a reset.',
    replies: 4,
    participants: ['mcruz', 'kchegg', 'ataylor'],
  },
  a2: {
    kind: 'post',
    author: 'kchegg',
    text: 'Three new source IPs from the overnight bursts: 203.0.113.14, .27 and .88. Checking them against known campaigns.',
    replies: 2,
    participants: ['jthomas', 'ataylor'],
  },
  a3: {
    kind: 'task',
    title: 'Block spraying IPs at the edge',
    meta: 'Stage 2 of 4 · 3 of 5 tasks done',
  },
  a4: {
    kind: 'post',
    author: 'areid',
    text: 'Can someone send me the notification draft before 3 PM? Legal needs a day to review it.',
    replies: 1,
    participants: ['ataylor'],
  },
  a5: {
    kind: 'page',
    title: 'Affected accounts',
    text: '14 accounts still need a reset. 6 belong to executives, and 2 of them are traveling.',
  },
  a6: {
    kind: 'card',
    author: 'hanas',
    title: 'Block legacy auth in conditional access',
    meta: 'In progress · Due Dec 2',
  },
  a7: {
    kind: 'page',
    title: 'Evidence log',
    text: '11 entries so far. Entry 12 still needs a source.',
  },
  a8: {
    kind: 'page',
    title: 'MFA fatigue',
    text: 'Added the push-bombing pattern and the new number-matching setting.',
  },
  a9: {
    kind: 'post',
    author: 'amccall',
    text: 'Which runbook covers token theft? I couldn’t find it under Identity.',
    replies: 1,
    participants: ['hanas'],
  },
};

export const STATUS_COLORS: { value: StatusColor; label: string }[] = [
  { value: 'neutral', label: 'Gray' },
  { value: 'info', label: 'Blue' },
  { value: 'success', label: 'Green' },
  { value: 'warning', label: 'Yellow' },
  { value: 'danger', label: 'Red' },
];

/** What a new Space starts with. The owner can rename, recolor, add or remove. */
export const DEFAULT_STATUSES: StatusOption[] = [
  { id: 'planning', label: 'Planning', color: 'info' },
  { id: 'active', label: 'Active', color: 'success' },
  { id: 'at-risk', label: 'At risk', color: 'warning' },
  { id: 'closed', label: 'Closed', color: 'neutral', finished: true },
];

export const statusOf = (space: Space) =>
  space.statuses.find((status) => status.id === space.statusId);

export const KIND_LABEL: Record<ItemKind, { one: string; many: string }> = {
  channel: { one: 'Channel', many: 'Channels' },
  pages: { one: 'Pages', many: 'Pages' },
  board: { one: 'Board', many: 'Boards' },
  run: { one: 'Playbook run', many: 'Playbook runs' },
};

export const KIND_ORDER: ItemKind[] = ['channel', 'pages', 'board', 'run'];

/** Who the prototype can be viewed as. */
export const VIEWERS: { id: string; note: string }[] = [
  { id: 'ataylor', note: 'Owns Credential spray response' },
  { id: 'mcruz', note: 'Member, cleared for some items' },
  { id: 'amccall', note: 'In one channel only' },
];

export const person = (id: string): Person =>
  PEOPLE[id] ?? { id, name: id, role: '', avatar: '' };

export const INITIAL_SPACES: Space[] = [
  {
    id: 'spray',
    name: 'Credential spray response',
    description:
      'Everything for the credential spray campaign against ACME: where the response team talks, the investigation notes, the remediation board and the containment run.',
    ownerId: 'ataylor',
    created: 'Nov 24',
    statusId: 'active',
    statuses: DEFAULT_STATUSES,
    memberIds: ['ataylor', 'jthomas', 'mcruz', 'kchegg'],
  },
  {
    id: 'case-0417',
    name: 'Insider risk case 0417',
    description:
      'Case file for an insider risk investigation. HR, legal and the SOC each keep their own channel.',
    ownerId: 'jthomas',
    created: 'Nov 28',
    statusId: 'intake',
    // A case runs on its own statuses.
    statuses: [
      { id: 'intake', label: 'Intake', color: 'info' },
      { id: 'investigating', label: 'Investigating', color: 'warning' },
      { id: 'legal-review', label: 'Legal review', color: 'danger' },
      { id: 'resolved', label: 'Resolved', color: 'success', finished: true },
    ],
    memberIds: ['jthomas', 'ataylor'],
  },
  {
    id: 'runbooks',
    name: 'SOC runbooks',
    description:
      'Standing reference for the SOC: detection runbooks, escalation guides and the channel where people ask about them.',
    ownerId: 'hanas',
    created: 'Aug 12',
    statusId: null,
    statuses: DEFAULT_STATUSES,
    memberIds: [
      'hanas',
      'ataylor',
      'jthomas',
      'mcruz',
      'amccall',
      'kchegg',
      'hstevens',
    ],
  },
  {
    id: 'phish-sep',
    name: 'Phishing wave, September',
    description: 'Response to the September payroll phishing wave.',
    ownerId: 'ataylor',
    created: 'Sep 3',
    statusId: 'closed',
    statuses: DEFAULT_STATUSES,
    archived: true,
    memberIds: ['ataylor', 'jthomas', 'mcruz'],
  },
];

const SOC = [
  'ataylor',
  'jthomas',
  'mcruz',
  'amccall',
  'kchegg',
  'hanas',
  'hstevens',
  'wdaniel',
];

export const INITIAL_ITEMS: SpaceItem[] = [
  // Credential spray response
  {
    id: 'spray-response',
    kind: 'channel',
    name: 'spray-response',
    detail: '9 members',
    access: [...SOC, 'areid'],
    spaceId: 'spray',
  },
  {
    id: 'spray-ir-leads',
    kind: 'channel',
    name: 'spray-ir-leads',
    private: true,
    detail: '3 members',
    access: ['ataylor', 'jthomas', 'kchegg'],
    spaceId: 'spray',
  },
  {
    id: 'spray-legal-hr',
    kind: 'channel',
    name: 'spray-legal-hr',
    private: true,
    detail: '2 members',
    access: ['ataylor', 'areid'],
    spaceId: 'spray',
  },
  {
    id: 'spray-notes',
    kind: 'pages',
    name: 'Investigation notes',
    detail: '4 pages',
    pages: ['Timeline', '  Day 1', 'Affected accounts', 'Lessons learned'],
    access: ['ataylor', 'jthomas', 'mcruz', 'kchegg'],
    spaceId: 'spray',
  },
  {
    id: 'spray-board',
    kind: 'board',
    name: 'Remediation tasks',
    detail: '12 cards, 5 done',
    access: ['ataylor', 'jthomas', 'mcruz', 'hanas', 'kchegg'],
    spaceId: 'spray',
  },
  {
    id: 'spray-run',
    kind: 'run',
    name: 'Contain credential spray',
    detail: 'Stage 2 of 4',
    run: { status: 'on-track', ownerId: 'jthomas' },
    access: ['ataylor', 'jthomas', 'mcruz', 'kchegg'],
    spaceId: 'spray',
  },
  {
    id: 'spray-reset-run',
    kind: 'run',
    name: 'Reset compromised accounts',
    detail: 'Stage 1 of 3',
    run: { status: 'overdue', ownerId: 'mcruz' },
    access: ['ataylor', 'jthomas', 'mcruz', 'wdaniel'],
    spaceId: 'spray',
  },
  {
    id: 'spray-comms-run',
    kind: 'run',
    name: 'Notify affected users',
    detail: 'Stage 1 of 2',
    run: { status: 'at-risk', ownerId: 'ataylor' },
    access: ['ataylor', 'areid', 'rhull'],
    spaceId: 'spray',
  },

  // Insider risk case 0417
  {
    id: 'case-soc',
    kind: 'channel',
    name: 'case-0417-soc',
    private: true,
    detail: '3 members',
    access: ['jthomas', 'ataylor', 'kchegg'],
    spaceId: 'case-0417',
  },
  {
    id: 'case-hr',
    kind: 'channel',
    name: 'case-0417-hr',
    private: true,
    detail: '2 members',
    access: ['jthomas', 'areid'],
    spaceId: 'case-0417',
  },
  {
    id: 'case-file',
    kind: 'pages',
    name: 'Case file',
    detail: '3 pages',
    pages: ['Summary', 'Evidence log', 'Interviews'],
    access: ['jthomas', 'ataylor'],
    spaceId: 'case-0417',
  },

  // SOC runbooks
  {
    id: 'runbooks-detection',
    kind: 'pages',
    name: 'Detection runbooks',
    detail: '18 pages',
    pages: ['Overview', 'Identity', '  Password spray', '  MFA fatigue'],
    access: SOC,
    spaceId: 'runbooks',
  },
  {
    id: 'runbooks-escalation',
    kind: 'pages',
    name: 'Escalation guides',
    detail: '6 pages',
    pages: ['Who to call', 'Severity levels', 'After hours'],
    access: SOC,
    spaceId: 'runbooks',
  },
  {
    id: 'runbooks-channel',
    kind: 'channel',
    name: 'soc-runbooks',
    detail: '8 members',
    access: SOC,
    spaceId: 'runbooks',
  },

  // Phishing wave (archived)
  {
    id: 'phish-channel',
    kind: 'channel',
    name: 'phish-sep-response',
    detail: '6 members',
    access: ['ataylor', 'jthomas', 'mcruz'],
    spaceId: 'phish-sep',
  },
  {
    id: 'phish-run',
    kind: 'run',
    name: 'Phishing triage',
    detail: 'Finished Sep 19',
    run: { status: 'finished', ownerId: 'jthomas' },
    access: ['ataylor', 'jthomas', 'mcruz'],
    spaceId: 'phish-sep',
  },

  // Not in any Space yet: what the Add to Space picker offers.
  {
    id: 'soc-alerts',
    kind: 'channel',
    name: 'soc-alerts',
    detail: '24 members',
    access: SOC,
  },
  {
    id: 'threat-intel',
    kind: 'channel',
    name: 'threat-intel',
    private: true,
    detail: '4 members',
    access: ['kchegg', 'jthomas', 'mcruz'],
  },
  {
    id: 'identity-hardening',
    kind: 'board',
    name: 'Identity hardening',
    detail: '20 cards, 8 done',
    access: ['ataylor', 'hanas', 'hstevens', 'jthomas'],
  },
  {
    id: 'legacy-auth-run',
    kind: 'run',
    name: 'Retire legacy authentication',
    detail: 'Stage 1 of 3',
    run: { status: 'on-track', ownerId: 'wdaniel' },
    access: ['ataylor', 'wdaniel', 'jthomas'],
  },
  {
    id: 'comms-pages',
    kind: 'pages',
    name: 'Customer communications',
    detail: '5 pages',
    pages: ['Holding statement', 'FAQ', 'Status page copy'],
    access: ['ataylor', 'rhull', 'areid'],
  },
  {
    id: 'exec-briefings',
    kind: 'pages',
    name: 'Executive briefings',
    detail: '7 pages',
    pages: ['November', 'October'],
    access: ['areid', 'aarthur'],
  },
];

export const INITIAL_ACTIVITY: Activity[] = [
  {
    id: 'a1',
    itemId: 'spray-response',
    by: 'jthomas',
    text: 'posted the morning handoff',
    at: '9:12 AM',
  },
  {
    id: 'a2',
    itemId: 'spray-ir-leads',
    by: 'kchegg',
    text: 'shared three new source IPs',
    at: '8:47 AM',
  },
  {
    id: 'a3',
    itemId: 'spray-run',
    by: 'mcruz',
    text: 'finished a task',
    at: '8:30 AM',
  },
  {
    id: 'a4',
    itemId: 'spray-legal-hr',
    by: 'areid',
    text: 'asked for the notification draft',
    at: 'Yesterday',
  },
  {
    id: 'a5',
    itemId: 'spray-notes',
    by: 'ataylor',
    text: 'edited a page',
    at: 'Yesterday',
  },
  {
    id: 'a6',
    itemId: 'spray-board',
    by: 'hanas',
    text: 'moved a card to In progress',
    at: 'Yesterday',
  },
  {
    id: 'a7',
    itemId: 'case-file',
    by: 'jthomas',
    text: 'started a page',
    at: 'Nov 28',
  },
  {
    id: 'a8',
    itemId: 'runbooks-detection',
    by: 'hstevens',
    text: 'updated a page',
    at: 'Mon',
  },
  {
    id: 'a9',
    itemId: 'runbooks-channel',
    by: 'amccall',
    text: 'asked a question',
    at: 'Mon',
  },
];

export const ATTENTION: Attention[] = [
  {
    id: 'n1',
    itemId: 'spray-comms-run',
    kind: 'blocking',
    text: 'Notifying users is waiting on legal sign-off for the letter',
    by: 'areid',
    at: '2h ago',
    ai: 'Legal hasn’t signed off on the letter to affected users yet. Alex Reid asked for the draft by 3 PM so legal has a day to review it. Sending User notification draft.docx to spray-legal-hr today keeps the notice on schedule.',
  },
  {
    id: 'n2',
    itemId: 'spray-reset-run',
    kind: 'blocking',
    text: 'Stage 1 is a day late: 14 accounts still need a reset',
    at: 'Since yesterday',
    ai: 'Stage 1 of Reset compromised accounts is a day late. 8 staff accounts are done and 14 remain, 6 of them executives. The Accounts agent is waiting on you to decide when to reset the executive accounts.',
  },
  {
    id: 'n3',
    itemId: 'spray-ir-leads',
    kind: 'mention',
    text: 'Asked you to approve blocking the 203.0.113.0/24 range',
    by: 'kchegg',
    at: '8:47 AM',
    forIds: ['ataylor'],
    ai: 'Koen wants to block 203.0.113.0/24 at the edge. All 3 new source IPs from last night are in that range, and no ACME sign-ins came from it in the last 30 days, so blocking it shouldn’t affect anyone.',
  },
  {
    id: 'n4',
    itemId: 'spray-response',
    kind: 'mention',
    text: 'Asked you to take the 2 PM handoff',
    by: 'jthomas',
    at: '9:12 AM',
    forIds: ['mcruz'],
    ai: 'Jackson asked you to take the 2 PM handoff in spray-response. It covers the edge blocks, the 3 new source IPs and the reset backlog.',
  },
  {
    id: 'n5',
    itemId: 'spray-notes',
    kind: 'waiting',
    text: 'Asked you to review Affected accounts',
    by: 'jthomas',
    at: 'Yesterday',
    forIds: ['ataylor'],
    ai: 'Jackson wants you to review the Affected accounts page before it goes to legal. It lists the 14 accounts that still need a reset. The executive accounts were added yesterday.',
  },
  {
    id: 'n6',
    itemId: 'spray-board',
    kind: 'waiting',
    text: '“Disable IMAP basic auth” is assigned to you and due today',
    at: 'Due today',
    forIds: ['mcruz'],
    ai: 'Disable IMAP basic auth is assigned to you and due today. Huzaifa is blocking legacy auth in conditional access at the same time, so check with him before you switch it off.',
  },
  {
    id: 'n7',
    itemId: 'case-file',
    kind: 'waiting',
    text: 'Evidence log needs your review before it goes to legal',
    by: 'jthomas',
    at: 'Nov 28',
    forIds: ['ataylor'],
    ai: 'The Evidence log has 11 entries. Entry 12, badge access on Nov 20, has no source yet. The access review HR shared on Nov 29 may cover it.',
  },
  {
    id: 'n8',
    itemId: 'runbooks-channel',
    kind: 'mention',
    text: 'Answered your question: token theft is under Identity',
    by: 'hanas',
    at: 'Mon',
    forIds: ['amccall'],
    ai: 'Huzaifa answered your question: token theft is covered under Identity, in the Token replay runbook in Detection runbooks.',
  },
];

/** Team channels outside every Space, for the sidebar. */
export const TEAM_CHANNELS: { name: string; private?: boolean }[] = [
  { name: 'town-square' },
  { name: 'soc-alerts' },
  { name: 'threat-intel', private: true },
];

/** People the owner can invite to a Space overview. */
export const INVITABLE = [
  'ataylor',
  'jthomas',
  'mcruz',
  'amccall',
  'kchegg',
  'hanas',
  'hstevens',
  'wdaniel',
  'rhull',
  'areid',
];

// Access rules. A Space never grants or hides anything by itself: each item
// checks its own access, and the overview checks the member list.

export const canSeeItem = (item: SpaceItem, viewer: string) =>
  item.access.includes(viewer);

export const canOpenOverview = (space: Space, viewer: string) =>
  space.ownerId === viewer || space.memberIds.includes(viewer);

export const canManage = (space: Space, viewer: string) =>
  space.ownerId === viewer;

export const itemsIn = (items: SpaceItem[], spaceId: string) =>
  items.filter((item) => item.spaceId === spaceId);

/** A Space shows in your sidebar if you can open it or anything in it. */
export const inSidebar = (space: Space, items: SpaceItem[], viewer: string) =>
  canOpenOverview(space, viewer) ||
  itemsIn(items, space.id).some((item) => canSeeItem(item, viewer));
