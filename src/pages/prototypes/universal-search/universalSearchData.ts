import avatarAiko from '@/assets/avatars/Aiko Tan.png';
import avatarArjun from '@/assets/avatars/Arjun Patel.png';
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

export type ChannelResult = {
  id: string;
  name: string;
  leadingVisual: 'public' | 'private';
  unread?: boolean;
  mentionCount?: number;
};

export type PersonResult = {
  id: string;
  name: string;
  avatarSrc: string;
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
  avatarSrc: string;
  timestamp: string;
  channelName: string;
  body: string;
};

export const UNREAD_CHANNELS: ChannelResult[] = [
  {
    id: 'ux-design',
    name: 'ux-design',
    leadingVisual: 'public',
    unread: true,
    mentionCount: 3,
  },
  {
    id: 'releases',
    name: 'releases',
    leadingVisual: 'public',
    unread: true,
  },
  {
    id: 'security',
    name: 'security',
    leadingVisual: 'private',
    unread: true,
    mentionCount: 1,
  },
];

export const RECENT_CHANNELS: ChannelResult[] = [
  {
    id: 'town-square',
    name: 'town-square',
    leadingVisual: 'public',
  },
  {
    id: 'off-topic',
    name: 'off-topic',
    leadingVisual: 'public',
  },
  {
    id: 'design-crit',
    name: 'design-crit',
    leadingVisual: 'private',
  },
  {
    id: 'platform',
    name: 'platform',
    leadingVisual: 'public',
  },
  {
    id: 'customers',
    name: 'customers',
    leadingVisual: 'private',
  },
];

export const CHANNEL_TYPING_RESULTS: ChannelResult[] = [
  {
    id: 'ux-design',
    name: 'ux-design',
    leadingVisual: 'public',
  },
  {
    id: 'design-crit',
    name: 'design-crit',
    leadingVisual: 'private',
  },
  {
    id: 'design-system',
    name: 'design-system',
    leadingVisual: 'public',
  },
  {
    id: 'design-ops',
    name: 'design-ops',
    leadingVisual: 'public',
  },
  {
    id: 'design-research',
    name: 'design-research',
    leadingVisual: 'private',
  },
];

