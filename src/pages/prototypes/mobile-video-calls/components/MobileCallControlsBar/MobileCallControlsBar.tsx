import { Icon } from '@mattermost/compass-ui/components/icon';
import AccountMultipleOutlineIcon from '@mattermost/compass-icons/components/account-multiple-outline';
import CameraIcon from '@mattermost/compass-icons/components/camera-outline';
import CameraOffIcon from '@mattermost/compass-icons/components/video-off-outline';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import EmoticonHappyOutlineIcon from '@mattermost/compass-icons/components/emoticon-happy-outline';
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
  onParticipants: () => void;
  onLeave: () => void;
}

type BtnVariant = 'default' | 'mic-on' | 'cam-on' | 'danger';

function CtrlBtn({
  ariaLabel,
  labelText,
  variant = 'default',
  onClick,
  icon,
}: {
  ariaLabel: string;
  labelText: string;
  variant?: BtnVariant;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <div className={styles['controls__item']}>
      <button
        type="button"
        className={[
          styles['controls__btn'],
          styles[`controls__btn--${variant}`],
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label={ariaLabel}
        onClick={onClick}
      >
        {icon}
      </button>
      <span className={styles['controls__label']}>{labelText}</span>
    </div>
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
  onParticipants,
  onLeave,
}: MobileCallControlsBarProps) {
  return (
    <div className={styles['controls']}>
      <CtrlBtn
        ariaLabel="Leave call"
        labelText="Leave"
        variant="danger"
        onClick={onLeave}
        icon={<Icon glyph={<PhoneHangupIcon />} size="28" />}
      />

      <CtrlBtn
        ariaLabel={micOn ? 'Mute' : 'Unmute'}
        labelText={micOn ? 'Mute' : 'Unmute'}
        variant={micOn ? 'mic-on' : 'default'}
        onClick={onMicToggle}
        icon={
          <Icon
            glyph={micOn ? <MicrophoneIcon /> : <MicrophoneOffIcon />}
            size="28"
          />
        }
      />

      {mode === 'video' && (
        <CtrlBtn
          ariaLabel={cameraOn ? 'Stop camera' : 'Start camera'}
          labelText={cameraOn ? 'Stop Video' : 'Start Video'}
          variant={cameraOn ? 'cam-on' : 'default'}
          onClick={onCameraToggle ?? (() => {})}
          icon={
            <Icon
              glyph={cameraOn ? <CameraIcon /> : <CameraOffIcon />}
              size="28"
            />
          }
        />
      )}

      <CtrlBtn
        ariaLabel={handRaised ? 'Lower hand' : 'React'}
        labelText="React"
        onClick={onReactions}
        icon={<Icon glyph={<EmoticonHappyOutlineIcon />} size="28" />}
      />

      <CtrlBtn
        ariaLabel="Participants"
        labelText="People"
        onClick={onParticipants}
        icon={<Icon glyph={<AccountMultipleOutlineIcon />} size="28" />}
      />

      <CtrlBtn
        ariaLabel="More options"
        labelText="More"
        onClick={onMore}
        icon={<Icon glyph={<DotsHorizontalIcon />} size="28" />}
      />
    </div>
  );
}
