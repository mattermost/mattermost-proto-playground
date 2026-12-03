/**
 * Data for the post attribute placement study: one channel feed and one
 * thread, rendered with each placement option, in standard and compact
 * display, with or without consecutive-post grouping. Posts use the real
 * post attribute ids so values can be edited in the Post attributes modal.
 * Every option keeps attribute values before the message text.
 */
import avatarAikoTan from '@/assets/avatars/Aiko Tan.png';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import avatarMarco from '@/assets/avatars/Marco Rinaldi.png';
import avatarSofia from '@/assets/avatars/Sofia Bauer.png';
import type { PostAttributeValue, ThreadDemoPost } from './postViewData';

export type PlacementStyle = 'chips' | 'tags' | 'labeled' | 'text' | 'ideas';

export type PlacementId =
  | 'today'
  | 'chips-header'
  | 'tags-above'
  | 'tags-header'
  | 'chips-compact-header'
  | 'a'
  | 'b'
  | 'd'
  | 'd-header'
  | 'dividers'
  | 'changes'
  | 'portion';

export type PostDisplay = 'standard' | 'compact';
export type Grouping = 'grouped' | 'every';
/** Compact only: message starts on the attributes' line, or on the next one. */
export type CompactLead = 'inline' | 'newline';

/** Where the attributes sit inside a post. */
export type AttributeSlot = 'above' | 'header' | 'none';

export interface PlacementOption {
  id: PlacementId;
  style: PlacementStyle;
  /** Short label for the position switcher. */
  label: string;
  slot: AttributeSlot;
  /**
   * Thread panel (narrow): values beside the name and time sit under the
   * hover toolbar, and labeled values don't fit there at all, so they move to
   * their own line under the header.
   */
  narrowSlot?: AttributeSlot;
}

export const PLACEMENT_STYLES: { id: PlacementStyle; label: string }[] = [
  { id: 'chips', label: 'Value chips' },
  { id: 'tags', label: 'Value tags' },
  { id: 'labeled', label: 'Labeled' },
  { id: 'text', label: 'Text' },
  { id: 'ideas', label: 'New ideas' },
];

export const PLACEMENT_OPTIONS: PlacementOption[] = [
  { id: 'today', style: 'chips', label: 'Today · Above', slot: 'above' },
  {
    id: 'chips-header',
    style: 'chips',
    label: 'F · After time',
    slot: 'header',
    narrowSlot: 'above',
  },
  { id: 'tags-above', style: 'tags', label: 'L · Above', slot: 'above' },
  {
    id: 'tags-header',
    style: 'tags',
    label: 'M · After time',
    slot: 'header',
    narrowSlot: 'above',
  },
  {
    id: 'chips-compact-header',
    style: 'chips',
    label: 'N · After time, compact',
    slot: 'header',
    narrowSlot: 'above',
  },
  { id: 'a', style: 'labeled', label: 'A · Above', slot: 'above' },
  {
    id: 'b',
    style: 'labeled',
    label: 'B · After time',
    slot: 'header',
    narrowSlot: 'above',
  },
  { id: 'd', style: 'text', label: 'D · Above', slot: 'above' },
  {
    id: 'd-header',
    style: 'text',
    label: 'D · After time',
    slot: 'header',
    narrowSlot: 'above',
  },
  {
    id: 'dividers',
    style: 'ideas',
    label: 'I · Change dividers',
    slot: 'none',
  },
  {
    id: 'changes',
    style: 'ideas',
    label: 'J · Classification + changes',
    slot: 'header',
    narrowSlot: 'above',
  },
  {
    id: 'portion',
    style: 'ideas',
    label: 'K · Portion mark',
    slot: 'header',
    narrowSlot: 'above',
  },
];

export function placementOption(id: PlacementId): PlacementOption {
  return (
    PLACEMENT_OPTIONS.find((option) => option.id === id) ?? PLACEMENT_OPTIONS[0]
  );
}

export function parsePlacement(id: string | null): PlacementId {
  return PLACEMENT_OPTIONS.some((option) => option.id === id)
    ? (id as PlacementId)
    : 'today';
}

