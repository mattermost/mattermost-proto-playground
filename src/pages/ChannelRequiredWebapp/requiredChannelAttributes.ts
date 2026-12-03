import type { HubAttribute } from '@/pages/AttributeManagementHub/hubData';
import { channelScopedAttributes } from '@/pages/AttributeHubTeamSettings/channelViewData';

const SETTABLE_REQUIRED = ['classification', 'caveat'] as const;

export type ConvertPrivateVariant = 'plain' | 'fields' | 'error' | 'flagged';

export function requiredAttributesFor(
  variant: ConvertPrivateVariant,
): HubAttribute[] {
  const ids = askedIds(variant);
  const byId = new Map(
    channelScopedAttributes().map((attribute) => [attribute.id, attribute]),
  );
  return ids
    .map((id) => byId.get(id))
    .filter((attribute): attribute is HubAttribute => Boolean(attribute));
}

export function requiredValuesComplete(
  attributes: HubAttribute[],
  values: Record<string, string>,
): boolean {
  return attributes.every((attribute) => Boolean(values[attribute.id]?.trim()));
}

function askedIds(variant: ConvertPrivateVariant): readonly string[] {
  switch (variant) {
    case 'fields':
    case 'error':
      return SETTABLE_REQUIRED;
    case 'plain':
      return [];
    case 'flagged':
      // Program is missing, but this person can't set it, so it is not asked.
      return [];
    default: {
      const exhaustive: never = variant;
      return exhaustive;
    }
  }
}
