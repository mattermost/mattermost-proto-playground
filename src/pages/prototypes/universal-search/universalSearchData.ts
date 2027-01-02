import {
  getWorkspaceChannel,
  getWorkspaceUser,
  splitLeadingEmoji,
  workspaceChannels,
  workspaceCurrentUserId,
  workspacePosts,
  workspaceTeams,
  workspaceUsers,
  type FixtureChannel,
  type FixtureUser,
} from '@mattermost/compass-proto';
import { avatars } from '@/fixtures/avatarRegistry';

export type ChannelResult = {
  id: string;
  name: string;
  leadingVisual: 'public' | 'private';
  leadingEmoji?: string;
  unread?: boolean;
  mentionCount?: number;
};

export type PersonResult = {
  id: string;
  name: string;
  avatarSrc?: string;
  username?: string;
  status?: 'online' | 'away' | 'dnd' | 'offline';
};

export type RecentSearch = {
  id: string;
  label: string;
};

export type FileResult = {
  id: string;
  name: string;
  secondaryLabel: string;
  kind: 'pdf' | 'word' | 'generic';
};

export type MessageHit = {
  id: string;
  username: string;
  avatarSrc?: string;
  timestamp: string;
  channelName: string;
  body: string;
};

export type SearchTeam = {
  id: string;
  label: string;
};

export type SearchAgent = {
  id: string;
  name: string;
  avatarSrc?: string;
};

export type AgentSuggestion = {
  id: string;
  label: string;
};

const me = workspaceCurrentUserId;

const STATUS: Record<FixtureUser['presence'], PersonResult['status']> = {
  online: 'online',
  away: 'away',
  'do-not-disturb': 'dnd',
  offline: 'offline',
};

function plainPreview(text: string, max = 140): string {
  const flat = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^#+\s*/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\s*\n+\s*/g, ' ')
    .trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
}

function channelSlug(channel?: FixtureChannel): string | undefined {
  return channel?.id.split('/').pop();
}

function toPerson(user: FixtureUser): PersonResult {
  return {
    id: user.id,
    name: user.displayName,
    avatarSrc: avatars[user.id],
    username: `@${user.username}`,
    status: STATUS[user.presence],
  };
}

function toChannelResult(channel: FixtureChannel): ChannelResult {
  const { emoji, name } = splitLeadingEmoji(channel.name);
  return {
    id: channel.id,
    name,
    leadingVisual: channel.type === 'private' ? 'private' : 'public',
    leadingEmoji: emoji,
    unread: Boolean(channel.unreadCount),
    mentionCount: channel.mentionCount || undefined,
  };
}

function fileKind(extension: string): FileResult['kind'] {
  if (extension === 'pdf') return 'pdf';
  if (extension === 'doc' || extension === 'docx') return 'word';
  return 'generic';
}

const myChannels = workspaceChannels.filter(
  (c) =>
    c.memberIds?.includes(me) && (c.type === 'public' || c.type === 'private'),
);

const dmPeople = workspaceChannels
  .filter((c) => c.type === 'direct' && c.memberIds?.includes(me))
  .map((c) => c.memberIds?.find((id) => id !== me))
  .map((id) => (id ? getWorkspaceUser(id) : undefined))
  .filter((u): u is FixtureUser => !!u && !u.isBot)
  .map(toPerson);

const others = workspaceUsers
  .filter((u) => u.id !== me && !u.isBot)
  .map(toPerson);

const peopleByContact = [
  ...dmPeople,
  ...others.filter((o) => !dmPeople.some((d) => d.id === o.id)),
];

export const UNREAD_CHANNELS: ChannelResult[] = myChannels
  .filter((c) => c.unreadCount)
  .slice(0, 3)
  .map(toChannelResult);

export const RECENT_CHANNELS: ChannelResult[] = myChannels
  .filter((c) => !c.unreadCount)
  .slice(0, 6)
  .map(toChannelResult);

export const CHANNEL_TYPING_RESULTS: ChannelResult[] =
  myChannels.map(toChannelResult);

