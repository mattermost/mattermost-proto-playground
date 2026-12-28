import type { ReactNode } from 'react';
import { TeamAvatar } from '@mattermost/compass-ui/components/team-avatar';
import styles from './OnboardingRow.module.scss';

export interface OnboardingRowProps {
  /** Server or team name. */
  title: string;
  /** Host or team description. */
  subtitle?: string;
  /** Tile initials; defaults to the first two letters of `title`. */
  initials?: string;
  /** Trailing status or action ("Signed in", "Log in", "Join", "Open"). */
  trailing?: ReactNode;
  /** Trailing text drawn as a Sky link (an action) rather than a status. */
  trailingIsAction?: boolean;
  /** Extra control after the trailing text (overflow menu). */
  accessory?: ReactNode;
  onClick?: () => void;
}

/**
 * Flat row on the brand surface for "Your servers" and "Choose a team":
 * team-style tile · name over host · trailing status. No cards; rows are
 * separated by `onDarkDivider` (onboarding.md §2, §6).
 */
export default function OnboardingRow({
  title,
  subtitle,
  initials,
  trailing,
  trailingIsAction = false,
  accessory,
  onClick,
}: OnboardingRowProps) {
  return (
    <div className={styles['onboarding-row']}>
      <button
        type="button"
        className={styles['onboarding-row__main']}
        onClick={onClick}
      >
        <TeamAvatar size="40" initials={initials ?? title.slice(0, 2)} alt="" />
        <span className={styles['onboarding-row__text']}>
          <span className={styles['onboarding-row__title']}>{title}</span>
          {subtitle ? (
            <span className={styles['onboarding-row__subtitle']}>
              {subtitle}
            </span>
          ) : null}
        </span>
        {trailing ? (
          <span
            className={[
              styles['onboarding-row__trailing'],
              trailingIsAction && styles['onboarding-row__trailing--action'],
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {trailing}
          </span>
        ) : null}
      </button>
      {accessory}
    </div>
  );
}
