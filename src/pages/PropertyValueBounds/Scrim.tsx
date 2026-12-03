import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import styles from './Scrim.module.scss';

/** Backdrop for Compass `Modal`, which renders the dialog surface only. */
export default function Scrim({
  children,
  onDismiss,
  contained = false,
}: {
  children: ReactNode;
  onDismiss?: () => void;
  /** Cover only the nearest positioned ancestor (e.g. the app frame). */
  contained?: boolean;
}) {
  useEffect(() => {
    if (!onDismiss) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDismiss]);

  const node = (
    <div
      className={[styles['scrim'], contained ? styles['scrim--contained'] : '']
        .filter(Boolean)
        .join(' ')}
      role="presentation"
    >
      <button
        type="button"
        className={styles['scrim__backdrop']}
        aria-label="Close dialog"
        tabIndex={-1}
        onClick={onDismiss}
      />
      <div className={styles['scrim__dialog']}>{children}</div>
    </div>
  );
  return contained ? node : createPortal(node, document.body);
}
