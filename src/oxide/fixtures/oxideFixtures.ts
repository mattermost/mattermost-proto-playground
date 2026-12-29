/**
 * Demo data for Oxide prototypes: one signed-in server with two teams, a
 * second server, people, channels in sidebar categories, and posts with
 * threads, reactions and outbox states. Fake data, real shapes: prototypes
 * read these instead of inventing their own, and can spread-and-override.
 */
import avatarAiko from '@/assets/avatars/Aiko Tan.png';
import avatarDanielle from '@/assets/avatars/Danielle Okoro.png';
import avatarDarius from '@/assets/avatars/Darius Cole.png';
import avatarDavid from '@/assets/avatars/David Liang.png';
import avatarEmma from '@/assets/avatars/Emma Novak.png';
import avatarEthan from '@/assets/avatars/Ethan Brooks.png';
import avatarIsabella from '@/assets/avatars/Isabella Cruz.png';
import avatarLeila from '@/assets/avatars/Leila Haddad.png';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import avatarLukas from '@/assets/avatars/Lukas Meyer.png';
import avatarMarco from '@/assets/avatars/Marco Rinaldi.png';
import avatarSofia from '@/assets/avatars/Sofia Bauer.png';
import sampleImage from '@/assets/images/sample-image.jpg';
import type { OxideChannelKind, OxideDelivery, OxidePresence } from '../types';

// ─── Servers and teams ────────────────────────────────────────────────────────

export interface OxideServer {
  id: string;
  name: string;
  host: string;
  /** Tile initials on the servers list and drawer. */
  initials: string;
  signedIn: boolean;
}

export const OXIDE_SERVERS: OxideServer[] = [
  {
    id: 'ops',
    name: 'Ops Command',
    host: 'chat.opscommand.example',
    initials: 'OC',
    signedIn: true,
  },
  {
    id: 'field',
    name: 'Field Unit East',
    host: 'mm.fieldeast.example',
    initials: 'FE',
    signedIn: false,
  },
];

export interface OxideTeam {
  id: string;
  name: string;
  initials: string;
  description?: string;
  /** Unread mentions in this team (team switcher / rail badge). */
  mentions?: number;
  unread?: boolean;
  /** False for open teams you can join; they are not in the team switcher. */
  joined?: boolean;
}

export const OXIDE_TEAMS: OxideTeam[] = [
  {
    id: 'ops',
    name: 'Operations',
    initials: 'Op',
    description: 'Watch floor, incidents and logistics',
  },
  {
    id: 'logistics',
    name: 'Logistics',
    initials: 'Lo',
    description: 'Supply, transport and depots',
    mentions: 2,
  },
  {
    id: 'training',
    name: 'Training',
    initials: 'Tr',
    description: 'Exercises and readiness',
    unread: true,
  },
  {
    id: 'exercise',
    name: 'Exercise Control',
    initials: 'Ex',
    description: 'Open team · planning cell',
    joined: false,
  },
];

// ─── People ───────────────────────────────────────────────────────────────────

export interface OxideUser {
  id: string;
  name: string;
  username: string;
  avatar?: string;
  presence: OxidePresence;
  position?: string;
}

export const OXIDE_ME: OxideUser = {
  id: 'me',
  name: 'Leonard Riley',
  username: 'leonard.riley',
  avatar: avatarLeonard,
  presence: 'online',
  position: 'Watch officer',
};

