import { useRef, useState, type ReactNode } from 'react';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import { PortalMenu } from '@mattermost/compass-proto';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import { OxideIconButton, type OxideIconButtonTone } from '../OxideIconButton';
import styles from './OxideOverflowMenu.module.scss';

export interface OxideMenuAction {
  label: string;
  /** Optional compass-icons glyph (channel `…` menu rows have one). */
  glyph?: ReactNode;
  destructive?: boolean;
  onClick: () => void;
}

export interface OxideOverflowMenuProps {
  items: OxideMenuAction[];
  /** Accessible name of the trigger. Default "More". */
  label?: string;
  tone?: OxideIconButtonTone;
}

/**
 * The `…` header button and its dropdown (Material `DropdownMenu` / SwiftUI
 * `Menu`): Compass `MenuItem` rows in a `PortalMenu` that stays inside the
 * phone.
 */
export default function OxideOverflowMenu({
  items,
  label = 'More',
  tone = 'header',
}: OxideOverflowMenuProps) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const hasGlyphs = items.some((item) => item.glyph);

  return (
    <>
      <OxideIconButton
        ref={anchorRef}
        glyph={<DotsHorizontalIcon />}
        label={label}
        tone={tone}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      />
      <PortalMenu
        open={open}
        anchorRef={anchorRef}
        align="end"
        label={label}
        onClose={() => setOpen(false)}
      >
        <div className={styles['oxide-overflow-menu']}>
          {items.map((item) => (
            <MenuItem
              key={item.label}
              role="menuitem"
              label={item.label}
              destructive={item.destructive}
              leadingElement={hasGlyphs}
              leadingVisual={
                item.glyph ? <Icon glyph={item.glyph} /> : undefined
              }
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
            />
          ))}
        </div>
      </PortalMenu>
    </>
  );
}
