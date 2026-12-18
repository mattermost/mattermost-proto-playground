import { Icon } from '@mattermost/compass-ui/components/icon';
import BluetoothIcon from '@mattermost/compass-icons/components/bluetooth';
import HeadphonesIcon from '@mattermost/compass-icons/components/headphones';
import PhoneInTalkIcon from '@mattermost/compass-icons/components/phone-in-talk';
import VolumeHighIcon from '@mattermost/compass-icons/components/volume-high';
import type { IconSize } from '@mattermost/compass-ui/components/icon';
import type { AudioRoute } from '../mobileVideoCallsData';

interface AudioRouteIconProps {
  route: AudioRoute;
  size?: IconSize;
}

export default function AudioRouteIcon({
  route,
  size = '24',
}: AudioRouteIconProps) {
  switch (route) {
    case 'bluetooth':
      return <Icon glyph={<BluetoothIcon />} size={size} />;
    case 'headset':
      return <Icon glyph={<HeadphonesIcon />} size={size} />;
    case 'earpiece':
      return <Icon glyph={<PhoneInTalkIcon />} size={size} />;
    default:
      return <Icon glyph={<VolumeHighIcon />} size={size} />;
  }
}
