import { useEffect, useMemo, useRef, useState } from 'react';
import ConsoleSidebar from '@/components/ui/ConsoleSidebar/ConsoleSidebar';
import sidebarStyles from '@/components/ui/ConsoleSidebar/ConsoleSidebar.module.scss';
import ConsolePageHeader from '@/components/ui/ConsolePageHeader/ConsolePageHeader';
import { useValueBounds } from '@/pages/PropertyValueBounds/ValueBoundsContext';
import SectionNotice from '@/components/ui/SectionNotice/SectionNotice';
import AdminPanelFooter from '@/components/ui/AdminPanelFooter/AdminPanelFooter';
import Scrollbars from '@/components/ui/Scrollbars/Scrollbars';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import SyncPill from '@/pages/AttributeManagementHub/_components/SyncPill/SyncPill';
import BlockedValueDeleteDialog from './_components/ReplaceValueModal';
import GuardrailDialog, {
  type GuardrailContext,
  type GuardrailKind,
} from '@/pages/AttributeManagementHub/_components/GuardrailDialog/GuardrailDialog';
import {
  HUB_ACTIVE_ITEM,
  HUB_SIDEBAR_CATEGORIES,
} from '@/pages/AttributeManagementHub/hubSidebar';
import {
  HUB_ATTRIBUTES,
  appliedChannelCount,
  appliedPostCount,
  defaultAccessModel,
  defaultResourceConfig,
  eligibility,
  isPolicyLocked,
  isSourceOwned,
  newAttributeId,
  policyLabel,
  type AccessGrant,
  type AttrValue,
  type HubAttribute,
  type ResourceConfig,
  type ResourceKind,
} from '@/pages/AttributeManagementHub/hubData';
import SimplifiedDetailView from './_components/SimplifiedDetailView';
import ConnectSourceModal from './_components/ConnectSourceModal';
import CatalogListing from './_components/CatalogListing';
import LinkValuesModal from './_components/LinkValuesModal';
import ClassificationMarkingsPage from './_components/ClassificationMarkingsPage';
import {
  displayType,
  syncValuesWithType,
  assignSequentialTiers,
  comparesRank,
  findValueByLabel,
  markResourceIntroducedValue,
  resolveValueLink,
  setValueLinkConfig,
  suggestValueMappings,
  type ValueLinkConfig,
} from './_components/simplifiedModel';
import styles from './AttributeHubSimplified.module.scss';

type GuardrailState = { kind: GuardrailKind; context: GuardrailContext } | null;
type Editors = { roles: AccessGrant[]; users: AccessGrant[] };

const SYSTEM_SUBJECTS = ['UAS sync (system)', 'LDAP sync (system)', 'SAML sync (system)', 'SCIM sync (system)'];

/** Merge the old two-mode access model into one editors set (§4 collapse). */
function editorsFor(a: HubAttribute): Editors {
  const roleMap = new Map<string, AccessGrant>();
  const userMap = new Map<string, AccessGrant>();
  for (const cap of [a.access.editDefinition, a.access.manageValues]) {
    for (const g of cap.roles) {
      if (SYSTEM_SUBJECTS.includes(g.subject)) continue;
      const prev = roleMap.get(g.subject);
      roleMap.set(g.subject, { subject: g.subject, owner: prev?.owner || g.owner });
    }
    for (const g of cap.users) {
      if (SYSTEM_SUBJECTS.includes(g.subject)) continue;
      const prev = userMap.get(g.subject);
      userMap.set(g.subject, { subject: g.subject, owner: prev?.owner || g.owner });
    }
  }
  return { roles: [...roleMap.values()], users: [...userMap.values()] };
}

function subtitle(a: HubAttribute): string {
  const parts = [
    displayType(a),
    `Applies to ${a.appliesTo.map((c) => c.resource).join(', ') || 'nothing yet'}`,
  ];
  if (a.usedByPolicies > 0) parts.push(policyLabel(a.usedByPolicies));
  const elig = eligibility(a);
  parts.push(elig.eligible ? 'Usable in policies' : 'Not usable in policies');
  return parts.join(' · ');
}

function attributeLabel(a: HubAttribute): string {
  return a.displayName?.trim() || a.name.trim() || 'Untitled attribute';
}

