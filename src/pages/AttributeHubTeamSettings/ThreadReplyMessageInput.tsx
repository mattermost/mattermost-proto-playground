import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import Button from '@/components/ui/Button/Button';
import Icon from '@/components/ui/Icon/Icon';
import MessageInput from '@/components/ui/MessageInput';
import {
  postDisplayIncludes,
  type DisplayWhere,
  type HubAttribute,
} from '@/pages/AttributeManagementHub/hubData';
import ComposerAttributeChip from './ComposerAttributeChip';
import {
  buildInitialComposer,
  emptyComposerValue,
  isEmptyComposerValue,
  isRequiredPostAttribute,
  serializeComposerValue,
  type ComposerAttributeSeed,
  type ComposerAttributeValue,
} from './composerAttributeValue';
import {
  PostAttributeAddMenu,
  defaultValueForPostAttribute,
} from './postAttributeAddMenu';
import {
  channelDefaultValueId,
  isClassificationAtOrBelow,
  isPostAttributeLocked,
  postBinding,
  postScopedAttributes,
  resolvePostShowWhere,
} from './postViewData';
import styles from './ThreadReplyMessageInput.module.scss';

export interface ThreadReplyMessageInputProps {
  placeholder?: string;
  width?: 'wide' | 'narrow';
  postAttributes?: HubAttribute[];
  showWhereById?: Record<string, DisplayWhere[]>;
  /** Channel classification ceiling — authors may only pick this or lower. */
  channelClassificationValueId?: string;
  onCreateAttribute?: () => void;
  /** Shown as "Manage attributes" in the + menu when the viewer may manage them. */
  onManageAttributes?: () => void;
  /** Open the + attributes menu on first render (demo deep-link). */
  defaultMenuOpen?: boolean;
  /**
   * Optional example chips on first render. Required composer attributes
   * are attached with or without this list, unless `attachRequired` is false.
   */
  initialAttributes?: ComposerAttributeSeed[];
  /**
   * When false, the channel has no required attributes, so the composer
   * starts with none attached and added chips do not block send.
   */
  attachRequired?: boolean;
  onPost?: (payload: {
    body: string;
    attachedIds: string[];
    valuesById: Record<string, string>;
  }) => void;
  /** Message text on first render (editing an existing post). */
  initialDraft?: string;
  /**
   * Inline edit of a posted message: same chips and + Add as compose, with
   * Cancel / Save under the box. Enter saves, Escape cancels.
   */
  editMode?: { onCancel: () => void };
  /**
   * `default` chips are 20px (Compass Tag Small: 2px / 6px, 12px text).
   * `compact` keeps them at 18px with 10px text to match compact chips on posts.
   */
  chipDensity?: 'default' | 'compact';
}

type MenuAnchor = 'toolbar' | 'chip';

