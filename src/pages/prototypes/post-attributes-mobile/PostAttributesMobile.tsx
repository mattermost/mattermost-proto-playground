import {useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps} from 'react';
import AccountOutlineIcon from '@mattermost/compass-icons/components/account-outline';
import AlertCircleOutlineIcon from '@mattermost/compass-icons/components/alert-circle-outline';
import FireIcon from '@mattermost/compass-icons/components/fire';
import CalendarOutlineIcon from '@mattermost/compass-icons/components/calendar-outline';
import CameraOutlineIcon from '@mattermost/compass-icons/components/camera-outline';
import FormatListBulletedIcon from '@mattermost/compass-icons/components/format-list-bulleted';
import FormatListNumberedIcon from '@mattermost/compass-icons/components/format-list-numbered';
import ImageOutlineIcon from '@mattermost/compass-icons/components/image-outline';
import MenuDownIcon from '@mattermost/compass-icons/components/menu-down';
import PaperclipIcon from '@mattermost/compass-icons/components/paperclip';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import PoundIcon from '@mattermost/compass-icons/components/pound';
import TextLongIcon from '@mattermost/compass-icons/components/text-long';
import VideoOutlineIcon from '@mattermost/compass-icons/components/video-outline';
import {
  Button,
  Chip,
  Icon,
  MessageSeparator,
  MobileBottomSheet,
  MobileMenuItem,
  MobileMessage,
  MobileMessageInput,
  MobileNavigationBar,
  Scrollbar,
  SearchInput,
  Switch,
  Tag,
  TextInput,
  UserAvatar,
  mobileMessageStyles,
} from '@mattermost/compass-ui';
import DeviceFrame from '@/components/layout/DeviceFrame';
import SceneSwitcher from '@/components/navigation/SceneSwitcher/SceneSwitcher';
import {usePrototypeChrome} from '@/contexts/PrototypeChromeContext';
import layout from '@/guidelines/layouts/mobile-channel/mobile-channel.specimen.module.scss';
import {
  composerAssigneeById,
  COMPOSER_ASSIGNEES,
  type ComposerAssignee,
} from '@/pages/AttributeHubTeamSettings/composerAssignees';
import ClassificationPill from '@/pages/attribute-system/ClassificationPill';
import MobileKeyboard from '@/pages/prototypes/mobile-home-channel/components/MobileKeyboard';
import {isClassificationAtOrBelow} from '@/pages/AttributeHubTeamSettings/postViewData';
import {
  ATTRIBUTES,
  CHANNEL_CEILING,
  LAYOUTS,
  SCENES,
  attributeById,
  blockedMessage,
  chipLabel,
  classificationOptions,
  isEmptyValue,
  isRequired,
  isSheet,
  missingRequired,
  peopleFor,
  readHits,
  readLayout,
  readScene,
  snapshot,
  syncHitsParam,
  syncLayoutParam,
  syncSceneParam,
  type AttributeDef,
  type AttributeKind,
  type AttributeValue,
  type ComposerLayout,
  type ComposerState,
  type MessagePriority,
  type Panel,
  type PostedAttribute,
  type SceneId,
  type SentPost,
} from './attributeModel';
import styles from './PostAttributesMobile.module.scss';

const bodyTextClass = mobileMessageStyles['mobile-message__body-text'];

/** Compose trigger for post attributes. `@` is people, `~` is channels, `/` is commands. */
const ATTRIBUTE_TRIGGER = '#';

function attributeQuery(draft: string): string | null {
  const match = new RegExp(`(?:^|\\s)\\${ATTRIBUTE_TRIGGER}([^\\s${ATTRIBUTE_TRIGGER}]*)$`).exec(draft);
  return match ? match[1] : null;
}

function withoutAttributeToken(state: ComposerState): ComposerState {
  const pattern = new RegExp(`(^|\\s)\\${ATTRIBUTE_TRIGGER}[^\\s${ATTRIBUTE_TRIGGER}]*$`);
  return {...state, draft: state.draft.replace(pattern, '$1')};
}

