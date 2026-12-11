import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import CameraOutlineIcon from '@mattermost/compass-icons/components/camera-outline';
import VideoOutlineIcon from '@mattermost/compass-icons/components/video-outline';
import VideoOffOutlineIcon from '@mattermost/compass-icons/components/video-off-outline';
import HeadphonesIcon from '@mattermost/compass-icons/components/headphones';
import CloseIcon from '@mattermost/compass-icons/components/close';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import { CHANNEL_NAME, DM_PEER_ID, ROSTER } from '../mobileVideoCallsData';
import styles from './PreJoinScene.module.scss';

const byId = (id: string) => ROSTER.find((p) => p.id === id) ?? ROSTER[0];

export default function PreJoinScene() {
  const { state, actions } = useMobileVideoCall();
  const { formFactor, mode, media, joinMode, callContext, audioRoute } = state;
  const isTablet = formFactor === 'tablet';

  const peer = byId(DM_PEER_ID);
  const title =
    joinMode === 'join-group'
      ? `Join call`
      : callContext === 'dm'
        ? `Call ${peer.name}`
        : callContext === 'channel'
          ? `Start call in #${CHANNEL_NAME}`
          : `Start group call`;

  const ctaLabel = joinMode === 'join-group' ? 'Join call' : 'Start call';

  function handleStart() {
    if (joinMode === 'join-group') {
      actions.startCall();
    } else if (callContext === 'dm') {
      actions.startCall({ audioOnly: mode !== 'video' });
    } else {
      actions.startCall({ audioOnly: mode !== 'video' });
    }
  }

  const audioRouteLabel: Record<string, string> = {
    speaker: 'Speaker',
    earpiece: 'iPhone',
    bluetooth: 'AirPods',
    headset: 'Headset',
  };

  const previewContent = (
    <div className={styles['pre-join__preview-avatar']}>
      <UserAvatar alt="Leonard Riley" size={isTablet ? '96' : '80'} />
      <span className={styles['pre-join__preview-label']}>
        {media.cameraOn && mode === 'video' ? 'Camera on' : 'Camera off'}
      </span>
    </div>
  );

  const controlRow = (
    <div className={styles['pre-join__controls']}>
      {/* Mic */}
      <div className={styles['pre-join__control-btn']}>
        <button
          type="button"
          className={[
            styles['pre-join__control-icon'],
            !media.micOn && styles['pre-join__control-icon--muted'],
          ]
            .filter(Boolean)
            .join(' ')}
          aria-label={media.micOn ? 'Mute microphone' : 'Unmute microphone'}
          onClick={actions.toggleMic}
        >
          <Icon
            glyph={media.micOn ? <MicrophoneIcon /> : <MicrophoneOffIcon />}
            size="24"
          />
        </button>
        <span className={styles['pre-join__control-label']}>
          {media.micOn ? 'Mic on' : 'Muted'}
        </span>
      </div>

      {/* Camera (video mode only) */}
      {mode === 'video' && (
        <div className={styles['pre-join__control-btn']}>
          <button
            type="button"
            className={[
              styles['pre-join__control-icon'],
              media.cameraOn && styles['pre-join__control-icon--active'],
            ]
              .filter(Boolean)
              .join(' ')}
            aria-label={media.cameraOn ? 'Turn camera off' : 'Turn camera on'}
            onClick={actions.toggleCamera}
          >
            <Icon
              glyph={
                media.cameraOn ? <VideoOutlineIcon /> : <VideoOffOutlineIcon />
              }
              size="24"
            />
          </button>
          <span className={styles['pre-join__control-label']}>
            {media.cameraOn ? 'Camera on' : 'Camera off'}
          </span>
        </div>
      )}

      {/* Audio route */}
      <div className={styles['pre-join__control-btn']}>
        <button
          type="button"
          className={styles['pre-join__control-icon']}
          aria-label="Audio output"
          onClick={() =>
            actions.setAudioRoute(
              audioRoute === 'speaker' ? 'earpiece' : 'speaker',
            )
          }
        >
          <Icon
            glyph={
              audioRoute === 'bluetooth' ? (
                <HeadphonesIcon />
              ) : audioRoute === 'earpiece' ? (
                <CameraOutlineIcon />
              ) : (
                <HeadphonesIcon />
              )
            }
            size="24"
          />
        </button>
        <span className={styles['pre-join__control-label']}>
          {audioRouteLabel[audioRoute] ?? 'Speaker'}
        </span>
      </div>
    </div>
  );

  if (isTablet) {
    return (
      <div
        className={[styles['pre-join'], styles['pre-join--tablet']]
          .filter(Boolean)
          .join(' ')}
      >
        <div className={styles['pre-join__tablet-preview']}>
          {previewContent}
        </div>
        <div className={styles['pre-join__tablet-sidebar']}>
          <span className={styles['pre-join__title']}>{title}</span>
          {controlRow}
          <Button
            emphasis="primary"
            size="large"
            className={styles['pre-join__join-btn']}
            onClick={handleStart}
          >
            {ctaLabel}
          </Button>
          <Button
            emphasis="tertiary"
            size="medium"
            onClick={actions.cancelCall}
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles['pre-join']}>
      <div className={styles['pre-join__topbar']}>
        <Button
          emphasis="tertiary"
          size="small"
          leadingIcon={<Icon glyph={<CloseIcon />} />}
          style={{ color: '#fff' } as React.CSSProperties}
          onClick={actions.cancelCall}
        >
          Cancel
        </Button>
        <span className={styles['pre-join__title']}>{title}</span>
        <div style={{ width: 72 }} />
      </div>

      <div className={styles['pre-join__preview']}>{previewContent}</div>

      {controlRow}

      <div className={styles['pre-join__footer']}>
        <Button
          emphasis="primary"
          size="large"
          className={styles['pre-join__join-btn']}
          onClick={handleStart}
        >
          {ctaLabel}
        </Button>
      </div>
    </div>
  );
}