export const RECENT_MESSAGE_SEARCHES: RecentSearch[] = [
  { id: 'm1', label: 'incident' },
  { id: 'm2', label: 'in:inc-1281-credential-comp triage' },
  { id: 'm3', label: 'from:jthomas postmortem' },
  { id: 'm4', label: 'Okta MFA' },
];

export const MESSAGE_MODIFIERS = [
  'From:',
  'In:',
  'On:',
  'Before:',
  'After:',
  '-',
  '""',
] as const;

export const ALL_MODIFIERS = ['From:', 'In:', 'Ext:'] as const;

export const SEARCH_TEAMS: SearchTeam[] = [
  { id: 'all', label: 'All teams' },
  ...workspaceTeams.map((team) => ({ id: team.id, label: team.name })),
];

export const MESSAGE_FILTER_OPTIONS = peopleByContact.slice(0, 6).map((p) => ({
  id: p.id,
  label: p.name,
  secondaryLabel: p.username ?? '',
}));

export const ACTIVE_CHANNEL_FILTER = {
  label: 'In:',
  value: 'security-alerts',
};

export const SEARCH_AGENTS: SearchAgent[] = [
  { id: 'matty', name: 'Matty', avatarSrc: avatars['matty'] },
  { id: 'code', name: 'Code' },
  { id: 'writer', name: 'Writer' },
  { id: 'analyst', name: 'Analyst' },
];

export const AGENT_SUGGESTED_PROMPTS: AgentSuggestion[] = [
  { id: 'ap1', label: 'Summarize unread messages in ~security-alerts' },
  {
    id: 'ap2',
    label: 'What decisions were made in ~inc-1281-credential-comp?',
  },
  {
    id: 'ap3',
    label: 'Find open action items from ~incident-status-updates this week',
  },
  {
    id: 'ap4',
    label: 'Who worked on the latest credential compromise incident?',
  },
];

export const RECENT_AGENT_SEARCHES: RecentSearch[] = [
  { id: 'as1', label: 'Summarize what I missed in my unread channels' },
  { id: 'as2', label: 'Which alerts are still open?' },
  { id: 'as3', label: 'postmortem retro action items' },
];

export const MESSAGE_HITS: MessageHit[] = workspacePosts
  .filter((p) => !p.kind || p.kind === 'bot-reply')
  .map((p) => {
    const author = getWorkspaceUser(p.userId);
    const channel = getWorkspaceChannel(p.channelId);
    return {
      id: p.id,
      username: author?.displayName ?? p.userId,
      avatarSrc: avatars[p.userId],
      timestamp: p.timestamp,
      channelName: channel
        ? (channelSlug(channel) ?? channel.name)
        : p.channelId,
      body: plainPreview(p.text),
    };
  });

export const RECENT_FILE_SEARCHES: RecentSearch[] = [
  { id: 'fs1', label: 'report' },
  { id: 'fs2', label: 'ext:pdf' },
  { id: 'fs3', label: 'ioc' },
];

export const RECENT_FILES: FileResult[] = workspacePosts
  .filter((p) => p.files?.length)
  .flatMap((p) => {
    const channel = getWorkspaceChannel(p.channelId);
    const slug = channelSlug(channel) ?? p.channelId;
    return (p.files ?? []).map((file) => ({
      id: `${p.id}/${file.name}`,
      name: file.name,
      secondaryLabel: `${slug} · ${p.timestamp}`,
      kind: fileKind(file.extension),
    }));
  });

export const FILE_MODIFIERS = [
  'From:',
  'In:',
  'Ext:',
  'After:',
  'Before:',
] as const;

export const PEOPLE_MOST_CHATTED: PersonResult[] = peopleByContact.slice(0, 3);

export const PEOPLE_FREQUENT: PersonResult[] = peopleByContact.slice(0, 6);

export const PEOPLE_RECENT: PersonResult[] = peopleByContact.slice(6, 12);

export const PEOPLE_TYPING_RESULTS: PersonResult[] = others;

export const ACTIVE_CHANNEL_NAME = 'Security Alerts';