function SheetRow(props: ComponentProps<typeof MobileMenuItem>) {
  return <MobileMenuItem {...props} className={styles.menuItem} />;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

function attributeIcon(kind: AttributeKind) {
  switch (kind) {
    case 'classification':
      return <Icon glyph={<FormatListNumberedIcon />} size='20' />;
    case 'select':
      return <Icon glyph={<MenuDownIcon />} size='20' />;
    case 'multi':
      return <Icon glyph={<FormatListBulletedIcon />} size='20' />;
    case 'text':
      return <Icon glyph={<TextLongIcon />} size='20' />;
    case 'date':
      return <Icon glyph={<CalendarOutlineIcon />} size='20' />;
    case 'user':
      return <Icon glyph={<AccountOutlineIcon />} size='20' />;
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}

function panelFor(attribute: AttributeDef, current: AttributeValue | undefined): Panel {
  switch (attribute.kind) {
    case 'classification':
    case 'select':
      return {kind: 'single', attributeId: attribute.id};
    case 'multi':
      return {
        kind: 'multi',
        attributeId: attribute.id,
        draftIds: current?.kind === 'multi' ? [...current.valueIds] : [],
      };
    case 'text':
      return {
        kind: 'text',
        attributeId: attribute.id,
        draft: current?.kind === 'text' ? current.text : '',
      };
    case 'date':
      return {kind: 'date', attributeId: attribute.id};
    case 'user':
      return {kind: 'user', attributeId: attribute.id, query: ''};
    default: {
      const exhaustive: never = attribute.kind;
      return exhaustive;
    }
  }
}

function openEditor(state: ComposerState, attributeId: string): ComposerState {
  const attribute = attributeById(attributeId);
  const wantsKeyboard = attribute.kind === 'text' || attribute.kind === 'user';
  return {
    ...state,
    panel: panelFor(attribute, state.values[attributeId]),
    keyboardOpen: wantsKeyboard,
    composerFocused: false,
  };
}

function withAttached(attached: string[], id: string, required: boolean): string[] {
  if (required || attached.includes(id)) return attached;
  return [...attached, id];
}

function finishEdit(
  state: ComposerState,
  values: Record<string, AttributeValue>,
  attached: string[],
): ComposerState {
  const next: ComposerState = {
    ...state,
    values,
    attached,
    panel: {kind: 'none'},
    keyboardOpen: true,
    composerFocused: true,
  };
  if (missingRequired(next).length === 0) next.sendBlocked = false;
  return next;
}

function cancelPanel(state: ComposerState): ComposerState {
  return {
    ...state,
    panel: {kind: 'none'},
    keyboardOpen: true,
    composerFocused: true,
  };
}

function postedFrom(state: ComposerState): PostedAttribute[] {
  const rows: PostedAttribute[] = [];
  const ids = [
    ...state.requiredIds,
    ...state.attached.filter((id) => !state.requiredIds.includes(id)),
  ];
  for (const id of ids) {
    const attribute = attributeById(id);
    const value = state.values[id];
    if (isEmptyValue(value)) continue;
    rows.push({
      id,
      label: chipLabel(attribute, value),
      pillValueId:
        attribute.kind === 'classification' && value?.kind === 'single'
          ? value.valueId
          : undefined,
      peopleIds: value?.kind === 'user' ? value.userIds : undefined,
    });
  }
  return rows;
}

function sendPost(state: ComposerState): ComposerState {
  const body = state.draft.trim();
  if (!body) return state;
  const missingId = state.requiredIds.find((id) => isEmptyValue(state.values[id]));
  if (missingId) {
    return {...openEditor(state, missingId), sendBlocked: true};
  }
  const post: SentPost = {
    id: `sent-${Date.now()}`,
    body,
    attributes: postedFrom(state),
    priority: state.priority,
    burnOnRead: state.burnOnRead,
  };
  const cleared = snapshot(state.requiredIds.length === 0 ? 'optional' : 'composer');
  return {
    ...cleared,
    keyboardOpen: false,
    composerFocused: false,
    posts: [...state.posts, post],
  };
}

function commitSingle(state: ComposerState, valueId: string): ComposerState {
  if (state.panel.kind !== 'single') return state;
  const attribute = attributeById(state.panel.attributeId);
  if (
    attribute.kind === 'classification' &&
    !isClassificationAtOrBelow(valueId, CHANNEL_CEILING)
  ) {
    return state;
  }
  return finishEdit(
    state,
    {...state.values, [attribute.id]: {kind: 'single', valueId}},
    withAttached(state.attached, attribute.id, isRequired(state, attribute.id)),
  );
}

function applyMulti(state: ComposerState): ComposerState {
  if (state.panel.kind !== 'multi') return state;
  const attribute = attributeById(state.panel.attributeId);
  if (state.panel.draftIds.length === 0 && !isRequired(state, attribute.id)) {
    const values = {...state.values};
    delete values[attribute.id];
    return finishEdit(
      state,
      values,
      state.attached.filter((id) => id !== attribute.id),
    );
  }
  return finishEdit(
    state,
    {...state.values, [attribute.id]: {kind: 'multi', valueIds: state.panel.draftIds}},
    withAttached(state.attached, attribute.id, isRequired(state, attribute.id)),
  );
}

function applyText(state: ComposerState): ComposerState {
  if (state.panel.kind !== 'text') return state;
  const attribute = attributeById(state.panel.attributeId);
  const text = state.panel.draft.trim();
  if (!text) {
    if (isRequired(state, attribute.id)) return state;
    const values = {...state.values};
    delete values[attribute.id];
    return finishEdit(
      state,
      values,
      state.attached.filter((id) => id !== attribute.id),
    );
  }
  return finishEdit(
    state,
    {...state.values, [attribute.id]: {kind: 'text', text}},
    withAttached(state.attached, attribute.id, isRequired(state, attribute.id)),
  );
}

function commitDate(state: ComposerState, iso: string): ComposerState {
  if (state.panel.kind !== 'date') return state;
  const id = state.panel.attributeId;
  return finishEdit(
    state,
    {...state.values, [id]: {kind: 'date', iso}},
    withAttached(state.attached, id, isRequired(state, id)),
  );
}

/**
 * People are multi-select. Each tap adds or takes off one person right away and
 * the list stays open, so the chip updates while the author picks.
 */
function toggleUser(state: ComposerState, userId: string): ComposerState {
  if (state.panel.kind !== 'user') return state;
  const id = state.panel.attributeId;
  const current = state.values[id];
  const userIds = current?.kind === 'user' ? current.userIds : [];
  const nextIds = userIds.includes(userId)
    ? userIds.filter((item) => item !== userId)
    : [...userIds, userId];
  const required = isRequired(state, id);
  if (nextIds.length === 0 && !required) {
    const values = {...state.values};
    delete values[id];
    return {...state, values, attached: state.attached.filter((item) => item !== id)};
  }
  return {
    ...state,
    values: {...state.values, [id]: {kind: 'user', userIds: nextIds}},
    attached: withAttached(state.attached, id, required),
  };
}

function finishPeople(state: ComposerState): ComposerState {
  if (state.panel.kind !== 'user') return state;
  return finishEdit(state, state.values, state.attached);
}

function removeOptional(state: ComposerState, id: string): ComposerState {
  if (isRequired(state, id)) return state;
  const values = {...state.values};
  delete values[id];
  return {
    ...state,
    values,
    attached: state.attached.filter((item) => item !== id),
    panel: {kind: 'none'},
    keyboardOpen: true,
    composerFocused: true,
  };
}

function canRemove(state: ComposerState, id: string): boolean {
  return !isRequired(state, id) && !isEmptyValue(state.values[id]);
}

/**
 * Chip sheet opens the full attribute list; the alternates open the add-only
 * list. Keeps an open list in step with the layout switcher.
 */
function listForLayout(state: ComposerState, layout: ComposerLayout): ComposerState {
  if (layout === 'sheet' && state.panel.kind === 'add') {
    return {...state, panel: {kind: 'summary'}};
  }
  if (layout !== 'sheet' && state.panel.kind === 'summary') {
    return {...state, panel: {kind: 'add', query: ''}};
  }
  return state;
}

function panelAttributeId(panel: Panel): string | null {
  switch (panel.kind) {
    case 'single':
    case 'multi':
    case 'text':
    case 'date':
    case 'user':
      return panel.attributeId;
    case 'none':
    case 'files':
    case 'add':
    case 'priority':
    case 'summary':
      return null;
    default: {
      const exhaustive: never = panel;
      return exhaustive;
    }
  }
}

function composerChipIds(state: ComposerState): string[] {
  const ids = [
    ...state.requiredIds,
    ...state.attached.filter((id) => !state.requiredIds.includes(id)),
  ];
  const editing = panelAttributeId(state.panel);
  if (editing && !ids.includes(editing)) ids.push(editing);
  return ids;
}

function sheetTitle(panel: Panel): string | undefined {
  switch (panel.kind) {
    case 'files':
      return undefined;
    case 'add':
      return 'Add attribute';
    case 'single':
    case 'multi':
    case 'text':
    case 'date':
      return attributeById(panel.attributeId).name;
    case 'priority':
      return 'Message priority';
    case 'summary':
      return 'Attributes';
    case 'none':
    case 'user':
      return '';
    default: {
      const exhaustive: never = panel;
      return exhaustive;
    }
  }
}

function sheetSubtitle(state: ComposerState, panel: Panel): string | undefined {
  const attributeId = panelAttributeId(panel);
  if (!attributeId || panel.kind === 'user') return undefined;
  const attribute = attributeById(attributeId);
  if (!isRequired(state, attribute.id) || !isEmptyValue(state.values[attribute.id])) {
    return undefined;
  }
  if (state.sendBlocked) return blockedMessage(missingRequired(state));
  return 'Required';
}

function chipName(
  attribute: AttributeDef,
  value: AttributeValue | undefined,
  label: string,
  required: boolean,
): string {
  if (isEmptyValue(value)) {
    return required
      ? `${attribute.name}, required, no value selected`
      : `${attribute.name}, no value selected`;
  }
  if (required) return `${attribute.name}: ${label}, required`;
  return `${attribute.name}: ${label}`;
}

function PriorityTag({priority}: {priority: MessagePriority}) {
  if (priority === 'standard') return null;
  const urgent = priority === 'urgent';
  return (
    <Tag
      label={urgent ? 'Urgent' : 'Important'}
      type={urgent ? 'Danger' : 'Info'}
      size='X-Small'
      casing='All Caps'
      leadingIcon={<Icon glyph={<AlertCircleOutlineIcon />} size='10' />}
    />
  );
}

function BurnTag() {
  return (
    <Tag
      label='Burn on read'
      type='Warning'
      size='X-Small'
      casing='All Caps'
      leadingIcon={<Icon glyph={<FireIcon />} size='10' />}
    />
  );
}

/**
 * Multi-select people chip body: up to two stacked avatars, then the first
 * person's name and a count of the rest.
 */
function PeopleValue({people, label}: {people: ComposerAssignee[]; label: string}) {
  return (
    <span className={styles.peopleValue}>
      <span className={styles.avatarStack} aria-hidden='true'>
        {people.slice(0, 2).map((person) => (
          <span key={person.id} className={styles.avatarStackItem}>
            <UserAvatar src={person.avatar} alt='' size='12' />
          </span>
        ))}
      </span>
      <span>{label}</span>
    </span>
  );
}

function PostedRow({attributes}: {attributes: PostedAttribute[]}) {
  if (attributes.length === 0) return null;
  return (
    <div className={styles.posted} role='group' aria-label='Post attributes'>
      {attributes.map((attribute) => {
        if (attribute.pillValueId) {
          return (
            <ClassificationPill
              key={attribute.id}
              valueId={attribute.pillValueId}
              label={attribute.label}
            />
          );
        }
        const people = (attribute.peopleIds ?? []).flatMap((id) => {
          const person = composerAssigneeById(id);
          return person ? [person] : [];
        });
        const names = people.map((person) => person.name).join(', ');
        return (
          <Chip
            key={attribute.id}
            size='Small'
            aria-label={people.length > 1 ? `${attributeById(attribute.id).name}: ${names}` : undefined}
            leadingAvatar={people.length === 1 ? {src: people[0].avatar, alt: ''} : undefined}
          >
            {people.length > 1 ? (
              <PeopleValue people={people} label={attribute.label} />
            ) : (
              attribute.label
            )}
          </Chip>
        );
      })}
    </div>
  );
}

function PostFlags({
  priority,
  burnOnRead,
}: {
  priority: MessagePriority;
  burnOnRead: boolean;
}) {
  if (priority === 'standard' && !burnOnRead) return null;
  return (
    <>
      <PriorityTag priority={priority} />
      {burnOnRead && <BurnTag />}
    </>
  );
}

function Calendar({onPick}: {onPick: (iso: string) => void}) {
  const year = 2026;
  const month = 10;
  const leading = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const cells: Array<number | null> = [
    ...Array.from({length: leading}, () => null),
    ...Array.from({length: count}, (_, index) => index + 1),
  ];

  return (
    <div className={styles.calendar}>
      <p className={styles.calendarTitle}>November 2026</p>
      <div className={styles.calendarGrid} role='grid' aria-label='Suspense'>
        {WEEKDAYS.map((day, index) => (
          <span key={`${day}-${index}`} className={styles.calendarWeekday} aria-hidden>
            {day}
          </span>
        ))}
        {cells.map((day, index) =>
          day == null ? (
            <span key={`empty-${index}`} />
          ) : (
            <button
              key={day}
              type='button'
              className={styles.calendarDay}
              onClick={() =>
                onPick(
                  `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
                )
              }
            >
              {day}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

export default function PostAttributesMobile() {
  const {setCenterSlot} = usePrototypeChrome();
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const composerSheetRef = useRef<HTMLDivElement | null>(null);
  const chipRowRef = useRef<HTMLDivElement | null>(null);
  const [scene, setScene] = useState<SceneId>(readScene);
  const [composerLayout, setComposerLayout] = useState<ComposerLayout>(readLayout);
  const [state, setState] = useState<ComposerState>(() =>
    listForLayout(snapshot(readScene()), readLayout()),
  );
  const [expanded, setExpanded] = useState(false);
  const [showHits, setShowHits] = useState(readHits);

  const handleScene = useCallback((id: string) => {
    const next = SCENES.some((item) => item.id === id) ? (id as SceneId) : 'composer';
    setScene(next);
    setState(listForLayout(snapshot(next), readLayout()));
    setExpanded(false);
    syncSceneParam(next);
  }, []);

  const handleLayout = useCallback((id: string) => {
    const next = LAYOUTS.some((item) => item.id === id) ? (id as ComposerLayout) : 'sheet';
    setComposerLayout(next);
    syncLayoutParam(next);
    setState((current) => listForLayout(current, next));
  }, []);

  const handleHits = useCallback((show: boolean) => {
    setShowHits(show);
    syncHitsParam(show);
  }, []);

  useLayoutEffect(() => {
    setCenterSlot(
      <div className={styles.switchers}>
        <SceneSwitcher
          scenes={[...SCENES]}
          activeId={scene}
          onChange={handleScene}
          ariaLabel='Post attribute scenes'
        />
        <SceneSwitcher
          scenes={[...LAYOUTS]}
          activeId={composerLayout}
          onChange={handleLayout}
          ariaLabel='Composer layout'
        />
        <Switch
          size='Small'
          className={styles.hitsToggle}
          checked={showHits}
          onChange={(event) => handleHits(event.target.checked)}
        >
          Show hit areas
        </Switch>
      </div>
    );
    return () => setCenterSlot(null);
  }, [composerLayout, handleHits, handleLayout, handleScene, scene, setCenterSlot, showHits]);

  useEffect(() => {
    if (state.composerFocused) {
      inputRef.current?.focus();
    } else {
      inputRef.current?.blur();
    }
  }, [state.composerFocused]);

  useLayoutEffect(() => {
    const sheet = composerSheetRef.current;
    const messages = bodyRef.current?.querySelector<HTMLElement>(
      '[class*="mobile-channel-layout__messages"]',
    );
    if (!sheet || !messages) return;

    const apply = () => {
      messages.style.paddingBottom = `${Math.ceil(sheet.getBoundingClientRect().height)}px`;
      const wrap = bodyRef.current?.querySelector<HTMLElement>('.simplebar-content-wrapper');
      if (wrap) wrap.scrollTop = wrap.scrollHeight;
    };

    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(sheet);
    observer.observe(messages);
    return () => {
      observer.disconnect();
      messages.style.paddingBottom = '';
    };
  }, []);

  // When the chip row wraps, hit areas facing another line stop halfway into the
  // row gap so stacked lines never overlap. Single-line rows keep the full 44px.
  useLayoutEffect(() => {
    const row = chipRowRef.current;
    if (!row) return;
    const mark = () => {
      const targets = Array.from(row.children).filter(
        (child): child is HTMLElement => child instanceof HTMLButtonElement,
      );
      const tops = targets.map((target) => target.offsetTop);
      targets.forEach((target, index) => {
        const top = tops[index];
        target.toggleAttribute('data-line-above', tops.some((other) => other < top));
        target.toggleAttribute('data-line-below', tops.some((other) => other > top));
      });
    };
    mark();
    const observer = new ResizeObserver(mark);
    observer.observe(row);
    return () => observer.disconnect();
  });

  useEffect(() => {
    const wrap = bodyRef.current?.querySelector('.simplebar-content-wrapper');
    if (wrap instanceof HTMLElement) {
      wrap.scrollTop = wrap.scrollHeight;
    }
  }, [scene, state.keyboardOpen, state.posts.length]);

  const missing = missingRequired(state);
  const showAlert = state.sendBlocked && state.panel.kind === 'none' && missing.length > 0;
  const activeAttributeId = panelAttributeId(state.panel);

  /**
   * + Add and the + menu Attributes row open the attribute list. In Chip sheet
   * that is the full list (on the post, then the rest); the alternates keep the
   * add-only list.
   */
  const openList = (current: ComposerState): ComposerState => ({
    ...current,
    panel: composerLayout === 'sheet' ? {kind: 'summary'} : {kind: 'add', query: ''},
    keyboardOpen: false,
    composerFocused: false,
  });

  const renderChip = (attribute: AttributeDef) => {
    const value = state.values[attribute.id];
    const empty = isEmptyValue(value);
    const label = chipLabel(attribute, value);
    const required = isRequired(state, attribute.id);
    const invalid = state.sendBlocked && required && empty;
    const open = activeAttributeId === attribute.id;
    const people = peopleFor(value);

    const visual =
      attribute.kind === 'classification' && value?.kind === 'single' && value.valueId ? (
        <ClassificationPill valueId={value.valueId} label={label} size='X-Small' />
      ) : (
        <Chip
          as='div'
          size='Small'
          error={invalid}
          className={[
            styles.chip,
            empty && styles.dashed,
            empty && invalid && styles.dashedError,
          ]
            .filter(Boolean)
            .join(' ')}
          leadingAvatar={people.length === 1 ? {src: people[0].avatar, alt: ''} : undefined}
        >
          {people.length > 1 ? (
            <PeopleValue people={people} label={label} />
          ) : (
            <span className={attribute.kind === 'text' ? styles.clip : undefined}>
              {empty ? attribute.name : label}
            </span>
          )}
        </Chip>
      );

    // Tapping a chip opens that attribute's own value editor.
    return (
      <button
        key={attribute.id}
        type='button'
        className={styles.hit}
        aria-haspopup={attribute.kind === 'user' ? 'listbox' : 'dialog'}
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        aria-label={chipName(
          attribute,
          value,
          people.length > 1 ? people.map((person) => person.name).join(', ') : label,
          required,
        )}
        onClick={() => setState((current) => openEditor(current, attribute.id))}
      >
        {visual}
      </button>
    );
  };

  const chipIds = composerChipIds(state);
  const taken = new Set([...state.requiredIds, ...state.attached]);
  const canAddMore = ATTRIBUTES.some((attribute) => !taken.has(attribute.id));
  const showFlags = state.priority !== 'standard' || state.burnOnRead;
  const openPriority = (current: ComposerState): ComposerState => ({
    ...current,
    panel: {kind: 'priority'},
    keyboardOpen: false,
    composerFocused: false,
  });
  const header =
    chipIds.length === 0 && !showFlags && !showAlert ? undefined : (
      <div className={styles.headerBlock}>
        {(chipIds.length > 0 || showFlags) && (
          <div
            ref={chipRowRef}
            className={styles.row}
            role='group'
            aria-label='Post attributes'
          >
            {state.priority !== 'standard' && (
              <button
                type='button'
                className={styles.hit}
                aria-label={
                  state.priority === 'urgent'
                    ? 'Urgent message priority'
                    : 'Important message priority'
                }
                aria-haspopup='dialog'
                aria-expanded={state.panel.kind === 'priority'}
                onClick={() => setState(openPriority)}
              >
                <PriorityTag priority={state.priority} />
              </button>
            )}
            {state.burnOnRead && (
              <button
                type='button'
                className={styles.hit}
                aria-label='Burn on read, on'
                aria-pressed='true'
                onClick={() =>
                  setState((current) => ({...current, burnOnRead: false}))
                }
              >
                <BurnTag />
              </button>
            )}
            {showFlags && chipIds.length > 0 && (
              <span className={styles.divider} aria-hidden='true' />
            )}
            {chipIds.map((id) => renderChip(attributeById(id)))}
            {chipIds.length > 0 && canAddMore && (
              <button
                type='button'
                className={styles.hit}
                aria-label='Add attribute'
                aria-haspopup='dialog'
                aria-expanded={state.panel.kind === 'add' || state.panel.kind === 'summary'}
                onClick={() => setState(openList)}
              >
                <Chip as='div' size='Small' className={styles.chip} leadingIcon={<PlusIcon />}>
                  Add
                </Chip>
              </button>
            )}
          </div>
        )}
        {showAlert && (
          <p className={styles.alert} role='alert'>
            {blockedMessage(missing)}
          </p>
        )}
      </div>
    );

  const subtitle = sheetSubtitle(state, state.panel);
  const subtitleNode =
    state.sendBlocked && subtitle?.startsWith('Select a value') ? (
      <span role='alert'>{subtitle}</span>
    ) : (
      subtitle
    );

  return (
    <div
      className={[layout['mobile-channel-layout'], styles.screen, showHits && styles.showHits]
        .filter(Boolean)
        .join(' ')}
    >
      <DeviceFrame insetContent={false} statusBarStyle='light'>
        <div
          className={[
            layout['mobile-channel-layout__shell'],
            state.keyboardOpen && layout['mobile-channel-layout__shell--keyboard-open'],
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <div className={layout['mobile-channel-layout__content']}>
            <MobileNavigationBar
              variant='Channel'
              name='field-coordination'
              memberCount={28}
            />

            <div
              ref={bodyRef}
              className={layout['mobile-channel-layout__body']}
              onClick={() => {
                if (state.panel.kind === 'user') setState(finishPeople);
              }}
            >
              <Scrollbar>
                <div
                  className={layout['mobile-channel-layout__messages']}
                >
                  <MessageSeparator type='Date' label='Today' />
                  <MobileMessage
                    avatarSrc={composerAssigneeById('sofia-bauer')?.avatar}
                    avatarAlt='Sofia Bauer'
                    username='Sofia Bauer'
                    timestamp='9:12 AM'
                  >
                    <p className={bodyTextClass}>
                      Weekly sync notes are pinned — use this channel for ALPHA
                      coordination through sustainment.
                    </p>
                  </MobileMessage>
                  <MobileMessage
                    avatarSrc={composerAssigneeById('marco-rinaldi')?.avatar}
                    avatarAlt='Marco Rinaldi'
                    username='Marco Rinaldi'
                    timestamp='9:41 AM'
                  >
                    <p className={bodyTextClass}>
                      Channel tempo is Elevated until Thursday. Posts inherit
                      unless the author overrides at compose.
                    </p>
                  </MobileMessage>
                  <MobileMessage
                    avatarSrc={composerAssigneeById('leonard-riley')?.avatar}
                    avatarAlt='Leonard Riley'
                    username='Leonard Riley'
                    timestamp='10:18 AM'
                  >
                    <PostedRow
                      attributes={[
                        {
                          id: 'classification',
                          label: 'UNCLASSIFIED',
                          pillValueId: 'u',
                        },
                        {id: 'caveat', label: 'NOFORN'},
                      ]}
                    />
                    <p className={bodyTextClass}>
                      Ops brief for the week: sustainment window opens Thursday.
                      Confirm tempo and classification on outbound posts before
                      the sync with Program ALPHA leadership.
                    </p>
                  </MobileMessage>
                  {state.posts.map((post) => (
                    <MobileMessage
                      key={post.id}
                      avatarSrc={composerAssigneeById('leonard-riley')?.avatar}
                      avatarAlt='Leonard Riley'
                      username='Leonard Riley'
                      timestamp='10:24 AM'
                      headerTrailing={
                        <PostFlags priority={post.priority} burnOnRead={post.burnOnRead} />
                      }
                    >
                      <PostedRow attributes={post.attributes} />
                      <p className={bodyTextClass}>{post.body}</p>
                    </MobileMessage>
                  ))}
                </div>
              </Scrollbar>
            </div>

            <div
              className={[
                layout['mobile-channel-layout__composer'],
                expanded && layout['mobile-channel-layout__composer--expanded'],
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <div className={layout['mobile-channel-layout__composer-spacer']} />
              <div
                ref={composerSheetRef}
                className={layout['mobile-channel-layout__composer-sheet']}
              >
                <div
                  className={[styles.stack, expanded && styles.stackExpanded]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {attributeQuery(state.draft) != null && state.panel.kind === 'none' && (
                    <AttributeSuggest
                      query={attributeQuery(state.draft) ?? ''}
                      onPick={(id) =>
                        setState((current) => openEditor(withoutAttributeToken(current), id))
                      }
                    />
                  )}
                  {state.panel.kind === 'user' && (
                    <PeopleList
                      query={state.panel.query}
                      onQuery={(query) =>
                        setState((current) =>
                          current.panel.kind === 'user'
                            ? {...current, panel: {...current.panel, query}}
                            : current,
                        )
                      }
                      selectedIds={peopleFor(state.values[state.panel.attributeId]).map(
                        (person) => person.id,
                      )}
                      onToggle={(userId) => setState((current) => toggleUser(current, userId))}
                      onDone={() => setState(finishPeople)}
                      canRemove={canRemove(state, state.panel.attributeId)}
                      onRemove={() =>
                        setState((current) =>
                          current.panel.kind === 'user'
                            ? removeOptional(current, current.panel.attributeId)
                            : current,
                        )
                      }
                    />
                  )}
                  {composerLayout === 'above' && header != null && (
                    <div className={styles.above}>{header}</div>
                  )}
                  <MobileMessageInput
                    variant='Root'
                    placeholder='Write to field-coordination'
                    value={state.draft}
                    onChange={(draft: string) => setState((current) => ({...current, draft}))}
                    expanded={expanded}
                    onExpandedChange={setExpanded}
                    focused={state.composerFocused}
                    header={composerLayout === 'above' ? undefined : header}
                    inputRef={inputRef}
                    onFocus={() =>
                      setState((current) => {
                        if (isSheet(current.panel)) return current;
                        return {
                          ...current,
                          panel: {kind: 'none'},
                          composerFocused: true,
                          keyboardOpen: true,
                        };
                      })
                    }
                    onBlur={() =>
                      setState((current) => {
                        if (
                          current.panel.kind === 'text' ||
                          current.panel.kind === 'user'
                        ) {
                          return current;
                        }
                        if (current.panel.kind !== 'none') {
                          return {...current, composerFocused: false};
                        }
                        return {...current, composerFocused: false, keyboardOpen: false};
                      })
                    }
                    onPlusClick={() =>
                      setState((current) => ({
                        ...current,
                        panel: {kind: 'files'},
                        keyboardOpen: false,
                        composerFocused: false,
                      }))
                    }
                    onPriorityClick={() => setState(openPriority)}
                    priorityToggled={state.priority !== 'standard'}
                    onBurnClick={() =>
                      setState((current) => ({
                        ...current,
                        burnOnRead: !current.burnOnRead,
                      }))
                    }
                    burnToggled={state.burnOnRead}
                    onSend={() => setState(sendPost)}
                  />
                </div>
              </div>
            </div>

            <MobileBottomSheet
              className={
                state.panel.kind === 'add'
                  ? styles.addSheet
                  : state.panel.kind === 'files'
                    ? styles.actionSheet
                    : state.panel.kind === 'text'
                      ? styles.valueField
                      : undefined
              }
              open={isSheet(state.panel)}
              onClose={() => setState(cancelPanel)}
              title={sheetTitle(state.panel)}
              label={state.panel.kind === 'files' ? 'Add to message' : undefined}
              subtitle={subtitleNode}
              footer={sheetFooter(
                state,
                () =>
                  setState((current) =>
                    current.panel.kind === 'multi' ? applyMulti(current) : applyText(current),
                  ),
                () =>
                  setState((current) => {
                    const id = panelAttributeId(current.panel);
                    return id ? removeOptional(current, id) : current;
                  }),
              )}
            >
              <SheetBody
                state={state}
                onQuery={(query) =>
                  setState((current) =>
                    current.panel.kind === 'add'
                      ? {...current, panel: {kind: 'add', query}}
                      : current,
                  )
                }
                onPickAdd={(id) => setState((current) => openEditor(current, id))}
                onCommitSingle={(valueId) =>
                  setState((current) => commitSingle(current, valueId))
                }
                onToggleMulti={(optionId) =>
                  setState((current) => {
                    if (current.panel.kind !== 'multi') return current;
                    const has = current.panel.draftIds.includes(optionId);
                    const draftIds = has
                      ? current.panel.draftIds.filter((id) => id !== optionId)
                      : [...current.panel.draftIds, optionId];
                    return {...current, panel: {...current.panel, draftIds}};
                  })
                }
                onText={(draft) =>
                  setState((current) =>
                    current.panel.kind === 'text'
                      ? {...current, panel: {...current.panel, draft}}
                      : current,
                  )
                }
                onDate={(iso) => setState((current) => commitDate(current, iso))}
                onFile={() => setState(cancelPanel)}
                onPriority={(priority) =>
                  setState((current) => ({
                    ...current,
                    priority,
                    panel: {kind: 'none'},
                    keyboardOpen: false,
                    composerFocused: false,
                  }))
                }
                onEdit={(id) => setState((current) => openEditor(current, id))}
                onOpenAttributes={() => setState(openList)}
              />
            </MobileBottomSheet>
          </div>
          <MobileKeyboard open={state.keyboardOpen} />
        </div>
      </DeviceFrame>
    </div>
  );
}

/** Required attributes have no Remove. Optional ones with a value do. */
function sheetFooter(state: ComposerState, onApply: () => void, onRemove: () => void) {
  const id = panelAttributeId(state.panel);
  const showRemove = id != null && canRemove(state, id);
  const showApply = state.panel.kind === 'multi' || state.panel.kind === 'text';
  if (!showRemove && !showApply) return undefined;
  return (
    <div className={styles.footer}>
      {showRemove && (
        <Button type='button' emphasis='Tertiary' size='Large' destructive onClick={onRemove}>
          Remove
        </Button>
      )}
      {showApply && (
        <Button type='button' emphasis='Primary' size='Large' onClick={onApply}>
          Apply
        </Button>
      )}
    </div>
  );
}

function SheetBody({
  state,
  onQuery,
  onPickAdd,
  onCommitSingle,
  onToggleMulti,
  onText,
  onDate,
  onFile,
  onOpenAttributes,
  onPriority,
  onEdit,
}: {
  state: ComposerState;
  onQuery: (query: string) => void;
  onPickAdd: (id: string) => void;
  onCommitSingle: (valueId: string) => void;
  onToggleMulti: (optionId: string) => void;
  onText: (draft: string) => void;
  onDate: (iso: string) => void;
  onFile: () => void;
  onOpenAttributes: () => void;
  onPriority: (priority: MessagePriority) => void;
  onEdit: (id: string) => void;
}) {
  const panel = state.panel;
  if (panel.kind === 'summary') {
    const ids = composerChipIds(state);
    const rest = ATTRIBUTES.filter((attribute) => !ids.includes(attribute.id));
    return (
      <>
        {ids.map((id, index) => {
          const attribute = attributeById(id);
          const value = state.values[id];
          const valueLabel = isEmptyValue(value)
            ? isRequired(state, id)
              ? 'Required'
              : 'No value'
            : chipLabel(attribute, value);
          return (
            <SheetRow
              key={id}
              label={attribute.name}
              secondaryLabel={valueLabel}
              leadingVisual={attributeIcon(attribute.kind)}
              divider={rest.length > 0 && index === ids.length - 1}
              onClick={() => onEdit(id)}
            />
          );
        })}
        {rest.map((attribute) => (
          <SheetRow
            key={attribute.id}
            label={attribute.name}
            leadingVisual={attributeIcon(attribute.kind)}
            onClick={() => onEdit(attribute.id)}
          />
        ))}
      </>
    );
  }

  if (panel.kind === 'priority') {
    const options: Array<{id: MessagePriority; label: string}> = [
      {id: 'standard', label: 'Standard'},
      {id: 'important', label: 'Important'},
      {id: 'urgent', label: 'Urgent'},
    ];
    return (
      <>
        {options.map((option) => (
          <SheetRow
            key={option.id}
            label={option.label}
            leadingElement={false}
            trailingElement={state.priority === option.id}
            onClick={() => onPriority(option.id)}
          />
        ))}
      </>
    );
  }

  if (panel.kind === 'files') {
    return (
      <>
        <SheetRow
          label='Choose from photo library'
          leadingVisual={<Icon glyph={<ImageOutlineIcon />} size='20' />}
          onClick={onFile}
        />
        <SheetRow
          label='Take a photo'
          leadingVisual={<Icon glyph={<CameraOutlineIcon />} size='20' />}
          onClick={onFile}
        />
        <SheetRow
          label='Take a video'
          leadingVisual={<Icon glyph={<VideoOutlineIcon />} size='20' />}
          onClick={onFile}
        />
        <SheetRow
          label='Attach a file'
          leadingVisual={<Icon glyph={<PaperclipIcon />} size='20' />}
          onClick={onFile}
        />
        <SheetRow
          label='Attributes'
          leadingVisual={<Icon glyph={<PoundIcon />} size='20' />}
          onClick={onOpenAttributes}
        />
      </>
    );
  }

  if (panel.kind === 'add') {
    const shown = new Set([...state.requiredIds, ...state.attached]);
    const available = ATTRIBUTES.filter((attribute) => !shown.has(attribute.id));
    const query = panel.query.trim().toLowerCase();
    const filtered = query
      ? available.filter((attribute) => attribute.name.toLowerCase().includes(query))
      : available;
    return (
      <>
        {available.length >= 5 && (
          <div className={styles.search}>
            <SearchInput
              size='Large'
              placeholder='Search attributes'
              aria-label='Search attributes'
              value={panel.query}
              onChange={(event) => onQuery(event.target.value)}
            />
          </div>
        )}
        {available.length === 0 && <p className={styles.sheetEmpty}>All attributes added.</p>}
        {available.length > 0 && filtered.length === 0 && (
          <p className={styles.sheetEmpty}>No matching attributes.</p>
        )}
        {filtered.map((attribute) => (
          <SheetRow
            key={attribute.id}
            label={attribute.name}
            leadingVisual={attributeIcon(attribute.kind)}
            onClick={() => onPickAdd(attribute.id)}
          />
        ))}
      </>
    );
  }

  if (panel.kind === 'single') {
    const attribute = attributeById(panel.attributeId);
    const current =
      state.values[attribute.id]?.kind === 'single'
        ? state.values[attribute.id]
        : undefined;
    const currentId = current?.kind === 'single' ? current.valueId : '';
    if (attribute.kind === 'classification') {
      return (
        <>
          {classificationOptions().map((option) => (
            <SheetRow
              key={option.id}
              label={option.label}
              leadingElement={false}
              trailingElement={option.id === currentId}
              onClick={() => onCommitSingle(option.id)}
            />
          ))}
        </>
      );
    }
    return (
      <>
        {(attribute.options ?? []).map((option) => (
          <SheetRow
            key={option.id}
            label={option.label}
            leadingElement={false}
            trailingElement={option.id === currentId}
            onClick={() => onCommitSingle(option.id)}
          />
        ))}
      </>
    );
  }

  if (panel.kind === 'multi') {
    const attribute = attributeById(panel.attributeId);
    return (
      <>
        {(attribute.options ?? []).map((option) => (
          <SheetRow
            key={option.id}
            label={option.label}
            leadingElement={false}
            trailingElement={panel.draftIds.includes(option.id)}
            onClick={() => onToggleMulti(option.id)}
          />
        ))}
      </>
    );
  }

  if (panel.kind === 'text') {
    const attribute = attributeById(panel.attributeId);
    return (
      <>
        <TextInput
          size='Large'
          aria-label={attribute.name}
          placeholder='Enter a value'
          value={panel.draft}
          autoFocus
          onChange={(event) => onText(event.target.value)}
        />
      </>
    );
  }

  if (panel.kind === 'date') {
    return <Calendar onPick={onDate} />;
  }

  return null;
}

function PeopleList({
  query,
  onQuery,
  selectedIds,
  onToggle,
  onDone,
  canRemove: showRemove,
  onRemove,
}: {
  query: string;
  onQuery: (query: string) => void;
  selectedIds: string[];
  onToggle: (userId: string) => void;
  onDone: () => void;
  canRemove: boolean;
  onRemove: () => void;
}) {
  const needle = query.trim().toLowerCase();
  const people = COMPOSER_ASSIGNEES.filter((person) => {
    if (!needle) return true;
    return (
      person.name.toLowerCase().includes(needle) ||
      person.username.toLowerCase().includes(needle)
    );
  });

  return (
    <div className={styles.people} role='group' aria-label='Assignee'>
      <div className={styles.peopleSearchRow}>
        <div className={styles.peopleSearch}>
          <SearchInput
            size='Large'
            placeholder='Search people'
            aria-label='Search people'
            value={query}
            autoFocus
            onChange={(event) => onQuery(event.target.value)}
          />
        </div>
        {showRemove && (
          <Button type='button' emphasis='Tertiary' size='Medium' destructive onClick={onRemove}>
            Remove
          </Button>
        )}
        <Button type='button' emphasis='Tertiary' size='Medium' onClick={onDone}>
          Done
        </Button>
      </div>
      <div className={styles.peopleResults}>
        {people.length === 0 && <p className={styles.peopleEmpty}>No one matches.</p>}
        {people.map((person) => {
          const selected = selectedIds.includes(person.id);
          return (
            <SheetRow
              key={person.id}
              label={person.name}
              secondaryLabel={`@${person.username}`}
              leadingVisual={<UserAvatar src={person.avatar} alt='' size='32' />}
              trailingElement={selected}
              aria-pressed={selected}
              onClick={() => onToggle(person.id)}
            />
          );
        })}
      </div>
    </div>
  );
}

function AttributeSuggest({
  query,
  onPick,
}: {
  query: string;
  onPick: (id: string) => void;
}) {
  const needle = query.trim().toLowerCase();
  const matches = ATTRIBUTES.filter((attribute) => {
    if (!needle) return true;
    return attribute.name
      .toLowerCase()
      .split(/\s+/)
      .some((word) => word.startsWith(needle));
  });

  return (
    <div
      className={styles.people}
      role='listbox'
      aria-label='Attributes'
      onMouseDown={(event) => event.preventDefault()}
    >
      {matches.length === 0 && <p className={styles.peopleEmpty}>No matching attributes.</p>}
      {matches.map((attribute) => (
        <SheetRow
          key={attribute.id}
          label={attribute.name}
          leadingVisual={attributeIcon(attribute.kind)}
          onClick={() => onPick(attribute.id)}
        />
      ))}
    </div>
  );
}
