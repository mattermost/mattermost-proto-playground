/** True on Apple platforms, where the shortcut uses ⌘ instead of Ctrl. */
export const IS_MAC =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** Turn the camera on or off: ⌘⇧O on Mac, Ctrl+Shift+O elsewhere (as in Teams). */
export const CAMERA_SHORTCUT_LABEL = IS_MAC ? '⌘⇧O' : 'Ctrl+Shift+O';

/** Whether a keydown is the camera shortcut. */
export function isCameraShortcut(e: KeyboardEvent): boolean {
  if (e.repeat || !e.shiftKey || e.altKey || e.code !== 'KeyO') return false;
  return IS_MAC ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
}
