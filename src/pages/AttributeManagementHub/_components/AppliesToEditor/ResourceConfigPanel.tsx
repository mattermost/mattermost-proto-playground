import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import Select from '@/components/ui/Select/Select';
import Switch from '@/components/ui/Switch/Switch';
import Checkbox from '@/components/ui/Checkbox/Checkbox';
import Radio from '@/components/ui/Radio/Radio';
import SectionNotice from '@/components/ui/SectionNotice/SectionNotice';
import InfoHint from '../InfoHint/InfoHint';
import WhoCanSetEditor from './WhoCanSetEditor';
import UnmarkedChannelsModal from './UnmarkedChannelsModal';
import NotifyChannelAdminsModal from './NotifyChannelAdminsModal';
import {
  channelDisplayIncludes,
  defaultValueHint,
  hasInheritanceParent,
  INHERIT_FROM_CHANNEL_VALUE_ID,
  isChannelDisplayHidden,
  isInheritFromChannelDefault,
  isLockedToChannelDefault,
  isSourceOwned,
  listValuesForOverlay,
  postDefaultSelectPatch,
  postDefaultSelectValue,
  readIntoActive,
  readIntoForced,
  resolveInheritMode,
  resolvePostDisplayMode,
  supportsChannelBanner,
  takesValueList,
  unmarkedChannels,
  unmarkedInstanceCount,
  unmarkedSharedChannels,
  whoCanSet,
  whoCanSetIsEditable,
  type HubAttribute,
  type InheritMode,
  type ResourceConfig,
  type UserProfileDisplay,
  type DisplayWhere,
} from '../../hubData';
import { inheritanceParentLabel } from '@/pages/AttributeHubMVP/_components/mvpTerms';
import styles from './ResourceConfigPanel.module.scss';

export interface ResourceConfigPanelProps {
  attribute: HubAttribute;
  config: ResourceConfig;
  onChange: (next: Partial<ResourceConfig>) => void;
  onReadIntoFilteringChange: (value: boolean) => void;
  /** Override the default WhoCanSetEditor (e.g. simplified hub variant). */
  whoCanSetSlot?: ReactNode;
  /** Simplified hub — Definition-aligned labels and spacing. */
  layout?: 'default' | 'simplified';
  /** Suppress the built-in inherit-from-parent field so the consumer can render
   *  its own inheritance control (e.g. the configurable ceiling) as a sibling. */
  suppressInheritance?: boolean;
  /** Override profile-display segmented options (default: Always show / Hide when empty). */
  userProfileDisplayOptions?: { key: UserProfileDisplay; label: string }[];
  /** Hint under the who-can-set field when `whoCanSetSlot` is provided. Pass `null` to suppress. */
  whoCanSetHint?: string | null;
  /** Channels/Posts — render Required immediately above Default value. */
  adjacentRequiredAndDefault?: boolean;
  /** Plugin name for read-in / source-controlled copy (MVP shows plugin, not system id). */
  managedByPluginName?: string;
  /**
   * Channel-attributes alignment (walkthrough 2026-08-06): the banner is no
   * longer classification-only, display location is a per-channel default
   * rather than a hard-code, and Required states its locking consequence.
   */
  channelAlignment?: boolean;
  /**
   * Channel Settings scope — copy refers to this channel / posts of this
   * channel. Global hub (channelAlignment alone) keeps all-channels / all-posts.
   */
  channelScope?: boolean;
  /**
   * "Changing the value" rule for this binding. Rendered after who-can-set on
   * every resource except Users, whose values come from the source system.
   */
  valueEditabilitySlot?: ReactNode;
  /**
   * Inheritance rule for this binding, promoted out of Advanced to a primary
   * field. Renders directly ABOVE "Changing the value" (Design Crit 2026-08-10).
   */
  inheritanceSlot?: ReactNode;
  /** Hide the Who can set the value control entirely. */
  suppressWhoCanSet?: boolean;
  /**
   * Value Bounds rows (Limit + After it's set), rendered after who-can-set in
   * place of the inheritance and "Changing the value" rows.
   */
  rulesSlot?: ReactNode;
}

interface FieldProps {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  layout?: 'default' | 'simplified';
  /** Walkthrough deep-link anchor — see `data-tour-focus` convention. */
  focusId?: string;
  footer?: ReactNode;
}

