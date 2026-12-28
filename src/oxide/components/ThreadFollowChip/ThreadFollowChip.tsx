import { useOxide } from '../../OxideProvider';
import { cx } from '../../utils/cx';
import styles from './ThreadFollowChip.module.scss';

export interface ThreadFollowChipProps {
  following: boolean;
  onToggle: () => void;
}

/**
 * Follow / Following chip in the thread header (ThreadFollowChip.kt).
 * Following is drawn inverted; idle is tonal on Android, glass on iOS.
 */
export default function ThreadFollowChip({
  following,
  onToggle,
}: ThreadFollowChipProps) {
  const { platform } = useOxide();
  return (
    <button
      type="button"
      className={cx(
        styles['thread-follow-chip'],
        platform === 'ios' && styles['thread-follow-chip--glass'],
        following && styles['thread-follow-chip--following'],
      )}
      aria-pressed={following}
      aria-label={following ? 'Following thread' : 'Follow thread'}
      onClick={onToggle}
    >
      {following ? 'Following' : 'Follow'}
    </button>
  );
}
