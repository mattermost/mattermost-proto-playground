import { ReactionBurst } from '../../../video-calls/components/ReactionBurst';
import styles from './MobileReactionBurst.module.scss';

interface MobileReactionBurstProps {
  emoji?: string;
  burstKey?: string | number;
}

export default function MobileReactionBurst({
  emoji,
  burstKey,
}: MobileReactionBurstProps) {
  return (
    <ReactionBurst
      emoji={emoji}
      burstKey={burstKey}
      className={styles['reaction-burst']}
    />
  );
}