export interface PlacementPost extends ThreadDemoPost {
  /** Minutes since midnight, used for the grouping window. */
  minutes: number;
  reactions?: { emoji: string; count: number; byCurrentUser?: boolean }[];
  /** Root post of the thread shown in the right-hand panel. */
  isThreadRoot?: boolean;
  replyCount?: number;
}

/** What the grouping rule reads from a post. Posts without minutes never group. */
export type GroupablePost = Pick<ThreadDemoPost, 'author' | 'attributes'> & {
  minutes?: number;
};

/** Same author within this many minutes, with the same attributes, groups. */
export const GROUPING_WINDOW_MINUTES = 5;

const value = (attributeId: string, valueId: string): PostAttributeValue => ({
  attributeId,
  valueId,
  overridden: true,
});

const SOFIA_PLANNING = [
  value('classification', 's'),
  value('report-type', 'rt-sitrep'),
  value('mission-phase', 'mp-plan'),
  value('caveat', 'cav-noforn'),
];

const LEONARD_ATTRIBUTES = [
  value('classification', 's'),
  value('report-type', 'rt-sitrep'),
  value('mission-phase', 'mp-exec'),
  value('engagement-tempo', 'et-elevated'),
  value('caveat', 'cav-noforn'),
  value('effects', 'fx-fires,fx-isr'),
  value('assignee', 'aiko-tan'),
];

function post(
  fields: Omit<PlacementPost, 'avatarAlt'> & { avatarAlt?: string },
): PlacementPost {
  return { avatarAlt: fields.author, ...fields };
}

export const CHANNEL_FEED: PlacementPost[] = [
  post({
    id: 'sofia-1',
    author: 'Sofia Bauer',
    avatarSrc: avatarSofia,
    timestamp: '09:12',
    minutes: 552,
    body: 'Morning SITREP is up. Convoy window holds for **0600Z**.',
    attributes: SOFIA_PLANNING,
  }),
  post({
    id: 'sofia-2',
    author: 'Sofia Bauer',
    avatarSrc: avatarSofia,
    timestamp: '09:13',
    minutes: 553,
    body: [
      'Route status:',
      '```',
      'MSR TAMPA   GREEN',
      'MSR IRISH   AMBER   sweep at 0430Z',
      '```',
    ].join('\n'),
    attributes: SOFIA_PLANNING,
  }),
  post({
    id: 'sofia-3',
    author: 'Sofia Bauer',
    avatarSrc: avatarSofia,
    timestamp: '09:15',
    minutes: 555,
    body: [
      '> Releasable summary for coalition partners',
      'Convoy window holds. Route IRISH stays amber until the sweep clears.',
    ].join('\n'),
    attributes: [
      value('classification', 's'),
      value('report-type', 'rt-sitrep'),
      value('mission-phase', 'mp-plan'),
      value('caveat', 'cav-rel-gbr'),
    ],
  }),
  post({
    id: 'marco-1',
    author: 'Marco Rinaldi',
    avatarSrc: avatarMarco,
    timestamp: '09:41',
    minutes: 581,
    body: 'Copy. Using `tempo=elevated` until Thursday, then `normal`.',
    attributes: [value('classification', 'cui')],
  }),
  post({
    id: 'leonard-1',
    author: 'Leonard Riley',
    avatarSrc: avatarLeonard,
    timestamp: '10:18',
    minutes: 618,
    body: [
      '**Ops brief** for the week: sustainment window opens *Thursday*.',
      '- Confirm `tempo` and caveats on outbound posts',
      '- Sync with Program ALPHA leadership, notes in [ALPHA sync doc](#)',
    ].join('\n'),
    attributes: LEONARD_ATTRIBUTES,
    reactions: [
      { emoji: '👍', count: 2, byCurrentUser: true },
      { emoji: '✅', count: 1 },
    ],
    isThreadRoot: true,
    replyCount: 4,
  }),
  post({
    id: 'leonard-2',
    author: 'Leonard Riley',
    avatarSrc: avatarLeonard,
    timestamp: '10:19',
    minutes: 619,
    body: ['Grid for the resupply drop:', '```', '38SMB 4488 1234', '```'].join(
      '\n',
    ),
    attributes: LEONARD_ATTRIBUTES,
  }),
  post({
    id: 'aiko-1',
    author: 'Aiko Tan',
    avatarSrc: avatarAikoTan,
    timestamp: '10:22',
    minutes: 622,
    body: 'Who owns the `ALPHA` sync notes this week?',
    attributes: [
      value('classification', 'c'),
      value('report-type', 'rt-intrep'),
    ],
  }),
];

