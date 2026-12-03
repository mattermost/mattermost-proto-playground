import { useRef, useState } from 'react';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import FixedPopoverMenu from '@/components/ui/FixedPopoverMenu/FixedPopoverMenu';
import PopoverMenu from '@/components/ui/PopoverMenu/PopoverMenu';
import MenuItem from '@/components/ui/MenuItem/MenuItem';
import Icon from '@/components/ui/Icon/Icon';
import ClassificationPill, { ClassificationDot } from '@/pages/attribute-system/ClassificationPill';
import { pillId, type Level } from './valueBoundsModel';
import styles from './ClassificationPicker.module.scss';

export interface ClassificationPickerProps {
  value: Level | null;
  /**
   * Only the levels a write would accept. Levels outside the limit or the
   * raise/lower window are left out entirely, with no trace.
   */
  options: Level[];
  onChange: (next: Level) => void;
  placeholder?: string;
  id?: string;
  /** `pill`: the pill itself is the trigger, for read-style rows such as channel Info. */
  variant?: 'field' | 'pill';
  /** Pill variant only: tint the row red, like an empty required value. */
  invalid?: boolean;
}

export default function ClassificationPicker({
  value,
  options,
  onChange,
  placeholder = 'Select a classification',
  id,
  variant = 'field',
  invalid = false,
}: ClassificationPickerProps) {
  const pill = variant === 'pill';
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <div className={styles['picker']}>
      <button
        id={id}
        ref={triggerRef}
        type="button"
        className={[
          styles['picker__trigger'],
          pill ? styles['picker__trigger--pill'] : '',
          pill && invalid ? styles['picker__trigger--invalid'] : '',
          open ? styles['picker__trigger--open'] : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Classification: ${value ?? 'not set'}`}
        onClick={() => setOpen((o) => !o)}
      >
        {value ? (
          <ClassificationPill
            valueId={pillId(value)}
            label={value}
            size={pill ? undefined : 'Medium'}
          />
        ) : (
          <span className={styles['picker__placeholder']}>{placeholder}</span>
        )}
        {!pill && (
          <span className={styles['picker__chevron']}>
            <Icon size="16" glyph={<ChevronDownIcon />} />
          </span>
        )}
      </button>
      <FixedPopoverMenu
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={triggerRef}
        align="start"
      >
        <PopoverMenu aria-label="Classification">
          {[...options].reverse().map((level) => (
            <MenuItem
              key={level}
              label={level}
              leadingElement
              leadingVisual={<ClassificationDot valueId={pillId(level)} />}
              trailingElement={level === value}
              onClick={() => {
                onChange(level);
                setOpen(false);
              }}
            />
          ))}
        </PopoverMenu>
      </FixedPopoverMenu>
    </div>
  );
}
