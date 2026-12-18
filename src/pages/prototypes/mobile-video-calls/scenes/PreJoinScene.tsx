import { useEffect, useRef } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import CloseIcon from '@mattermost/compass-icons/components/close';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import PhoneIcon from '@mattermost/compass-icons/components/phone';
import VideoOutlineIcon from '@mattermost/compass-icons/components/video-outline';
import VideoOffOutlineIcon from '@mattermost/compass-icons/components/video-off-outline';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import {
  CHANNEL_NAME,
  DM_PEER_ID,
  ROSTER,
  SELF_ID,
} from '../mobileVideoCallsData';
import styles from './PreJoinScene.module.scss';

const byId = (id: string) => ROSTER.find((p) => p.id === id) ?? ROSTER[0];

function SelfPreview({
  stream,
  cameraOn,
  name,
  avatarSrc,
}: {
  stream: MediaStream | null;
  cameraOn: boolean;
  name: string;
  avatarSrc?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | undefined>(undefined);
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = stream;
    return () => {
      el.srcObject = null;
    };
  }, [stream]);

  const firstName = name.split(' ')[0];
  return (
    <div className={styles['pre-join__video-box']}>
      {cameraOn && stream ? (
        <video
          ref={(el) => {
            videoRef.current = el ?? undefined;
          }}
          autoPlay
          playsInline
          muted
          className={styles['pre-join__video-stream']}
        />
      ) : (
        <div className={styles['pre-join__video-placeholder']}>
          <UserAvatar src={avatarSrc} alt={name} size="80" />
        </div>
      )}
      <div className={styles['pre-join__video-name']}>{firstName}</div>
    </div>
  );
}

export default function PreJoinScene() {
  const { state, actions, selfCamera } = useMobileVideoCall();
  const { formFactor, mode, media, joinMode, callContext } = state;
  const isTablet = formFactor === 'tablet';

  const peer = byId(DM_PEER_ID);
  const self = byId(SELF_ID);

  // Conversation name: peer name for DM, channel name for channel/group.
  // Matches the desktop prototype's useConversationName() / titleFor() pattern.
  const conversationName =
    callContext === 'dm'
      ? peer.name
      : callContext === 'channel'
        ? CHANNEL_NAME
        : peer.name; // group: use first peer's name as placeholder

  const title =
    joinMode === 'join-group'
      ? `Join call with ${conversationName}`
      : `Call ${conversationName}`;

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
    <SelfPreview
      stream={selfCamera.stream}
      cameraOn={mode === 'video' && media.cameraOn}
      name={self.name}
      avatarSrc={self.avatarSrc}
    />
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
            onClick={selfCamera.toggle}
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
              {mode === 'video'
                ? 'Check your camera and microphone first.'
                : 'Check your microphone first.'}
            </span>
          </div>
          {quickControls}
          <Button
            emphasis="primary"
            size="large"
            leadingIcon={<Icon glyph={<PhoneIcon />} size="20" />}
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
        <IconButton
          icon={<Icon glyph={<CloseIcon />} size="20" />}
          onClick={actions.cancelCall}
          aria-label="Cancel call"
          size="small"
          style="inverted"
          className={styles['pre-join__nav-btn']}
        />
        <IconButton
          icon={<Icon glyph={<DotsHorizontalIcon />} size="20" />}
          onClick={() => actions.setSettingsOpen(true)}
          aria-label="More options"
          size="small"
          style="inverted"
          className={styles['pre-join__nav-btn']}
        />
      </div>

      <div className={styles['pre-join__content']}>
        <div className={styles['pre-join__info']}>
          {peerAvatar}
          <h1 className={styles['pre-join__title']}>{title}</h1>
          <p className={styles['pre-join__subtitle']}>
            {mode === 'video'
              ? 'Check your camera and microphone first.'
              : 'Check your microphone first.'}
          </p>
        </div>

        {videoBox}

        {quickControls}
      </div>

      <div className={styles['pre-join__cta']}>
        <Button
          emphasis="primary"
          size="large"
          leadingIcon={<Icon glyph={<PhoneIcon />} size="20" />}
          className={styles['pre-join__join-btn']}
          onClick={handleStart}
        >
          {ctaLabel}
        </Button>
      </div>
    </div>
  );
}