function blankAttribute(): HubAttribute {
  return {
    id: newAttributeId(),
    name: '',
    displayName: '',
    type: 'Select',
    description: '',
    values: [],
    source: { kind: 'manual' },
    appliesTo: [],
    usedByPolicies: 0,
    policyNames: [],
    access: defaultAccessModel('Security Administrators'),
    readIntoFiltering: false,
  };
}

function normalizeAttribute(a: HubAttribute): HubAttribute {
  const displayName = a.displayName?.trim();
  return {
    ...a,
    name: a.name.trim(),
    displayName: displayName === '' ? undefined : displayName,
  };
}

function snapshotAttribute(a: HubAttribute): string {
  return JSON.stringify(normalizeAttribute(a));
}

function readParams(): URLSearchParams {
  return typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search)
    : new URLSearchParams();
}

// Demo usage for ?flow=option-list-save only. Never written onto hub data.
const OPTION_LIST_SAVE_USAGE_OVERLAY: Record<string, number> = {
  'cav-rel-gbr': 3,
};

function isOptionListSaveFlow(): boolean {
  return readParams().get('flow') === 'option-list-save';
}

function usageForOptionListSave(value: AttrValue): number {
  const overlay = OPTION_LIST_SAVE_USAGE_OVERLAY[value.id];
  if (overlay != null) return overlay;
  return value.inUseCount ?? 0;
}

function initialEditorState(
  params: URLSearchParams,
  catalog: HubAttribute[],
): {
  draft: HubAttribute | null;
  selectedId: string | null;
  savedSnapshot: string;
} {
  if (params.get('flow') === 'new') {
    const blank = blankAttribute();
    return {
      draft: blank,
      selectedId: null,
      savedSnapshot: snapshotAttribute(blank),
    };
  }
  const attrId = params.get('attr');
  if (attrId) {
    const attr = catalog.find((a) => a.id === attrId);
    if (attr) {
      const clone = structuredClone(attr);
      return {
        draft: clone,
        selectedId: attrId,
        savedSnapshot: snapshotAttribute(clone),
      };
    }
  }
  return { draft: null, selectedId: null, savedSnapshot: '' };
}

/**
 * Attribute Management — Simplified variation. Assembles the resolved
 * section-by-section redesign (spec 29): merged Definition/Values, first-class
 * Applies-to (summary rows), single Who-can-edit, and create-as-detail.
 */
export interface AttributeHubSimplifiedProps {
  /** Collapsed applies-to row summary — chips (default) or inline secondary text. */
  appliesToRowSummary?: 'chips' | 'inline';
  /**
   * Channel Attributes walkthrough alignment (2026-08-06): banner open to every
   * attribute type, display location a per-channel default, value-editability
   * rule on the attribute, and classification deferred to its own setup page.
   */
  channelAlignment?: boolean;
  /** Move the "Changing the value" rule onto each Applies-to binding. */
  perResourceEditability?: boolean;
}

