import {
  ATTR_TYPE_OPTIONS,
  isChannelDisplayHidden,
  postDisplayIncludes,
  resolveInheritMode,
  resolvePostDisplayMode,
  type AttrType,
  type DisplayWhere,
  type HubAttribute,
  type ResourceConfig,
} from '@/pages/AttributeManagementHub/hubData';
import avatarAikoTan from '@/assets/avatars/Aiko Tan.png';
import avatarMarco from '@/assets/avatars/Marco Rinaldi.png';
import avatarSofia from '@/assets/avatars/Sofia Bauer.png';
import { CHANNEL_ATTRIBUTES } from './channelData';
import { composerAssigneeById } from './composerAssignees';
import { TEAM_ATTRIBUTES } from './teamData';

export interface PostAttributeValue {
  attributeId: string;
  valueId: string;
  /** Author changed the value away from the channel default. */
  overridden: boolean;
}

/** Ad-hoc attribute added on a single post (thread sidebar flow). */
export interface PostCustomAttribute {
  id: string;
  name: string;
  type: AttrType;
  values: { id: string; label: string }[];
  selectedValueId: string;
  showWhere?: DisplayWhere[];
}

/** Default post display surfaces when a binding has no showWhere. */
export const DEFAULT_POST_DISPLAY: DisplayWhere[] = ['Header', 'Composer'];

/** Normalize binding/override showWhere to Header + Composer for post UI. */
export function seedPostShowWhere(showWhere?: DisplayWhere[]): DisplayWhere[] {
  if (!showWhere || isChannelDisplayHidden(showWhere)) {
    return [...DEFAULT_POST_DISPLAY];
  }
  const next: DisplayWhere[] = [];
  if (showWhere.includes('Header')) next.push('Header');
  if (showWhere.includes('Composer') || showWhere.includes('Sidebar')) {
    next.push('Composer');
  }
  return next.length > 0 ? next : [...DEFAULT_POST_DISPLAY];
}

/** Resolve effective post display locations (override → binding seed). */
export function resolvePostShowWhere(
  attributeId: string,
  overrides: Record<string, DisplayWhere[]>,
  seed?: DisplayWhere[],
): DisplayWhere[] {
  return overrides[attributeId] ?? seedPostShowWhere(seed);
}

export const POST_ATTRIBUTE_TYPES: AttrType[] = [...ATTR_TYPE_OPTIONS];

export interface ThreadDemoPost {
  id: string;
  author: string;
  avatarSrc: string;
  avatarAlt: string;
  timestamp: string;
  body: string;
  attributes: PostAttributeValue[];
  customAttributes?: PostCustomAttribute[];
  /** Sent by a bot account: a BOT tag follows the name. */
  isBot?: boolean;
  /** Message priority, shown as a tag after the timestamp. */
  priority?: 'urgent' | 'important';
  /** Minutes since midnight, for the consecutive-post grouping window. */
  minutes?: number;
}

/** Channel defaults for #alpha-coordination — inherited when a post does not override. */
export const CHANNEL_ATTRIBUTE_DEFAULTS: Record<string, string> = {
  classification: 's',
  caveat: 'cav-noforn',
  'mission-phase': 'mp-exec',
  'engagement-tempo': 'et-elevated',
};

export const THREAD_ROOT: ThreadDemoPost = {
  id: 'post-leonard-ops',
  author: 'Leonard Riley',
  avatarSrc: '',
  avatarAlt: 'Leonard Riley',
  timestamp: 'Today at 10:18 AM',
  body: 'Ops brief for the week: sustainment window opens Thursday. Confirm tempo and classification on outbound posts before the sync with Program ALPHA leadership.',
  attributes: [
    { attributeId: 'classification', valueId: 'u', overridden: true },
    { attributeId: 'caveat', valueId: 'cav-noforn', overridden: true },
    { attributeId: 'mission-phase', valueId: 'mp-exec', overridden: true },
    { attributeId: 'engagement-tempo', valueId: 'et-surge', overridden: true },
  ],
};

const feedValue = (
  attributeId: string,
  valueId: string,
): PostAttributeValue => ({ attributeId, valueId, overridden: true });

const SOFIA_SITREP: PostAttributeValue[] = [
  feedValue('classification', 's'),
  feedValue('report-type', 'rt-sitrep'),
  feedValue('mission-phase', 'mp-plan'),
];

