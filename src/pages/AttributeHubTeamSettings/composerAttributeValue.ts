import {
  postDisplayIncludes,
  type DisplayWhere,
  type HubAttribute,
} from '@/pages/AttributeManagementHub/hubData';
import { composerAssigneeById } from './composerAssignees';
import {
  postBinding,
  resolvePostShowWhere,
  valueLabel,
} from './postViewData';

/** Value attached to one composer chip. Empty fields stay on the row when required. */
export type ComposerAttributeValue =
  | { kind: 'single'; valueId: string }
  | { kind: 'multi'; valueIds: string[] }
  | { kind: 'text'; text: string }
  | { kind: 'date'; iso: string }
  | { kind: 'user'; userId: string }
  | { kind: 'users'; userIds: string[] };

export interface ComposerAttributeSeed {
  attributeId: string;
  value: ComposerAttributeValue;
}

/**
 * Channel composer examples: filled markings, a required field with no value,
 * and one chip each for multiselect, text, date, one person, and several people.
 */
export const CHANNEL_COMPOSER_SEED: ComposerAttributeSeed[] = [
  { attributeId: 'classification', value: { kind: 'single', valueId: 's' } },
  { attributeId: 'caveat', value: { kind: 'multi', valueIds: ['cav-noforn'] } },
  { attributeId: 'report-type', value: { kind: 'single', valueId: '' } },
  { attributeId: 'mission-phase', value: { kind: 'single', valueId: 'mp-exec' } },
  {
    attributeId: 'effects',
    value: { kind: 'multi', valueIds: ['fx-fires', 'fx-isr'] },
  },
  { attributeId: 'grid', value: { kind: 'text', text: '18SUJ 2348 9012' } },
  { attributeId: 'suspense', value: { kind: 'date', iso: '2026-12-04' } },
  { attributeId: 'assignee', value: { kind: 'user', userId: 'aiko-tan' } },
  {
    attributeId: 'assignees',
    value: { kind: 'users', userIds: ['sofia-bauer', 'leonard-riley'] },
  },
];

export function isRequiredPostAttribute(attribute: HubAttribute): boolean {
  return postBinding(attribute)?.required === true;
}

/**
 * Starting chips: optional examples from `seeds`, then every required
 * composer attribute that is not already attached. Classification is
 * prefilled at the channel ceiling. Other required fields start empty.
 */
export function buildInitialComposer(
  seeds: ComposerAttributeSeed[] | undefined,
  attributes: HubAttribute[],
  classificationCeiling: string,
  showWhereById: Record<string, DisplayWhere[]> = {},
  attachRequired = true,
): { ids: string[]; values: Record<string, ComposerAttributeValue> } {
  const ids: string[] = [];
  const values: Record<string, ComposerAttributeValue> = {};

  const add = (attributeId: string, value: ComposerAttributeValue) => {
    if (ids.includes(attributeId)) return;
    ids.push(attributeId);
    values[attributeId] = value;
  };

  for (const seed of seeds ?? []) {
    add(seed.attributeId, seed.value);
  }

  if (!attachRequired) return { ids, values };

  for (const attribute of attributes) {
    const binding = postBinding(attribute);
    if (!binding?.required) continue;
    const showWhere = resolvePostShowWhere(
      attribute.id,
      showWhereById,
      binding.showWhere,
    );
    if (!postDisplayIncludes(showWhere, 'Composer')) continue;
    if (attribute.id === 'classification') {
      add(attribute.id, { kind: 'single', valueId: classificationCeiling });
      continue;
    }
    add(attribute.id, emptyComposerValue(attribute));
  }

  return { ids, values };
}

export function emptyComposerValue(attribute: HubAttribute): ComposerAttributeValue {
  switch (attribute.type) {
    case 'Multiselect':
      return { kind: 'multi', valueIds: [] };
    case 'Text':
      return { kind: 'text', text: '' };
    case 'Date':
      return { kind: 'date', iso: '' };
    case 'User':
      return attribute.id === 'assignees'
        ? { kind: 'users', userIds: [] }
        : { kind: 'user', userId: '' };
    case 'Select':
    case 'Ranked':
    case 'Ranked-hierarchical':
      return { kind: 'single', valueId: '' };
    default: {
      const _exhaustive: never = attribute.type;
      return _exhaustive;
    }
  }
}

export function isEmptyComposerValue(value: ComposerAttributeValue): boolean {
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
      return value.userId === '';
    case 'users':
      return value.userIds.length === 0;
    default: {
      const _exhaustive: never = value;
      return _exhaustive;
    }
  }
}

export function composerValueLabel(
  attribute: HubAttribute,
  value: ComposerAttributeValue,
): string {
  switch (value.kind) {
    case 'single':
      return value.valueId ? valueLabel(attribute, value.valueId) : attribute.name;
    case 'multi': {
      if (value.valueIds.length === 0) return attribute.name;
      const labels = value.valueIds.map((id) => valueLabel(attribute, id));
      if (labels.length <= 2) return labels.join(', ');
      return `${labels[0]}, ${labels[1]} +${labels.length - 2}`;
    }
    case 'text': {
      const text = value.text.trim();
      return text || attribute.name;
    }
    case 'date':
      return value.iso ? valueLabel(attribute, value.iso) : attribute.name;
    case 'user':
      return value.userId
        ? (composerAssigneeById(value.userId)?.name ?? value.userId)
        : attribute.name;
    case 'users': {
      if (value.userIds.length === 0) return attribute.name;
      const first =
        composerAssigneeById(value.userIds[0])?.name ?? value.userIds[0];
      const extra = value.userIds.length - 1;
      // Multi-select chip pattern: first person's name, then "+N".
      return extra > 0 ? `${first} +${extra}` : first;
    }
    default: {
      const _exhaustive: never = value;
      return _exhaustive;
    }
  }
}

/** Payload string stored on the posted message. */
export function serializeComposerValue(value: ComposerAttributeValue): string {
  switch (value.kind) {
    case 'single':
      return value.valueId;
    case 'multi':
      return value.valueIds.join(',');
    case 'text':
      return value.text.trim();
    case 'date':
      return value.iso;
    case 'user':
      return value.userId;
    case 'users':
      return value.userIds.join(',');
    default: {
      const _exhaustive: never = value;
      return _exhaustive;
    }
  }
}

/** Reads a stored post value (see serializeComposerValue) back into a chip value. */
export function composerValueFromStored(
  attribute: HubAttribute,
  stored: string,
): ComposerAttributeValue {
  const empty = emptyComposerValue(attribute);
  const ids = stored
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  switch (empty.kind) {
    case 'single':
      return { kind: 'single', valueId: stored };
    case 'multi':
      return { kind: 'multi', valueIds: ids };
    case 'text':
      return { kind: 'text', text: stored };
    case 'date':
      return { kind: 'date', iso: stored };
    case 'user':
      return { kind: 'user', userId: stored };
    case 'users':
      return { kind: 'users', userIds: ids };
    default: {
      const _exhaustive: never = empty;
      return _exhaustive;
    }
  }
}