export const RECENT_MESSAGE_SEARCHES: RecentSearch[] = [
  { id: 'm1', label: 'launch checklist' },
  { id: 'm2', label: 'in:ux-design accessibility' },
  { id: 'm3', label: 'from:sofia Figma' },
  { id: 'm4', label: 'onboarding FAQ' },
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

export type SearchTeam = {
  id: string;
  label: string;
};

export const SEARCH_TEAMS: SearchTeam[] = [
  { id: 'all', label: 'All teams' },
  { id: 'core-product', label: 'Core Product' },
  { id: 'design', label: 'Design' },
];

export const MESSAGE_FILTER_OPTIONS = [
  { id: 'f1', label: 'Sofia Bauer', secondaryLabel: '@sofia' },
  { id: 'f2', label: 'Marco Rinaldi', secondaryLabel: '@marco' },
  { id: 'f3', label: 'Leonard Riley', secondaryLabel: '@leonard' },
  { id: 'f4', label: 'Emma Novak', secondaryLabel: '@emma' },
];

export const ACTIVE_CHANNEL_FILTER = {
  label: 'In:',
  value: 'ux-design',
};

export type SearchAgent = {
  id: string;
  name: string;
  avatarSrc: string;
};

export type AgentSuggestion = {
  id: string;
  label: string;
};

export const SEARCH_AGENTS: SearchAgent[] = [
  { id: 'aiko', name: 'Aiko', avatarSrc: avatarAiko },
  { id: 'arjun', name: 'Arjun', avatarSrc: avatarArjun },
  { id: 'emma', name: 'Emma', avatarSrc: avatarEmma },
];

export const AGENT_SUGGESTED_PROMPTS: AgentSuggestion[] = [
  { id: 'ap1', label: 'Summarize unread messages in ~ux-design' },
  { id: 'ap2', label: 'What decisions were made about the launch checklist?' },
  { id: 'ap3', label: 'Find open action items from ~releases this week' },
  { id: 'ap4', label: 'Draft a status update from recent ~platform threads' },
];

export const RECENT_AGENT_SEARCHES: RecentSearch[] = [
  { id: 'as1', label: 'launch checklist owners' },
  { id: 'as2', label: 'Q3 roadmap blockers' },
  { id: 'as3', label: 'onboarding accessibility feedback' },
];

export const MESSAGE_HITS: MessageHit[] = [
  {
    id: 'hit1',
    username: 'Sofia Bauer',
    avatarSrc: avatarSofia,
    timestamp: '9:14 AM',
    channelName: 'ux-design',
    body: 'Updated the launch checklist with the new onboarding screens — review before Friday.',
  },
  {
    id: 'hit2',
    username: 'Marco Rinaldi',
    avatarSrc: avatarMarco,
    timestamp: 'Yesterday',
    channelName: 'releases',
    body: 'Can we keep the launch checklist in Releases so support can find it?',
  },
  {
    id: 'hit3',
    username: 'Leonard Riley',
    avatarSrc: avatarLeonard,
    timestamp: 'Mon',
    channelName: 'ux-design',
    body: 'Pinned the launch checklist to this channel for the next two sprints.',
  },
  {
    id: 'hit4',
    username: 'Sofia Bauer',
    avatarSrc: avatarSofia,
    timestamp: 'Tue',
    channelName: 'design-crit',
    body: 'Decision on onboarding: keep the 3-step checklist collapsible and default to All mode in search.',
  },
  {
    id: 'hit5',
    username: 'Marco Rinaldi',
    avatarSrc: avatarMarco,
    timestamp: 'Wed',
    channelName: 'releases',
    body: 'Releases v10.4 cut is green — onboarding telemetry dashboard is live.',
  },
];

export const RECENT_FILE_SEARCHES: RecentSearch[] = [
  { id: 'fs1', label: 'brand guidelines' },
  { id: 'fs2', label: 'ext:pdf roadmap' },
  { id: 'fs3', label: 'Q3 planning' },
];

export const RECENT_FILES: FileResult[] = [
  {
    id: 'file1',
    name: 'Compass_Brand_Guidelines.pdf',
    secondaryLabel: 'ux-design · Yesterday',
    kind: 'pdf',
  },
  {
    id: 'file2',
    name: 'Q3_Roadmap.docx',
    secondaryLabel: 'releases · Mon',
    kind: 'word',
  },
  {
    id: 'file3',
    name: 'Onboarding_flows.fig',
    secondaryLabel: 'design-crit · Last week',
    kind: 'generic',
  },
  {
    id: 'file4',
    name: 'Support_macros.pdf',
    secondaryLabel: 'customers · Last week',
    kind: 'pdf',
  },
  {
    id: 'file5',
    name: 'Design_Tokens_v2.pdf',
    secondaryLabel: 'design-system · Yesterday',
    kind: 'pdf',
  },
  {
    id: 'file6',
    name: 'Releases_v10_4_Notes.docx',
    secondaryLabel: 'releases · Tue',
    kind: 'word',
  },
];

export const FILE_MODIFIERS = [
  'From:',
  'In:',
  'Ext:',
  'After:',
  'Before:',
] as const;

export const PEOPLE_MOST_CHATTED: PersonResult[] = [
  {
    id: 'sofia',
    name: 'Sofia Bauer',
    avatarSrc: avatarSofia,
    status: 'online',
  },
  {
    id: 'marco',
    name: 'Marco Rinaldi',
    avatarSrc: avatarMarco,
    status: 'away',
  },
  {
    id: 'leonard',
    name: 'Leonard Riley',
    avatarSrc: avatarLeonard,
    status: 'online',
  },
];

export const PEOPLE_FREQUENT: PersonResult[] = [
  {
    id: 'cody',
    name: 'Cody Fisher',
    avatarSrc: avatarDarius,
    status: 'online',
  },
  {
    id: 'arvind',
    name: 'Arvind Balaram',
    avatarSrc: avatarArjun,
    status: 'online',
  },
  {
    id: 'leslie',
    name: 'Leslie Alexander',
    avatarSrc: avatarDanielle,
    status: 'online',
  },
  {
    id: 'devon',
    name: 'Devon Robinson',
    avatarSrc: avatarEthan,
    status: 'away',
  },
  {
    id: 'robert',
    name: 'Robert Fox',
    avatarSrc: avatarMarco,
    status: 'dnd',
  },
  {
    id: 'arlene',
    name: 'Arlene McCoy',
    avatarSrc: avatarAiko,
    status: 'away',
  },
];

export const PEOPLE_RECENT: PersonResult[] = [
  {
    id: 'wade',
    name: 'Wade Warren',
    username: '@Wade.Warren',
    avatarSrc: avatarLeonard,
  },
  {
    id: 'jenny',
    name: 'Jenny Wilson',
    username: '@Jenny.Wilson',
    avatarSrc: avatarEmma,
  },
  {
    id: 'floyd',
    name: 'Floyd Miles',
    username: '@Floyd.Miles',
    avatarSrc: avatarDavid,
  },
  {
    id: 'jane',
    name: 'Jane Cooper',
    username: '@Jane.Cooper',
    avatarSrc: avatarIsabella,
  },
  {
    id: 'cody-recent',
    name: 'Cody Fisher',
    username: '@Cody.Fisher',
    avatarSrc: avatarDarius,
  },
  {
    id: 'albert',
    name: 'Albert Flores',
    username: '@Albert.Flores',
    avatarSrc: avatarLukas,
  },
  {
    id: 'jacob',
    name: 'Jacob Jones',
    username: '@Jacob.Jones',
    avatarSrc: avatarLeila,
  },
];

export const PEOPLE_TYPING_RESULTS: PersonResult[] = [
  {
    id: 'sofia',
    name: 'Sofia Bauer',
    avatarSrc: avatarSofia,
    status: 'online',
  },
  {
    id: 'ethan',
    name: 'Ethan Brooks',
    avatarSrc: avatarEthan,
    status: 'offline',
  },
  {
    id: 'isabella',
    name: 'Isabella Cruz',
    avatarSrc: avatarIsabella,
    status: 'online',
  },
];

export const ACTIVE_CHANNEL_NAME = 'UX Design';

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
