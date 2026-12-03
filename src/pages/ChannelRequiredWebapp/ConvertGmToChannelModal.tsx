import { useId, useMemo, useRef, useState, type ChangeEvent } from 'react';
import Modal from '@/components/ui/Modal/Modal';
import Button from '@/components/ui/Button/Button';
import Chip from '@/components/ui/Chip/Chip';
import ErrorMessage from '@/components/ui/ErrorMessage/ErrorMessage';
import FixedPopoverMenu from '@/components/ui/FixedPopoverMenu/FixedPopoverMenu';
import MenuItem from '@/components/ui/MenuItem/MenuItem';
import PopoverMenu from '@/components/ui/PopoverMenu/PopoverMenu';
import SectionNotice from '@/components/ui/SectionNotice/SectionNotice';
import Select from '@/components/ui/Select/Select';
import TextInput from '@/components/ui/TextInput/TextInput';
import ClassificationPill from '@/pages/attribute-system/ClassificationPill';
import type { HubAttribute } from '@/pages/AttributeManagementHub/hubData';
import {
  channelScopedAttributes,
  channelValueLabel,
  slugifyChannelName,
} from '@/pages/AttributeHubTeamSettings/channelViewData';
import { CLASSIFICATION_PICKER_OPTIONS } from '@/pages/AttributeHubTeamSettings/postViewData';
import styles from './ConvertGmToChannelModal.module.scss';

const GM_MEMBERS = 'Hunar Bhalla and Testing Long Name Panda';
const CHANNEL_URL_PREFIX = 'https://community.mattermost.com/core/channels/';

const TEAMS = [
  { id: 'contributors', name: 'Contributors' },
  { id: 'design', name: 'Design' },
] as const;

export type ConvertGmTeamId = (typeof TEAMS)[number]['id'];

const ASKED_ATTR_IDS = ['classification', 'caveat'] as const;

export type ConvertGmVariant =
  | 'fields'
  | 'plain'
  | 'error'
  | 'flagged'
  | 'duplicate';

export interface ConvertGmConfirmResult {
  name: string;
  teamId: ConvertGmTeamId;
  teamName: string;
  values: Record<string, string>;
}

export interface ConvertGmToChannelModalProps {
  variant?: ConvertGmVariant;
  onClose: () => void;
  onConfirm?: (result: ConvertGmConfirmResult) => void;
}

function askedAttributeIds(variant: ConvertGmVariant): readonly string[] {
  switch (variant) {
    case 'plain':
      return [];
    case 'fields':
    case 'error':
    case 'flagged':
    case 'duplicate':
      return ASKED_ATTR_IDS;
    default: {
      const exhaustive: never = variant;
      return exhaustive;
    }
  }
}

function isTeamId(value: string): value is ConvertGmTeamId {
  return TEAMS.some((team) => team.id === value);
}