/**
 * Channel · thread feed before Leonard's post. Sofia's first two posts share
 * author, window and values, so the second groups under the first; her third
 * adds a caveat, so its header and values show again. Then a bot post and a
 * post marked Urgent, whose tags sit before the values.
 */
export const CHANNEL_THREAD_FEED_BEFORE: ThreadDemoPost[] = [
  {
    id: 'feed-sofia-1',
    author: 'Sofia Bauer',
    avatarSrc: avatarSofia,
    avatarAlt: 'Sofia Bauer',
    timestamp: '09:12',
    minutes: 552,
    body: 'Morning SITREP is up. Convoy window holds for **0600Z**.',
    attributes: SOFIA_SITREP,
  },
  {
    id: 'feed-sofia-2',
    author: 'Sofia Bauer',
    avatarSrc: avatarSofia,
    avatarAlt: 'Sofia Bauer',
    timestamp: '09:13',
    minutes: 553,
    body: 'Route IRISH stays amber until the sweep at `0430Z` clears.',
    attributes: SOFIA_SITREP,
  },
  {
    id: 'feed-sofia-3',
    author: 'Sofia Bauer',
    avatarSrc: avatarSofia,
    avatarAlt: 'Sofia Bauer',
    timestamp: '09:15',
    minutes: 555,
    body: 'Releasable summary for coalition partners is in the ops log.',
    attributes: [...SOFIA_SITREP, feedValue('caveat', 'cav-rel-gbr')],
  },
  {
    id: 'feed-bot-1',
    author: 'Convoy Tracker',
    avatarSrc: '',
    avatarAlt: 'Convoy Tracker',
    isBot: true,
    timestamp: '09:30',
    minutes: 570,
    body: 'Convoy ALPHA-3 checked in at waypoint 4. Next check-in at **1000Z**.',
    attributes: [
      feedValue('classification', 'cui'),
      feedValue('report-type', 'rt-spot'),
    ],
  },
  {
    id: 'feed-marco-1',
    author: 'Marco Rinaldi',
    avatarSrc: avatarMarco,
    avatarAlt: 'Marco Rinaldi',
    priority: 'urgent',
    timestamp: '09:41',
    minutes: 581,
    body: 'Route IRISH is closed until the sweep clears. Hold all convoys on TAMPA.',
    attributes: [
      feedValue('classification', 's'),
      feedValue('report-type', 'rt-spot'),
      feedValue('engagement-tempo', 'et-surge'),
    ],
  },
];

/** Channel · thread feed after Leonard's post. */
export const CHANNEL_THREAD_FEED_AFTER: ThreadDemoPost[] = [
  {
    id: 'feed-aiko-1',
    author: 'Aiko Tan',
    avatarSrc: avatarAikoTan,
    avatarAlt: 'Aiko Tan',
    timestamp: '10:22',
    minutes: 622,
    body: 'Who owns the `ALPHA` sync notes this week?',
    attributes: [
      feedValue('classification', 'c'),
      feedValue('report-type', 'rt-intrep'),
    ],
  },
];

/** Attributes configured for Posts in this channel, in display order. */
export function postScopedAttributes(extra: HubAttribute[] = []): HubAttribute[] {
  const fromChannel = CHANNEL_ATTRIBUTES.filter((attribute) =>
    attribute.appliesTo.some((binding) => binding.resource === 'Posts'),
  );

  const missionPhase = TEAM_ATTRIBUTES.find(
    (attribute) => attribute.id === 'mission-phase',
  );
  const base = (() => {
    if (!missionPhase) return fromChannel;

    const missionForPosts: HubAttribute = {
      ...missionPhase,
      appliesTo: missionPhase.appliesTo.filter(
        (binding) => binding.resource === 'Posts',
      ),
    };

    const withoutMission = fromChannel.filter(
      (attribute) => attribute.id !== 'mission-phase',
    );
    const classificationIndex = withoutMission.findIndex(
      (attribute) => attribute.id === 'classification',
    );
    if (classificationIndex === -1) {
      return [...withoutMission, missionForPosts];
    }

    return [
      ...withoutMission.slice(0, classificationIndex + 1),
      missionForPosts,
      ...withoutMission.slice(classificationIndex + 1),
    ];
  })();

  const baseIds = new Set(base.map((attribute) => attribute.id));
  const merged = [
    ...base,
    ...extra.filter((attribute) => !baseIds.has(attribute.id)),
  ];
  return merged;
}

