/** Scene-switcher entry points of the Conflux prototype. */
export type SceneId = 'space-home' | 'page' | 'nested-page';

export const SCENES: { id: SceneId; label: string }[] = [
  { id: 'space-home', label: 'Space home' },
  { id: 'page', label: 'Page' },
  { id: 'nested-page', label: 'Subpage' },
];

/** The page each entry point opens; the space home opens none. */
export const SCENE_PAGE: Record<SceneId, string | undefined> = {
  'space-home': undefined,
  page: 'welcome',
  'nested-page': 'release',
};
