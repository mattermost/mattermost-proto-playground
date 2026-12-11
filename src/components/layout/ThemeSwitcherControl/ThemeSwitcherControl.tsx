import { useState, useRef } from 'react';
import PaletteOutlineIcon from '@mattermost/compass-icons/components/palette-outline';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import CheckIcon from '@mattermost/compass-icons/components/check';
import {
  DARK_THEME_IDS,
  LIGHT_THEME_IDS,
  useTheme,
  type ThemeId,
} from '@/contexts/theme';
import { useOutsideClose } from '@/hooks/useOutsideClose';
import styles from './ThemeSwitcherControl.module.scss';

const THEME_LABELS: Record<ThemeId, string> = {
  denim: 'Denim',
  sapphire: 'Sapphire',
  quartz: 'Quartz',
  indigo: 'Indigo',
  onyx: 'Onyx',
};

export default function ThemeSwitcherControl() {
  const {
    theme,
    setTheme,
    syncWithOs,
    setSyncWithOs,
    lightTheme,
    setLightTheme,
    darkTheme,
    setDarkTheme,
  } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useOutsideClose(ref, open, () => setOpen(false));

  // With OS sync on, each group has its own selection; otherwise one theme is selected overall.
  const isSelected = (id: ThemeId) =>
    syncWithOs ? id === lightTheme || id === darkTheme : id === theme;

  function pick(id: ThemeId) {
    if (syncWithOs) {
      // Keep the menu open so both groups can be set.
      if ((LIGHT_THEME_IDS as ThemeId[]).includes(id)) {
        setLightTheme(id as (typeof LIGHT_THEME_IDS)[number]);
      } else {
        setDarkTheme(id as (typeof DARK_THEME_IDS)[number]);
      }
    } else {
      setTheme(id);
      setOpen(false);
    }
  }

  function renderGroup(label: string, ids: ThemeId[]) {
    return (
      <li role="none">
        <ul
          role="group"
          aria-label={label}
          className={styles['theme-switcher-control__group']}
        >
          <li
            role="presentation"
            aria-hidden="true"
            className={styles['theme-switcher-control__group-label']}
          >
            {label}
          </li>
          {ids.map((id) => (
            <li key={id} role="none">
              <button
                role="menuitemradio"
                aria-checked={isSelected(id)}
                type="button"
                className={[
                  styles['theme-switcher-control__option'],
                  isSelected(id)
                    ? styles['theme-switcher-control__option--active']
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => pick(id)}
              >
                {THEME_LABELS[id]}
                {isSelected(id) && <CheckIcon size={16} />}
              </button>
            </li>
          ))}
        </ul>
      </li>
    );
  }

  return (
    <div ref={ref} className={styles['theme-switcher-control']}>
      <button
        type="button"
        className={styles['theme-switcher-control__trigger']}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <PaletteOutlineIcon size={16} />
        <span>Theme</span>
        <ChevronDownIcon size={16} />
      </button>
      {open && (
        <ul className={styles['theme-switcher-control__menu']} role="menu">
          <li role="none">
            <button
              role="menuitemcheckbox"
              aria-checked={syncWithOs}
              type="button"
              className={styles['theme-switcher-control__sync']}
              onClick={() => setSyncWithOs(!syncWithOs)}
            >
              <span
                className={[
                  styles['theme-switcher-control__checkbox'],
                  syncWithOs
                    ? styles['theme-switcher-control__checkbox--checked']
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-hidden="true"
              >
                {syncWithOs && <CheckIcon size={12} />}
              </span>
              Sync with OS
            </button>
          </li>
          <li
            role="separator"
            className={styles['theme-switcher-control__separator']}
          />
          {renderGroup('Light', LIGHT_THEME_IDS)}
          <li
            role="separator"
            className={styles['theme-switcher-control__separator']}
          />
          {renderGroup('Dark', DARK_THEME_IDS)}
        </ul>
      )}
    </div>
  );
}
