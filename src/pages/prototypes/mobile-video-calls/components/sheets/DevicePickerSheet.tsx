import { MobileBottomSheet, MobileMenuItem } from '@mattermost/compass-proto';
import { Icon } from '@mattermost/compass-ui/components/icon';
import BluetoothIcon from '@mattermost/compass-icons/components/bluetooth';
import CameraIcon from '@mattermost/compass-icons/components/camera-outline';
import CameraFlipIcon from '@mattermost/compass-icons/components/swap-horizontal';
import HeadphonesIcon from '@mattermost/compass-icons/components/headphones';
import PhoneInTalkIcon from '@mattermost/compass-icons/components/phone-in-talk';
import VolumeHighIcon from '@mattermost/compass-icons/components/volume-high';
import { AUDIO_ROUTES, CAMERA_DEVICES } from '../../mobileVideoCallsData';
import type { AudioRoute, CameraFacing } from '../../mobileVideoCallsData';

const ROUTE_ICONS: Record<AudioRoute, React.ReactNode> = {
  speaker: <Icon glyph={<VolumeHighIcon />} size="20" />,
  earpiece: <Icon glyph={<PhoneInTalkIcon />} size="20" />,
  bluetooth: <Icon glyph={<BluetoothIcon />} size="20" />,
  headset: <Icon glyph={<HeadphonesIcon />} size="20" />,
};

interface DevicePickerSheetProps {
  open: boolean;
  audioRoute: AudioRoute;
  cameraFacing: CameraFacing;
  cameraOn: boolean;
  mode: 'video' | 'audio' | 'phone';
  onClose: () => void;
  onAudioRoute: (route: AudioRoute) => void;
  onCameraFacing: (facing: CameraFacing) => void;
}

export default function DevicePickerSheet({
  open,
  audioRoute,
  cameraFacing,
  cameraOn,
  mode,
  onClose,
  onAudioRoute,
  onCameraFacing,
}: DevicePickerSheetProps) {
  return (
    <MobileBottomSheet open={open} onClose={onClose} title="Audio & video">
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
    </MobileBottomSheet>
  );
}
