import { AudioRoom } from '../../../video-calls/components/AudioRoom';
import type { VideoStageParticipant } from '../../../video-calls/components/VideoStage';
import styles from './MobileAudioRoom.module.scss';

interface MobileAudioRoomProps {
  participants: readonly VideoStageParticipant[];
}

export default function MobileAudioRoom({
  participants,
}: MobileAudioRoomProps) {
  return (
    <AudioRoom participants={participants} className={styles['audio-room']} />
  );
}
