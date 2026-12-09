import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DARK_THEME_IDS,
  DEFAULT_DARK_THEME,
  DEFAULT_LIGHT_THEME,
  LIGHT_THEME_IDS,
  THEME_IDS,
  ThemeContext,
  type DarkThemeId,
  type LightThemeId,
  type ThemeId,
} from './theme';

const STORAGE_KEY = 'proto-playground-theme';
const SYNC_KEY = `${STORAGE_KEY}-sync-os`;
const LIGHT_KEY = `${STORAGE_KEY}-light`;
const DARK_KEY = `${STORAGE_KEY}-dark`;
const DARK_QUERY = '(prefers-color-scheme: dark)';

function readChoice<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  if (typeof window === 'undefined') return fallback;
  const stored = localStorage.getItem(key);
  return stored && allowed.includes(stored as T) ? (stored as T) : fallback;
}

function getOsPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(DARK_QUERY).matches
  );
}

function applyTheme(theme: ThemeId) {
  document.documentElement.setAttribute('data-theme', theme);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [manualTheme, setManualTheme] = useState<ThemeId>(() =>
    readChoice(STORAGE_KEY, THEME_IDS, 'denim'),
  );
  const [syncWithOs, setSyncState] = useState(
    () =>
      typeof window !== 'undefined' &&
      localStorage.getItem(SYNC_KEY) === 'true',
  );
  const [lightTheme, setLightState] = useState<LightThemeId>(() =>
    readChoice(LIGHT_KEY, LIGHT_THEME_IDS, DEFAULT_LIGHT_THEME),
  );
  const [darkTheme, setDarkState] = useState<DarkThemeId>(() =>
    readChoice(DARK_KEY, DARK_THEME_IDS, DEFAULT_DARK_THEME),
  );
  const [osPrefersDark, setOsPrefersDark] = useState(getOsPrefersDark);

  const theme: ThemeId = syncWithOs
    ? osPrefersDark
      ? darkTheme
      : lightTheme
    : manualTheme;

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(DARK_QUERY);
    const handleChange = (e: MediaQueryListEvent) =>
      setOsPrefersDark(e.matches);
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    function handleStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY) {
        setManualTheme(readChoice(STORAGE_KEY, THEME_IDS, 'denim'));
      } else if (e.key === SYNC_KEY) {
        setSyncState(e.newValue === 'true');
      } else if (e.key === LIGHT_KEY) {
        setLightState(
          readChoice(LIGHT_KEY, LIGHT_THEME_IDS, DEFAULT_LIGHT_THEME),
        );
      } else if (e.key === DARK_KEY) {
        setDarkState(readChoice(DARK_KEY, DARK_THEME_IDS, DEFAULT_DARK_THEME));
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setSyncWithOs = useCallback((next: boolean) => {
    setSyncState(next);
    localStorage.setItem(SYNC_KEY, String(next));
  }, []);

  const setTheme = useCallback(
    (next: ThemeId) => {
      setManualTheme(next);
      localStorage.setItem(STORAGE_KEY, next);
      setSyncWithOs(false);
    },
    [setSyncWithOs],
  );

  const setLightTheme = useCallback((next: LightThemeId) => {
    setLightState(next);
    localStorage.setItem(LIGHT_KEY, next);
  }, []);

  const setDarkTheme = useCallback((next: DarkThemeId) => {
    setDarkState(next);
    localStorage.setItem(DARK_KEY, next);
  }, []);

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      syncWithOs,
      setSyncWithOs,
      lightTheme,
      setLightTheme,
      darkTheme,
      setDarkTheme,
    }),
    [
      theme,
      setTheme,
      syncWithOs,
      setSyncWithOs,
      lightTheme,
      setLightTheme,
      darkTheme,
      setDarkTheme,
    ],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