export function isInheritedPostBinding(binding: ResourceConfig): boolean {
  const mode = resolveInheritMode(binding);
  return mode === 'inherit' || mode === 'inherit-lock';
}

/** Show a posted-message chip only when the author overrode channel inheritance. */
export function shouldShowPostedAttributeChip(
  attribute: HubAttribute,
  valueId: string,
): boolean {
  const binding = postBinding(attribute);
  if (!binding) return false;
  if (isInheritedPostBinding(binding)) {
    const defaultVal = channelDefaultValueId(attribute.id);
    return defaultVal !== undefined && valueId !== defaultVal;
  }
  return true;
}

export function postBinding(
  attribute: HubAttribute,
): ResourceConfig | undefined {
  return attribute.appliesTo.find((binding) => binding.resource === 'Posts');
}

/** DoD-style classification ids used in thread demo fixtures. */
const CLASSIFICATION_LABELS: Record<string, string> = {
  ts: 'TOP SECRET',
  s: 'SECRET',
  c: 'CONFIDENTIAL',
  cui: 'CUI',
  u: 'UNCLASSIFIED',
};

/** Demo classification options when a post author may pick a level. */
export const CLASSIFICATION_PICKER_OPTIONS = [
  { id: 'u', label: 'UNCLASSIFIED' },
  { id: 'cui', label: 'CUI' },
  { id: 'c', label: 'CONFIDENTIAL' },
  { id: 's', label: 'SECRET' },
  { id: 'ts', label: 'TOP SECRET' },
] as const;

/** Rank for channel-ceiling checks — higher number = more sensitive. */
export const CLASSIFICATION_RANK: Record<string, number> = {
  u: 0,
  cui: 1,
  c: 2,
  s: 3,
  ts: 4,
};

/** True when `valueId` is at or below the channel max (authors may not escalate). */
export function isClassificationAtOrBelow(
  valueId: string,
  maxValueId: string,
): boolean {
  return (
    (CLASSIFICATION_RANK[valueId] ?? 0) <=
    (CLASSIFICATION_RANK[maxValueId] ?? 0)
  );
}

export function classificationLabel(valueId: string): string {
  return CLASSIFICATION_LABELS[valueId] ?? '—';
}

const ISO_DATE_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** `yyyy-mm-dd` → `4 Dec 2026`. Other strings pass through. */
export function formatIsoDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const month = ISO_DATE_MONTHS[Number(match[2]) - 1];
  if (!month) return iso;
  return `${Number(match[3])} ${month} ${match[1]}`;
}

/**
 * Stands in for a value the viewer isn't read into. The server sends this
 * instead of the real value; the UI shows "Restricted" and never the old value.
 */
export const RESTRICTED_VALUE_ID = '__restricted__';

export function isRestrictedValue(valueId: string): boolean {
  return valueId === RESTRICTED_VALUE_ID;
}

export function valueLabel(attribute: HubAttribute, valueId: string): string {
  if (isRestrictedValue(valueId)) return 'Restricted';
  if (attribute.id === 'classification') {
    return classificationLabel(valueId);
  }
  if (attribute.type === 'Date') {
    return valueId ? formatIsoDate(valueId) : '—';
  }
  if (attribute.type === 'User') {
    const ids = valueId
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);
    if (ids.length === 0) return '—';
    return ids
      .map((id) => composerAssigneeById(id)?.name ?? id)
      .join(', ');
  }
  if (attribute.type === 'Text') {
    return valueId.trim() || '—';
  }
  if (attribute.type === 'Multiselect') {
    const labels = valueId
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean)
      .map(
        (id) => attribute.values.find((value) => value.id === id)?.label ?? id,
      );
    return labels.join(', ') || '—';
  }
  return attribute.values.find((value) => value.id === valueId)?.label ?? '—';
}

export interface PostHeaderAttribute {
  id: string;
  name: string;
  valueId: string;
  label: string;
  isClassification: boolean;
  useChip: boolean;
}

function postHeaderUsesChip(attribute: HubAttribute, attributeId: string): boolean {
  if (attributeId === 'classification') return false;
  return attribute.type === 'Ranked' || attribute.type === 'Single select';
}