function RequiredStateHint({
  required,
  enabledText,
  disabledText,
}: {
  required: boolean;
  enabledText: string;
  disabledText: string;
}) {
  return (
    <>
      <span
        className={[
          styles['field__hint-option'],
          required
            ? styles['field__hint-option--active']
            : styles['field__hint-option--inactive'],
        ]
          .filter(Boolean)
          .join(' ')}
      >
        If enabled, {enabledText}
      </span>
      <span
        className={[
          styles['field__hint-option'],
          !required
            ? styles['field__hint-option--active']
            : styles['field__hint-option--inactive'],
        ]
          .filter(Boolean)
          .join(' ')}
      >
        If disabled, {disabledText}
      </span>
    </>
  );
}

export function Field({ label, hint, children, layout = 'default', focusId, footer }: FieldProps) {
  if (layout === 'simplified') {
    return (
      <div
        className={[styles['field'], styles['field--simplified']]
          .filter(Boolean)
          .join(' ')}
        data-tour-focus={focusId}
      >
        <span className={styles['field__label']}>{label}</span>
        <div className={styles['field__control']}>
          {children}
          {hint != null && <div className={styles['field__hint']}>{hint}</div>}
          {footer}
        </div>
      </div>
    );
  }

  return (
    <div className={styles['field']} data-tour-focus={focusId}>
      <div className={styles['field__head']}>
        <span className={styles['field__label']}>{label}</span>
        {hint != null && <div className={styles['field__hint']}>{hint}</div>}
      </div>
      <div className={styles['field__control']}>
        {children}
        {footer}
      </div>
    </div>
  );
}

