import type { ReactNode } from 'react';
import ChevronLeftIcon from '@mattermost/compass-icons/components/chevron-left';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import styles from './OnboardingScreen.module.scss';

export type OnboardingMotion = 'forward' | 'back' | 'none';

export interface OnboardingScreenProps {
  /** Shows a Compass `chevron-left` back button in the top bar. */
  onBack?: () => void;
  backLabel?: string;
  /** Trailing top-bar control (e.g. the team picker's refresh). */
  topTrailing?: ReactNode;
  /** Centered column (Welcome, Connect); start-aligned otherwise. */
  centered?: boolean;
  /** Narrow column for MFA (480 instead of 600). */
  narrow?: boolean;
  /** Push / pop slide: 24 pt from the trailing edge + fade. */
  motion?: OnboardingMotion;
  /** Content above the scrolling column (Welcome lockup). */
  header?: ReactNode;
  illustration?: ReactNode;
  /** Small line above the title (Log in's "{server} · {host}"). */
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Pinned above the safe area (primary button, version footer). */
  bottom?: ReactNode;
  className?: string;
}

/**
 * One signed-out screen on the brand surface (onboarding.md): single job,
 * fields straight on the background, no cards or step indicators.
 */
export default function OnboardingScreen({
  onBack,
  backLabel = 'Back',
  topTrailing,
  centered = false,
  narrow = false,
  motion = 'none',
  header,
  illustration,
  eyebrow,
  title,
  description,
  children,
  bottom,
  className,
}: OnboardingScreenProps) {
  const rootClass = [
    styles['onboarding-screen'],
    centered && styles['onboarding-screen--centered'],
    narrow && styles['onboarding-screen--narrow'],
    motion !== 'none' && styles[`onboarding-screen--enter-${motion}`],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rootClass}>
      {onBack || topTrailing ? (
        <div className={styles['onboarding-screen__top-bar']}>
          {onBack ? (
            <button
              type="button"
              className={styles['onboarding-screen__icon-button']}
              onClick={onBack}
              aria-label={backLabel}
            >
              <Icon glyph={<ChevronLeftIcon />} size="24" />
            </button>
          ) : (
            <span />
          )}
          {topTrailing}
        </div>
      ) : null}
      {header ? (
        <div className={styles['onboarding-screen__header']}>{header}</div>
      ) : null}
      <div className={styles['onboarding-screen__scroll']}>
        <Scrollbar color="--oxide-white-rgb">
          <div className={styles['onboarding-screen__column']}>
            {illustration ? (
              <div className={styles['onboarding-screen__illustration']}>
                {illustration}
              </div>
            ) : null}
            {eyebrow ? (
              <div className={styles['onboarding-screen__eyebrow']}>
                {eyebrow}
              </div>
            ) : null}
            {title ? (
              <h1 className={styles['onboarding-screen__title']}>{title}</h1>
            ) : null}
            {description ? (
              <p className={styles['onboarding-screen__description']}>
                {description}
              </p>
            ) : null}
            {children ? (
              <div className={styles['onboarding-screen__body']}>
                {children}
              </div>
            ) : null}
          </div>
        </Scrollbar>
      </div>
      {bottom ? (
        <div className={styles['onboarding-screen__bottom']}>{bottom}</div>
      ) : null}
    </div>
  );
}
