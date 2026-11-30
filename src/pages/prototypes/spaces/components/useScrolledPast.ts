import { useEffect, useRef, useState } from 'react';

/**
 * True once at least half the element has scrolled out of view above its
 * scroll area, e.g. the full Space header, so a compact header can take its
 * place. Half, not all, so it also works on short pages.
 */
export function useScrolledPast<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = el.closest('.simplebar-content-wrapper');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        const top = entry.rootBounds?.top ?? 0;
        setPast(
          entry.intersectionRatio < 0.5 && entry.boundingClientRect.top < top,
        );
      },
      { root, threshold: [0, 0.5, 1] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, past] as const;
}
