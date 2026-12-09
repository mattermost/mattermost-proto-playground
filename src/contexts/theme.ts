import { createContext, useContext } from 'react';

export type ThemeId = 'denim' | 'sapphire' | 'quartz' | 'indigo' | 'onyx';

export const THEME_IDS: ThemeId[] = [
  'denim',
  'sapphire',
  'quartz',
  'indigo',
  'onyx',
];

export type LightThemeId = 'denim' | 'sapphire' | 'quartz';
export type DarkThemeId = 'indigo' | 'onyx';

/** Themes grouped by appearance; used by the header selector's "Sync with OS" mode. */
export const LIGHT_THEME_IDS: LightThemeId[] = ['denim', 'sapphire', 'quartz'];
export const DARK_THEME_IDS: DarkThemeId[] = ['indigo', 'onyx'];

export const DEFAULT_LIGHT_THEME: LightThemeId = 'denim';
export const DEFAULT_DARK_THEME: DarkThemeId = 'onyx';

export interface ThemeContextValue {
  /** The theme currently applied to the document (resolved from the OS when syncing). */
  theme: ThemeId;
  /** Pick a theme manually. Turns off OS sync. */
  setTheme: (theme: ThemeId) => void;
  syncWithOs: boolean;
  setSyncWithOs: (sync: boolean) => void;
  /** Theme used when the OS is in light mode and sync is on. */
  lightTheme: LightThemeId;
  setLightTheme: (theme: LightThemeId) => void;
  /** Theme used when the OS is in dark mode and sync is on. */
  darkTheme: DarkThemeId;
  setDarkTheme: (theme: DarkThemeId) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
