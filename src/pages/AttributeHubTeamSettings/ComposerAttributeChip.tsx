import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import CloseIcon from '@mattermost/compass-icons/components/close';
import Chip from '@/components/ui/Chip/Chip';
import FixedPopoverMenu from '@/components/ui/FixedPopoverMenu/FixedPopoverMenu';
import Icon from '@/components/ui/Icon/Icon';
import MenuItem from '@/components/ui/MenuItem/MenuItem';
import PopoverMenu, {
  PopoverMenuDivider,
  PopoverMenuScroll,
} from '@/components/ui/PopoverMenu/PopoverMenu';
import SearchInput from '@/components/ui/SearchInput/SearchInput';
import TextInput from '@/components/ui/TextInput/TextInput';
import UserAvatar from '@/components/ui/UserAvatar/UserAvatar';
import Tooltip from '@/components/ui/Tooltip/Tooltip';
import type { HubAttribute } from '@/pages/AttributeManagementHub/hubData';
import ClassificationPill, {
  ClassificationDot,
} from '@/pages/attribute-system/ClassificationPill';
import ComposerDateCalendar from './ComposerDateCalendar';
import {
  COMPOSER_ASSIGNEES,
  composerAssigneeById,
} from './composerAssignees';
import {
  composerValueLabel,
  isEmptyComposerValue,
  type ComposerAttributeValue,
} from './composerAttributeValue';
import {
  CLASSIFICATION_PICKER_OPTIONS,
  isClassificationAtOrBelow,
} from './postViewData';
import styles from './ThreadReplyMessageInput.module.scss';

function ComposerChipHint({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <span className={styles['thread-reply-input__chip-hint']}>
      {children}
      <span className={styles['thread-reply-input__chip-hint-bubble']} aria-hidden>
        <Tooltip label={label} hint={hint} arrow="Bottom" />
      </span>
    </span>
  );
}

export interface ComposerAttributeChipProps {
  attribute: HubAttribute;
  value: ComposerAttributeValue;
  locked: boolean;
  required: boolean;
  /** Dashed error treatment. Only after a failed send, not on first paint. */
  invalid?: boolean;
  pickerOpen: boolean;
  classificationMaxValueId: string;
  onOpenPicker: () => void;
  onDismiss: (next?: ComposerAttributeValue) => void;
  onChange: (next: ComposerAttributeValue) => void;
  onCommit: (next: ComposerAttributeValue) => void;
  /**
   * Takes the attribute off the post. Offered as "Remove" inside the picker
   * of an optional attribute; chips carry no × of their own.
   */
  onRemove: () => void;
  /**
   * Text for an empty value when the attribute name is already shown beside
   * the chip (Post attributes modal rows). Empty chips render in the unset style.
   */
  placeholder?: string;
}

