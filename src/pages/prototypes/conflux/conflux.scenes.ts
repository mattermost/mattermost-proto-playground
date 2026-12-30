/** Scene-switcher entry points of the Conflux prototype. */
export type SceneId =
  'space-home' | 'no-home' | 'page' | 'nested-page' | 'share';

export const SCENES: { id: SceneId; label: string }[] = [
  { id: 'space-home', label: 'Space home' },
  { id: 'no-home', label: 'No home page' },
  { id: 'page', label: 'Page' },
  { id: 'nested-page', label: 'Subpage' },
  { id: 'share', label: 'Share' },
];

/** The page each entry point opens; the space's home opens none. */
export const SCENE_PAGE: Record<SceneId, string | undefined> = {
  'space-home': undefined,
  'no-home': undefined,
  page: 'onboarding',
  'nested-page': 'release',
  share: 'release',
};

/**
 * The space's home page, as "Set as space home" sets it: opening the space
 * shows it under the space's hero, and it leaves the page tree. The
 * "No home page" scene shows a space without one.
 */
export const HOME_PAGE_ID = 'welcome';
