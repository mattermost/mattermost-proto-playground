import { MobileMenuItem } from '@mattermost/compass-proto';
import CallSheet from './CallSheet';
import { Icon } from '@mattermost/compass-ui/components/icon';
import BluetoothIcon from '@mattermost/compass-icons/components/bluetooth';
import CameraIcon from '@mattermost/compass-icons/components/camera-outline';
import CameraFlipIcon from '@mattermost/compass-icons/components/swap-horizontal';
import HeadphonesIcon from '@mattermost/compass-icons/components/headphones';
import PhoneInTalkIcon from '@mattermost/compass-icons/components/phone-in-talk';
import VolumeHighIcon from '@mattermost/compass-icons/components/volume-high';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import { useMicLevel } from '../../../video-calls/hooks/useMicLevel';
import { AUDIO_ROUTES, CAMERA_DEVICES } from '../../mobileVideoCallsData';
import type { AudioRoute, CameraFacing } from '../../mobileVideoCallsData';
import styles from './DevicePickerSheet.module.scss';

const ROUTE_ICONS: Record<AudioRoute, React.ReactNode> = {
  speaker: <Icon glyph={<VolumeHighIcon />} size="20" />,
  earpiece: <Icon glyph={<PhoneInTalkIcon />} size="20" />,
  bluetooth: <Icon glyph={<BluetoothIcon />} size="20" />,
  headset: <Icon glyph={<HeadphonesIcon />} size="20" />,
};

/** Animated mic-level bar using simulated speech-like data. */
function MicLevelBar({ micOn }: { micOn: boolean }) {
  const level = useMicLevel({ stream: null, enabled: micOn, simulated: true });
  return (
    <div className={styles['mic-level']} aria-hidden="true">
      <div
        className={styles['mic-level__bar']}
        style={{ width: `${Math.round(level * 100)}%` }}
      />
    </div>
  );
}

interface DevicePickerSheetProps {
  open: boolean;
  formFactor?: 'phone' | 'tablet';
  audioRoute: AudioRoute;
  cameraFacing: CameraFacing;
  cameraOn: boolean;
  micOn: boolean;
  mode: 'video' | 'audio' | 'phone';
  onClose: () => void;
  onAudioRoute: (route: AudioRoute) => void;
  onCameraFacing: (facing: CameraFacing) => void;
}

export default function DevicePickerSheet({
  open,
  formFactor,
  audioRoute,
  cameraFacing,
  cameraOn,
  micOn,
  mode,
  onClose,
  onAudioRoute,
  onCameraFacing,
}: DevicePickerSheetProps) {
  return (
    <CallSheet
      open={open}
      onClose={onClose}
      title="Audio & video"
      formFactor={formFactor}
    >
      {/* Mic level indicator */}
      {mode !== 'phone' && (
        <div className={styles['mic-level-row']}>
          <Icon glyph={<MicrophoneIcon />} size="20" />
          <MicLevelBar micOn={micOn && open} />
        </div>
      )}

      {AUDIO_ROUTES.map((r) => (
        <MobileMenuItem
          key={r.id}
          label={r.label}
          leadingVisual={ROUTE_ICONS[r.id]}
          active={audioRoute === r.id}
          onClick={() => {
            onAudioRoute(r.id);
            onClose();
          }}
        />
      ))}
      {mode === 'video' && cameraOn && (
        <>
          {CAMERA_DEVICES.map((c) => (
            <MobileMenuItem
              key={c.id}
              label={c.label}
              leadingVisual={
                <Icon
                  glyph={c.id === 'front' ? <CameraIcon /> : <CameraFlipIcon />}
                  size="20"
                />
              }
              active={cameraFacing === c.id}
              onClick={() => {
                onCameraFacing(c.id);
                onClose();
              }}
            />
          ))}
        </>
      )}
    </CallSheet>
  );
}
