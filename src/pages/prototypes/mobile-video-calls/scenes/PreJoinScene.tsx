import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import ChevronLeftIcon from '@mattermost/compass-icons/components/chevron-left';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import PhoneOutlineIcon from '@mattermost/compass-icons/components/phone-outline';
import VideoOutlineIcon from '@mattermost/compass-icons/components/video-outline';
import VideoOffOutlineIcon from '@mattermost/compass-icons/components/video-off-outline';
import CloseIcon from '@mattermost/compass-icons/components/close';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import {
  CHANNEL_NAME,
  DM_PEER_ID,
  ROSTER,
  SELF_ID,
} from '../mobileVideoCallsData';
import styles from './PreJoinScene.module.scss';

const byId = (id: string) => ROSTER.find((p) => p.id === id) ?? ROSTER[0];

export default function PreJoinScene() {
  const { state, actions } = useMobileVideoCall();
  const { formFactor, mode, media, joinMode, callContext } = state;
  const isTablet = formFactor === 'tablet';

  const peer = byId(DM_PEER_ID);
  const self = byId(SELF_ID);
  const selfFirstName = self.name.split(' ')[0];

  const title =
    joinMode === 'join-group'
      ? 'Join call'
      : callContext === 'dm'
        ? `Call ${peer.name}`
        : callContext === 'channel'
          ? `Start call in #${CHANNEL_NAME}`
          : 'Start group call';

  const ctaLabel = joinMode === 'join-group' ? 'Join call' : 'Start call';

  function handleStart() {
    actions.startCall({ audioOnly: mode !== 'video' });
  }

  // ---- Shared sub-elements ----

  const peerAvatar = (
    <UserAvatar
      src={callContext === 'dm' ? peer.avatarSrc : undefined}
      alt={callContext === 'dm' ? peer.name : 'Group'}
      size="48"
    />
  );

  const videoBox = (
    <div className={styles['pre-join__video-box']}>
      <div className={styles['pre-join__video-placeholder']}>
        <UserAvatar src={self.avatarSrc} alt={self.name} size="80" />
      </div>
      <div className={styles['pre-join__video-name']}>{selfFirstName}</div>
    </div>
  );

  const quickControls = (
    <div className={styles['pre-join__quick-controls']}>
      <div className={styles['pre-join__quick-control']}>
        <button
          type="button"
          className={[
            styles['pre-join__circle-btn'],
            media.micOn
              ? styles['pre-join__circle-btn--mic-on']
              : styles['pre-join__circle-btn--off'],
          ]
            .filter(Boolean)
            .join(' ')}
          aria-label={media.micOn ? 'Mute microphone' : 'Unmute microphone'}
          onClick={actions.toggleMic}
        >
          <Icon
            glyph={media.micOn ? <MicrophoneIcon /> : <MicrophoneOffIcon />}
            size="28"
          />
        </button>
        <span className={styles['pre-join__quick-label']}>
          {media.micOn ? 'Mute' : 'Unmute'}
        </span>
      </div>

      {mode === 'video' && (
        <div className={styles['pre-join__quick-control']}>
          <button
            type="button"
            className={[
              styles['pre-join__circle-btn'],
              media.cameraOn
                ? styles['pre-join__circle-btn--cam-on']
                : styles['pre-join__circle-btn--off'],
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
              size="28"
            />
          </button>
          <span className={styles['pre-join__quick-label']}>
            {media.cameraOn ? 'Stop Video' : 'Start Video'}
          </span>
        </div>
      )}
    </div>
  );

  // ---- Tablet layout ----
  if (isTablet) {
    return (
      <div
        className={[styles['pre-join'], styles['pre-join--tablet']]
          .filter(Boolean)
          .join(' ')}
      >
        <div className={styles['pre-join__tablet-preview']}>{videoBox}</div>
        <div className={styles['pre-join__tablet-sidebar']}>
          <div className={styles['pre-join__tablet-info']}>
            {peerAvatar}
            <span className={styles['pre-join__title']}>{title}</span>
            <span className={styles['pre-join__subtitle']}>
              Check your camera and microphone first.
            </span>
          </div>
          {quickControls}
          <Button
            emphasis="primary"
            size="large"
            leadingIcon={<Icon glyph={<PhoneOutlineIcon />} size="20" />}
            className={styles['pre-join__join-btn']}
            onClick={handleStart}
          >
            {ctaLabel}
          </Button>
          <Button
            emphasis="tertiary"
            size="medium"
            leadingIcon={<Icon glyph={<CloseIcon />} size="16" />}
            onClick={actions.cancelCall}
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  // ---- Phone layout ----
  return (
    <div className={styles['pre-join']}>
      <div className={styles['pre-join__topbar']}>
        <button
          type="button"
          className={styles['pre-join__nav-btn']}
          aria-label="Go back"
          onClick={actions.cancelCall}
        >
          <Icon glyph={<ChevronLeftIcon />} size="24" />
        </button>
        <button
          type="button"
          className={styles['pre-join__nav-btn']}
          aria-label="More options"
          onClick={() => actions.setSettingsOpen(true)}
        >
          <Icon glyph={<DotsHorizontalIcon />} size="24" />
        </button>
      </div>

      <div className={styles['pre-join__content']}>
        <div className={styles['pre-join__info']}>
          {peerAvatar}
          <h1 className={styles['pre-join__title']}>{title}</h1>
          <p className={styles['pre-join__subtitle']}>
            Check your camera and microphone first.
          </p>
        </div>

        {videoBox}

        {quickControls}
      </div>

      <div className={styles['pre-join__cta']}>
        <Button
          emphasis="primary"
          size="large"
          leadingIcon={<Icon glyph={<PhoneOutlineIcon />} size="20" />}
          className={styles['pre-join__join-btn']}
          onClick={handleStart}
        >
          {ctaLabel}
        </Button>
      </div>
    </div>
  );
}
