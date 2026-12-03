import {composerAssigneeById} from '@/pages/AttributeHubTeamSettings/composerAssignees';
import {
  CLASSIFICATION_PICKER_OPTIONS,
  classificationLabel,
  isClassificationAtOrBelow,
} from '@/pages/AttributeHubTeamSettings/postViewData';

/** Channel ceiling for field-coordination. Authors cannot mark above this. */
export const CHANNEL_CEILING = 's';

export type SceneId =
  | 'composer'
  | 'optional'
  | 'add'
  | 'report-type'
  | 'classification'
  | 'blocked'
  | 'posted';

/** Where the composer shows attribute chips. */
export type ComposerLayout = 'field' | 'sheet' | 'above';

export const LAYOUTS: {
  id: ComposerLayout;
  label: string;
  recommended?: boolean;
  secondary?: boolean;
}[] = [
  {id: 'sheet', label: 'Chip sheet', recommended: true},
  {id: 'field', label: 'In field', secondary: true},
  {id: 'above', label: 'Above field', secondary: true},
];

export const SCENES: {id: SceneId; label: string}[] = [
  {id: 'composer', label: 'Composer'},
  {id: 'optional', label: 'No required'},
  {id: 'add', label: 'Add attribute'},
  {id: 'report-type', label: 'Report type'},
  {id: 'classification', label: 'Classification'},
  {id: 'blocked', label: 'Blocked send'},
  {id: 'posted', label: 'Posted'},
];

export type AttributeKind =
  | 'classification'
  | 'select'
  | 'multi'
  | 'text'
  | 'date'
  | 'user';

export interface AttributeOption {
  id: string;
  label: string;
}

export interface AttributeDef {
  id: string;
  name: string;
  kind: AttributeKind;
  required: boolean;
  options?: AttributeOption[];
}

export type AttributeValue =
  | {kind: 'single'; valueId: string}
  | {kind: 'multi'; valueIds: string[]}
  | {kind: 'text'; text: string}
  | {kind: 'date'; iso: string}
  | {kind: 'user'; userIds: string[]};

export type Panel =
  | {kind: 'none'}
  | {kind: 'files'}
  | {kind: 'add'; query: string}
  | {kind: 'single'; attributeId: string}
  | {kind: 'multi'; attributeId: string; draftIds: string[]}
  | {kind: 'text'; attributeId: string; draft: string}
  | {kind: 'date'; attributeId: string}
  | {kind: 'user'; attributeId: string; query: string}
  | {kind: 'priority'}
  | {kind: 'summary'};

export interface PostedAttribute {
  id: string;
  label: string;
  /** Set for classification so the row renders a pill, not a generic chip. */
  pillValueId?: string;
  /** Set for people attributes so the chip shows their avatars. */
  peopleIds?: string[];
}

/** Delivery flag. Standard shows no chip. */
export type MessagePriority = 'standard' | 'important' | 'urgent';

export interface SentPost {
  id: string;
  body: string;
  attributes: PostedAttribute[];
  priority: MessagePriority;
  burnOnRead: boolean;
}

export interface ComposerState {
  draft: string;
  values: Record<string, AttributeValue>;
  /**
   * Attributes this channel requires. They stay on the composer even when empty.
   * An empty list means nothing is required and nothing is preselected.
   */
  requiredIds: string[];
  /** Optional attributes that already have a value, in the order they were added. */
  attached: string[];
  /** Message priority. Not an attribute — it shares the chip row when set. */
  priority: MessagePriority;
  /** Burn on read. Not an attribute — it shares the chip row when on. */
  burnOnRead: boolean;
  sendBlocked: boolean;
  panel: Panel;
  keyboardOpen: boolean;
  composerFocused: boolean;
  posts: SentPost[];
}