export const OXIDE_USERS: Record<string, OxideUser> = {
  me: OXIDE_ME,
  aiko: {
    id: 'aiko',
    name: 'Aiko Tan',
    username: 'aiko.tan',
    avatar: avatarAiko,
    presence: 'online',
    position: 'Duty officer',
  },
  marco: {
    id: 'marco',
    name: 'Marco Rinaldi',
    username: 'marco.rinaldi',
    avatar: avatarMarco,
    presence: 'away',
    position: 'Logistics lead',
  },
  danielle: {
    id: 'danielle',
    name: 'Danielle Okoro',
    username: 'danielle.okoro',
    avatar: avatarDanielle,
    presence: 'online',
    position: 'Field team lead',
  },
  darius: {
    id: 'darius',
    name: 'Darius Cole',
    username: 'darius.cole',
    avatar: avatarDarius,
    presence: 'dnd',
  },
  david: {
    id: 'david',
    name: 'David Liang',
    username: 'david.liang',
    avatar: avatarDavid,
    presence: 'offline',
  },
  emma: {
    id: 'emma',
    name: 'Emma Novak',
    username: 'emma.novak',
    avatar: avatarEmma,
    presence: 'online',
    position: 'Comms officer',
  },
  ethan: {
    id: 'ethan',
    name: 'Ethan Brooks',
    username: 'ethan.brooks',
    avatar: avatarEthan,
    presence: 'online',
  },
  isabella: {
    id: 'isabella',
    name: 'Isabella Cruz',
    username: 'isabella.cruz',
    avatar: avatarIsabella,
    presence: 'away',
  },
  leila: {
    id: 'leila',
    name: 'Leila Haddad',
    username: 'leila.haddad',
    avatar: avatarLeila,
    presence: 'online',
  },
  lukas: {
    id: 'lukas',
    name: 'Lukas Meyer',
    username: 'lukas.meyer',
    avatar: avatarLukas,
    presence: 'offline',
  },
  sofia: {
    id: 'sofia',
    name: 'Sofia Bauer',
    username: 'sofia.bauer',
    avatar: avatarSofia,
    presence: 'online',
  },
};

export function oxideUser(id: string): OxideUser {
  return OXIDE_USERS[id] ?? OXIDE_ME;
}

// ─── Channels ─────────────────────────────────────────────────────────────────

export interface OxideChannel {
  id: string;
  kind: OxideChannelKind;
  /** Display name (for a DM, the other person's name). */
  name: string;
  /** DM partner, for the avatar and presence. */
  userId?: string;
  /** GM members (excluding me). */
  memberIds?: string[];
  memberCount?: number;
  purpose?: string;
  unread?: boolean;
  mentions?: number;
  muted?: boolean;
  /** An unsent draft in the composer. */
  draft?: boolean;
  /** A post in this channel failed to send. */
  failedSend?: boolean;
  /** A call is running in this channel. */
  callActive?: boolean;
  /** Pinned for prefetch on slow links. */
  prefetch?: boolean;
}

export const OXIDE_CHANNELS: Record<string, OxideChannel> = {
  'incident-response': {
    id: 'incident-response',
    kind: 'private',
    name: 'Incident Response',
    memberCount: 18,
    purpose: 'Active incidents only. Use threads for each incident.',
    unread: true,
    mentions: 2,
  },
  'field-reports': {
    id: 'field-reports',
    kind: 'public',
    name: 'Field Reports',
    memberCount: 42,
    purpose: 'Sitreps from teams in the field.',
    unread: true,
    prefetch: true,
  },
  'town-square': {
    id: 'town-square',
    kind: 'public',
    name: 'Town Square',
    memberCount: 128,
  },
  'watch-floor': {
    id: 'watch-floor',
    kind: 'public',
    name: 'Watch Floor',
    memberCount: 24,
    draft: true,
  },
  logistics: {
    id: 'logistics',
    kind: 'public',
    name: 'Logistics',
    memberCount: 31,
    callActive: true,
  },
  'comms-check': {
    id: 'comms-check',
    kind: 'public',
    name: 'Comms Check',
    memberCount: 56,
    muted: true,
    unread: true,
  },
  'off-topic': {
    id: 'off-topic',
    kind: 'public',
    name: 'Off-Topic',
    memberCount: 117,
  },
  'dm-aiko': {
    id: 'dm-aiko',
    kind: 'direct',
    name: 'Aiko Tan',
    userId: 'aiko',
    mentions: 1,
  },
  'dm-marco': {
    id: 'dm-marco',
    kind: 'direct',
    name: 'Marco Rinaldi',
    userId: 'marco',
  },
  'dm-emma': {
    id: 'dm-emma',
    kind: 'direct',
    name: 'Emma Novak',
    userId: 'emma',
    failedSend: true,
  },
  'gm-field': {
    id: 'gm-field',
    kind: 'group',
    name: 'Danielle Okoro, Ethan Brooks, Leila Haddad',
    memberIds: ['danielle', 'ethan', 'leila'],
    memberCount: 4,
    unread: true,
  },
};

