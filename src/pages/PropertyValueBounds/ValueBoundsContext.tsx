import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import BlockingChannelsModal from './BlockingChannelsModal';
import Scrim from './Scrim';
import {
  INITIAL_RULES,
  MARKINGS_ATTRIBUTE_ID,
  SEED_CHANNELS,
  channelsAbove,
  plural,
  rankOf,
  type BindingRules,
  type ChannelRow,
  type Level,
  type RulesResource,
  type RulesState,
} from './valueBoundsModel';

export interface ValueBoundsValue {
  enabled: boolean;
  /** Enterprise Advanced missing: rules are shown but not enforced or editable. */
  licenseLapsed: boolean;
  serverLevel: Level | null;
  serverDraft: Level | null;
  setServerDraft: (level: Level | null) => void;
  /** Classification's draft rules (drive the server-level dry run). */
  rules: RulesState;
  savedRules: RulesState;
  /** Draft rules for any attribute; unseen attributes start with no rules. */
  rulesFor: (attributeId: string) => RulesState;
  setRule: (attributeId: string, resource: RulesResource, patch: Partial<BindingRules>) => void;
  channels: ChannelRow[];
  /** Channels above the draft server level while the Channels limit is on. */
  blocking: ChannelRow[];
  /** The Channels limit is saved (not just drafted). */
  limitSaved: boolean;
  dirty: boolean;
  saveBlockedMessage: string | null;
  commit: () => void;
  reset: () => void;
  openWorklist: () => void;
}

const DISABLED: ValueBoundsValue = {
  enabled: false,
  licenseLapsed: false,
  serverLevel: null,
  serverDraft: null,
  setServerDraft: () => {},
  rules: INITIAL_RULES,
  savedRules: INITIAL_RULES,
  rulesFor: () => INITIAL_RULES,
  setRule: () => {},
  channels: [],
  blocking: [],
  limitSaved: false,
  dirty: false,
  saveBlockedMessage: null,
  commit: () => {},
  reset: () => {},
  openWorklist: () => {},
};

const Ctx = createContext<ValueBoundsValue>(DISABLED);

/** Safe outside the provider: returns `enabled: false` and no-ops. */
export function useValueBounds(): ValueBoundsValue {
  return useContext(Ctx);
}

export interface ValueBoundsProviderProps {
  children: ReactNode;
  initialServerLevel?: Level | null;
  initialRules?: RulesState;
  licenseLapsed?: boolean;
  initialWorklistOpen?: boolean;
  /** Unsaved edits to show on load (e.g. a limit picked but not yet saved). */
  initialDraft?: Partial<Record<RulesResource, Partial<BindingRules>>>;
}

export function ValueBoundsProvider({
  children,
  initialServerLevel = 'SECRET',
  initialRules = INITIAL_RULES,
  licenseLapsed = false,
  initialWorklistOpen = false,
  initialDraft,
}: ValueBoundsProviderProps) {
  const [serverLevel, setServerLevel] = useState<Level | null>(initialServerLevel);
  const [serverDraft, setServerDraft] = useState<Level | null>(initialServerLevel);
  // Keyed by attribute id. Seeded rules and URL demos apply to Classification,
  // the only attribute with a server-level field.
  const seeded = { [MARKINGS_ATTRIBUTE_ID]: initialRules };
  const [savedById, setSavedById] = useState<Record<string, RulesState>>(seeded);
  const [draftById, setDraftById] = useState<Record<string, RulesState>>(() => ({
    [MARKINGS_ATTRIBUTE_ID]: {
      Channels: { ...initialRules.Channels, ...initialDraft?.Channels },
      Posts: { ...initialRules.Posts, ...initialDraft?.Posts },
    },
  }));
  const rulesFor = useCallback(
    (id: string) => draftById[id] ?? savedById[id] ?? INITIAL_RULES,
    [draftById, savedById],
  );
  const rules = rulesFor(MARKINGS_ATTRIBUTE_ID);
  const savedRules = savedById[MARKINGS_ATTRIBUTE_ID] ?? INITIAL_RULES;
  const [channels] = useState<ChannelRow[]>(() => {
    // A limit that is already saved means no channel can sit above the server.
    if (initialRules.Channels.limit === 'at-or-below-parent' && initialServerLevel) {
      const cap = rankOf(initialServerLevel);
      return SEED_CHANNELS.map((c) =>
        rankOf(c.level) > cap ? { ...c, level: initialServerLevel } : c,
      );
    }
    return SEED_CHANNELS;
  });
  const [worklistOpen, setWorklistOpen] = useState(initialWorklistOpen);

  const setRule = useCallback(
    (id: string, resource: RulesResource, patch: Partial<BindingRules>) => {
      setDraftById((prev) => {
        const base = prev[id] ?? savedById[id] ?? INITIAL_RULES;
        return { ...prev, [id]: { ...base, [resource]: { ...base[resource], ...patch } } };
      });
    },
    [savedById],
  );

  const limitActive = rules.Channels.limit === 'at-or-below-parent';
  const blocking = useMemo(
    () => (limitActive && serverDraft ? channelsAbove(channels, serverDraft) : []),
    [channels, limitActive, serverDraft],
  );

  const dirty =
    serverDraft !== serverLevel ||
    Object.entries(draftById).some(
      ([id, r]) => JSON.stringify(r) !== JSON.stringify(savedById[id] ?? INITIAL_RULES),
    );

  const limitSaved = savedRules.Channels.limit === 'at-or-below-parent';
  // Save is blocked while any channel sits above the level (#39856 refuses it).
  const saveBlockedMessage =
    blocking.length > 0 && serverDraft
      ? `${plural(blocking.length, 'channel is', 'channels are')} above ${serverDraft}. Lower ${
          blocking.length === 1 ? 'it' : 'them'
        } to save.`
      : null;

  const value: ValueBoundsValue = {
    enabled: true,
    licenseLapsed,
    serverLevel,
    serverDraft,
    setServerDraft,
    rules,
    savedRules,
    rulesFor,
    setRule,
    channels,
    blocking,
    limitSaved,
    dirty,
    saveBlockedMessage,
    commit: () => {
      if (saveBlockedMessage) return;
      setSavedById((prev) => ({ ...prev, ...draftById }));
      setServerLevel(serverDraft);
    },
    reset: () => {
      setDraftById(savedById);
      setServerDraft(serverLevel);
    },
    openWorklist: () => setWorklistOpen(true),
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      {worklistOpen && serverDraft && (
        <Scrim onDismiss={() => setWorklistOpen(false)}>
          <BlockingChannelsModal
            limitLevel={serverDraft}
            channels={channels}
            afterRule={savedRules.Channels.after}
            onClose={() => setWorklistOpen(false)}
          />
        </Scrim>
      )}
    </Ctx.Provider>
  );
}
