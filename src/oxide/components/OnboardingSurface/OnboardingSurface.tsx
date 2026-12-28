import type { ReactNode } from 'react';
import styles from './OnboardingSurface.module.scss';

export interface OnboardingSurfaceProps {
  children?: ReactNode;
  className?: string;
}

/**
 * The brand surface behind every signed-out screen (onboarding.md "Surface"):
 * Denim lifted toward the active-border blue at the top, deepening to the team
 * bar navy at the bottom, a 28 pt dot mesh that fades out by 70% height, and a
 * diagonal brightening wave every 9 s. It never moves between screens; the
 * content slides over it.
 */
export default function OnboardingSurface({
  children,
  className,
}: OnboardingSurfaceProps) {
  return (
    <div
      className={[styles['onboarding-surface'], className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={styles['onboarding-surface__mesh']} aria-hidden />
      <div className={styles['onboarding-surface__wave']} aria-hidden />
      <div className={styles['onboarding-surface__content']}>{children}</div>
    </div>
  );
}
