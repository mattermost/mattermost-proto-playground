import { useEffect, useState } from 'react';

/** Someone has to keep talking this long before they are shown. */
const SHOW_MS = 400;
/** The name stays through pauses and quick hand-offs for this long. */
const HIDE_MS = 1500;

/**
 * Debounces the active speaker for a compact "Name is talking" line, so it does
 * not flicker on every breath or when two people trade a word. A speaker only
 * appears after `SHOW_MS` of continuous talking, and the line only clears after
 * `HIDE_MS` of silence. Pass `null` when nobody is speaking.
 */
export function useDebouncedSpeaker(name: string | null): string | null {
  const [shown, setShown] = useState<string | null>(null);

  useEffect(() => {
    if (name === shown) return;
    const t = window.setTimeout(
      () => setShown(name),
      name === null ? HIDE_MS : SHOW_MS,
    );
    return () => window.clearTimeout(t);
  }, [name, shown]);

  return shown;
}
