import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import {
  PopoverMenu,
  PopoverMenuDivider,
  PopoverMenuTitle,
} from '@mattermost/compass-ui/components/popover-menu';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import PencilOutlineIcon from '@mattermost/compass-icons/components/pencil-outline';
import { useOutsideClose } from '@/hooks/useOutsideClose';
import type { StatusColor, StatusOption } from '../spacesBasicData';
import styles from './StatusPicker.module.scss';

const pillClass = (color: StatusColor) =>
  `${styles['status-picker__pill']} ${styles[`status-picker__pill--${color}`]}`;

/** A colored dot for a status, used in the pill, the menu and the editor. */
export function StatusDot({ color }: { color: StatusColor }) {
  return (
    <span
      className={`${styles['status-picker__dot']} ${
        styles[`status-picker__dot--${color}`]
      }`}
      aria-hidden
    />
  );
}

/** A read-only status pill, e.g. a playbook run's status. */
export function StatusPill({
  color,
  label,
}: {
  color: StatusColor;
  label: string;
}) {
  return (
    <span className={pillClass(color)}>
      <StatusDot color={color} />
      {label}
    </span>
  );
}

export interface StatusPickerProps {
  statuses: StatusOption[];
  value: string | null;
  /** Owners pick the status. Everyone else sees the pill only. */
  editable: boolean;
  onChange: (id: string | null) => void;
  /** Opens the status editor. Omit to hide Edit statuses. */
  onEdit?: () => void;
}

/**
 * The Space's status as a colored pill. Owners open it to pick another
 * status, clear it, or edit the list of statuses.
 */
export function StatusPicker({
  statuses,
  value,
  editable,
  onChange,
  onEdit,
}: StatusPickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useOutsideClose(ref, open, close);
  // Escape closes the menu and puts focus back on the pill.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      ref.current?.querySelector('button')?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
  const current = statuses.find((status) => status.id === value);

  if (!editable) {
    return current ? (
      <StatusPill color={current.color} label={current.label} />
    ) : null;
  }

  const pick = (id: string | null) => {
    setOpen(false);
    onChange(id);
  };

  return (
    <div className={styles['status-picker']} ref={ref}>
      <button
        type="button"
        className={`${pillClass(current?.color ?? 'neutral')} ${
          styles['status-picker__pill--button']
        } ${current ? '' : styles['status-picker__pill--empty']}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Status: ${current?.label ?? 'none'}. Change status`}
        onClick={() => setOpen((prev) => !prev)}
      >
        {current ? <StatusDot color={current.color} /> : null}
        {current?.label ?? 'Set status'}
        <Icon glyph={<ChevronDownIcon />} size="12" />
      </button>
      <div className={styles['status-picker__menu']}>
        <PopoverMenu open={open} role="menu" aria-label="Status">
          <PopoverMenuTitle>Status</PopoverMenuTitle>
          <PopoverMenuDivider />
          {statuses.map((status) => (
            <MenuItem
              key={status.id}
              role="menuitemradio"
              aria-checked={status.id === value}
              label={status.label}
              secondaryLabel={status.finished ? 'Finished' : undefined}
              leadingVisual={<StatusDot color={status.color} />}
              trailingElement={status.id === value}
              onClick={() => pick(status.id)}
            />
          ))}
          <MenuItem
            role="menuitemradio"
            aria-checked={value === null}
            label="No status"
            leadingElement={false}
            trailingElement={value === null}
            onClick={() => pick(null)}
          />
          {onEdit ? (
            <>
              <PopoverMenuDivider />
              <MenuItem
                role="menuitem"
                label="Edit statuses"
                leadingVisual={<Icon glyph={<PencilOutlineIcon />} />}
                onClick={() => {
                  setOpen(false);
                  onEdit();
                }}
              />
            </>
          ) : null}
        </PopoverMenu>
      </div>
    </div>
  );
}