export default function ThreadReplyMessageInput({
  placeholder = 'Write to channel…',
  width = 'wide',
  postAttributes,
  showWhereById = {},
  channelClassificationValueId,
  onManageAttributes,
  defaultMenuOpen = false,
  initialAttributes,
  attachRequired = true,
  onPost,
  initialDraft = '',
  editMode,
  chipDensity = 'default',
}: ThreadReplyMessageInputProps) {
  const classificationCeiling =
    channelClassificationValueId ??
    channelDefaultValueId('classification') ??
    's';
  const attributeSource = postAttributes ?? postScopedAttributes();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor>('toolbar');
  const [attachedIds, setAttachedIds] = useState<string[]>(
    () =>
      buildInitialComposer(
        initialAttributes,
        attributeSource,
        classificationCeiling,
        showWhereById,
        attachRequired,
      ).ids,
  );
  const [valuesById, setValuesById] = useState<
    Record<string, ComposerAttributeValue>
  >(
    () =>
      buildInitialComposer(
        initialAttributes,
        attributeSource,
        classificationCeiling,
        showWhereById,
        attachRequired,
      ).values,
  );
  const [openPickerId, setOpenPickerId] = useState<string | null>(null);
  const [draft, setDraft] = useState(initialDraft);
  const [sendBlocked, setSendBlocked] = useState(false);
  const ignoreDraftClear = useRef(false);
  const toolbarTriggerRef = useRef<HTMLButtonElement>(null);
  const chipAddTriggerRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // The chip row lives inside the message box, above the text, the way the
  // message priority label does. MessageInput has no slot for it, so the row
  // is portaled into the box body and ordered first there.
  const [boxBody, setBoxBody] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    setBoxBody(
      rootRef.current?.querySelector<HTMLElement>(
        '[class*="message-input__body"]',
      ) ?? null,
    );
  }, []);

  const menuAnchorRef: RefObject<HTMLElement | null> =
    menuAnchor === 'chip' ? chipAddTriggerRef : toolbarTriggerRef;

  const attributeById = useMemo(() => {
    const map = new Map<string, HubAttribute>();
    for (const attribute of postAttributes ?? postScopedAttributes()) {
      map.set(attribute.id, attribute);
    }
    return map;
  }, [postAttributes]);

  /** Attributes allowed in the compose add menu (Composer display surface). */
  const composableAttributes = useMemo(() => {
    const list: HubAttribute[] = [];
    for (const attribute of attributeById.values()) {
      const binding = postBinding(attribute);
      if (!binding) continue;
      const showWhere = resolvePostShowWhere(
        attribute.id,
        showWhereById,
        binding.showWhere,
      );
      if (postDisplayIncludes(showWhere, 'Composer')) {
        list.push(attribute);
      }
    }
    return list;
  }, [attributeById, showWhereById]);

  const visibleAttachedIds = useMemo(() => {
    const order = new Map(
      composableAttributes.map((attribute, index) => [attribute.id, index]),
    );
    return attachedIds
      .filter((attributeId) => attributeById.has(attributeId))
      .sort(
        (a, b) =>
          (order.get(a) ?? Number.MAX_SAFE_INTEGER) -
          (order.get(b) ?? Number.MAX_SAFE_INTEGER),
      );
  }, [attachedIds, attributeById, composableAttributes]);

  const closeMenu = () => setMenuOpen(false);

  const openAddMenu = (anchor: MenuAnchor) => {
    setMenuAnchor(anchor);
    setOpenPickerId(null);
    setMenuOpen(true);
  };

  useEffect(() => {
    if (defaultMenuOpen) openAddMenu('toolbar');
    // Mount-only: deep-link opens the menu once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const attributeIsRequired = useCallback(
    (attribute: HubAttribute) =>
      attachRequired && isRequiredPostAttribute(attribute),
    [attachRequired],
  );

  const missingRequired = useMemo(() => {
    const names: string[] = [];
    for (const attributeId of visibleAttachedIds) {
      const attribute = attributeById.get(attributeId);
      const value = valuesById[attributeId];
      if (!attribute || !attributeIsRequired(attribute)) continue;
      if (!value || isEmptyComposerValue(value)) names.push(attribute.name);
    }
    return names;
  }, [attributeById, attributeIsRequired, valuesById, visibleAttachedIds]);

  useEffect(() => {
    if (missingRequired.length === 0) setSendBlocked(false);
  }, [missingRequired.length]);

  /**
   * After a send, start the next message the way the composer first loads:
   * optional attributes are cleared, required ones are attached again.
   */
  const clearComposerAttributes = () => {
    const fresh = buildInitialComposer(
      undefined,
      attributeSource,
      classificationCeiling,
      showWhereById,
      attachRequired,
    );
    setAttachedIds(fresh.ids);
    setValuesById(fresh.values);
    setOpenPickerId(null);
    setSendBlocked(false);
  };

  const detachAttribute = (attributeId: string) => {
    setAttachedIds((ids) => ids.filter((id) => id !== attributeId));
    setValuesById((current) => {
      if (!(attributeId in current)) return current;
      const next = { ...current };
      delete next[attributeId];
      return next;
    });
    setOpenPickerId((current) => (current === attributeId ? null : current));
  };

  const pickAttribute = (attributeId: string) => {
    if (attachedIds.includes(attributeId)) return;

    const attribute = attributeById.get(attributeId);
    if (!attribute) return;

    const binding = postBinding(attribute);
    const systemProperty = attribute.id === 'classification';
    const valueLocked =
      !systemProperty &&
      Boolean(binding && isPostAttributeLocked(attribute, binding));

    setAttachedIds((current) => [...current, attributeId]);

    if (systemProperty) {
      setValuesById((current) => ({
        ...current,
        [attributeId]: { kind: 'single', valueId: classificationCeiling },
      }));
      setOpenPickerId(attributeId);
      return;
    }

    if (valueLocked) {
      const valueId = defaultValueForPostAttribute(attribute);
      setValuesById((current) => ({
        ...current,
        [attributeId]: { kind: 'single', valueId },
      }));
      return;
    }

    setValuesById((current) => ({
      ...current,
      [attributeId]: emptyComposerValue(attribute),
    }));
    setOpenPickerId(attributeId);
  };

  const commitValue = (attributeId: string, value: ComposerAttributeValue) => {
    const attribute = attributeById.get(attributeId);
    if (!attribute) return;
    if (
      attribute.id === 'classification' &&
      value.kind === 'single' &&
      !isClassificationAtOrBelow(value.valueId, classificationCeiling)
    ) {
      return;
    }
    if (isEmptyComposerValue(value) && !attributeIsRequired(attribute)) {
      detachAttribute(attributeId);
      return;
    }
    setValuesById((current) => ({ ...current, [attributeId]: value }));
    setOpenPickerId((current) => (current === attributeId ? null : current));
  };

  const dismissEditor = (
    attributeId: string,
    next?: ComposerAttributeValue,
  ) => {
    setOpenPickerId((current) => (current === attributeId ? null : current));
    const attribute = attributeById.get(attributeId);
    if (!attribute) return;
    const value =
      next ?? valuesById[attributeId] ?? emptyComposerValue(attribute);
    if (isEmptyComposerValue(value) && !attributeIsRequired(attribute)) {
      detachAttribute(attributeId);
      return;
    }
    setValuesById((current) => ({ ...current, [attributeId]: value }));
  };

  const handleSend = (body: string) => {
    if (missingRequired.length > 0) {
      ignoreDraftClear.current = true;
      setSendBlocked(true);
      const firstMissing = visibleAttachedIds.find((attributeId) => {
        const attribute = attributeById.get(attributeId);
        const value = valuesById[attributeId];
        return (
          attribute != null &&
          attributeIsRequired(attribute) &&
          (!value || isEmptyComposerValue(value))
        );
      });
      if (firstMissing) setOpenPickerId(firstMissing);
      return;
    }

    const confirmedIds = visibleAttachedIds.filter((id) => {
      const value = valuesById[id];
      return value != null && !isEmptyComposerValue(value);
    });
    const confirmedValues: Record<string, string> = {};
    for (const id of confirmedIds) {
      const value = valuesById[id];
      if (value) confirmedValues[id] = serializeComposerValue(value);
    }
    onPost?.({
      body,
      attachedIds: confirmedIds,
      valuesById: confirmedValues,
    });
    if (editMode) return;
    clearComposerAttributes();
    setDraft('');
  };

  const addChipButton = (
    <button
      ref={chipAddTriggerRef}
      type="button"
      className={styles['thread-reply-input__add-chip']}
      aria-label="Add attribute"
      aria-haspopup="menu"
      aria-expanded={menuOpen && menuAnchor === 'chip'}
      onClick={() => openAddMenu('chip')}
    >
      <Icon size="12" glyph={<PlusIcon />} />
      <span className={styles['thread-reply-input__add-chip-label']}>Add</span>
    </button>
  );

  const composerHeader =
    visibleAttachedIds.length > 0 ? (
      <div
        className={styles['thread-reply-input__chip-row']}
        role="group"
        aria-label="Attached post attributes"
      >
        {visibleAttachedIds.map((attributeId) => {
          const attribute = attributeById.get(attributeId);
          const binding = attribute ? postBinding(attribute) : undefined;
          if (!attribute || !binding) return null;

          const value =
            valuesById[attributeId] ?? emptyComposerValue(attribute);
          const systemProperty = attribute.id === 'classification';
          const locked =
            !systemProperty && isPostAttributeLocked(attribute, binding);

          return (
            <ComposerAttributeChip
              key={attributeId}
              attribute={attribute}
              value={value}
              locked={locked}
              required={attributeIsRequired(attribute)}
              invalid={
                sendBlocked &&
                attributeIsRequired(attribute) &&
                isEmptyComposerValue(value)
              }
              pickerOpen={openPickerId === attributeId}
              classificationMaxValueId={classificationCeiling}
              onOpenPicker={() => setOpenPickerId(attributeId)}
              onDismiss={(next) => dismissEditor(attributeId, next)}
              onChange={(next) =>
                setValuesById((current) => ({
                  ...current,
                  [attributeId]: next,
                }))
              }
              onCommit={(next) => commitValue(attributeId, next)}
              onRemove={() => detachAttribute(attributeId)}
            />
          );
        })}
        {addChipButton}
        {sendBlocked && missingRequired.length > 0 && (
          <p
            className={styles['thread-reply-input__required-note']}
            role="alert"
          >
            Select a value for {missingRequired.join(' and ')} before sending.
          </p>
        )}
      </div>
    ) : undefined;

  const addAttributeTrigger = (
    <button
      ref={toolbarTriggerRef}
      type="button"
      className={styles['thread-reply-input__add-trigger']}
      aria-label="Add attribute"
      aria-haspopup="menu"
      aria-expanded={menuOpen && menuAnchor === 'toolbar'}
      onClick={() => openAddMenu('toolbar')}
    >
      <Icon size="16" glyph={<PlusIcon />} />
    </button>
  );

  // Inline edit: Enter saves, Escape cancels (Shift+Enter adds a line).
  const editInputRef = useRef<HTMLTextAreaElement>(null);
  const editKeyHandlerRef = useRef<(event: KeyboardEvent) => void>(() => {});
  editKeyHandlerRef.current = (event: KeyboardEvent) => {
    if (!editMode) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      editMode.onCancel();
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend(draft);
    }
  };
  useEffect(() => {
    const input = editInputRef.current;
    if (!editMode || !input) return undefined;
    const onKeyDown = (event: KeyboardEvent) =>
      editKeyHandlerRef.current(event);
    input.addEventListener('keydown', onKeyDown);
    return () => input.removeEventListener('keydown', onKeyDown);
  }, [editMode]);

  // Matches the shipped inline edit footer: Save, Cancel, then the key hint.
  const editFooter = editMode ? (
    <div className={styles['thread-reply-input__edit-footer']}>
      <Button emphasis="Primary" onClick={() => handleSend(draft)}>
        Save
      </Button>
      <Button emphasis="Secondary" onClick={editMode.onCancel}>
        Cancel
      </Button>
      <span className={styles['thread-reply-input__edit-hint']}>
        <strong>ENTER</strong> to Save, <strong>ESC</strong> to Cancel
      </span>
    </div>
  ) : null;

  return (
    <div
      className={[
        editMode
          ? styles['thread-reply-input__edit']
          : styles['thread-reply-input__contents'],
        chipDensity === 'compact'
          ? styles['thread-reply-input--compact-chips']
          : '',
      ]
        .filter(Boolean)
        .join(' ')}
      ref={rootRef}
      data-tour-focus={editMode ? 'post-inline-edit' : undefined}
    >
      <MessageInput
        placeholder={placeholder}
        width={width}
        leadingActions={addAttributeTrigger}
        inputRef={editMode ? editInputRef : undefined}
        value={onPost ? draft : undefined}
        onChange={
          onPost
            ? (next: string) => {
                if (ignoreDraftClear.current && next === '') {
                  ignoreDraftClear.current = false;
                  return;
                }
                setDraft(next);
                if (sendBlocked && missingRequired.length === 0) {
                  setSendBlocked(false);
                }
              }
            : undefined
        }
        onSend={onPost ? handleSend : undefined}
      />
      {composerHeader && boxBody ? createPortal(composerHeader, boxBody) : null}

      <PostAttributeAddMenu
        open={menuOpen}
        onClose={closeMenu}
        anchorRef={menuAnchorRef}
        attachedIds={attachedIds}
        attributes={composableAttributes}
        onPickAttribute={pickAttribute}
        onManageAttributes={onManageAttributes}
        align={editMode ? 'start' : 'end'}
        side="above"
      />
      {editFooter}
    </div>
  );
}
