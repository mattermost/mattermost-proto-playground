/**
 * Re-exports shared roster, clips, and reactions from the desktop video-calls
 * prototype, plus mobile-specific fixtures (audio routes, cameras).
 */
export {
  CHANNEL_NAME,
  CLIPS,
  DM_PEER_ID,
  GROUP_STARTER_ID,
  ONGOING_ELAPSED_MS,
  PHONE_NUMBER,
  REACTIONS,
  ROSTER,
  SELF_ID,
  groupChatName,
  type ShareKind,
  type ShareSource,
  DEFAULT_SHARE_SOURCE,
} from '../video-calls/videoCallsData';

/** Mobile audio output routes (matching mattermost-mobile AudioDeviceButton). */
export type AudioRoute = 'speaker' | 'earpiece' | 'bluetooth' | 'headset';

export const AUDIO_ROUTES: { id: AudioRoute; label: string }[] = [
  { id: 'speaker', label: 'Speaker' },
  { id: 'earpiece', label: 'iPhone' },
  { id: 'bluetooth', label: 'AirPods Pro' },
  { id: 'headset', label: 'Headset' },
];

/** Mobile camera facing direction. */
export type CameraFacing = 'front' | 'back';

export const CAMERA_DEVICES = [
  { id: 'front', label: 'Front Camera' },
  { id: 'back', label: 'Back Ultra Wide' },
] as const;
