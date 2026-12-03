/**
 * Property Value Bounds — scene model.
 *
 * Mirrors the two field settings from the tech spec (ICT 5051449375) and
 * PRs #39793 / #39854:
 *   bounds     → "Limit"          (at_or_below / at_or_above × parent)
 *                + the raise/lower half of "Changing the value" (× self)
 *   mutability → the rest of "Changing the value" (write_once / set_on_create)
 *
 * The admin UI folds self-bounds and mutability into one single-choice control,
 * so combinations the server refuses (raise-only + write-once, raise-only +
 * lower-only) cannot be expressed.
 */
import type { ResourceKind } from '@/pages/AttributeManagementHub/hubData';

export const LEVELS = [
  'UNCLASSIFIED',
  'CUI',
  'CONFIDENTIAL',
  'SECRET',
  'TOP SECRET',
  'TOP SECRET//SCI',
] as const;

export type Level = (typeof LEVELS)[number];

export function rankOf(level: string | null | undefined): number {
  if (!level) return 0;
  const i = (LEVELS as readonly string[]).indexOf(level);
  return i === -1 ? 0 : i + 1;
}

export function levelsAtOrBelow(level: string): Level[] {
  const r = rankOf(level);
  return LEVELS.filter((l) => rankOf(l) <= r);
}

/** ClassificationPill / banner color id for a level label. */
export function pillId(level: string): string {
  switch (level) {
    case 'UNCLASSIFIED':
      return 'u';
    case 'CUI':
      return 'cui';
    case 'CONFIDENTIAL':
      return 'c';
    case 'SECRET':
      return 's';
    default:
      return 'ts';
  }
}

// ── Rules ──────────────────────────────────────────────────────────────────

/**
 * The API also accepts at_or_above × parent ("can't be lower than its
 * parent"), but nothing asks for it on classification, so the admin UI does
 * not offer it. A stored one would still render (read-only label below).
 */
export type LimitRule = 'none' | 'at-or-below-parent' | 'at-or-above-parent';

export type AfterRule =
  | 'mutable'
  | 'raise-only'
  | 'lower-only'
  | 'write-once'
  | 'set-on-create';

export interface BindingRules {
  limit: LimitRule;
  after: AfterRule;
}

export type RulesResource = Extract<ResourceKind, 'Channels' | 'Posts'>;

export type RulesState = Record<RulesResource, BindingRules>;

/**
 * The attribute whose server-level value lives on Classification Markings
 * (the system field linked to the same template). No other attribute has a
 * server-level value today, so "Can't be higher than the server" is offered
 * only here.
 */
export const MARKINGS_ATTRIBUTE_ID = 'classification';

/** Every attribute starts with no limit (decided 2026-12-01). */
export const INITIAL_RULES: RulesState = {
  Channels: { limit: 'none', after: 'mutable' },
  Posts: { limit: 'none', after: 'mutable' },
};

/**
 * Classification is the exception: both limits start on. Admins can remove
 * them, and the form warns when they do (decided 2026-12-02).
 */
export const CLASSIFICATION_DEFAULT_RULES: RulesState = {
  Channels: { limit: 'at-or-below-parent', after: 'mutable' },
  Posts: { limit: 'at-or-below-parent', after: 'mutable' },
};

/** "the server" / "its channel" — the parent a limit compares against. */
export function parentPhrase(resource: RulesResource): string {
  return resource === 'Channels' ? 'the server' : 'its channel';
}

export function limitOptions(
  resource: RulesResource,
): { value: LimitRule; label: string }[] {
  const parent = parentPhrase(resource);
  return [
    { value: 'none', label: 'No limit' },
    { value: 'at-or-below-parent', label: `Can't be higher than ${parent}` },
  ];
}

export function afterOptions(
  resource: RulesResource,
  ranked: boolean,
): { value: AfterRule; label: string; disabled?: boolean }[] {
  const opts: { value: AfterRule; label: string; disabled?: boolean }[] = [
    { value: 'mutable', label: 'Can be changed at any time' },
  ];
  if (ranked) {
    opts.push(
      { value: 'raise-only', label: 'Can only be raised' },
      { value: 'lower-only', label: 'Can only be lowered' },
    );
  }
  opts.push({ value: 'write-once', label: "Locked after it's first set" });
  // set_on_create is not offered on Channels: optional fields, plugins,
  // imports and automation can create a channel without a value, and under
  // set_on_create nobody could ever label it. "Locked after it's first set"
  // covers the need and still lets an empty channel be labeled once.
  // Posts keep it as a future option, for when posting can carry values.
  if (resource === 'Posts') {
    opts.push({
      value: 'set-on-create',
      label: 'Set when posting only (not available yet)',
      disabled: true,
    });
  }
  return opts;
}

