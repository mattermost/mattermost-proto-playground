import type { ReactNode } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { cx } from '../../utils/cx';
import styles from './OxideEmptyState.module.scss';

export interface OxideEmptyStateProps {
  /** Compass icon component, e.g. `<BookmarkOutlineIcon />`. */
  glyph: ReactNode;
  title: string;
  subtitle?: ReactNode;
  /** One follow-up control, e.g. a Compass `Button`. */
  action?: ReactNode;
  /** `surface` (default) or `sidebar` for empty lists on the channel list. */
  tone?: 'surface' | 'sidebar';
}

/**
 * Oxide empty state (BrandedEmptyState): an 80 icon circle, a title and a
 * one-line explanation, centred in the space it is given. Oxide uses this
 * instead of Compass illustrations.
 */
export default function OxideEmptyState({
  glyph,
  title,
  subtitle,
  action,
  tone = 'surface',
}: OxideEmptyStateProps) {
  return (
    <div
      className={cx(
        styles['oxide-empty-state'],
        styles[`oxide-empty-state--${tone}`],
      )}
    >
      <span className={styles['oxide-empty-state__circle']} aria-hidden>
        <Icon glyph={glyph} size="40" />
      </span>
      <h2 className={styles['oxide-empty-state__title']}>{title}</h2>
      {subtitle ? (
        <p className={styles['oxide-empty-state__subtitle']}>{subtitle}</p>
      ) : null}
      {action}
    </div>
  );
}