const AIKO_REPLY = [
  value('classification', 'c'),
  value('mission-phase', 'mp-exec'),
];
const LEONARD_REPLY = [
  value('classification', 's'),
  value('report-type', 'rt-sitrep'),
  value('mission-phase', 'mp-exec'),
  value('caveat', 'cav-noforn'),
];

export const THREAD_REPLIES: PlacementPost[] = [
  post({
    id: 'reply-aiko-1',
    author: 'Aiko Tan',
    avatarSrc: avatarAikoTan,
    timestamp: '10:24',
    minutes: 624,
    body: 'Can we confirm the grid before it goes out?',
    attributes: AIKO_REPLY,
  }),
  post({
    id: 'reply-aiko-2',
    author: 'Aiko Tan',
    avatarSrc: avatarAikoTan,
    timestamp: '10:25',
    minutes: 625,
    body: '`38SMB 4488 1234` matches the overlay on my side.',
    attributes: AIKO_REPLY,
  }),
  post({
    id: 'reply-leonard-1',
    author: 'Leonard Riley',
    avatarSrc: avatarLeonard,
    timestamp: '10:27',
    minutes: 627,
    body: 'Confirmed. Pushing it to the ops log.',
    attributes: LEONARD_REPLY,
  }),
  post({
    id: 'reply-leonard-2',
    author: 'Leonard Riley',
    avatarSrc: avatarLeonard,
    timestamp: '10:28',
    minutes: 628,
    body: 'Logged as entry **2231**.',
    attributes: LEONARD_REPLY,
  }),
];

/** Stable key for a post's attribute set (order-insensitive, ignores empties). */
export function attributeKey(attributes: PostAttributeValue[]): string {
  return attributes
    .filter((row) => row.valueId !== '')
    .map((row) => `${row.attributeId}=${row.valueId}`)
    .sort()
    .join('|');
}

/**
 * A post continues the one before it (header and attributes hidden) when the
 * author is the same, it was sent within the grouping window, and every
 * attribute value is the same. Any change shows the full header again.
 */
export function continuesPrevious(
  current: GroupablePost,
  previous: GroupablePost | undefined,
): boolean {
  if (!previous) return false;
  if (current.minutes == null || previous.minutes == null) return false;
  return (
    previous.author === current.author &&
    current.minutes - previous.minutes <= GROUPING_WINDOW_MINUTES &&
    attributeKey(previous.attributes) === attributeKey(current.attributes)
  );
}

/** Portion-mark abbreviations, as used in marked documents: (S//NF). */
const CLASSIFICATION_ABBR: Record<string, string> = {
  ts: 'TS',
  s: 'S',
  c: 'C',
  cui: 'CUI',
  u: 'U',
};

const CAVEAT_ABBR: Record<string, string> = {
  'cav-noforn': 'NF',
  'cav-rel-gbr': 'REL TO GBR',
  'cav-rel-can': 'REL TO CAN',
};

export function portionMark(attributes: PostAttributeValue[]): string | null {
  const classification = attributes.find(
    (row) => row.attributeId === 'classification',
  )?.valueId;
  if (!classification) return null;
  const caveat = attributes.find(
    (row) => row.attributeId === 'caveat',
  )?.valueId;
  const parts = [CLASSIFICATION_ABBR[classification] ?? classification];
  if (caveat && CAVEAT_ABBR[caveat]) parts.push(CAVEAT_ABBR[caveat]);
  return parts.join('//');
}