export default function AttributeHubSimplified({
  appliesToRowSummary = 'chips',
  channelAlignment = false,
  perResourceEditability = false,
}: AttributeHubSimplifiedProps = {}) {
  const params = readParams();
  const initialEditor = initialEditorState(params, HUB_ATTRIBUTES);

  const [attributes, setAttributes] = useState<HubAttribute[]>(HUB_ATTRIBUTES);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialEditor.selectedId,
  );
  const [draft, setDraft] = useState<HubAttribute | null>(initialEditor.draft);
  const [savedSnapshot, setSavedSnapshot] = useState(initialEditor.savedSnapshot);
  const [editorsById, setEditorsById] = useState<Record<string, Editors>>({});

  const [selectedResources, setSelectedResources] = useState<ResourceKind[]>([]);
  const [source, setSource] = useState('All sources');
  const [query, setQuery] = useState('');
  const [connectSourceMode, setConnectSourceMode] = useState<
    'connect' | 'manage' | null
  >(null);
  const [guardrail, setGuardrail] = useState<GuardrailState>(null);
  const [linkValuesOpen, setLinkValuesOpen] = useState(false);
  const [blockedDeleteOpen, setBlockedDeleteOpen] = useState(
    () => params.get('demo') === 'delete',
  );
  /** Classification Markings editor (?markings=classification). */
  const [markingsId, setMarkingsId] = useState<string | null>(() =>
    params.get('markings'),
  );
  const [markingsDirty, setMarkingsDirty] = useState(false);

  /** Value Bounds prototype state; inert outside its provider. */
  const valueBounds = useValueBounds();
  const displayNameRef = useRef<HTMLInputElement | null>(null);
  const creating = draft !== null && selectedId === null;

  // Auto-focus display name on create-mode open.
  useEffect(() => {
    if (creating) displayNameRef.current?.focus();
  }, [creating]);

  // Keep shareable deep links in sync: ?attr=<id>, ?markings=<id>, ?flow=new.
  // ?flow=option-list-save stays so older links still open the editor. Deleting
  // an in-use value is blocked; there is no replacement step.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const next = new URLSearchParams(window.location.search);
    const flow = next.get('flow');
    const replace = next.get('replace');
    if (markingsId) {
      next.set('markings', markingsId);
    } else {
      next.delete('markings');
    }
    if (creating) {
      next.set('flow', 'new');
      next.delete('attr');
      next.delete('replace');
    } else if (flow === 'option-list-save') {
      next.set('flow', 'option-list-save');
      if (replace === 'fail') next.set('replace', 'fail');
      else next.delete('replace');
      if (selectedId) next.set('attr', selectedId);
      else next.delete('attr');
    } else {
      next.delete('flow');
      next.delete('replace');
      if (selectedId) next.set('attr', selectedId);
      else next.delete('attr');
    }
    const qs = next.toString();
    const url = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    if (url !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, '', url);
    }
  }, [selectedId, markingsId, creating]);

  const persisted = selectedId
    ? attributes.find((a) => a.id === selectedId) ?? null
    : null;
  const active = draft ?? persisted;

  const dirty =
    draft != null && snapshotAttribute(draft) !== savedSnapshot;
  const saveEnabled =
    draft != null &&
    (draft.displayName?.trim().length ?? 0) + draft.name.trim().length > 0 &&
    !!draft.type;

  const editors: Editors = active
    ? editorsById[active.id] ?? editorsFor(active)
    : { roles: [], users: [] };

  const filtered = useMemo(() => {
    return attributes.filter((a) => {
      if (selectedResources.length > 0) {
        if (!a.appliesTo.some((c) => selectedResources.includes(c.resource))) return false;
      }
      if (source !== 'All sources') {
        if (source === 'Managed here') {
          if (a.source.kind !== 'manual') return false;
        } else if (a.source.system !== source) {
          return false;
        }
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        if (!a.name.toLowerCase().includes(q) && !a.type.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [attributes, selectedResources, source, query]);

  const toggleResource = (r: ResourceKind) =>
    setSelectedResources((prev) =>
      prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r],
    );

  // ── Mutation on the working draft only (Save commits to the catalog) ──────
  const mutate = (fn: (a: HubAttribute) => HubAttribute) => {
    if (markingsId) {
      setAttributes((attrs) =>
        attrs.map((a) => (a.id === markingsId ? fn(structuredClone(a)) : a)),
      );
      return;
    }
    setDraft((current) => (current ? fn(current) : current));
  };

  // Assign missing ranks when opening a ranked attribute.
  useEffect(() => {
    if (!active) return;
    const synced = syncValuesWithType(active);
    if (synced.values === active.values) return;
    mutate(() => synced);
  }, [active?.id, active?.type]);

  const setEditors = (next: Editors) => {
    if (!active) return;
    setEditorsById((m) => ({ ...m, [active.id]: next }));
  };

  const openValuesLocked = () => {
    if (!active) return;
    setGuardrail({
      kind: 'values-locked',
      context: { attributeName: active.name, policies: active.policyNames },
    });
  };

  // ── Value editing (mirrors baseline behavior) ─────────────────────────────
  const addValue = (label: string, asTier?: boolean) => {
    if (!active) return;
    if (isPolicyLocked(active)) return openValuesLocked();
    const isTree = active.type === 'Ranked-hierarchical';
    const isRanked = active.type === 'Ranked' || isTree;
    const makeTier = isTree ? !!asTier : isRanked;
    const nextTier = makeTier
      ? active.values.filter((v) => v.tier != null).length + 1
      : undefined;
    const value: AttrValue = { id: `v-${Date.now()}`, label, tier: nextTier };
    mutate((a) => ({ ...a, values: [...a.values, value] }));
  };

  const addChild = (parentId: string, label: string) => {
    if (!active) return;
    if (isPolicyLocked(active)) return openValuesLocked();
    const child: AttrValue = { id: `v-${Date.now()}`, label };
    const insert = (vs: AttrValue[]): AttrValue[] =>
      vs.map((v) =>
        v.id === parentId
          ? { ...v, children: [...(v.children ?? []), child] }
          : { ...v, children: v.children ? insert(v.children) : undefined },
      );
    mutate((a) => ({ ...a, values: insert(a.values) }));
  };

  const toggleValueDisabled = (valueId: string) => {
    if (!active) return;
    if (isPolicyLocked(active)) return openValuesLocked();
    const flip = (vs: AttrValue[]): AttrValue[] =>
      vs.map((v) => ({
        ...v,
        disabled: v.id === valueId ? !v.disabled : v.disabled,
        children: v.children ? flip(v.children) : undefined,
      }));
    mutate((a) => ({ ...a, values: flip(a.values) }));
  };

  const deleteValue = (valueId: string) => {
    if (!active) return;
    if (isPolicyLocked(active)) return openValuesLocked();
    const find = (vs: AttrValue[]): AttrValue | undefined => {
      for (const v of vs) {
        if (v.id === valueId) return v;
        if (v.children) {
          const c = find(v.children);
          if (c) return c;
        }
      }
      return undefined;
    };
    const target = find(active.values);
    const usage = target
      ? isOptionListSaveFlow()
        ? usageForOptionListSave(target)
        : (target.inUseCount ?? 0)
      : 0;
    if (target && usage > 0) {
      setBlockedDeleteOpen(true);
      return;
    }
    const prune = (vs: AttrValue[]): AttrValue[] =>
      vs
        .filter((v) => v.id !== valueId)
        .map((v) => ({ ...v, children: v.children ? prune(v.children) : undefined }));
    mutate((a) => {
      let values = prune(a.values);
      if (comparesRank(displayType(a))) {
        values = assignSequentialTiers(values);
      }
      return { ...a, values };
    });
  };

  const reorderValue = (valueId: string, dir: -1 | 1) => {
    if (!active) return;
    if (isPolicyLocked(active)) return openValuesLocked();
    const swap = (vs: AttrValue[]): { list: AttrValue[]; moved: boolean } => {
      const idx = vs.findIndex((v) => v.id === valueId);
      if (idx >= 0) {
        const next = idx + dir;
        if (next < 0 || next >= vs.length) return { list: vs, moved: true };
        const list = [...vs];
        [list[idx], list[next]] = [list[next], list[idx]];
        return { list, moved: true };
      }
      let moved = false;
      const list = vs.map((v) => {
        if (moved || !v.children) return v;
        const res = swap(v.children);
        if (res.moved) {
          moved = true;
          return { ...v, children: res.list };
        }
        return v;
      });
      return { list, moved };
    };
    mutate((a) => {
      const { list } = swap(a.values);
      let tier = 1;
      const renum = list.map((v) => (v.tier != null ? { ...v, tier: tier++ } : v));
      return { ...a, values: renum };
    });
  };

  const relabelValue = (valueId: string, label: string) => {
    if (!active) return;
    if (isPolicyLocked(active)) return openValuesLocked();
    const rename = (vs: AttrValue[]): AttrValue[] =>
      vs.map((v) => ({
        ...v,
        label: v.id === valueId ? label : v.label,
        children: v.children ? rename(v.children) : undefined,
      }));
    mutate((a) => ({ ...a, values: rename(a.values) }));
  };

  const setValueRank = (valueId: string, tier: number) => {
    if (!active) return;
    if (isPolicyLocked(active)) return openValuesLocked();
    mutate((a) => {
      let values = a.values;
      if (comparesRank(displayType(a)) && values.some((v) => v.tier == null)) {
        values = assignSequentialTiers(values);
      }
      const target = values.find((v) => v.id === valueId);
      if (!target || target.tier == null) return { ...a, values };
      const ranked = values.filter((v) => v.tier != null);
      const others = ranked.filter((v) => v.id !== valueId);
      const clamped = Math.max(1, Math.min(tier, ranked.length));
      // Order others by current tier ascending, then splice target in at slot.
      others.sort((x, y) => (x.tier ?? 0) - (y.tier ?? 0));
      const reordered: AttrValue[] = [];
      others.forEach((v, i) => {
        if (i + 1 === clamped) reordered.push(target);
        reordered.push(v);
      });
      if (reordered.length < ranked.length) reordered.push(target);
      let t = 1;
      const tierMap = new Map<string, number>();
      reordered.forEach((v) => tierMap.set(v.id, t++));
      const valuesOut = values.map((v) =>
        v.tier != null ? { ...v, tier: tierMap.get(v.id) ?? v.tier } : v,
      );
      return { ...a, values: valuesOut };
    });
  };

  const bindingChange = (resource: ResourceKind, next: Partial<ResourceConfig>) => {
    mutate((a) => ({
      ...a,
      appliesTo: a.appliesTo.map((c) =>
        c.resource === resource ? { ...c, ...next } : c,
      ),
    }));
  };

  const addResourceValue = (resource: ResourceKind, label: string) => {
    if (!active) return;
    if (isPolicyLocked(active)) return openValuesLocked();
    if (isSourceOwned(active)) return;

    const trimmed = label.trim();
    if (!trimmed) return;

    const existing = findValueByLabel(active.values, trimmed);
    if (existing) {
      mutate((a) => ({
        ...a,
        appliesTo: a.appliesTo.map((c) => {
          if (c.resource !== resource) return c;
          const disabled = new Set(c.disabledValueIds ?? []);
          disabled.delete(existing.id);
          return {
            ...c,
            disabledValueIds: disabled.size > 0 ? Array.from(disabled) : [],
          };
        }),
      }));
      markResourceIntroducedValue(active.id, resource, existing.id);
      return;
    }

    const type = displayType(active);
    const ranked = comparesRank(type);
    const nextTier =
      ranked && active.type !== 'Ranked-hierarchical'
        ? active.values.filter((v) => v.tier != null).length + 1
        : undefined;
    const value: AttrValue = { id: `v-${Date.now()}`, label: trimmed, tier: nextTier };

    mutate((a) => {
      let values = [...a.values, value];
      if (comparesRank(displayType(a))) {
        values = assignSequentialTiers(values);
      }
      const newId =
        values.find((v) => v.label.trim().toLowerCase() === trimmed.toLowerCase())
          ?.id ?? value.id;

      markResourceIntroducedValue(a.id, resource, newId);

      return {
        ...a,
        values,
        appliesTo: a.appliesTo.map((c) => {
          const disabled = new Set(c.disabledValueIds ?? []);
          if (c.resource === resource) {
            disabled.delete(newId);
          } else {
            disabled.add(newId);
          }
          return {
            ...c,
            disabledValueIds: disabled.size > 0 ? Array.from(disabled) : [],
          };
        }),
      };
    });
  };

  const readIntoFilteringChange = (value: boolean) => {
    mutate((a) => ({ ...a, readIntoFiltering: value }));
  };

  const addResource = (resource: ResourceKind) => {
    mutate((a) =>
      a.appliesTo.some((c) => c.resource === resource)
        ? a
        : { ...a, appliesTo: [...a.appliesTo, defaultResourceConfig(resource)] },
    );
  };

  const removeResource = (resource: ResourceKind) => {
    const attr = draft ?? active;
    if (!attr) return;
    const instanceCount =
      resource === 'Channels'
        ? selectedId
          ? appliedChannelCount(attr.id)
          : 0
        : resource === 'Posts'
          ? selectedId
            ? appliedPostCount(attr.id)
            : 0
          : undefined;
    setGuardrail({
      kind: 'remove-binding',
      context: {
        attributeName: attr.name || 'This attribute',
        resource,
        bindingCount: instanceCount,
        policyCount: resource === 'Channels' ? attr.usedByPolicies : undefined,
        // Channels/Posts: skip the policy name list (Posts have no policy usage).
        policies:
          resource === 'Channels' || resource === 'Posts'
            ? []
            : attr.policyNames,
      },
    });
  };

  const activeValueLink = active ? resolveValueLink(active) : null;

  const performDelete = (id: string) => {
    setAttributes((prev) => prev.filter((x) => x.id !== id));
    if (selectedId === id) {
      setSelectedId(null);
      setDraft(null);
      setSavedSnapshot('');
    }
  };

  const confirmGuardrail = () => {
    if (guardrail?.kind === 'remove-binding') {
      const resource = guardrail.context.resource as ResourceKind | undefined;
      const inUse =
        (resource === 'Channels' || resource === 'Posts') &&
        (guardrail.context.bindingCount ?? 0) > 0;
      if (resource && !inUse) {
        mutate((a) => ({
          ...a,
          appliesTo: a.appliesTo.filter((c) => c.resource !== resource),
        }));
      }
    }
    if (guardrail?.kind === 'unlink-gated' && active) {
      mutate((a) => ({ ...a, valuesLink: undefined }));
      setValueLinkConfig(active.id, null);
    }
    setGuardrail(null);
  };

  const handleLinkValues = (config: ValueLinkConfig) => {
    if (!active) return;
    const src = attributes.find((attribute) => attribute.id === config.attributeId);
    if (!src) return;

    mutate((a) => {
      const next: HubAttribute = {
        ...a,
        valuesLink: {
          attributeId: config.attributeId,
          attributeName: config.attributeName,
        },
      };
      if (config.mode === 'exact') {
        next.values = src.values.map((value) => ({ ...value }));
        if (comparesRank(displayType(src))) {
          next.type = src.type;
        }
      }
      return next;
    });
    setValueLinkConfig(active.id, {
      ...config,
      mappings:
        config.mode === 'mapped'
          ? config.mappings ?? suggestValueMappings(active.values, src.values)
          : undefined,
    });
    setLinkValuesOpen(false);
  };

  const openUnlinkGate = () => {
    if (!active || !activeValueLink) return;
    const linked = attributes.find(
      (attribute) => attribute.id === activeValueLink.attributeId,
    );
    const policies = Array.from(
      new Set([...active.policyNames, ...(linked?.policyNames ?? [])]),
    );
    setGuardrail({
      kind: 'unlink-gated',
      context: {
        attributeName: active.name,
        linkedName: activeValueLink.attributeName,
        policies,
      },
    });
  };

  // ── Detail / create navigation ────────────────────────────────────────────
  const openDetail = (id: string) => {
    const attr = attributes.find((a) => a.id === id);
    if (!attr) return;
    const clone = structuredClone(attr);
    setDraft(clone);
    setSavedSnapshot(snapshotAttribute(clone));
    setSelectedId(id);
    setMarkingsId(null);
  };

  const openMarkings = (id: string) => {
    if (draft?.id === id) {
      setAttributes((attrs) =>
        attrs.map((a) => (a.id === id ? structuredClone(draft) : a)),
      );
    }
    setMarkingsId(id);
    setMarkingsDirty(false);
    setDraft(null);
    setSavedSnapshot('');
    // Keep selectedId so Back returns to the Classification detail.
    if (!selectedId) setSelectedId(id);
  };

  const closeMarkings = () => {
    const returnId = markingsId ?? selectedId;
    setMarkingsId(null);
    setMarkingsDirty(false);
    if (!returnId) return;
    const attr = attributes.find((a) => a.id === returnId);
    if (!attr) {
      setSelectedId(returnId);
      return;
    }
    const clone = structuredClone(attr);
    setDraft(clone);
    setSavedSnapshot(snapshotAttribute(clone));
    setSelectedId(returnId);
  };

  const markingsAttr = markingsId
    ? attributes.find((a) => a.id === markingsId) ?? null
    : null;

  const clearanceAttributes = useMemo(
    () =>
      attributes.filter(
        (a) =>
          a.appliesTo.some((c) => c.resource === 'Users') &&
          (a.type === 'Ranked' || a.type === 'Ranked-hierarchical'),
      ),
    [attributes],
  );

  const startCreate = () => {
    const blank = blankAttribute();
    setSelectedId(null);
    setMarkingsId(null);
    setDraft(blank);
    setSavedSnapshot(snapshotAttribute(blank));
  };

  const commitSave = (source: HubAttribute) => {
    const saved = normalizeAttribute(source);
    if (creating) {
      setAttributes((prev) => [...prev, saved]);
      setSelectedId(saved.id);
    } else if (selectedId) {
      setAttributes((prev) =>
        prev.map((a) => (a.id === selectedId ? saved : a)),
      );
    }
    const nextDraft = structuredClone(saved);
    setDraft(nextDraft);
    setSavedSnapshot(snapshotAttribute(nextDraft));
  };

  const handleSave = () => {
    if (!draft || !saveEnabled) return;
    commitSave(draft);
  };

  const handleCancel = () => {
    if (creating) {
      setDraft(null);
      setSavedSnapshot('');
      setSelectedId(null);
      return;
    }
    if (selectedId) {
      const attr = attributes.find((a) => a.id === selectedId);
      if (!attr) return;
      const reset = structuredClone(attr);
      setDraft(reset);
      setSavedSnapshot(snapshotAttribute(reset));
      return;
    }
    setDraft(null);
    setSavedSnapshot('');
  };

  const handleMarkingsSave = () => {
    if (!markingsDirty) return;
    setMarkingsDirty(false);
    closeMarkings();
  };

  const openDelete = (id: string) => {
    const a = attributes.find((x) => x.id === id);
    if (!a) return;
    if (a.usedByPolicies > 0 || isSourceOwned(a)) {
      setGuardrail({
        kind: 'delete-blocked',
        context: { attributeName: a.name, policies: a.policyNames },
      });
      return;
    }
    performDelete(id);
  };

  const reorderAttributes = (activeId: string, overId: string) => {
    setAttributes((prev) => {
      const from = prev.findIndex((item) => item.id === activeId);
      const to = prev.findIndex((item) => item.id === overId);
      if (from < 0 || to < 0 || from === to) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  return (
    <div className={styles['console']}>
      <ConsoleSidebar
        className={sidebarStyles['console-sidebar--product']}
        avatarSrc={avatarLeonard}
        avatarAlt="Leonard Riley"
        username="leonard.riley"
        categories={HUB_SIDEBAR_CATEGORIES}
        activeItemId={HUB_ACTIVE_ITEM}
      />
      <div className={styles['console__center']}>
        <ConsolePageHeader
          title={
            markingsAttr
              ? 'Classification Markings'
              : creating
                ? 'New attribute'
                : draft
                  ? attributeLabel(draft)
                  : 'Manage Attributes'
          }
          subtitle={
            markingsAttr
              ? undefined
              : creating
                ? draft && (draft.values.length > 0 || draft.appliesTo.length > 0)
                  ? subtitle(draft)
                  : 'Not yet usable in policies — add values and a resource.'
                : draft
                  ? subtitle(draft)
                  : 'Create attributes once and configure where they apply across users, channels, and posts.'
          }
          backButton={!!draft || !!markingsAttr}
          onBack={() => {
            if (markingsAttr) {
              closeMarkings();
              return;
            }
            setDraft(null);
            setSavedSnapshot('');
            setSelectedId(null);
          }}
          trailing={
            draft && !creating && !markingsAttr && isSourceOwned(draft) && draft.source.state ? (
              <SyncPill
                state={draft.source.state}
                system={draft.source.system}
                size="Medium"
              />
            ) : undefined
          }
        />
        <div className={styles['console__scroll']}>
          <Scrollbars>
            <div className={styles['console__content']}>
              {valueBounds.licenseLapsed && (draft || markingsAttr) && (
                <SectionNotice
                  type="Warning"
                  title="Value limits and locks aren't being enforced"
                  description="They need an Enterprise Advanced license. Saved rules stay as they are and apply again to new changes once the license is renewed. Changes made in the meantime will be listed for review."
                />
              )}
              {markingsAttr ? (
                <ClassificationMarkingsPage
                  attribute={markingsAttr}
                  clearanceAttributes={clearanceAttributes}
                  onBindingChange={bindingChange}
                  onAddResourceValue={addResourceValue}
                  onReadIntoFilteringChange={readIntoFilteringChange}
                  onAddResource={addResource}
                  onRemoveResource={removeResource}
                  appliesToRowSummary={appliesToRowSummary}
                  channelAlignment={channelAlignment}
                  perResourceEditability={perResourceEditability}
                  onDirtyChange={setMarkingsDirty}
                />
              ) : draft ? (
                <SimplifiedDetailView
                  attribute={draft}
                  attributes={attributes}
                  valueLink={activeValueLink}
                  creating={creating}
                  onDefinitionChange={(next) =>
                    mutate((a) => syncValuesWithType({ ...a, ...next }))
                  }
                  onAddValue={addValue}
                  onAddChild={addChild}
                  onToggleValueDisabled={toggleValueDisabled}
                  onDeleteValue={deleteValue}
                  onReorderValue={reorderValue}
                  onRelabelValue={relabelValue}
                  onSetValueRank={setValueRank}
                  onValuesLockedAttempt={openValuesLocked}
                  onBindingChange={bindingChange}
                  onAddResourceValue={addResourceValue}
                  onReadIntoFilteringChange={readIntoFilteringChange}
                  onAddResource={addResource}
                  onRemoveResource={removeResource}
                  editors={editors}
                  onEditorsChange={setEditors}
                  onConnectSource={() => setConnectSourceMode('connect')}
                  onManageSource={() => setConnectSourceMode('manage')}
                  onLinkValues={() => setLinkValuesOpen(true)}
                  onEditLink={() => setLinkValuesOpen(true)}
                  onUnlinkValues={openUnlinkGate}
                  displayNameRef={(el) => {
                    displayNameRef.current = el;
                  }}
                  appliesToRowSummary={appliesToRowSummary}
                  channelAlignment={channelAlignment}
                  perResourceEditability={perResourceEditability}
                  onOpenMarkings={openMarkings}
                />
              ) : (
                <CatalogListing
                  attributes={attributes}
                  filtered={filtered}
                  selectedResources={selectedResources}
                  onToggleResource={toggleResource}
                  onClearResources={() => setSelectedResources([])}
                  source={source}
                  onSourceChange={setSource}
                  query={query}
                  onQueryChange={setQuery}
                  onNewAttribute={startCreate}
                  onOpenDetail={openDetail}
                  onReorderAttributes={reorderAttributes}
                  onDelete={openDelete}
                  showUsageColumn={false}
                />
              )}
            </div>
          </Scrollbars>
        </div>
        {(draft || markingsAttr) && (
          <AdminPanelFooter
            saveLabel={creating && !markingsAttr ? 'Create attribute' : 'Save'}
            saveDisabled={
              valueBounds.saveBlockedMessage != null ||
              (markingsAttr
                ? !markingsDirty && !valueBounds.dirty
                : (!dirty && !valueBounds.dirty) || !saveEnabled)
            }
            status={valueBounds.saveBlockedMessage ? 'error' : undefined}
            statusMessage={valueBounds.saveBlockedMessage ?? undefined}
            onSave={() => {
              valueBounds.commit();
              if (markingsAttr) handleMarkingsSave();
              else if (dirty) handleSave();
            }}
            onCancel={() => {
              valueBounds.reset();
              if (markingsAttr) closeMarkings();
              else handleCancel();
            }}
          />
        )}
      </div>

      {active && connectSourceMode && (
        <ConnectSourceModal
          attribute={active}
          mode={connectSourceMode}
          onClose={() => setConnectSourceMode(null)}
        />
      )}

      {active && linkValuesOpen && (
        <LinkValuesModal
          current={active}
          attributes={attributes}
          existing={activeValueLink}
          onClose={() => setLinkValuesOpen(false)}
          onConfirm={handleLinkValues}
        />
      )}

      <GuardrailDialog
        kind={guardrail?.kind ?? null}
        context={guardrail?.context ?? { attributeName: '' }}
        onClose={() => setGuardrail(null)}
        onConfirm={confirmGuardrail}
      />

      {blockedDeleteOpen && (
        <BlockedValueDeleteDialog onClose={() => setBlockedDeleteOpen(false)} />
      )}
    </div>
  );
}
