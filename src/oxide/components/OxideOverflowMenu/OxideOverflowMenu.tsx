import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import { PortalMenu, useOverlayRoot } from '@mattermost/compass-proto';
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
  const root = useOverlayRoot();
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);

  // OxidePrototype may shrink the phone with a transform. PortalMenu places
  // the menu from on-screen rects, so it gets an unscaled layer over the
  // phone screen to work in, and the menu is zoomed back to the phone's size.
  useLayoutEffect(() => {
    if (!open || !root || root.offsetWidth === 0) return;
    setScale(root.getBoundingClientRect().width / root.offsetWidth);
  }, [open, root]);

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
      {root
        ? createPortal(
            <div
              ref={setStage}
              className={styles['oxide-overflow-menu__stage']}
              style={{ '--oxide-stage-scale': scale } as CSSProperties}
            />,
            root,
          )
        : null}
      <PortalMenu
        container={stage}
        open={open}
        anchorRef={anchorRef}
        align="end"
        label={label}
        onClose={() => setOpen(false)}
      >
        <div className={styles['oxide-overflow-menu']} style={{ zoom: scale }}>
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
