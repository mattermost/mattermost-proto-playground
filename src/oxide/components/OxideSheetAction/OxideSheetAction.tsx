import type { ReactNode } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import { cx } from '../../utils/cx';
import styles from './OxideSheetAction.module.scss';

export interface OxideSheetActionProps {
  label: ReactNode;
  /** compass-icons glyph in the 24 leading slot. */
  glyph?: ReactNode;
  /** A person's `UserAvatar` (size 24) in the leading slot, instead of a glyph. */
  avatar?: ReactNode;
  /** Muted line under the label (or a value, like a setting's current choice). */
  detail?: ReactNode;
  /** Trailing content: a check, a `Switch`, a chevron. */
  trailing?: ReactNode;
  destructive?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

/**
 * One row in a bottom sheet (`SheetActionRow`, 52 min height, 20 inset):
 * a Compass `MenuItem` sized for touch.
 */
export default function OxideSheetAction({
  label,
  glyph,
  avatar,
  detail,
  trailing,
  destructive,
  selected,
  disabled,
  onClick,
}: OxideSheetActionProps) {
  return (
    <MenuItem
      className={cx(
        styles['oxide-sheet-action'],
        selected && styles['oxide-sheet-action--selected'],
      )}
      label={label}
      secondaryLabel={detail}
      leadingElement={!!(glyph || avatar)}
      leadingVisual={
        avatar ?? (glyph ? <Icon glyph={glyph} size="24" /> : undefined)
      }
      trailingElement={!!trailing}
      trailingVisual={trailing}
      destructive={destructive}
      disabled={disabled}
      aria-current={selected ? 'true' : undefined}
      onClick={onClick}
    />
  );
}
