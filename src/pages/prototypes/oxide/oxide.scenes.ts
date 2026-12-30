import type { OxideHomeTab } from '@mattermost/compass-proto';

/** Scene-switcher entry points of the Oxide sample. */
export type SceneId =
  'onboarding' | OxideHomeTab | 'channel' | 'thread' | 'call';

export const SCENES: { id: SceneId; label: string }[] = [
  { id: 'onboarding', label: 'Onboarding' },
  { id: 'home', label: 'Home' },
  { id: 'channel', label: 'Channel' },
  { id: 'thread', label: 'Thread' },
  { id: 'call', label: 'Call' },
  { id: 'search', label: 'Search' },
  { id: 'activity', label: 'Activity' },
  { id: 'saved', label: 'Saved' },
  { id: 'you', label: 'You' },
];

/** Screens of the signed-in app, in drill-in order (push / pop direction). */
export const APP_SCREENS = ['tabs', 'channel', 'thread'] as const;
export type AppScreen = (typeof APP_SCREENS)[number];
