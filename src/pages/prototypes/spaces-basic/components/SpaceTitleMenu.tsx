import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Dropdown } from '@mattermost/compass-ui/components/dropdown';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import {
  PopoverMenu,
  PopoverMenuDivider,
} from '@mattermost/compass-ui/components/popover-menu';
import { useOutsideClose } from '@/hooks/useOutsideClose';
import styles from './SpaceTitleMenu.module.scss';

export interface SpaceMenuOption {
  key: string;
  label: string;
  glyph: ReactNode;
  onSelect: () => void;
  destructive?: boolean;
  /** Draws a divider above this option. */
  dividerBefore?: boolean;
}

export interface SpaceTitleMenuProps {
  name: string;
  options: SpaceMenuOption[];
}

/**
 * The Space's name as the page heading. Clicking it opens the Space menu,
 * like a channel name opens the channel menu.
 */
export function SpaceTitleMenu({ name, options }: SpaceTitleMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useOutsideClose(ref, open, close);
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

  return (
    <div className={styles['space-title']} ref={ref}>
      <h1 className={styles['space-title__heading']}>
        <Dropdown
          size="x-large"
          className={styles['space-title__trigger']}
          isOpen={open}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {name}
        </Dropdown>
      </h1>
      <div className={styles['space-title__menu']}>
        <PopoverMenu open={open} role="menu" aria-label={`${name} menu`}>
          {options.map((option) => (
            <div key={option.key} role="none">
              {option.dividerBefore ? <PopoverMenuDivider /> : null}
              <MenuItem
                role="menuitem"
                label={option.label}
                leadingVisual={<Icon glyph={option.glyph} />}
                destructive={option.destructive}
                onClick={() => {
                  setOpen(false);
                  option.onSelect();
                }}
              />
            </div>
          ))}
        </PopoverMenu>
      </div>
    </div>
  );
}
