import { Icon } from '@mattermost/compass-ui/components/icon';
import CameraIcon from '@mattermost/compass-icons/components/camera-outline';
import CameraOffIcon from '@mattermost/compass-icons/components/video-off-outline';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import EmoticonHappyOutlineIcon from '@mattermost/compass-icons/components/emoticon-happy-outline';
import HandRightOutlineIcon from '@mattermost/compass-icons/components/hand-right-outline';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import styles from './MobileCallControlsBar.module.scss';

export interface MobileCallControlsBarProps {
  micOn: boolean;
  cameraOn: boolean;
  mode: 'video' | 'audio' | 'phone';
  handRaised: boolean;
  onMicToggle: () => void;
  onCameraToggle?: () => void;
  onReactions: () => void;
  onMore: () => void;
  onLeave: () => void;
}

function ControlBtn({
  label,
  active,
  danger,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={[
        styles['controls__btn'],
        active && styles['controls__btn--active'],
        danger && styles['controls__btn--danger'],
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export default function MobileCallControlsBar({
  micOn,
  cameraOn,
  mode,
  handRaised,
  onMicToggle,
  onCameraToggle,
  onReactions,
  onMore,
  onLeave,
}: MobileCallControlsBarProps) {
  return (
    <div className={styles['controls']}>
      <ControlBtn
        label={micOn ? 'Mute' : 'Unmute'}
        active={!micOn}
        onClick={onMicToggle}
      >
        <Icon
          glyph={micOn ? <MicrophoneIcon /> : <MicrophoneOffIcon />}
          size="24"
        />
        <span className={styles['controls__label']}>
          {micOn ? 'Mute' : 'Unmute'}
        </span>
      </ControlBtn>

      {mode === 'video' && (
        <ControlBtn
          label={cameraOn ? 'Stop camera' : 'Start camera'}
          active={!cameraOn}
          onClick={onCameraToggle ?? (() => {})}
        >
          <Icon
            glyph={cameraOn ? <CameraIcon /> : <CameraOffIcon />}
            size="24"
          />
          <span className={styles['controls__label']}>
            {cameraOn ? 'Camera' : 'Camera'}
          </span>
        </ControlBtn>
      )}

      <ControlBtn
        label={handRaised ? 'Lower hand' : 'Reactions'}
        active={handRaised}
        onClick={onReactions}
      >
        <Icon
          glyph={
            handRaised ? <HandRightOutlineIcon /> : <EmoticonHappyOutlineIcon />
          }
          size="24"
        />
        <span className={styles['controls__label']}>
          {handRaised ? 'Lower' : 'React'}
        </span>
      </ControlBtn>

      <ControlBtn label="More options" onClick={onMore}>
        <Icon glyph={<DotsHorizontalIcon />} size="24" />
        <span className={styles['controls__label']}>More</span>
      </ControlBtn>

      <ControlBtn label="Leave call" danger onClick={onLeave}>
        <Icon glyph={<PhoneHangupIcon />} size="24" />
        <span className={styles['controls__label']}>Leave</span>
      </ControlBtn>
    </div>
  );
}
