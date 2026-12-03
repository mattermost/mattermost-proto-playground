import LockOutlineIcon from '@mattermost/compass-icons/components/lock-outline';
import Icon from '@/components/ui/Icon/Icon';
import styles from './ClassificationPill.module.scss';

/**
 * Classification value pill, colored per the standard US/DoD banner scheme:
 *   TOP SECRET → orange · SECRET → red · CONFIDENTIAL → blue ·
 *   CUI → purple · UNCLASSIFIED → green.
 *
 * Used wherever a Classification value is displayed (Channel admin assign,
 * Channel/Post attribute tables, composer). Kept page-local rather than forking
 * the design-system `RankedValueChip` (whose color treatment is descoped for
 * v1.0). Color + the uppercase text label both carry the level — color is never
 * the sole signal (WCAG 1.4.1 / Section 508).
 */

/** Maps a Classification value id to its banner-color modifier. */
const LEVEL_BY_ID: Record<string, string> = {
  ts: 'ts',
  s: 's',
  c: 'c',
  cui: 'cui',
  u: 'u',
};

export interface ClassificationPillProps {
  /** Classification value id (ts | s | c | cui | u). */
  valueId: string;
  label: string;
  /**
   * Small (22px) matches Compass Chip Small. X-Small (16px) matches Compass
   * Tag X-Small, the label tag used beside usernames (e.g. BOT). Small
   * Compact (18px) is Chip Small with Compass's compact spacing. Small Tag
   * (20px) matches Compass Tag Small: value chips on posts, the same height
   * as the BOT and message priority tags beside them.
   */
  size?: 'X-Small' | 'Small Compact' | 'Small Tag' | 'Small' | 'Medium';
  /** Render a leading lock glyph (e.g. value is locked after assignment). */
  locked?: boolean;
}

/**
 * Color dot for a Classification level, for menu rows that already show the
 * level's name. Shares the pill's colors so menus and pills always match.
 */
export function ClassificationDot({ valueId }: { valueId: string }) {
  const level = LEVEL_BY_ID[valueId] ?? 'u';
  return (
    <span
      className={[
        styles.pill,
        styles[`pill--${level}`],
        styles['pill--dot'],
      ].join(' ')}
      aria-hidden
    />
  );
}

export default function ClassificationPill({
  valueId,
  label,
  size = 'Small',
  locked = false,
}: ClassificationPillProps) {
  const level = LEVEL_BY_ID[valueId] ?? 'u';
  return (
    <span
      className={[
        styles.pill,
        styles[`pill--${level}`],
        size === 'Medium' ? styles['pill--medium'] : '',
        size === 'X-Small' ? styles['pill--x-small'] : '',
        size === 'Small Compact' ? styles['pill--small-compact'] : '',
        size === 'Small Tag' ? styles['pill--small-tag'] : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {locked && (
        <span className={styles.pill__lock} aria-hidden>
          <Icon size="10" glyph={<LockOutlineIcon />} />
        </span>
      )}
      <span className={styles.pill__label}>{label}</span>
    </span>
  );
}
