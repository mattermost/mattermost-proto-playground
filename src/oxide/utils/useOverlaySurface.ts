import { useEffect, useRef } from 'react';
import { useExitAnimation } from '@/hooks/useExitAnimation';

/** Matches `--duration-moderate`; the exit animation runs this long. */
const EXIT_MS = 300;

/**
 * Shared behaviour for kit sheets and drawers: keeps the surface mounted
 * through its exit motion, moves focus into it on open, closes on Escape and
 * hands focus back to the opener on close.
 */
export function useOverlaySurface(open: boolean, onClose: () => void) {
  const { rendered, exiting } = useExitAnimation(open, EXIT_MS);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => surfaceRef.current?.focus());
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey);
      openerRef.current?.focus?.();
    };
  }, [open]);

  return { rendered, exiting, surfaceRef };
}