export function matchesQuery(query: string, values: string[]) {
  const needle = query.trim().toLowerCase();
  if (!needle) return false;
  return values.some((value) => value.toLowerCase().includes(needle));
}

function uniqueById<T extends { id: string }>(items: T[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

const QUESTION_PREFIX = /^(who|what|where|when|why|how|summarize|find)\b/i;
const INLINE_MODIFIER = /(^|\s)(from:|in:|on:|before:|after:|ext:|-)|"/i;
const STOP_WORDS = new Set([
  'about',
  'after',
  'before',
  'could',
  'decide',
  'decided',
  'from',
  'have',
  'into',
  'made',
  'more',
  'should',
  'some',
  'that',
  'them',
  'then',
  'there',
  'these',
  'they',
  'this',
  'were',
  'what',
  'when',
  'where',
  'which',
  'with',
  'would',
]);

export function queryWords(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .replace(/[?!.,]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function isQuestionQuery(query: string): boolean {
  const trimmed = query.trim();
  if (!trimmed) return false;
  return trimmed.endsWith('?') || QUESTION_PREFIX.test(trimmed);
}

export function hasInlineModifiers(query: string): boolean {
  return INLINE_MODIFIER.test(query);
}

export function shouldAutoSummarize(query: string): boolean {
  const words = queryWords(query);
  return isQuestionQuery(query) || words.length >= 3;
}

export function matchesMessageQuery(query: string, values: string[]): boolean {
  if (matchesQuery(query, values)) return true;
  const words = queryWords(query).filter(
    (word) => word.length >= 4 && !STOP_WORDS.has(word),
  );
  if (words.length === 0) return false;
  const haystack = values.join(' ').toLowerCase();
  return words.some((word) => haystack.includes(word));
}

export function isHighConfidenceJump(
  query: string,
  hasChips: boolean,
  matches: { channels: ChannelResult[]; people: PersonResult[] },
): boolean {
  if (hasChips || hasInlineModifiers(query) || isQuestionQuery(query)) {
    return false;
  }
  const words = queryWords(query);
  if (words.length === 0 || words.length >= 4) return false;

  const matchesAllWords = (candidate: string) => {
    const normalized = candidate.toLowerCase();
    return words.every((word) => normalized.includes(word));
  };

  return (
    matches.channels.some((channel) => matchesAllWords(channel.name)) ||
    matches.people.some((person) =>
      matchesAllWords(`${person.name} ${person.username ?? ''}`),
    )
  );
}

export function getAllSceneDefaultIndex(
  query: string,
  chips: { label: string }[],
  entityCap = 3,
): number {
  const trimmed = query.trim();
  if (!trimmed) return 0;

  const matches = allSearchMatches(trimmed);
  const hasExtChip = chips.some((chip) =>
    chip.label.toLowerCase().startsWith('ext:'),
  );
  const visibleChannels = hasExtChip
    ? []
    : matches.channels.slice(0, entityCap);
  const visiblePeople = hasExtChip ? [] : matches.people.slice(0, entityCap);
  const visibleFiles = matches.files.slice(0, entityCap);

  if (
    isHighConfidenceJump(trimmed, chips.length > 0, {
      channels: visibleChannels,
      people: visiblePeople,
    })
  ) {
    return 0;
  }

  return visibleChannels.length + visiblePeople.length + visibleFiles.length;
}

export function allSearchMatches(query: string) {
  return {
    channels: uniqueById([
      ...UNREAD_CHANNELS,
      ...RECENT_CHANNELS,
      ...CHANNEL_TYPING_RESULTS,
    ]).filter((channel) => matchesQuery(query, [channel.name])),
    files: RECENT_FILES.filter((file) =>
      matchesQuery(query, [file.name, file.secondaryLabel]),
    ),
    people: uniqueById([
      ...PEOPLE_MOST_CHATTED,
      ...PEOPLE_FREQUENT,
      ...PEOPLE_RECENT,
      ...PEOPLE_TYPING_RESULTS,
    ]).filter((person) =>
      matchesQuery(query, [person.name, person.username ?? '']),
    ),
  };
}
