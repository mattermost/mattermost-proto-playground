import { ReactionBurst } from '../../../video-calls/components/ReactionBurst';
import styles from './MobileReactionBurst.module.scss';

interface MobileReactionBurstProps {
  emoji?: string;
  burstKey?: string | number;
  /** Bottom offset in px — keeps burst particles above the controls bar. */
  bottomOffset?: number;
}

export default function MobileReactionBurst({
  emoji,
  burstKey,
  bottomOffset = 0,
}: MobileReactionBurstProps) {
  return (
    <div
      className={styles['reaction-burst-wrap']}
      style={{ bottom: `${bottomOffset}px` }}
    >
      <ReactionBurst emoji={emoji} burstKey={burstKey} />
    </div>
  );
}