export function afterHint(resource: RulesResource, rule: AfterRule): string | null {
  const noun = resource === 'Channels' ? 'channel' : 'post';
  switch (rule) {
    case 'mutable':
      return null;
    case 'raise-only':
      return "Once set, it can't be lowered or cleared.";
    case 'lower-only':
      return "Once set, it can't be raised or cleared.";
    case 'write-once':
      return resource === 'Channels'
        ? "Whoever sets it first decides. After that, nobody can change or clear it. A channel created without a value can still be given one, once."
        : "Whoever sets it first decides. After that, nobody can change or clear it.";
    case 'set-on-create':
      return `Only the person creating the ${noun} can set it. A ${noun} created without a value stays unmarked.`;
  }
}

/** Rules that stop an admin from lowering an existing value directly. */
export function blocksLowering(rule: AfterRule): boolean {
  return rule === 'raise-only' || rule === 'write-once' || rule === 'set-on-create';
}

export function lockLabel(rule: AfterRule): string | null {
  switch (rule) {
    case 'raise-only':
      return 'Can only be raised';
    case 'write-once':
    case 'set-on-create':
      return 'Locked';
    default:
      return null;
  }
}

// ── Channels on this server (seed) ─────────────────────────────────────────

export interface ChannelRow {
  id: string;
  name: string;
  team: string;
  level: Level;
  admins: string[];
  /** Post counts by classification, for the levels that matter when lowering. */
  posts?: Partial<Record<Level, number>>;
  /** Set when lowered during this session. */
  changed?: { from: Level };
}

export const SEED_CHANNELS: ChannelRow[] = [
  { id: 'c1', name: 'joint-ops-planning', team: 'Operations', level: 'TOP SECRET', admins: ['Sofia Bauer'], posts: { 'TOP SECRET': 14 } },
  { id: 'c2', name: 'sigint-fusion', team: 'Intelligence', level: 'TOP SECRET//SCI', admins: ['Marco Rinaldi'], posts: { 'TOP SECRET//SCI': 61, 'TOP SECRET': 9 } },
  { id: 'c3', name: 'target-development', team: 'Intelligence', level: 'TOP SECRET', admins: ['Aiko Tan', 'Darius Cole'], posts: { 'TOP SECRET': 27 } },
  { id: 'c4', name: 'red-cell-review', team: 'Plans', level: 'TOP SECRET', admins: ['Leonard Riley'] },
  { id: 'c5', name: 'space-c2-sync', team: 'Operations', level: 'TOP SECRET//SCI', admins: ['Emma Novak'], posts: { 'TOP SECRET//SCI': 3 } },
  { id: 'c6', name: 'hq-briefings', team: 'Command', level: 'TOP SECRET', admins: ['Sofia Bauer'], posts: { 'TOP SECRET': 2 } },
  { id: 'c7', name: 'coalition-liaison', team: 'Plans', level: 'TOP SECRET', admins: ['Arjun Patel'] },
  { id: 'c8', name: 'alpha-coordination', team: 'Operations', level: 'SECRET', admins: ['Leonard Riley'] },
  { id: 'c9', name: 'logistics-cell', team: 'Operations', level: 'SECRET', admins: ['Ethan Brooks'] },
  { id: 'c10', name: 'isr-tasking', team: 'Intelligence', level: 'SECRET', admins: ['Leila Haddad'] },
  { id: 'c11', name: 'fires-coordination', team: 'Operations', level: 'SECRET', admins: ['Lukas Meyer'] },
  { id: 'c12', name: 'cyber-defense', team: 'Command', level: 'SECRET', admins: ['Isabella Cruz'] },
  { id: 'c13', name: 'training-schedule', team: 'Command', level: 'CONFIDENTIAL', admins: ['David Liang'] },
  { id: 'c14', name: 'town-square', team: 'Command', level: 'UNCLASSIFIED', admins: ['Danielle Okoro'] },
];

/** Posts in a channel that sit above `to`, and the highest of their levels. */
export function postsAbove(
  posts: Partial<Record<Level, number>> | undefined,
  to: Level,
): { count: number; highest: Level } | null {
  if (!posts) return null;
  let count = 0;
  let highest: Level | null = null;
  for (const [lvl, n] of Object.entries(posts) as [Level, number][]) {
    if (rankOf(lvl) > rankOf(to) && n > 0) {
      count += n;
      if (!highest || rankOf(lvl) > rankOf(highest)) highest = lvl;
    }
  }
  return count > 0 && highest ? { count, highest } : null;
}

/** Channels not in the seed list, so counts read like a real server. */
export const UNLISTED_CHANNELS_AT_OR_BELOW_CONFIDENTIAL = 198;

/**
 * Channels above `level`. Archived channels still count: the server keeps
 * checking their values because they can be unarchived (#39856, #39879).
 */
export function channelsAbove(channels: ChannelRow[], level: string): ChannelRow[] {
  const r = rankOf(level);
  return channels.filter((c) => rankOf(c.level) > r);
}

export function channelsBelow(channels: ChannelRow[], level: string): ChannelRow[] {
  const r = rankOf(level);
  return channels.filter((c) => rankOf(c.level) < r);
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
