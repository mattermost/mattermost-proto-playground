import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { useDeviceFrame } from '@/components/layout/DeviceFrame';
import { useExitAnimation } from '@/hooks/useExitAnimation';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import styles from './MobileModalStage.module.scss';

/** Matches `--duration-moderate` (300ms) for page-sheet and fullscreen motion. */
export const MOBILE_MODAL_STAGE_MS = 300;

/** Snappy `easeOut` sheet/modal transition duration (200ms). */
export const MOBILE_SHEET_STAGE_MS = 200;

export type MobileModalPresentation =
  'page-sheet' | 'bottom-sheet' | 'centered-modal' | 'fullscreen';

export type MobileModalStagePresentation =
  'auto' | 'sheet' | MobileModalPresentation;

export interface MobileModalStageProps {
  /** Controls modal presentation open state. */
  open: boolean;
  /** The modal surface — e.g. `MobileModal`, a bottom sheet card, or a full-screen call view. */
  modal: ReactNode;
  /** Previous view behind the modal. */
  children: ReactNode;
  /**
   * Presentation style:
   * - `'auto'` (default): `'page-sheet'` on phone, `'centered-modal'` on tablet (Apple HIG).
   * - `'sheet'`: snappy `'bottom-sheet'` on phone, `'centered-modal'` on tablet.
   * - `'page-sheet'`: iOS stacked card sheet with scaled previous-view peek.
   * - `'bottom-sheet'`: bottom-anchored sheet with `200ms` easeOut entrance.
   * - `'centered-modal'`: Apple HIG centered modal over a dimmed backdrop.
   * - `'fullscreen'`: full-screen slide-up transition (`X` to dismiss pre-action, chevron-down to minimize active).
   */
  presentation?: MobileModalStagePresentation;
  /**
   * Called on backdrop click (for `'bottom-sheet'` and `'centered-modal'`) or
   * Escape key press while open.
   */
  onDismiss?: () => void;
  /**
   * When false, skip enter/exit animation and show the open presentation
   * immediately (useful for docs specimens). Default: true.
   */
  animate?: boolean;
  /** Merged onto the stage root. */
  className?: string;
}

/**
 * Adaptive mobile/tablet modal presenter for `DeviceFrame` prototypes.
 * Handles phone page-sheets, snappy bottom sheets, tablet HIG centered modals,
 * and full-screen slide-up entries while suppressing transient scrollbars and
 * respecting `prefers-reduced-motion`.
 */
export default function MobileModalStage({
  open,
  modal,
  children,
  presentation = 'auto',
  onDismiss,
  animate = true,
  className = '',
}: MobileModalStageProps) {
  const deviceFrame = useDeviceFrame();
  const isTablet = deviceFrame?.device === 'tablet';
  const prefersReducedMotion = useMediaQuery(
    '(prefers-reduced-motion: reduce)',
  );

  const resolvedPresentation: MobileModalPresentation =
    presentation === 'auto'
      ? isTablet
        ? 'centered-modal'
        : 'page-sheet'
      : presentation === 'sheet'
        ? isTablet
          ? 'centered-modal'
          : 'bottom-sheet'
        : presentation;

  const shouldAnimate = animate && !prefersReducedMotion;
  const durationMs = !shouldAnimate
    ? 0
    : resolvedPresentation === 'bottom-sheet' ||
        resolvedPresentation === 'centered-modal'
      ? MOBILE_SHEET_STAGE_MS
      : MOBILE_MODAL_STAGE_MS;

  const { rendered, exiting } = useExitAnimation(open, durationMs);
  const [entered, setEntered] = useState(!shouldAnimate && open);

  useLayoutEffect(() => {
    if (!shouldAnimate && open) {
      setEntered(true);
      return;
    }
    setEntered(false);
  }, [open, shouldAnimate]);

  useEffect(() => {
    if (!shouldAnimate || !rendered || exiting) return;
    let innerId = 0;
    const outerId = requestAnimationFrame(() => {
      innerId = requestAnimationFrame(() => setEntered(true));
    });
    return () => {
      cancelAnimationFrame(outerId);
      cancelAnimationFrame(innerId);
    };
  }, [shouldAnimate, rendered, exiting]);

  useEffect(() => {
    if (!rendered || !onDismiss) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [rendered, onDismiss]);

  const visible = rendered && entered && !exiting;
  const usesBackdrop =
    resolvedPresentation === 'bottom-sheet' ||
    resolvedPresentation === 'centered-modal';
  const scalesPrevious = resolvedPresentation === 'page-sheet';

  const rootClass = [
    styles['mobile-modal-stage'],
    styles[`mobile-modal-stage--${resolvedPresentation}`],
    rendered && scalesPrevious && styles['mobile-modal-stage--open'],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rootClass} data-presentation={resolvedPresentation}>
      <div
        className={[
          styles['mobile-modal-stage__previous'],
          scalesPrevious &&
            visible &&
            styles['mobile-modal-stage__previous--behind'],
        ]
          .filter(Boolean)
          .join(' ')}
        aria-hidden={rendered}
        inert={rendered}
      >
        {children}
      </div>

      {rendered && usesBackdrop && (
        <button
          type="button"
          className={[
            styles['mobile-modal-stage__backdrop'],
            visible && styles['mobile-modal-stage__backdrop--open'],
          ]
            .filter(Boolean)
            .join(' ')}
          aria-label="Dismiss"
          onClick={() => onDismiss?.()}
        />
      )}

      {rendered && (
        <div
          className={[
            styles['mobile-modal-stage__modal'],
            visible && styles['mobile-modal-stage__modal--open'],
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {modal}
        </div>
      )}
    </div>
  );
}
