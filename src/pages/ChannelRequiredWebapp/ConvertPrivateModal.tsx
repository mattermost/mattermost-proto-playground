import { useMemo, useRef, useState } from 'react';
import Modal from '@/components/ui/Modal/Modal';
import Button from '@/components/ui/Button/Button';
import Chip from '@/components/ui/Chip/Chip';
import FixedPopoverMenu from '@/components/ui/FixedPopoverMenu/FixedPopoverMenu';
import MenuItem from '@/components/ui/MenuItem/MenuItem';
import PopoverMenu from '@/components/ui/PopoverMenu/PopoverMenu';
import ClassificationPill from '@/pages/attribute-system/ClassificationPill';
import type { HubAttribute } from '@/pages/AttributeManagementHub/hubData';
import { channelValueLabel } from '@/pages/AttributeHubTeamSettings/channelViewData';
import { CLASSIFICATION_PICKER_OPTIONS } from '@/pages/AttributeHubTeamSettings/postViewData';
import {
  requiredAttributesFor,
  requiredValuesComplete,
  type ConvertPrivateVariant,
} from './requiredChannelAttributes';
import styles from './ConvertPrivateModal.module.scss';

const CHANNEL_DISPLAY_NAME = 'Hellohello';

export interface ConvertPrivateModalProps {
  channelName?: string;
  variant?: ConvertPrivateVariant;
  /** Cover the viewport. Use when the dialog is portaled out of a clipped parent. */
  fixed?: boolean;
  onClose: () => void;
  onConfirm?: (values: Record<string, string>) => void;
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

export function RequiredAttributeFields({
  variant,
  values,
  onChange,
  heading = false,
}: {
  variant: ConvertPrivateVariant;
  values: Record<string, string>;
  onChange: (attributeId: string, valueId: string) => void;
  heading?: boolean;
}) {
  const attributes = useMemo(() => requiredAttributesFor(variant), [variant]);
  if (attributes.length === 0) return null;

  return (
    <section
      className={styles['convert-modal__attrs']}
      aria-label="Channel attributes"
    >
      {heading && (
        <h3 className={styles['convert-modal__attrs-title']}>
          Channel attributes
        </h3>
      )}
      <div className={styles['convert-modal__attrs-rows']}>
        {attributes.map((attribute) => (
          <div key={attribute.id} className={styles['convert-modal__attr-row']}>
            <span className={styles['convert-modal__attr-label']}>
              {attribute.name}
            </span>
            <div className={styles['convert-modal__attr-value']}>
              <AttributeValuePicker
                attribute={attribute}
                valueId={values[attribute.id] ?? ''}
                onChange={(next) => onChange(attribute.id, next)}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function ConvertPrivateModal({
  channelName = CHANNEL_DISPLAY_NAME,
  variant = 'fields',
  fixed = false,
  onClose,
  onConfirm,
}: ConvertPrivateModalProps) {
  const attributes = useMemo(() => requiredAttributesFor(variant), [variant]);
  const [values, setValues] = useState<Record<string, string>>({});
  const complete = requiredValuesComplete(attributes, values);

  const handleConfirm = () => {
    if (!complete) return;
    onConfirm?.(values);
    onClose();
  };

  return (
    <div
      className={[
        styles['convert-modal'],
        fixed ? styles['convert-modal--fixed'] : '',
      ]
        .filter(Boolean)
        .join(' ')}
      role="presentation"
    >
      <button
        type="button"
        className={styles['convert-modal__scrim']}
        aria-label="Close convert confirmation"
        onClick={onClose}
      />
      <div className={styles['convert-modal__dialog']}>
        <Modal
          size="Small"
          title={`Convert ${channelName} to a private channel?`}
          headerDivider={false}
          footerDivider={false}
          onClose={onClose}
          footer={
            <div className={styles['convert-modal__footer']}>
              <Button emphasis="Tertiary" onClick={onClose}>
                No, cancel
              </Button>
              <Button
                emphasis="Primary"
                disabled={!complete}
                onClick={handleConfirm}
              >
                Yes, convert to private channel
              </Button>
            </div>
          }
        >
          <div className={styles['convert-modal__body']}>
            <p className={styles['convert-modal__copy']}>
              When you convert <strong>{channelName}</strong> to a private
              channel, history and membership are preserved. Publicly shared
              files remain accessible to anyone with the link. Membership in a
              private channel is by invitation only.
            </p>
            <RequiredAttributeFields
              variant={variant}
              values={values}
              heading
              onChange={(attributeId, next) =>
                setValues((current) => ({
                  ...current,
                  [attributeId]: next,
                }))
              }
            />
            <p className={styles['convert-modal__copy']}>
              Are you sure you want to convert <strong>{channelName}</strong> to
              a private channel?
            </p>
          </div>
        </Modal>
      </div>
    </div>
  );
}
