export type SceneId =
  'kanban' | 'table' | 'calendar' | 'gallery' | 'timeline' | 'card' | 'sidebar';

export const SCENES: { id: SceneId; label: string }[] = [
  { id: 'kanban', label: 'Kanban' },
  { id: 'table', label: 'Table' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'card', label: 'Card' },
  { id: 'sidebar', label: 'Card in sidebar' },
];

/** The board view each scene shows (view ids of the Project Tasks fixture). */
export const SCENE_VIEW: Record<SceneId, string> = {
  kanban: 'progress-tracker',
  table: 'task-overview',
  calendar: 'task-calendar',
  gallery: 'gallery',
  timeline: 'timeline',
  card: 'progress-tracker',
  sidebar: 'progress-tracker',
};

/** The card the Card and Card in sidebar scenes open: a dated, assigned card with every field set. */
export const SCENE_CARD_ID = 'usability-test-the-prototype';
