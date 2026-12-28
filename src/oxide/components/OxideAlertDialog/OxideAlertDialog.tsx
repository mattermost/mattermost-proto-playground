import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useOverlayRoot } from '@mattermost/compass-proto';
import { useOxide } from '../../OxideProvider';
import { cx } from '../../utils/cx';
import { useOverlaySurface } from '../../utils/useOverlaySurface';
import styles from './OxideAlertDialog.module.scss';

export interface OxideAlertDialogProps {
  open: boolean;
  title: string;
  /** Body copy; pass `<strong>` for the emphasised line. */
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** Draws the confirm action in the error colour (Log out, Delete). */
  destructive?: boolean;
  onConfirm: () => void;
  /** Cancel, scrim tap and Escape. */
  onCancel: () => void;
}

/**
 * Confirmation dialog (AlertDialog). Android draws a Material dialog with
 * text buttons at the end; iOS a centred alert with stacked buttons.
 * Render it anywhere inside `OxidePrototype`; it portals into the phone.
 */
export default function OxideAlertDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: OxideAlertDialogProps) {
  const { platform } = useOxide();
  const root = useOverlayRoot();
  const { rendered, exiting, surfaceRef } = useOverlaySurface(open, onCancel);

  if (!rendered || !root) return null;

  const buttons = [
    <button
      key="cancel"
      type="button"
      className={styles['oxide-alert-dialog__button']}
      onClick={onCancel}
    >
      {cancelLabel}
    </button>,
    <button
      key="confirm"
      type="button"
      className={cx(
        styles['oxide-alert-dialog__button'],
        styles['oxide-alert-dialog__button--confirm'],
        destructive && styles['oxide-alert-dialog__button--destructive'],
      )}
      onClick={onConfirm}
    >
      {confirmLabel}
    </button>,
  ];

  return createPortal(
    <div
      className={cx(
        styles['oxide-alert-dialog'],
        styles[`oxide-alert-dialog--${platform}`],
        exiting && styles['oxide-alert-dialog--exiting'],
      )}
    >
      <div
        className={styles['oxide-alert-dialog__scrim']}
        onClick={onCancel}
        aria-hidden
      />
      <div
        ref={surfaceRef}
        className={styles['oxide-alert-dialog__panel']}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <div className={styles['oxide-alert-dialog__content']}>
          <h2 className={styles['oxide-alert-dialog__title']}>{title}</h2>
          {children ? (
            <div className={styles['oxide-alert-dialog__body']}>{children}</div>
          ) : null}
        </div>
        <div className={styles['oxide-alert-dialog__actions']}>
          {platform === 'ios' ? [...buttons].reverse() : buttons}
        </div>
      </div>
    </div>,
    root,
  );
}