/** Post attributes configured for Header display with resolved values. */
export function postHeaderAttributes(
  post: ThreadDemoPost,
  postAttributesById: Map<string, HubAttribute>,
  showWhereById: Record<string, DisplayWhere[]> = {},
): PostHeaderAttribute[] {
  const results: PostHeaderAttribute[] = [];

  for (const instance of post.attributes) {
    const attribute = postAttributesById.get(instance.attributeId);
    if (!attribute) continue;

    const binding = postBinding(attribute);
    if (!binding) continue;

    if (
      resolvePostDisplayMode(binding) === 'when-overridden' &&
      !instance.overridden
    ) {
      continue;
    }

    const showWhere = resolvePostShowWhere(
      attribute.id,
      showWhereById,
      binding.showWhere,
    );
    if (!postDisplayIncludes(showWhere, 'Header')) continue;

    results.push({
      id: attribute.id,
      name: attribute.name,
      valueId: instance.valueId,
      label: valueLabel(attribute, instance.valueId),
      isClassification: attribute.id === 'classification',
      useChip: postHeaderUsesChip(attribute, attribute.id),
    });
  }

  for (const custom of post.customAttributes ?? []) {
    const showWhere = resolvePostShowWhere(
      custom.id,
      showWhereById,
      custom.showWhere,
    );
    if (!postDisplayIncludes(showWhere, 'Header')) continue;

    const selected =
      custom.values.find((row) => row.id === custom.selectedValueId)?.label ??
      custom.values[0]?.label ??
      '—';

    results.push({
      id: custom.id,
      name: custom.name,
      valueId: custom.selectedValueId,
      label: selected,
      isClassification: false,
      useChip: true,
    });
  }

  return results;
}

export interface PostClassificationBannerState {
  valueId: string;
  label: string;
}

/** Classification value for a reply/thread banner from post attributes. */
export function postClassificationBanner(
  post: ThreadDemoPost,
  postAttributesById: Map<string, HubAttribute>,
): PostClassificationBannerState | null {
  const instance = post.attributes.find(
    (row) => row.attributeId === 'classification',
  );
  if (!instance) return null;

  const attribute = postAttributesById.get('classification');
  if (!attribute) return null;

  return {
    valueId: instance.valueId,
    label: valueLabel(attribute, instance.valueId),
  };
}

/** Thread RHS header chips — optionally swap classification for banner level. */
export function threadHeaderChipAttributes(
  post: ThreadDemoPost,
  postAttributesById: Map<string, HubAttribute>,
  options: {
    showWhereById?: Record<string, DisplayWhere[]>;
    omitClassification?: boolean;
    classificationOverride?: PostClassificationBannerState | null;
  } = {},
): PostHeaderAttribute[] {
  let attributes = postHeaderAttributes(
    post,
    postAttributesById,
    options.showWhereById,
  );

  if (options.omitClassification) {
    attributes = attributes.filter((attribute) => !attribute.isClassification);
  } else if (options.classificationOverride) {
    attributes = attributes.filter((attribute) => !attribute.isClassification);
    attributes.unshift({
      id: 'classification',
      name: 'Classification',
      valueId: options.classificationOverride.valueId,
      label: options.classificationOverride.label,
      isClassification: true,
      useChip: false,
    });
  }

  return attributes;
}

export function isPostAttributeLocked(
  _attribute: HubAttribute,
  binding: ResourceConfig,
): boolean {
  if (binding.valueEditability === 'locked') return true;
  const mode = resolveInheritMode(binding);
  return mode === 'inherit-lock';
}

export function isPostAttributeInherited(
  _attribute: HubAttribute,
  binding: ResourceConfig,
  instance: PostAttributeValue,
): boolean {
  if (instance.overridden) return false;
  const mode = resolveInheritMode(binding);
  return mode === 'inherit' || mode === 'inherit-lock';
}

export function channelDefaultValueId(attributeId: string): string | undefined {
  return CHANNEL_ATTRIBUTE_DEFAULTS[attributeId];
}

/**
 * Display label for a post-scoped attribute — explicit post value, or channel
 * classification when the post has not set one yet.
 */
export function effectivePostAttributeValueId(
  post: ThreadDemoPost,
  attribute: HubAttribute,
): string | null {
  const instance = post.attributes.find(
    (row) => row.attributeId === attribute.id,
  );
  if (instance) {
    return instance.valueId;
  }

  const binding = postBinding(attribute);
  if (
    attribute.id === 'classification' &&
    binding &&
    isInheritedPostBinding(binding)
  ) {
    const channelVal = channelDefaultValueId(attribute.id);
    if (channelVal) return channelVal;
  }

  return null;
}