export const ATTRIBUTES: AttributeDef[] = [
  {
    id: 'classification',
    name: 'Classification',
    kind: 'classification',
    required: true,
  },
  {
    id: 'report-type',
    name: 'Report type',
    kind: 'select',
    required: true,
    options: [
      {id: 'rt-sitrep', label: 'SITREP'},
      {id: 'rt-spot', label: 'SPOTREP'},
      {id: 'rt-intrep', label: 'INTREP'},
    ],
  },
  {
    id: 'caveat',
    name: 'Caveat',
    kind: 'multi',
    required: false,
    options: [
      {id: 'cav-noforn', label: 'NOFORN'},
      {id: 'cav-rel-gbr', label: 'REL TO GBR'},
      {id: 'cav-rel-can', label: 'REL TO CAN'},
    ],
  },
  {
    id: 'mission-phase',
    name: 'Mission phase',
    kind: 'select',
    required: false,
    options: [
      {id: 'mp-plan', label: 'Planning'},
      {id: 'mp-exec', label: 'Execution'},
      {id: 'mp-sustain', label: 'Sustainment'},
      {id: 'mp-standdown', label: 'Stand-down'},
    ],
  },
  {
    id: 'effects',
    name: 'Effects',
    kind: 'multi',
    required: false,
    options: [
      {id: 'fx-fires', label: 'Fires'},
      {id: 'fx-isr', label: 'ISR'},
      {id: 'fx-log', label: 'Logistics'},
      {id: 'fx-cyber', label: 'Cyber'},
    ],
  },
  {id: 'grid', name: 'Grid', kind: 'text', required: false},
  {id: 'suspense', name: 'Suspense', kind: 'date', required: false},
  {id: 'assignee', name: 'Assignee', kind: 'user', required: false},
];

const ATTRIBUTE_BY_ID = new Map(ATTRIBUTES.map((attribute) => [attribute.id, attribute]));

export const SENT_BODY =
  'Confirming the Thursday sustainment window with Program ALPHA.';

export function attributeById(id: string): AttributeDef {
  const attribute = ATTRIBUTE_BY_ID.get(id);
  if (!attribute) {
    throw new Error(`Unknown post attribute: ${id}`);
  }
  return attribute;
}

export function isEmptyValue(value: AttributeValue | undefined): boolean {
  if (!value) return true;
  switch (value.kind) {
    case 'single':
      return value.valueId === '';
    case 'multi':
      return value.valueIds.length === 0;
    case 'text':
      return value.text.trim() === '';
    case 'date':
      return value.iso === '';
    case 'user':
      return value.userIds.length === 0;
    default: {
      const exhaustive: never = value;
      return exhaustive;
    }
  }
}

export function optionLabel(attribute: AttributeDef, valueId: string): string {
  if (attribute.kind === 'classification') {
    return classificationLabel(valueId);
  }
  return attribute.options?.find((option) => option.id === valueId)?.label ?? valueId;
}

export function formatShortDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

/** People on a chip, in the order they were picked. */
export function peopleFor(value: AttributeValue | undefined) {
  if (value?.kind !== 'user') return [];
  return value.userIds.flatMap((id) => {
    const person = composerAssigneeById(id);
    return person ? [person] : [];
  });
}

