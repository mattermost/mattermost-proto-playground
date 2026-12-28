import { useOxide, type OxideNetworkPosture } from '../../OxideProvider';
import { cx } from '../../utils/cx';
import styles from './ConnectionDot.module.scss';

const LABELS: Record<Exclude<OxideNetworkPosture, 'good'>, string> = {
  congested: 'Slow network',
  offline: 'Offline',
};

export interface ConnectionDotProps {
  /** Opens the network status sheet. */
  onClick?: () => void;
  className?: string;
}

/**
 * 10 pt status dot (ConnectionDot.kt): hidden while the link is good, red
 * when congested, grey when offline. Sits at the end of the Home subtitle
 * line and after tab titles. Reads the posture from `OxideProvider`.
 */
export default function ConnectionDot({
  onClick,
  className,
}: ConnectionDotProps) {
  const { shownPosture: posture } = useOxide();
  if (posture === 'good') return null;
  return (
    <button
      type="button"
      className={cx(styles['connection-dot'], className)}
      aria-label={`${LABELS[posture]}. Connection details`}
      onClick={onClick}
    >
      <span
        className={cx(
          styles['connection-dot__dot'],
          styles[`connection-dot__dot--${posture}`],
        )}
      />
    </button>
  );
}
