import type { ReactNode } from 'react';
import { MobileBottomSheet, MobileModal } from '@mattermost/compass-proto';
import styles from './CallSheet.module.scss';

interface CallSheetProps {
  open: boolean;
  title: string;
  formFactor?: 'phone' | 'tablet';
  onClose: () => void;
  children: ReactNode;
}

/**
 * Renders a bottom sheet on phone and a full-screen modal on tablet (Apple HIG).
 * The wrapper overrides --duration-moderate and --ease-entrance inside the sheet
 * so the panel slides in with a snappier 200ms exponential-ease-out curve.
 */
export default function CallSheet({
  open,
  title,
  formFactor = 'phone',
  onClose,
  children,
}: CallSheetProps) {
  if (!open) return null;

  if (formFactor === 'tablet') {
    return (
      <MobileModal title={title} onCloseClick={onClose}>
        {children}
      </MobileModal>
    );
  }

  return (
    <div className={styles['call-sheet-wrap']}>
      <MobileBottomSheet open={open} onClose={onClose} title={title}>
        {children}
      </MobileBottomSheet>
    </div>
  );
}
