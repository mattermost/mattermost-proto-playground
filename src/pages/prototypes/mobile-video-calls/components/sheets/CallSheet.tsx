import type { ReactNode } from 'react';
import { MobileBottomSheet, MobileModal } from '@mattermost/compass-proto';

interface CallSheetProps {
  open: boolean;
  title: string;
  formFactor?: 'phone' | 'tablet';
  onClose: () => void;
  children: ReactNode;
}

/**
 * Renders a bottom sheet on phone and a full-screen modal on tablet (Apple HIG).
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
    <MobileBottomSheet open={open} onClose={onClose} title={title}>
      {children}
    </MobileBottomSheet>
  );
}
