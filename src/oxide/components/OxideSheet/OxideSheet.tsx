import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useOverlayRoot } from '@mattermost/compass-proto';
import { Button } from '@mattermost/compass-ui/components/button';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { useOxide } from '../../OxideProvider';
import { cx } from '../../utils/cx';
import { useOverlaySurface } from '../../utils/useOverlaySurface';
import styles from './OxideSheet.module.scss';

export interface OxideSheetPrimaryAction {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

export interface OxideSheetProps {
  open: boolean;
  /** Scrim tap, swipe down and Escape. */
  onClose: () => void;
  /** Accessible name. Also the visible title when `action` is set. */
  label: string;
  /**
   * The sheet's one primary action. A title bar (title left, action right)
   * shows only when there is one; sheets never get a close button.
   */
  action?: OxideSheetPrimaryAction;
  /** Shows `label` as a heading even without an action. */
  showTitle?: boolean;
  /** `surface`: center-channel colours (default). `sidebar`: team / find sheets. */
  tone?: 'surface' | 'sidebar';
  /** Fill most of the screen (search results, long lists). */
  tall?: boolean;
  children: ReactNode;
}

/**
 * Bottom sheet staged inside the phone (classic chrome "Sheets"): grabber,
 * no close controls, height = content + 48. Android draws the Material
 * `ModalBottomSheet` (radius 28); iOS a sheet with radius 24.
 *
 * Render it anywhere inside `OxidePrototype`; it portals into the phone.
 */
export default function OxideSheet({
  open,
  onClose,
  label,
  action,
  showTitle = false,
  tone = 'surface',
  tall = false,
  children,
}: OxideSheetProps) {
  const { platform } = useOxide();
  const root = useOverlayRoot();
  const { rendered, exiting, surfaceRef } = useOverlaySurface(open, onClose);

  if (!rendered || !root) return null;

  return createPortal(
    <div
      className={cx(
        styles['oxide-sheet'],
        styles[`oxide-sheet--${platform}`],
        styles[`oxide-sheet--${tone}`],
        tall && styles['oxide-sheet--tall'],
        exiting && styles['oxide-sheet--exiting'],
      )}
    >
      <div
        className={styles['oxide-sheet__scrim']}
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={surfaceRef}
        className={styles['oxide-sheet__panel']}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
      >
        <span className={styles['oxide-sheet__grabber']} aria-hidden />
        {action || showTitle ? (
          <div className={styles['oxide-sheet__title-bar']}>
            <h2 className={styles['oxide-sheet__title']}>{label}</h2>
            {action ? (
              <Button
                emphasis="link"
                size="medium"
                disabled={action.disabled}
                onClick={action.onClick}
              >
                {action.label}
              </Button>
            ) : null}
          </div>
        ) : null}
        <Scrollbar
          className={styles['oxide-sheet__scroll']}
          color={tone === 'sidebar' ? '--sidebar-text-rgb' : undefined}
        >
          <div className={styles['oxide-sheet__body']}>{children}</div>
        </Scrollbar>
      </div>
    </div>,
    root,
  );
}
