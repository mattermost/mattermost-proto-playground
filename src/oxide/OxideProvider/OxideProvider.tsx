import { useMemo, useState, type ReactNode } from 'react';
import { DARK_THEME_IDS, useTheme, type ThemeId } from '@/contexts/theme';
import {
  OxideContext,
  featureGatesFor,
  visiblePosture,
  type OxideContextValue,
  type OxideNetworkMode,
  type OxideNetworkPosture,
  type OxidePlatform,
} from './oxideContext';
import styles from './OxideProvider.module.scss';

/**
 * Themes whose sidebar header is light. Oxide flips Home chrome (tab bar,
 * glass) to its light scheme on these (`sidebarHeaderIsDark` in Theme.kt).
 */
const LIGHT_SIDEBAR_THEMES: ThemeId[] = ['quartz'];

export interface OxideProviderProps {
  /** Native shell to draw. Default `android` (Oxide is Android-first). */
  platform?: OxidePlatform;
  /** Network posture from the core. Default `good`. */
  posture?: OxideNetworkPosture;
  /**
   * Lets screens change the posture (the Network mode sheet). Omit to keep
   * the posture under the prototype's top-nav control only.
   */
  onPostureChange?: (posture: OxideNetworkPosture) => void;
  children?: ReactNode;
}

/**
 * Root of every Oxide prototype. Provides the platform and network posture
 * to all kit components and defines the Oxide brand tokens (`--oxide-*`).
 * Wrap the whole prototype (phone included) in it.
 */
export default function OxideProvider({
  platform = 'android',
  posture = 'good',
  onPostureChange,
  children,
}: OxideProviderProps) {
  const { theme } = useTheme();
  const [mode, setMode] = useState<OxideNetworkMode>('auto');
  const value = useMemo<OxideContextValue>(
    () => ({
      platform,
      posture,
      shownPosture: visiblePosture(posture, mode),
      gates: featureGatesFor(posture, mode),
      mode,
      setMode,
      setPosture: onPostureChange,
    }),
    [platform, posture, mode, onPostureChange],
  );

  return (
    <OxideContext.Provider value={value}>
      <div
        className={styles['oxide-provider']}
        data-oxide-platform={platform}
        data-oxide-sidebar={
          LIGHT_SIDEBAR_THEMES.includes(theme) ? 'light' : 'dark'
        }
        data-oxide-canvas={
          (DARK_THEME_IDS as ThemeId[]).includes(theme) ? 'dark' : 'light'
        }
      >
        {children}
      </div>
    </OxideContext.Provider>
  );
}