function Segmented<T extends string>({
  value,
  options,
  ariaLabel,
  onChange,
}: {
  value: T;
  options: { key: T; label: string; disabled?: boolean }[];
  ariaLabel: string;
  onChange: (next: T) => void;
}) {
  return (
    <div className={styles['seg']} role="radiogroup" aria-label={ariaLabel}>
      {options.map((opt) => {
        const active = value === opt.key;
        const disabled = opt.disabled ?? false;
        return (
          <button
            key={opt.key}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            className={[
              styles['seg__btn'],
              active ? styles['seg__btn--active'] : '',
              disabled ? styles['seg__btn--disabled'] : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => {
              if (!disabled) onChange(opt.key);
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

type ValueVisibility = 'show-all' | 'hide-not-read-in';

const VALUE_VISIBILITY_OPTIONS: { key: ValueVisibility; label: string }[] = [
  { key: 'show-all', label: 'Show all values' },
  {
    key: 'hide-not-read-in',
    label: 'Users only see values they hold themselves',
  },
];

function ValueVisibilityRadios({
  value,
  sourceControlled,
  onChange,
}: {
  value: ValueVisibility;
  sourceControlled: boolean;
  onChange: (next: ValueVisibility) => void;
}) {
  const groupName = useId();

  return (
    <div
      className={styles['value-visibility']}
      role="radiogroup"
      aria-label="Value visibility"
      aria-readonly={sourceControlled || undefined}
    >
      {VALUE_VISIBILITY_OPTIONS.map((opt) => (
        <Radio
          key={opt.key}
          className={styles['value-visibility__radio']}
          name={groupName}
          value={opt.key}
          size="Medium"
          checked={value === opt.key}
          disabled={sourceControlled}
          onChange={() => {
            if (!sourceControlled) onChange(opt.key);
          }}
        >
          {opt.label}
        </Radio>
      ))}
    </div>
  );
}

type ChannelDisplayLoc = 'Header' | 'Sidebar' | 'Banner';

function toggleChannelLocation(
  current: DisplayWhere[] | undefined,
  loc: ChannelDisplayLoc,
): DisplayWhere[] {
  const visible = isChannelDisplayHidden(current)
    ? ([] as DisplayWhere[])
    : (current ?? []).filter((entry) => entry !== 'Hidden');

  const has = visible.includes(loc);
  const next = has
    ? visible.filter((entry) => entry !== loc)
    : [...visible, loc];

  return next.length === 0 ? (['Hidden'] as DisplayWhere[]) : next;
}

function ChannelDisplaySelect({
  attribute,
  value,
  onChange,
  channelAlignment = false,
}: {
  attribute: HubAttribute;
  value: DisplayWhere[] | undefined;
  onChange: (next: DisplayWhere[]) => void;
  channelAlignment?: boolean;
}) {
  // Banner is no longer classification-only — any attribute can reach it.
  const bannerSupported = channelAlignment || supportsChannelBanner(attribute);

  return (
    <div
      className={styles['display-locations']}
      role="group"
      aria-label="Display locations"
    >
      <Checkbox
          checked={channelDisplayIncludes(value, 'Header')}
          onChange={() => onChange(toggleChannelLocation(value, 'Header'))}
        >
          Header
        </Checkbox>
        <Checkbox
          checked={channelDisplayIncludes(value, 'Sidebar')}
          onChange={() => onChange(toggleChannelLocation(value, 'Sidebar'))}
        >
          Sidebar
        </Checkbox>
        {bannerSupported && (
          <Checkbox
            checked={channelDisplayIncludes(value, 'Banner')}
            onChange={() => onChange(toggleChannelLocation(value, 'Banner'))}
          >
            Banner
          </Checkbox>
        )}
    </div>
  );
}

function InheritFromParentField({
  parentLabel,
  parentKind,
  mode,
  layout,
  onChange,
}: {
  parentLabel: string;
  parentKind: 'team' | 'channel';
  mode: InheritMode;
  layout: 'default' | 'simplified';
  onChange: (next: InheritMode) => void;
}) {
  const inheriting = mode !== 'off';
  const locked = mode === 'inherit-lock';
  const ceilingExample =
    parentKind === 'team'
      ? 'a channel in a Protected B team can be Protected B or lower, never higher'
      : 'a post in a Protected B channel can be Protected B or lower, never higher';

  return (
    <Field
      layout={layout}
      label={`Inherit from ${parentLabel}`}
      hint={
        <span className={styles['field__hint-row']}>
          <span>
            {parentKind === 'team'
              ? 'Each channel inherits the team’s value and can’t be set higher than it.'
              : 'Each post inherits the channel’s value and can’t be set higher than it.'}
          </span>
          <InfoHint
            label="The ceiling rule"
            hint={`Example: ${ceilingExample}.`}
          >
            <span className={styles['help-link']}>What’s this?</span>
          </InfoHint>
        </span>
      }
    >
      <div className={styles['inherit-control']}>
        <Segmented<'off' | 'inherit'>
          value={inheriting ? 'inherit' : 'off'}
          ariaLabel={`Inherit from ${parentLabel}`}
          options={[
            { key: 'off', label: 'Off' },
            { key: 'inherit', label: 'On' },
          ]}
          onChange={(next) => {
            if (next === 'off') {
              onChange('off');
              return;
            }
            onChange(locked ? 'inherit-lock' : 'inherit');
          }}
        />
        <Checkbox
          size="Small"
          checked={locked}
          disabled={!inheriting}
          onChange={() => onChange(locked ? 'inherit' : 'inherit-lock')}
        >
          Lock to {parentLabel}&apos;s value
        </Checkbox>
      </div>
    </Field>
  );
}

const UNFILLABLE_REQUIRED =
  "This attribute can't be required because channel creators can't set it";
const GRANDFATHER_WARNING =
  "Channel creators can't set this attribute, so new channels get flagged instead.";
const SETTER_PATCH_FAILED = "Couldn't change who can set this attribute.";

export type CraMode = 'refuse' | 'grandfather-button' | 'grandfather-locked';

export interface ChannelFillableOptions {
  /** Query-param demos replace the attribute's real lock/sync/mask. */
  ignoreAttributeLocks?: boolean;
  forceLocked?: boolean;
}

/** Channels row summary should match the Required switch the demo query shows. */
export function channelConfigForCraDemo(
  config: ResourceConfig,
  params: URLSearchParams,
): ResourceConfig {
  if (config.resource !== 'Channels') return config;
  const mode = readCraMode(params);
  if (mode == null) return config;
  if (mode === 'refuse') {
    return { ...config, required: false, whoCanSet: whoCanSet('System admin') };
  }
  return { ...config, required: true, whoCanSet: whoCanSet('System admin') };
}

function readCraMode(params: URLSearchParams): CraMode | null {
  const value = params.get('cra');
  switch (value) {
    case 'refuse':
    case 'grandfather-button':
    case 'grandfather-locked':
      return value;
    default:
      return null;
  }
}

function creatorSubjects(config: ResourceConfig): string[] {
  const subjects: string[] = [];
  if (config.whoCanSet.relationalDefault) {
    subjects.push(config.whoCanSet.relationalDefault);
  }
  for (const grant of config.whoCanSet.grants.roles) {
    subjects.push(grant.subject);
  }
  for (const grant of config.whoCanSet.grants.users) {
    subjects.push(grant.subject);
  }
  return subjects;
}

/** Channel admin (or the Channel Admins grant) can set the value at create time. */
export function channelCreatorsCanSet(config: ResourceConfig): boolean {
  const { whoCanSet: setters } = config;
  if (setters.relationalDefault === 'Channel admin') return true;
  return (
    setters.grants.roles.some(
      (grant) => grant.subject === 'Channel admin' || grant.subject === 'Channel Admins',
    ) ||
    setters.grants.users.some(
      (grant) => grant.subject === 'Channel admin' || grant.subject === 'Channel Admins',
    )
  );
}

function attributeBlocksCreators(
  attribute: HubAttribute,
  options?: ChannelFillableOptions,
): boolean {
  if (options?.forceLocked) return true;
  if (options?.ignoreAttributeLocks) return false;
  // Policy use locks the attribute's values and their order, not who can set a
  // channel's value, so it doesn't stop channel creators.
  return isSourceOwned(attribute) || attribute.readIntoFiltering === true;
}

/** Fillable Channels binding: creators can set it, and it isn't locked, synced, or masked. */
export function isChannelFillableByCreators(
  attribute: HubAttribute,
  config: ResourceConfig,
  options?: ChannelFillableOptions,
): boolean {
  if (config.resource !== 'Channels') return true;
  if (attributeBlocksCreators(attribute, options)) return false;
  return channelCreatorsCanSet(config);
}

function isNobodySetter(config: ResourceConfig): boolean {
  const setters = config.whoCanSet;
  return (
    setters.relationalDefault == null &&
    setters.grants.roles.length === 0 &&
    setters.grants.users.length === 0 &&
    setters.grants.attributeRules.length === 0
  );
}

function isSystemAdminOnly(config: ResourceConfig): boolean {
  if (config.whoCanSet.grants.attributeRules.length > 0) return false;
  const subjects = creatorSubjects(config);
  return subjects.length > 0 && subjects.every((subject) => subject === 'System admin');
}

/** Button only when the sole problem is System admin or Nobody. */
export function channelCreatorFixAvailable(
  attribute: HubAttribute,
  config: ResourceConfig,
  options?: ChannelFillableOptions,
): boolean {
  if (config.resource !== 'Channels') return false;
  if (options?.forceLocked) return false;
  if (attributeBlocksCreators(attribute, options)) return false;
  if (channelCreatorsCanSet(config)) return false;
  return isSystemAdminOnly(config) || isNobodySetter(config);
}

/** Refuse a setter edit that would make an already-required, fillable field unfillable. */
export function refuseRequiredUnfillableSetter(
  attribute: HubAttribute,
  current: ResourceConfig,
  next: Partial<ResourceConfig>,
  options?: ChannelFillableOptions,
): boolean {
  if (current.resource !== 'Channels' || !next.whoCanSet) return false;
  const required = next.required ?? current.required;
  if (!required) return false;
  const currentFillable = isChannelFillableByCreators(attribute, current, options);
  const nextFillable = isChannelFillableByCreators(
    attribute,
    { ...current, ...next },
    options,
  );
  return currentFillable && !nextFillable;
}

interface CreatorRuleSlotProps {
  config?: ResourceConfig;
  onChange?: (next: Partial<ResourceConfig>) => void;
  bindCreatorRule?: boolean;
  ignoreAttributeLocks?: boolean;
  forceLocked?: boolean;
  onUnfillableRefuse?: () => void;
}

function isCreatorRuleSlot(
  slot: ReactNode,
): slot is ReactElement<CreatorRuleSlotProps> {
  return (
    isValidElement(slot) &&
    Boolean((slot.props as CreatorRuleSlotProps).bindCreatorRule)
  );
}

export default function ResourceConfigPanel({
  attribute,
  config,
  onChange,
  onReadIntoFilteringChange,
  whoCanSetSlot,
  layout = 'default',
  suppressInheritance = false,
  userProfileDisplayOptions,
  whoCanSetHint,
  adjacentRequiredAndDefault: _adjacentRequiredAndDefault = false,
  managedByPluginName: managedByPluginNameProp,
  channelAlignment = false,
  channelScope = false,
  valueEditabilitySlot,
  inheritanceSlot,
  rulesSlot,
  suppressWhoCanSet = false,
}: ResourceConfigPanelProps) {
  const profileDisplayOptions = userProfileDisplayOptions ?? [
    { key: 'always' as const, label: 'Always show' },
    { key: 'hide-empty' as const, label: 'Hide when empty' },
  ];
  const resolvedWhoCanSetHint =
    whoCanSetHint === null
      ? undefined
      : whoCanSetHint ?? (whoCanSetSlot ? 'Multiple roles can be selected.' : undefined);
  const postDisplayGroup = useId();
  const [searchParams] = useSearchParams();
  const craMode = readCraMode(searchParams);
  const patchFail = searchParams.get('patch') === 'fail';
  const demo = searchParams.get('demo');
  const [requiredBlockedCount, setRequiredBlockedCount] = useState<number | null>(
    null,
  );
  const [channelListOpen, setChannelListOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [adminsPrompted, setAdminsPrompted] = useState(false);
  const [craFixed, setCraFixed] = useState(false);
  const [patchError, setPatchError] = useState(false);
  const [requiredRefusal, setRequiredRefusal] = useState(false);

  useEffect(() => {
    const showBlocked =
      craMode == null &&
      (demo === 'blocked' || demo === 'list' || demo === 'notify');
    setRequiredBlockedCount(
      showBlocked ? unmarkedInstanceCount(attribute.id, 'Channels') : null,
    );
    setChannelListOpen(demo === 'list');
    setNotifyOpen(demo === 'notify');
    setAdminsPrompted(false);
    setCraFixed(false);
    setPatchError(false);
    setRequiredRefusal(demo === 'refuse');
  }, [attribute.id, craMode, demo, patchFail]);
  const isUsers = config.resource === 'Users';
  const isBots = config.resource === 'Bots';
  const isSubjectResource = isUsers || isBots;
  const isChannels = config.resource === 'Channels';
  const isPosts = config.resource === 'Posts';
  const channelRule = isChannels && !channelScope;
  const ignoreAttributeLocks =
    channelRule && (craMode === 'refuse' || craMode === 'grandfather-button');
  const forceLocked =
    channelRule && craMode === 'grandfather-locked' && !craFixed;
  const fillableOptions: ChannelFillableOptions = {
    ignoreAttributeLocks,
    forceLocked,
  };
  const shown = useMemo(() => {
    if (!channelRule || craMode == null) return config;
    if (craMode === 'refuse') {
      return { ...config, required: false, whoCanSet: whoCanSet('System admin') };
    }
    if (craMode === 'grandfather-button' && craFixed) {
      return { ...config, required: true, whoCanSet: whoCanSet('Channel admin') };
    }
    return { ...config, required: true, whoCanSet: whoCanSet('System admin') };
  }, [channelRule, config, craFixed, craMode]);
  const requiredOn = shown.required;
  const creatorsCanFill = isChannelFillableByCreators(attribute, shown, fillableOptions);
  const offerCreatorFix = channelCreatorFixAvailable(attribute, shown, fillableOptions);
  const readIntoSourceControlled = readIntoForced(attribute);
  const sourceControlledLabel =
    managedByPluginNameProp ?? attribute.source.system ?? 'the source';
  const showReadIntoReflection = !isSubjectResource && readIntoActive(attribute);
  const showInheritFromTeam =
    isChannels && hasInheritanceParent(attribute, 'Channels');
  // Admin default picker should list the attribute’s options, not the
  // acting-admin read-into filter (that hides Clearance tiers with no held set).
  const defaultOptionValues = takesValueList(attribute)
    ? listValuesForOverlay(attribute).filter(
        (value) => !(config.disabledValueIds ?? []).includes(value.id),
      )
    : [];
  // Required Channels/Posts still need a default even when who-can-set is
  // locked by inheritance — otherwise Classification hides it.
  const inheritFromChannel =
    isPosts &&
    (isLockedToChannelDefault(config) ||
      isInheritFromChannelDefault(config.defaultValueId) ||
      resolveInheritMode(config) === 'inherit');
  const showDefaultValue =
    isPosts ||
    (defaultOptionValues.length > 0 &&
      (isBots ||
        whoCanSetIsEditable(attribute, config) ||
        config.required));
  const currentDefaultId = isPosts
    ? (() => {
        const selected = postDefaultSelectValue(config);
        if (selected === INHERIT_FROM_CHANNEL_VALUE_ID) {
          return selected;
        }
        return defaultOptionValues.some((v) => v.id === selected) ? selected : '';
      })()
    : defaultOptionValues.some((v) => v.id === config.defaultValueId)
      ? (config.defaultValueId ?? '')
      : '';
  // Keep Required → Default together on Channels/Posts/Bots.
  const groupRequiredWithDefault = isChannels || isPosts || isBots;

  const requiredHint = channelScope ? (
    isChannels ? (
      <RequiredStateHint
        required={requiredOn}
        enabledText="this attribute will be required on this channel."
        disabledText="it can be added to this channel optionally later."
      />
    ) : (
      <RequiredStateHint
        required={requiredOn}
        enabledText="this attribute will be required when a new post is created in this channel. Existing posts are not changed."
        disabledText="it can be added to a post in this channel optionally after it is created."
      />
    )
  ) : isChannels ? (
    <RequiredStateHint
      required={requiredOn}
      enabledText="users have to set a value when they create a channel. If a channel is created externally or through a plugin, it will be flagged and the channel administrator will be notified to add the missing value."
      disabledText="it can be added to a channel after the channel is created."
    />
  ) : isPosts ? (
    <RequiredStateHint
      required={requiredOn}
      enabledText="this attribute will be required on all new posts. Existing posts are not changed."
      disabledText="it can be added to a post optionally after it is created."
    />
  ) : isBots ? (
    <RequiredStateHint
      required={requiredOn}
      enabledText="this attribute will be required on all bots and at the time of bot account creation."
      disabledText="it can be added to a bot account optionally after it is created."
    />
  ) : (
    <RequiredStateHint
      required={requiredOn}
      enabledText="this attribute will be required before the resource can be created or saved."
      disabledText="it can be added to the resource optionally later."
    />
  );

  const attributeLabel = attribute.displayName?.trim() || attribute.name;
  const channelsBlockRequired =
    isChannels &&
    !channelScope &&
    requiredBlockedCount != null &&
    requiredBlockedCount > 0;
  const blockedChannels = channelsBlockRequired
    ? unmarkedChannels(attribute.id)
    : [];
  const blockedCount = requiredBlockedCount ?? 0;
  const sharedCount = unmarkedSharedChannels(blockedChannels).length;
  const archivedInBlock = blockedChannels.filter((channel) => channel.archived).length;
  const included: string[] = [];
  if (archivedInBlock > 0) included.push('archived channels');
  if (sharedCount > 0) {
    included.push(
      `${sharedCount.toLocaleString()} shared from a connected workspace`,
    );
  }
  const sharedClause =
    included.length > 0 ? `, including ${included.join(' and ')}` : '';
  const requiredFollowup = channelsBlockRequired ? (
      <div className={styles['field__notice']}>
        {channelsBlockRequired && (
          <SectionNotice
            type={adminsPrompted ? 'Success' : 'Warning'}
            title={
              adminsPrompted
                ? 'Channel admins notified'
                : 'Set channel attribute values'
            }
            description={
              adminsPrompted
                ? `Channel admins were notified. Required stays off until every channel has a ${attributeLabel} value.`
                : `${blockedCount.toLocaleString()} ${
                    blockedCount === 1 ? 'channel has' : 'channels have'
                  } no ${attributeLabel} value${sharedClause}. Set a value on every existing channel before turning Required on.`
            }
            primaryButtonLabel={
              adminsPrompted ? undefined : 'Notify channel admins'
            }
            onPrimaryAction={
              adminsPrompted ? undefined : () => setNotifyOpen(true)
            }
            secondaryButtonLabel="Review channels"
            onSecondaryAction={() => setChannelListOpen(true)}
          />
        )}
        {channelListOpen && (
          <UnmarkedChannelsModal
            attributeName={attributeLabel}
            channels={blockedChannels}
            onClose={() => setChannelListOpen(false)}
          />
        )}
        {notifyOpen && (
          <NotifyChannelAdminsModal
            attributeName={attributeLabel}
            channels={blockedChannels}
            onClose={() => setNotifyOpen(false)}
            onConfirm={() => {
              setNotifyOpen(false);
              setAdminsPrompted(true);
            }}
          />
        )}
      </div>
    ) : null;

  const showGrandfather =
    channelRule && requiredOn && !creatorsCanFill && !requiredRefusal;
  const applyChannelAdmin = () => {
    if (patchFail) {
      setPatchError(true);
      return;
    }
    setPatchError(false);
    setRequiredRefusal(false);
    setCraFixed(true);
    onChange({ whoCanSet: whoCanSet('Channel admin') });
  };
  const creatorNotice = channelRule && requiredRefusal ? (
    <div className={styles['field__notice']}>
      <SectionNotice type="Danger" title={UNFILLABLE_REQUIRED} />
    </div>
  ) : showGrandfather ? (
    <div className={styles['field__notice']}>
      <SectionNotice
        type="Warning"
        title={GRANDFATHER_WARNING}
        description={patchError ? SETTER_PATCH_FAILED : undefined}
        primaryButtonLabel={offerCreatorFix ? 'Change to Channel admin' : undefined}
        onPrimaryAction={offerCreatorFix ? applyChannelAdmin : undefined}
      />
    </div>
  ) : null;

  // Users stay without Required (actors). Bots match Channels — required at create.
  const requiredField = !isUsers ? (
    <Field
      layout={layout}
      label={isPosts ? 'Required for new posts' : 'Required'}
      hint={requiredHint}
      focusId={`${config.resource.toLowerCase()}-required`}
      footer={creatorNotice ?? requiredFollowup}
    >
      <Switch
        size="Small"
        checked={requiredOn}
        onChange={(e) => {
          const next = e.target.checked;
          // Unfillable check runs before the missing-channel scan.
          if (channelRule && next && !creatorsCanFill) {
            setRequiredRefusal(true);
            setRequiredBlockedCount(null);
            setAdminsPrompted(false);
            setChannelListOpen(false);
            setNotifyOpen(false);
            return;
          }
          setRequiredRefusal(false);
          if (channelRule && next) {
            const count = unmarkedInstanceCount(attribute.id, 'Channels');
            if (count > 0) {
              setRequiredBlockedCount(count);
              setAdminsPrompted(false);
              setChannelListOpen(false);
              setNotifyOpen(false);
              return;
            }
          }
          setRequiredBlockedCount(null);
          onChange({
            required: next,
            ...(next ? {} : { applyDefaultToExisting: false }),
          });
        }}
      >
        {requiredOn ? 'On' : 'Off'}
      </Switch>
    </Field>
  ) : null;

  const defaultValueHintText = inheritFromChannel
    ? 'New posts use this channel’s value unless the author sets one. Existing posts are not changed.'
    : channelScope && isChannels
      ? 'Used when this channel has no value set.'
      : isPosts
        ? 'Applies to newly created posts only. Existing posts are not changed.'
        : isChannels
          ? 'Applies to newly created channels only. Existing channels must be set manually.'
          : isBots
            ? 'Pre-fills new bot accounts. Choose No default to require the creator to set a value.'
            : defaultValueHint(config.resource);

  const showPostInheritOptions =
    isPosts && hasInheritanceParent(attribute, 'Posts');

  const defaultValueField = showDefaultValue ? (
    <Field
      layout={layout}
      label="Default value"
      hint={defaultValueHintText}
      focusId={`${config.resource.toLowerCase()}-default-value`}
    >
      <div className={styles['control-slot']}>
        <Select
          className={styles['default-value-select']}
          size="Medium"
          width="fit"
          value={currentDefaultId}
          aria-label="Default value"
          onChange={(e) =>
            onChange(
              isPosts
                ? postDefaultSelectPatch(e.target.value, config)
                : {
                    defaultValueId:
                      e.target.value === '' ? null : e.target.value,
                    ...(e.target.value === ''
                      ? { applyDefaultToExisting: false }
                      : {}),
                  },
            )
          }
        >
          <option value="">{isBots ? 'No default' : 'None'}</option>
          {showPostInheritOptions && (
            <option value={INHERIT_FROM_CHANNEL_VALUE_ID}>
              Inherit from channel
            </option>
          )}
          {defaultOptionValues.map((value) => (
            <option key={value.id} value={value.id}>
              {value.tier != null
                ? `${value.label} (Tier ${value.tier})`
                : value.label}
            </option>
          ))}
        </Select>
      </div>
    </Field>
  ) : null;

  const postDisplayMode = resolvePostDisplayMode(config);
  const postDisplayField = isPosts ? (
    <Field
      layout={layout}
      label="Display"
      hint="Always show surfaces this attribute on every post, even when it matches the channel. Show when overridden only appears when the post sets a different value."
      focusId="posts-display-mode"
    >
      <div
        className={styles['value-visibility']}
        role="radiogroup"
        aria-label="Post display"
      >
        <Radio
          className={styles['value-visibility__radio']}
          name={postDisplayGroup}
          value="always"
          size="Medium"
          checked={postDisplayMode === 'always'}
          onChange={() => onChange({ postDisplayMode: 'always' })}
        >
          Always show
        </Radio>
        <Radio
          className={styles['value-visibility__radio']}
          name={postDisplayGroup}
          value="when-overridden"
          size="Medium"
          checked={postDisplayMode === 'when-overridden'}
          onChange={() => onChange({ postDisplayMode: 'when-overridden' })}
        >
          Show when overridden
        </Radio>
      </div>
    </Field>
  ) : null;

  const commitBinding = (next: Partial<ResourceConfig>) => {
    if (refuseRequiredUnfillableSetter(attribute, shown, next, fillableOptions)) {
      setRequiredRefusal(true);
      return;
    }
    // Demo overlays own the Channels setter until the fix button clears them.
    if (channelRule && craMode != null && !craFixed && next.whoCanSet) {
      return;
    }
    if (next.whoCanSet || next.required === false) {
      setRequiredRefusal(false);
    }
    onChange(next);
  };
  const whoCanSetControl = isCreatorRuleSlot(whoCanSetSlot)
    ? cloneElement(whoCanSetSlot, {
        config: shown,
        ignoreAttributeLocks,
        forceLocked,
        onUnfillableRefuse: () => setRequiredRefusal(true),
        onChange: commitBinding,
      })
    : whoCanSetSlot;

  const whoCanSetField =
    suppressWhoCanSet ? null : whoCanSetControl != null ? (
      <Field
        layout={layout}
        label="Who can set the value"
        hint={resolvedWhoCanSetHint}
        focusId={`${config.resource.toLowerCase()}-who-can-set`}
      >
        <div className={styles['combobox-slot']}>{whoCanSetControl}</div>
      </Field>
    ) : (
      <WhoCanSetEditor
        attribute={attribute}
        config={shown}
        onChange={commitBinding}
      />
    );

  return (
    <div
      className={[
        styles['panel'],
        layout === 'simplified' ? styles['panel--simplified'] : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {!groupRequiredWithDefault && requiredField}

      {groupRequiredWithDefault && (
        <>
          {requiredField}
          {defaultValueField}
          {postDisplayField}
        </>
      )}

      {isSubjectResource && (
        <Field
          layout={layout}
          label="Profile display"
          focusId={isBots ? 'bots-profile-display' : 'users-profile-display'}
        >
          <Segmented<UserProfileDisplay>
            value={config.userProfileDisplay ?? 'hide-empty'}
            ariaLabel="Profile display"
            options={profileDisplayOptions}
            onChange={(next) => onChange({ userProfileDisplay: next })}
          />
        </Field>
      )}

      {isUsers && (
        <Field
          layout={layout}
          label="Value visibility"
          focusId="users-value-visibility"
          hint={
            <>
              When restricted, users only see their own assigned value. Other
              values are hidden in profiles, pickers, and everywhere this
              attribute appears.
              {readIntoSourceControlled && (
                <p className={styles['note']}>
                  Value visibility is configured by {sourceControlledLabel} and
                  shown here for reference, not editable in Mattermost.
                </p>
              )}
            </>
          }
        >
          <ValueVisibilityRadios
            value={
              attribute.readIntoFiltering ? 'hide-not-read-in' : 'show-all'
            }
            sourceControlled={readIntoSourceControlled}
            onChange={(next) =>
              onReadIntoFilteringChange(next === 'hide-not-read-in')
            }
          />
        </Field>
      )}

      {showReadIntoReflection && (
        <Field layout={layout} label="Value visibility">
          <span className={styles['reflection']}>
            Users only see values they hold themselves.
          </span>
        </Field>
      )}

      {showInheritFromTeam && !suppressInheritance && !inheritanceSlot && (
        <InheritFromParentField
          parentLabel="team"
          parentKind="team"
          mode={resolveInheritMode(config)}
          layout={layout}
          onChange={(next) =>
            onChange({ inheritMode: next, inheritToChild: undefined })
          }
        />
      )}

      {isChannels && (
        <Field
          layout={layout}
          label={channelAlignment ? 'Default display location' : 'Display location'}
          focusId="channels-display-location"
          hint={
            channelAlignment ? (
              <>
                Multiple locations can be selected. Uncheck all to hide.
                {channelDisplayIncludes(config.showWhere, 'Banner') && (
                  <p className={styles['note']}>
                    Banner attributes are concatenated into one strip at the top
                    of the channel. Channel admins can replace the generated
                    text.
                  </p>
                )}
              </>
            ) : layout === 'simplified' ? (
              'Multiple locations can be selected. Uncheck all to hide.'
            ) : (
              <>
                Multiple locations can be selected. Uncheck all to hide.
                {!isChannelDisplayHidden(config.showWhere) &&
                  channelDisplayIncludes(config.showWhere, 'Banner') && (
                    <p className={styles['note']}>
                      Shown as a banner at the top of the channel.
                    </p>
                  )}
              </>
            )
          }
        >
          <ChannelDisplaySelect
            attribute={attribute}
            value={config.showWhere}
            onChange={(next) => onChange({ showWhere: next })}
            channelAlignment={channelAlignment}
          />
        </Field>
      )}

      {inheritanceSlot && !isSubjectResource && !isPosts && (
        <Field
          layout={layout}
          label={`Inherit from ${
            inheritanceParentLabel(config.resource) ?? 'parent'
          }`}
          focusId={`${config.resource.toLowerCase()}-inheritance`}
        >
          <div className={styles['control-slot']}>{inheritanceSlot}</div>
        </Field>
      )}

      {whoCanSetField}

      {rulesSlot && !isSubjectResource && rulesSlot}

      {valueEditabilitySlot && !isSubjectResource && (
        <Field
          layout={layout}
          label="Changing the value"
          focusId={`${config.resource.toLowerCase()}-value-editability`}
        >
          <div className={styles['control-slot']}>{valueEditabilitySlot}</div>
        </Field>
      )}

      {!groupRequiredWithDefault && defaultValueField}
    </div>
  );
}