function AttributeValuePicker({
  attribute,
  valueId,
  onChange,
}: {
  attribute: HubAttribute;
  valueId: string;
  onChange: (valueId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const label = valueId ? channelValueLabel(attribute, valueId) : '';
  const close = () => setOpen(false);
  const pick = (next: string) => {
    onChange(next);
    close();
  };

  const options =
    attribute.id === 'classification'
      ? CLASSIFICATION_PICKER_OPTIONS.map((option) => ({
          id: option.id,
          label: option.label,
        }))
      : attribute.values.map((value) => ({
          id: value.id,
          label: value.label,
        }));

  const triggerClass = [
    styles['convert-modal__value-trigger'],
    !valueId ? styles['convert-modal__value-trigger--placeholder'] : '',
    open ? styles['convert-modal__value-trigger--open'] : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (attribute.id === 'classification') {
    return (
      <>
        <button
          ref={triggerRef}
          type="button"
          className={triggerClass}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={
            valueId ? `Classification: ${label}` : 'Select Classification'
          }
          onClick={() => setOpen(true)}
        >
          {valueId ? (
            <ClassificationPill valueId={valueId} label={label} />
          ) : (
            <span>Select a value</span>
          )}
        </button>
        <FixedPopoverMenu
          open={open}
          onClose={close}
          anchorRef={triggerRef}
          align="start"
          minWidthFloor={200}
        >
          <PopoverMenu aria-label="Classification">
            {options.map((option) => (
              <MenuItem
                key={option.id}
                label={option.label}
                leadingElement={false}
                trailingElement={option.id === valueId}
                onClick={() => pick(option.id)}
              />
            ))}
          </PopoverMenu>
        </FixedPopoverMenu>
      </>
    );
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClass}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={
          valueId ? `${attribute.name}: ${label}` : `Select ${attribute.name}`
        }
        onClick={() => setOpen(true)}
      >
        {valueId ? (
          <Chip size="Medium">{label}</Chip>
        ) : (
          <span>Select a value</span>
        )}
      </button>
      <FixedPopoverMenu
        open={open}
        onClose={close}
        anchorRef={triggerRef}
        align="start"
        minWidthFloor={200}
      >
        <PopoverMenu aria-label={attribute.name}>
          {options.map((option) => (
            <MenuItem
              key={option.id}
              label={option.label}
              leadingElement={false}
              trailingElement={option.id === valueId}
              onClick={() => pick(option.id)}
            />
          ))}
        </PopoverMenu>
      </FixedPopoverMenu>
    </>
  );
}

export default function ConvertGmToChannelModal({
  variant = 'fields',
  onClose,
  onConfirm,
}: ConvertGmToChannelModalProps) {
  const nameErrorId = useId();
  const submitErrorId = useId();
  const slugInputRef = useRef<HTMLInputElement>(null);

  const askedIds = useMemo(() => askedAttributeIds(variant), [variant]);

  const requiredAttributes = useMemo(() => {
    const byId = new Map(
      channelScopedAttributes().map((attribute) => [attribute.id, attribute]),
    );
    return askedIds
      .map((id) => byId.get(id))
      .filter((attribute): attribute is HubAttribute => Boolean(attribute));
  }, [askedIds]);

  const [teamId, setTeamId] = useState<ConvertGmTeamId>('contributors');
  const [name, setName] = useState(
    variant === 'duplicate' ? 'town-square' : '',
  );
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugDraft, setSlugDraft] = useState('');
  const [editingUrl, setEditingUrl] = useState(false);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(ASKED_ATTR_IDS.map((id) => [id, ''])),
  );
  const [submitError, setSubmitError] = useState(false);
  const [nameError, setNameError] = useState(false);

  const slug = slugTouched ? slugDraft : slugifyChannelName(name);
  const teamName =
    TEAMS.find((team) => team.id === teamId)?.name ?? 'Contributors';

  const allAskedSet = useMemo(
    () =>
      requiredAttributes.every((attribute) =>
        Boolean(values[attribute.id]?.trim()),
      ),
    [requiredAttributes, values],
  );

  const canConvert = name.trim() !== '' && allAskedSet;
  const asksForValues = requiredAttributes.length > 0;

  const startUrlEdit = () => {
    if (!slugTouched) {
      setSlugDraft(slugifyChannelName(name));
    }
    setEditingUrl(true);
    requestAnimationFrame(() => slugInputRef.current?.focus());
  };

  const handleConfirm = () => {
    if (!canConvert) return;
    if (variant === 'error') {
      setSubmitError(true);
      return;
    }
    if (variant === 'duplicate') {
      setNameError(true);
      return;
    }
    onConfirm?.({
      name: name.trim(),
      teamId,
      teamName,
      values,
    });
  };

  return (
    <div className={styles['convert-modal']} role="presentation">
      <button
        type="button"
        className={styles['convert-modal__scrim']}
        aria-label="Close"
        onClick={onClose}
      />
      <div className={styles['convert-modal__dialog']}>
        <Modal
          size="Small"
          title="Convert to Private Channel"
          onClose={onClose}
          footer={
            <>
              <Button emphasis="Tertiary" onClick={onClose}>
                Cancel
              </Button>
              <Button
                emphasis="Primary"
                disabled={!canConvert}
                onClick={handleConfirm}
              >
                Convert to private channel
              </Button>
            </>
          }
        >
          <div className={styles['convert-modal__body']}>
            <SectionNotice
              type="Info"
              title="Conversation history will be visible to any channel members"
              description={`You are about to convert the Group Message with ${GM_MEMBERS} to a Channel. This cannot be undone.`}
            />

            {submitError && (
              <div id={submitErrorId}>
                <ErrorMessage message="Couldn't convert this group message. It is still a group message." />
              </div>
            )}

            <Select
              label="Team"
              value={teamId}
              onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                if (isTeamId(event.target.value)) {
                  setTeamId(event.target.value);
                }
              }}
            >
              {TEAMS.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </Select>

            <div className={styles['convert-modal__name-block']}>
              <TextInput
                placeholder="Channel name"
                aria-label="Channel name"
                value={name}
                autoFocus
                invalid={nameError}
                aria-describedby={nameError ? nameErrorId : undefined}
                onChange={(event: ChangeEvent<HTMLInputElement>) => {
                  setName(event.target.value);
                  if (nameError) setNameError(false);
                }}
              />
              <p className={styles['convert-modal__url']}>
                <span>URL: {CHANNEL_URL_PREFIX}</span>
                {editingUrl ? (
                  <input
                    ref={slugInputRef}
                    className={styles['convert-modal__url-input']}
                    value={slug}
                    aria-label="Channel URL"
                    onChange={(event) => {
                      setSlugTouched(true);
                      setSlugDraft(slugifyChannelName(event.target.value));
                    }}
                  />
                ) : (
                  <span>{slug}</span>
                )}
                <button
                  type="button"
                  className={styles['convert-modal__url-edit']}
                  onClick={startUrlEdit}
                >
                  Edit
                </button>
              </p>
              {nameError && (
                <div id={nameErrorId}>
                  <ErrorMessage message="A channel with that name already exists on this team." />
                </div>
              )}
            </div>

            {asksForValues && (
              <section
                className={styles['convert-modal__attrs']}
                aria-label="Channel attributes"
              >
                <h3 className={styles['convert-modal__attrs-title']}>
                  Channel attributes
                </h3>
                {requiredAttributes.map((attribute) => (
                  <div
                    key={attribute.id}
                    className={styles['convert-modal__attr-row']}
                  >
                    <span className={styles['convert-modal__attr-label']}>
                      {attribute.name}
                    </span>
                    <div className={styles['convert-modal__attr-value']}>
                      <AttributeValuePicker
                        attribute={attribute}
                        valueId={values[attribute.id] ?? ''}
                        onChange={(next) =>
                          setValues((current) => ({
                            ...current,
                            [attribute.id]: next,
                          }))
                        }
                      />
                    </div>
                  </div>
                ))}
              </section>
            )}
          </div>
        </Modal>
      </div>
    </div>
  );
}