/** One person shows their name. More than one shows the first name and a count. */
export function peopleLabel(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names[0]} +${names.length - 1}`;
}

export function chipLabel(attribute: AttributeDef, value: AttributeValue | undefined): string {
  if (!value || isEmptyValue(value)) return attribute.name;
  switch (value.kind) {
    case 'single':
      return optionLabel(attribute, value.valueId);
    case 'multi': {
      const selected = new Set(value.valueIds);
      return (attribute.options ?? [])
        .filter((option) => selected.has(option.id))
        .map((option) => option.label)
        .join(', ');
    }
    case 'text':
      return value.text.trim();
    case 'date':
      return formatShortDate(value.iso);
    case 'user':
      return peopleLabel(peopleFor(value).map((person) => person.name)) || attribute.name;
    default: {
      const exhaustive: never = value;
      return exhaustive;
    }
  }
}

export function isRequired(state: ComposerState, id: string): boolean {
  return state.requiredIds.includes(id);
}

export function missingRequired(state: ComposerState): string[] {
  const names: string[] = [];
  for (const id of state.requiredIds) {
    if (isEmptyValue(state.values[id])) names.push(attributeById(id).name);
  }
  return names;
}

export function blockedMessage(names: string[]): string {
  return `Select a value for ${names.join(' and ')} before sending.`;
}

export function classificationOptions(): {id: string; label: string}[] {
  return CLASSIFICATION_PICKER_OPTIONS.filter((option) =>
    isClassificationAtOrBelow(option.id, CHANNEL_CEILING),
  ).map((option) => ({id: option.id, label: option.label}));
}

const CHANNEL_REQUIRED = ['classification', 'report-type'];

/** Assignees on the scripted posted message. Three people show two avatars and "+2". */
const POSTED_ASSIGNEES = ['sofia-bauer', 'marco-rinaldi', 'aiko-tan'];

function valuesFor(requiredIds: string[]): Record<string, AttributeValue> {
  const values: Record<string, AttributeValue> = {};
  for (const id of requiredIds) {
    values[id] =
      id === 'classification'
        ? {kind: 'single', valueId: CHANNEL_CEILING}
        : {kind: 'single', valueId: ''};
  }
  return values;
}

function baseState(requiredIds: string[] = CHANNEL_REQUIRED): ComposerState {
  return {
    draft: '',
    values: valuesFor(requiredIds),
    requiredIds,
    attached: [],
    priority: 'standard',
    burnOnRead: false,
    sendBlocked: false,
    panel: {kind: 'none'},
    keyboardOpen: false,
    composerFocused: false,
    posts: [],
  };
}

export function snapshot(scene: SceneId): ComposerState {
  const base = baseState();
  switch (scene) {
    case 'composer':
      return {...base, keyboardOpen: true, composerFocused: true};
    case 'optional':
      return {
        ...baseState([]),
        keyboardOpen: true,
        composerFocused: true,
      };
    case 'add':
      return {...base, panel: {kind: 'add', query: ''}};
    case 'report-type':
      return {...base, panel: {kind: 'single', attributeId: 'report-type'}};
    case 'classification':
      return {...base, panel: {kind: 'single', attributeId: 'classification'}};
    case 'blocked':
      return {
        ...base,
        draft: SENT_BODY,
        sendBlocked: true,
        panel: {kind: 'single', attributeId: 'report-type'},
      };
    case 'posted':
      return {
        ...base,
        posts: [
          {
            id: 'sent-scripted',
            body: SENT_BODY,
            priority: 'important',
            burnOnRead: true,
            attributes: [
              {
                id: 'classification',
                label: classificationLabel(CHANNEL_CEILING),
                pillValueId: CHANNEL_CEILING,
              },
              {id: 'report-type', label: 'SITREP'},
              {
                id: 'assignee',
                label: peopleLabel(POSTED_ASSIGNEES.map((id) => composerAssigneeById(id)?.name ?? id)),
                peopleIds: POSTED_ASSIGNEES,
              },
            ],
          },
        ],
      };
    default: {
      const exhaustive: never = scene;
      return exhaustive;
    }
  }
}

export function readScene(): SceneId {
  if (typeof window === 'undefined') return 'composer';
  const scene = new URLSearchParams(window.location.search).get('scene');
  if (SCENES.some((item) => item.id === scene)) return scene as SceneId;
  return 'composer';
}

export function syncSceneParam(scene: SceneId) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.set('scene', scene);
  window.history.replaceState(null, '', url);
}

export function readLayout(): ComposerLayout {
  if (typeof window === 'undefined') return 'sheet';
  const layout = new URLSearchParams(window.location.search).get('layout');
  if (LAYOUTS.some((item) => item.id === layout)) return layout as ComposerLayout;
  return 'sheet';
}

export function syncLayoutParam(layout: ComposerLayout) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.set('layout', layout);
  window.history.replaceState(null, '', url);
}

/** `?hits=show` outlines every extended tap target. Off by default. */
export function readHits(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('hits') === 'show';
}

export function syncHitsParam(show: boolean) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (show) url.searchParams.set('hits', 'show');
  else url.searchParams.delete('hits');
  window.history.replaceState(null, '', url);
}

export function isSheet(panel: Panel): boolean {
  return panel.kind !== 'none' && panel.kind !== 'user';
}