export function oxideChannel(id: string): OxideChannel {
  return OXIDE_CHANNELS[id] ?? OXIDE_CHANNELS['town-square'];
}

// ─── Calls ────────────────────────────────────────────────────────────────────

/** Someone in a call (core `CallParticipantUi`). */
export interface OxideCallParticipant {
  userId: string;
  muted: boolean;
  /** When the hand went up (ms); unset when lowered. */
  raisedHandAt?: number;
  /** Emoji shown on the tile for a few seconds after a reaction. */
  reaction?: string;
}

/** A call already running in a channel when the prototype opens. */
export interface OxideRunningCall {
  channelId: string;
  /** Minutes before load that it started (the timer counts from here). */
  startedMinutesAgo: number;
  hostId: string;
  participants: OxideCallParticipant[];
}

/** Logistics has a call going (its row shows the call glyph). */
export const OXIDE_RUNNING_CALLS: OxideRunningCall[] = [
  {
    channelId: 'logistics',
    startedMinutesAgo: 12,
    hostId: 'marco',
    participants: [
      { userId: 'marco', muted: false },
      { userId: 'sofia', muted: false },
      { userId: 'lukas', muted: true },
      { userId: 'david', muted: true, raisedHandAt: 1 },
      { userId: 'isabella', muted: true },
    ],
  },
];

export interface OxideCategory {
  id: string;
  /** Shown uppercase by the sidebar. */
  name: string;
  channelIds: string[];
}

/**
 * Sidebar categories. A favorite appears only under Favorites, never also in
 * its home category.
 */
export const OXIDE_CATEGORIES: OxideCategory[] = [
  {
    id: 'favorites',
    name: 'Favorites',
    channelIds: ['incident-response', 'dm-aiko'],
  },
  {
    id: 'channels',
    name: 'Channels',
    channelIds: [
      'field-reports',
      'watch-floor',
      'logistics',
      'comms-check',
      'town-square',
      'off-topic',
    ],
  },
  {
    id: 'dms',
    name: 'Direct messages',
    channelIds: ['gm-field', 'dm-marco', 'dm-emma'],
  },
];

// ─── Posts ────────────────────────────────────────────────────────────────────

export interface OxideReaction {
  emoji: string;
  count: number;
  byMe?: boolean;
}

export interface OxidePost {
  id: string;
  channelId: string;
  userId: string;
  /** Plain text; `@username` is drawn as a mention. */
  body: string;
  /** Display time, e.g. "9:41 AM". */
  time: string;
  /** Date separator label for the first post of a day ("Today"). */
  day?: string;
  /** Set on replies. */
  rootId?: string;
  reactions?: OxideReaction[];
  /** An image attachment (gated by the network posture). */
  image?: { name: string; size: string; src?: string };
  /**
   * Outbox state of my own posts. Every send goes through the core's
   * ordered outbox: Queued → Sending → Sent, or Failed.
   */
  delivery?: OxideDelivery;
  saved?: boolean;
  pinned?: boolean;
  /** System message (join/leave, header change). */
  system?: boolean;
  priority?: 'important' | 'urgent';
  edited?: boolean;
}