export function effectivePostAttributeValueLabel(
  post: ThreadDemoPost,
  attribute: HubAttribute,
): string | null {
  const valueId = effectivePostAttributeValueId(post, attribute);
  if (!valueId) return null;
  return valueLabel(attribute, valueId);
}

export function buildPostAttributesFromComposer(
  attachedIds: string[],
  valuesById: Record<string, string>,
): PostAttributeValue[] {
  return attachedIds.map((attributeId) => {
    const valueId = valuesById[attributeId] ?? '';
    const defaultVal = channelDefaultValueId(attributeId);
    return {
      attributeId,
      valueId,
      overridden: defaultVal !== undefined && valueId !== defaultVal,
    };
  });
}

export function buildPostAttributeInstance(
  attributeId: string,
  valueId: string,
): PostAttributeValue {
  const defaultVal = channelDefaultValueId(attributeId);
  return {
    attributeId,
    valueId,
    overridden: defaultVal !== undefined && valueId !== defaultVal,
  };
}

export function addAttributeToPost(
  post: ThreadDemoPost,
  attributeId: string,
  options: { startEmpty?: boolean } = {},
): ThreadDemoPost {
  if (post.attributes.some((row) => row.attributeId === attributeId)) {
    return post;
  }

  const attribute = postScopedAttributes().find((item) => item.id === attributeId);
  const defaultVal = channelDefaultValueId(attributeId);
  // startEmpty: the author picks the value (no silent first-option default).
  const valueId = options.startEmpty
    ? (defaultVal ?? '')
    : (defaultVal ?? attribute?.values[0]?.id ?? '');

  return {
    ...post,
    attributes: [
      ...post.attributes,
      buildPostAttributeInstance(attributeId, valueId),
    ],
  };
}

export function removeAttributeFromPost(
  post: ThreadDemoPost,
  attributeId: string,
): ThreadDemoPost {
  return {
    ...post,
    attributes: post.attributes.filter((row) => row.attributeId !== attributeId),
  };
}

export function updateAttributeValueOnPost(
  post: ThreadDemoPost,
  attributeId: string,
  valueId: string,
): ThreadDemoPost {
  const defaultVal = channelDefaultValueId(attributeId);
  return {
    ...post,
    attributes: post.attributes.map((row) =>
      row.attributeId === attributeId
        ? {
            ...row,
            valueId,
            overridden: defaultVal !== undefined && valueId !== defaultVal,
          }
        : row,
    ),
  };
}

export function removeCustomAttributeFromPost(
  post: ThreadDemoPost,
  attributeId: string,
): ThreadDemoPost {
  return {
    ...post,
    customAttributes: (post.customAttributes ?? []).filter(
      (attribute) => attribute.id !== attributeId,
    ),
  };
}

export function createPostCustomAttribute(type: AttrType): PostCustomAttribute {
  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: 'New attribute',
    type,
    values: [],
    selectedValueId: '',
  };
}

export function addCustomAttributeToPost(
  post: ThreadDemoPost,
  type: AttrType,
): ThreadDemoPost {
  return {
    ...post,
    customAttributes: [
      ...(post.customAttributes ?? []),
      createPostCustomAttribute(type),
    ],
  };
}

export function updateCustomAttributeOnPost(
  post: ThreadDemoPost,
  attributeId: string,
  patch: Partial<Pick<PostCustomAttribute, 'name' | 'selectedValueId'>>,
): ThreadDemoPost {
  return {
    ...post,
    customAttributes: (post.customAttributes ?? []).map((attribute) =>
      attribute.id === attributeId ? { ...attribute, ...patch } : attribute,
    ),
  };
}

export function addCustomAttributeValueOnPost(
  post: ThreadDemoPost,
  attributeId: string,
  label: string,
): ThreadDemoPost {
  const trimmed = label.trim();
  if (!trimmed) return post;

  const valueId = `val-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    ...post,
    customAttributes: (post.customAttributes ?? []).map((attribute) => {
      if (attribute.id !== attributeId) return attribute;
      return {
        ...attribute,
        values: [...attribute.values, { id: valueId, label: trimmed }],
        selectedValueId: valueId,
      };
    }),
  };
}

export function customAttributeValueLabel(
  attribute: PostCustomAttribute,
): string {
  if (!attribute.selectedValueId) return 'Add value…';
  return (
    attribute.values.find((value) => value.id === attribute.selectedValueId)
      ?.label ?? '—'
  );
}

export function formatChannelPostTime(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: false,
  });
}
