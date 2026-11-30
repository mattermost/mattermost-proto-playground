import { useState, type ReactNode } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import CloseIcon from '@mattermost/compass-icons/components/close';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import dash from './Dashboard.module.scss';

/**
 * An "Add" button under a list. It opens the choices in place, each with a
 * line that says what it is, and picking one adds it straight away.
 */
export function InlinePick({
  action,
  hint,
  create,
  open: openProp,
  onClose,
  options,
  onPick,
}: {
  /** Set to open the list from elsewhere, e.g. a ⋯ menu item. Hides the button. */
  open?: boolean;
  onClose?: () => void;
  action: string;
  /** One line above the choices: where they come from. */
  hint: string;
  /** A last row that opens a form for something not in the list. */
  create?: {
    label: string;
    detail: string;
    render: (close: () => void) => ReactNode;
  };
  options: {
    value: string;
    label: string;
    secondaryLabel?: string;
    icon?: ReactNode;
  }[];
  onPick: (value: string) => void;
}) {
  const [openState, setOpenState] = useState(false);
  const controlled = openProp !== undefined;
  const open = controlled ? openProp : openState;
  const setOpen = (next: boolean) => {
    if (controlled) {
      if (!next) onClose?.();
    } else setOpenState(next);
  };
  const [creating, setCreating] = useState(false);
  if (options.length === 0 && !create && !controlled) return null;
  if (creating && create) {
    return create.render(() => {
      setCreating(false);
      setOpen(false);
    });
  }
  if (!open) {
    if (controlled) return null;
    return (
      <div className={dash['dashboard__add']}>
        <Button
          emphasis="tertiary"
          size="small"
          leadingIcon={<Icon glyph={<PlusIcon />} />}
          onClick={() => setOpen(true)}
        >
          {action}
        </Button>
      </div>
    );
  }
  return (
    <div className={dash['dashboard__pick']} role="group" aria-label={action}>
      <div className={dash['dashboard__pick-header']}>
        <span className={dash['dashboard__pick-hint']}>{hint}</span>
        <IconButton
          size="x-small"
          icon={<CloseIcon />}
          aria-label="Cancel"
          onClick={() => setOpen(false)}
        />
      </div>
      {options.length === 0 && !create ? (
        <p className={dash['dashboard__pick-empty']}>
          Everything here is already in this Space.
        </p>
      ) : null}
      {options.map((option) => (
        <MenuItem
          key={option.value}
          label={option.label}
          secondaryLabel={option.secondaryLabel}
          leadingVisual={option.icon}
          leadingElement={Boolean(option.icon)}
          onClick={() => {
            onPick(option.value);
            setOpen(false);
          }}
        />
      ))}
      {create ? (
        <MenuItem
          label={create.label}
          secondaryLabel={create.detail}
          leadingVisual={<Icon glyph={<PlusIcon />} />}
          onClick={() => setCreating(true)}
        />
      ) : null}
    </div>
  );
}