export const OXIDE_POSTS: OxidePost[] = [
  // Incident Response
  {
    id: 'ir-1',
    channelId: 'incident-response',
    userId: 'aiko',
    body: 'Opening INC-2207: relay site Bravo lost uplink at 06:12. Backup radio link is up but at reduced capacity.',
    time: '6:20 AM',
    day: 'Today',
    priority: 'urgent',
    reactions: [{ emoji: '👀', count: 4 }],
  },
  {
    id: 'ir-2',
    channelId: 'incident-response',
    userId: 'danielle',
    body: 'Field team is 20 minutes out from Bravo. Will report on arrival.',
    time: '6:31 AM',
    reactions: [{ emoji: '👍', count: 3, byMe: true }],
  },
  {
    id: 'ir-3',
    channelId: 'incident-response',
    userId: 'emma',
    body: 'Photo from the mast. Cable run looks cut about 2 m above the junction box.',
    time: '7:05 AM',
    image: { name: 'bravo-mast.jpg', size: '2.4 MB', src: sampleImage },
  },
  {
    id: 'ir-4',
    channelId: 'incident-response',
    userId: 'aiko',
    body: '@leonard.riley can you confirm the spare cable is on the 09:00 convoy?',
    time: '7:12 AM',
  },
  {
    id: 'ir-5',
    channelId: 'incident-response',
    userId: 'me',
    body: 'Confirmed with Logistics. Two spools on the convoy, ETA 10:40.',
    time: '7:20 AM',
    delivery: 'sent',
  },
  // Thread on ir-1
  {
    id: 'ir-1-r1',
    channelId: 'incident-response',
    rootId: 'ir-1',
    userId: 'marco',
    body: 'Rerouting Bravo traffic through Charlie for now.',
    time: '6:24 AM',
  },
  {
    id: 'ir-1-r2',
    channelId: 'incident-response',
    rootId: 'ir-1',
    userId: 'darius',
    body: 'Charlie is holding at 60% load. We have headroom for a few hours.',
    time: '6:40 AM',
  },
  {
    id: 'ir-1-r3',
    channelId: 'incident-response',
    rootId: 'ir-1',
    userId: 'aiko',
    body: 'Thanks. Next update at 08:00 or when the field team reports.',
    time: '6:52 AM',
  },
  // Field Reports
  {
    id: 'fr-1',
    channelId: 'field-reports',
    userId: 'danielle',
    body: 'Sitrep 0700: all teams accounted for. Road to Bravo is passable, light snow.',
    time: '7:02 AM',
    day: 'Today',
  },
  {
    id: 'fr-2',
    channelId: 'field-reports',
    userId: 'leila',
    body: 'Depot 3 generator test passed. Fuel at 78%.',
    time: '7:30 AM',
    reactions: [{ emoji: '✅', count: 2 }],
  },
  // Town Square
  {
    id: 'ts-1',
    channelId: 'town-square',
    userId: 'sofia',
    body: 'Reminder: radio net check at 12:00 on all channels.',
    time: 'Yesterday',
    day: 'Yesterday',
    pinned: true,
  },
  {
    id: 'ts-2',
    channelId: 'town-square',
    userId: 'me',
    body: 'joined the channel.',
    time: '8:01 AM',
    day: 'Today',
    system: true,
  },
  // DMs
  {
    id: 'dm-aiko-1',
    channelId: 'dm-aiko',
    userId: 'aiko',
    body: 'Can you take the 14:00 brief? @leonard.riley',
    time: '7:45 AM',
    day: 'Today',
  },
  {
    id: 'dm-emma-1',
    channelId: 'dm-emma',
    userId: 'emma',
    body: 'Sending the mast photos now.',
    time: '7:00 AM',
    day: 'Today',
  },
  {
    id: 'dm-emma-2',
    channelId: 'dm-emma',
    userId: 'me',
    body: 'Got them. Forwarding to the vendor.',
    time: '7:08 AM',
    delivery: 'failed',
  },
  {
    id: 'gm-field-1',
    channelId: 'gm-field',
    userId: 'ethan',
    body: 'Convoy is rolling. Next check-in at Kilo.',
    time: '8:15 AM',
    day: 'Today',
  },
  {
    id: 'logistics-1',
    channelId: 'logistics',
    userId: 'marco',
    body: 'Starting the convoy call now, join if you are tracking Bravo.',
    time: '8:30 AM',
    day: 'Today',
  },
  {
    id: 'saved-1',
    channelId: 'watch-floor',
    userId: 'isabella',
    body: 'Shift handover checklist: radios, generator log, convoy board, incident board.',
    time: 'Mon',
    day: 'Monday',
    saved: true,
    pinned: true,
  },
];

/** Root posts (and system posts) of a channel, oldest first. */
export function channelPosts(posts: OxidePost[], channelId: string) {
  return posts.filter((p) => p.channelId === channelId && !p.rootId);
}

/** Replies to a root post, oldest first. */
export function threadReplies(posts: OxidePost[], rootId: string) {
  return posts.filter((p) => p.rootId === rootId);
}

/** Distinct reply authors, most recent first, for thread footers. */
export function threadParticipants(posts: OxidePost[], rootId: string) {
  const ids: string[] = [];
  for (const reply of threadReplies(posts, rootId).reverse()) {
    if (!ids.includes(reply.userId)) ids.push(reply.userId);
  }
  return ids.map(oxideUser);
}