export default function ComposerAttributeChip({
  attribute,
  value,
  locked,
  required,
  invalid = false,
  pickerOpen,
  classificationMaxValueId,
  onOpenPicker,
  onDismiss,
  onChange,
  onCommit,
  onRemove,
  placeholder,
}: ComposerAttributeChipProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const empty = isEmptyComposerValue(value);
  const requiredEmpty = required && empty;
  const showPlaceholder = empty && placeholder != null;
  const removable = !required && !locked;
  const removeAction = removable ? onRemove : undefined;
  const label = composerValueLabel(attribute, value);
  const people = peopleOnChip(value);
  const hintLabel = attribute.name;
  const hintDetail = !required
    ? undefined
    : requiredEmpty
      ? 'Required. Select a value.'
      : 'Required';

  const togglePicker = () => {
    if (pickerOpen) onDismiss();
    else onOpenPicker();
  };

  // People follow the multi-select chip pattern: an avatar group of at most
  // two, then the first name with "+N" for the rest ("Aiko Tan +2").
  const chipBody = (
    <span className={styles['thread-reply-input__chip-value']}>
      {people.length > 0 && (
        <span
          className={styles['thread-reply-input__avatar-stack']}
          aria-hidden="true"
        >
          {people.slice(0, 2).map((person) => (
            <span
              key={person.id}
              className={styles['thread-reply-input__avatar-stack-item']}
            >
              <UserAvatar src={person.avatar} alt="" size="16" />
            </span>
          ))}
        </span>
      )}
      {people.length > 0 ? (
        <span className={styles['thread-reply-input__chip-value-text']}>
          {label}
        </span>
      ) : showPlaceholder ? (
        placeholder
      ) : requiredEmpty ? (
        attribute.name
      ) : (
        label
      )}
    </span>
  );

  const valueChipClass = [
    styles['thread-reply-input__value-chip'],
    requiredEmpty || showPlaceholder
      ? styles['thread-reply-input__value-chip--unset']
      : '',
    requiredEmpty && invalid
      ? styles['thread-reply-input__value-chip--unset-error']
      : '',
    people.length > 0 ? styles['thread-reply-input__value-chip--avatar'] : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (locked) {
    return (
      <ComposerChipHint label={hintLabel} hint={hintDetail}>
        <Chip size="Small" className={valueChipClass}>
          {chipBody}
        </Chip>
      </ComposerChipHint>
    );
  }

  if (attribute.id === 'classification' && value.kind === 'single' && !empty) {
    return (
      <ComposerChipHint label={hintLabel} hint={hintDetail}>
        <>
          <button
            ref={triggerRef}
            type="button"
            className={styles['thread-reply-input__chip-trigger']}
            aria-haspopup="menu"
            aria-expanded={pickerOpen}
            aria-label={
              required
                ? `${attribute.name}: ${label}, required`
                : `${attribute.name}: ${label}`
            }
            onClick={togglePicker}
          >
            <ClassificationPill valueId={value.valueId} label={label} />
          </button>
          <FixedPopoverMenu
            open={pickerOpen}
            onClose={() => onDismiss()}
            anchorRef={triggerRef}
            align="start"
            side="above"
            minWidthFloor={200}
          >
            <PopoverMenu>
              {CLASSIFICATION_PICKER_OPTIONS.map((option) => {
                const aboveCeiling = !isClassificationAtOrBelow(
                  option.id,
                  classificationMaxValueId,
                );
                return (
                  <MenuItem
                    key={option.id}
                    label={option.label}
                    leadingVisual={<ClassificationDot valueId={option.id} />}
                    trailingElement={option.id === value.valueId}
                    disabled={aboveCeiling}
                    onClick={() =>
                      onCommit({ kind: 'single', valueId: option.id })
                    }
                  />
                );
              })}
              {removeAction && (
                <PickerRemoveAction withIcon onRemove={removeAction} />
              )}
            </PopoverMenu>
          </FixedPopoverMenu>
        </>
      </ComposerChipHint>
    );
  }

  return (
    <ComposerChipHint label={hintLabel} hint={hintDetail}>
      <span className={styles['thread-reply-input__chip-cluster']}>
        <button
          ref={triggerRef}
          type="button"
          className={styles['thread-reply-input__chip-trigger']}
          aria-haspopup={
            value.kind === 'text' ||
            value.kind === 'date' ||
            value.kind === 'user' ||
            value.kind === 'users'
              ? 'dialog'
              : 'menu'
          }
          aria-expanded={pickerOpen}
          aria-invalid={invalid || undefined}
          aria-label={
            requiredEmpty
              ? `${attribute.name}, required, no value selected`
              : required
                ? `${attribute.name}: ${label}, required`
                : `${attribute.name}: ${label}`
          }
          onClick={togglePicker}
        >
          <Chip as="div" size="Small" className={valueChipClass}>
            {chipBody}
          </Chip>
        </button>
        <AttributeEditor
          attribute={attribute}
          value={value}
          open={pickerOpen}
          anchorRef={triggerRef}
          onDismiss={onDismiss}
          onChange={onChange}
          onCommit={onCommit}
          onRemove={removeAction}
        />
      </span>
    </ComposerChipHint>
  );
}

/** Last row of an optional attribute's picker: takes it off the post. */
function PickerRemoveAction({
  onRemove,
  withIcon = false,
}: {
  onRemove: () => void;
  /** Match pickers whose rows carry a leading visual (dots, avatars). */
  withIcon?: boolean;
}) {
  return (
    <>
      <PopoverMenuDivider />
      <MenuItem
        label="Remove"
        leadingElement={withIcon}
        leadingVisual={
          withIcon ? <Icon size="16" glyph={<CloseIcon />} /> : undefined
        }
        onClick={onRemove}
      />
    </>
  );
}

function AttributeEditor({
  attribute,
  value,
  open,
  anchorRef,
  onDismiss,
  onChange,
  onCommit,
  onRemove,
}: {
  attribute: HubAttribute;
  value: ComposerAttributeValue;
  open: boolean;
  anchorRef: React.RefObject<HTMLButtonElement | null>;
  onDismiss: (next?: ComposerAttributeValue) => void;
  onChange: (next: ComposerAttributeValue) => void;
  onCommit: (next: ComposerAttributeValue) => void;
  /** Present for optional attributes only. */
  onRemove?: () => void;
}) {
  if (value.kind === 'multi') {
    return (
      <FixedPopoverMenu
        open={open}
        onClose={() => onDismiss()}
        anchorRef={anchorRef}
        align="start"
        side="above"
        minWidthFloor={200}
      >
        <PopoverMenu aria-label={attribute.name}>
          {attribute.values.map((option) => {
            const checked = value.valueIds.includes(option.id);
            return (
              <MenuItem
                key={option.id}
                label={option.label}
                leadingElement={false}
                trailingElement={checked}
                disabled={option.disabled}
                onClick={() => {
                  const valueIds = checked
                    ? value.valueIds.filter((id) => id !== option.id)
                    : [...value.valueIds, option.id];
                  onChange({ kind: 'multi', valueIds });
                }}
              />
            );
          })}
          {onRemove && <PickerRemoveAction onRemove={onRemove} />}
        </PopoverMenu>
      </FixedPopoverMenu>
    );
  }

  if (value.kind === 'text') {
    return (
      <TextValueEditor
        attribute={attribute}
        value={value}
        open={open}
        anchorRef={anchorRef}
        onChange={onChange}
        onDismiss={onDismiss}
        onRemove={onRemove}
      />
    );
  }

  if (value.kind === 'user' || value.kind === 'users') {
    const selectedIds =
      value.kind === 'user'
        ? value.userId
          ? [value.userId]
          : []
        : value.userIds;
    return (
      <UserValueEditor
        attribute={attribute}
        selectedIds={selectedIds}
        open={open}
        anchorRef={anchorRef}
        onPick={(userId) => {
          if (value.kind === 'user') {
            onCommit({ kind: 'user', userId });
            return;
          }
          const selected = value.userIds.includes(userId);
          onChange({
            kind: 'users',
            userIds: selected
              ? value.userIds.filter((id) => id !== userId)
              : [...value.userIds, userId],
          });
        }}
        onDismiss={onDismiss}
        onRemove={onRemove}
      />
    );
  }

  if (value.kind === 'date') {
    return (
      <FixedPopoverMenu
        open={open}
        onClose={() => onDismiss()}
        anchorRef={anchorRef}
        align="start"
        side="above"
        minWidthFloor={296}
      >
        <PopoverMenu role="dialog" aria-label={attribute.name}>
          <div className={styles['thread-reply-input__editor-section']}>
            <ComposerDateCalendar
              value={value.iso}
              onChange={(iso) => onCommit({ kind: 'date', iso })}
            />
          </div>
          {onRemove && <PickerRemoveAction onRemove={onRemove} />}
        </PopoverMenu>
      </FixedPopoverMenu>
    );
  }

  return (
    <FixedPopoverMenu
      open={open}
      onClose={() => onDismiss()}
      anchorRef={anchorRef}
      align="start"
      side="above"
      minWidthFloor={180}
    >
      <PopoverMenu aria-label={attribute.name}>
        {attribute.values.map((option) => (
          <MenuItem
            key={option.id}
            label={option.label}
            leadingElement={false}
            trailingElement={option.id === value.valueId}
            disabled={option.disabled}
            onClick={() => onCommit({ kind: 'single', valueId: option.id })}
          />
        ))}
        {onRemove && <PickerRemoveAction onRemove={onRemove} />}
      </PopoverMenu>
    </FixedPopoverMenu>
  );
}

function peopleOnChip(value: ComposerAttributeValue) {
  const ids =
    value.kind === 'user'
      ? value.userId
        ? [value.userId]
        : []
      : value.kind === 'users'
        ? value.userIds
        : [];
  return ids.flatMap((id) => {
    const person = composerAssigneeById(id);
    return person ? [person] : [];
  });
}

function UserValueEditor({
  attribute,
  selectedIds,
  open,
  anchorRef,
  onPick,
  onDismiss,
  onRemove,
}: {
  attribute: HubAttribute;
  selectedIds: string[];
  open: boolean;
  anchorRef: React.RefObject<HTMLButtonElement | null>;
  onPick: (userId: string) => void;
  onDismiss: (next?: ComposerAttributeValue) => void;
  onRemove?: () => void;
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const needle = query.trim().toLowerCase();
  const people = COMPOSER_ASSIGNEES.filter((person) => {
    if (!needle) return true;
    return (
      person.name.toLowerCase().includes(needle) ||
      person.username.toLowerCase().includes(needle)
    );
  });

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  return (
    <FixedPopoverMenu
      open={open}
      onClose={() => onDismiss()}
      anchorRef={anchorRef}
      align="start"
      side="above"
      minWidthFloor={260}
    >
      <PopoverMenu
        className={styles['thread-reply-input__people-menu']}
        role="dialog"
        aria-label={attribute.name}
      >
        <div className={styles['thread-reply-input__search']}>
          <SearchInput
            ref={inputRef}
            size="Small"
            placeholder="Search people…"
            aria-label={`Search ${attribute.name}`}
            value={query}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setQuery(event.target.value)
            }
            onClear={() => setQuery('')}
          />
        </div>
        <PopoverMenuScroll maxHeight={280}>
          {people.length === 0 ? (
            <p className={styles['thread-reply-input__people-empty']}>
              No one matches.
            </p>
          ) : (
            people.map((person) => (
              <MenuItem
                key={person.id}
                label={person.name}
                secondaryLabel={`@${person.username}`}
                leadingVisual={
                  <UserAvatar src={person.avatar} alt="" size="20" />
                }
                trailingElement={selectedIds.includes(person.id)}
                onClick={() => onPick(person.id)}
              />
            ))
          )}
        </PopoverMenuScroll>
        {onRemove && <PickerRemoveAction withIcon onRemove={onRemove} />}
      </PopoverMenu>
    </FixedPopoverMenu>
  );
}

function TextValueEditor({
  attribute,
  value,
  open,
  anchorRef,
  onChange,
  onDismiss,
  onRemove,
}: {
  attribute: HubAttribute;
  value: Extract<ComposerAttributeValue, { kind: 'text' }>;
  open: boolean;
  anchorRef: React.RefObject<HTMLButtonElement | null>;
  onChange: (next: ComposerAttributeValue) => void;
  onDismiss: (next?: ComposerAttributeValue) => void;
  onRemove?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  return (
    <FixedPopoverMenu
      open={open}
      onClose={() => onDismiss()}
      anchorRef={anchorRef}
      align="start"
      side="above"
      minWidthFloor={240}
    >
      <PopoverMenu role="dialog" aria-label={attribute.name}>
        <form
          className={styles['thread-reply-input__editor-section']}
          onSubmit={(event) => {
            event.preventDefault();
            onDismiss();
          }}
        >
          <TextInput
            ref={inputRef}
            size="Small"
            label={attribute.name}
            value={value.text}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              onChange({ kind: 'text', text: event.target.value })
            }
          />
        </form>
        {onRemove && <PickerRemoveAction onRemove={onRemove} />}
      </PopoverMenu>
    </FixedPopoverMenu>
  );
}
