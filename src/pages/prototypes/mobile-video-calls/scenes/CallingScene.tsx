import { useEffect, useRef } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import CloseIcon from '@mattermost/compass-icons/components/close';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import VideoOutlineIcon from '@mattermost/compass-icons/components/video-outline';
import VideoOffOutlineIcon from '@mattermost/compass-icons/components/video-off-outline';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import {
  CHANNEL_NAME,
  DM_PEER_ID,
  ROSTER,
  SELF_ID,
} from '../mobileVideoCallsData';
import styles from './CallingScene.module.scss';

const byId = (id: string) => ROSTER.find((p) => p.id === id) ?? ROSTER[0];

/** Demo auto-answer after 6 s — simulates the callee picking up. */
const AUTO_ANSWER_MS = 6000;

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
    <div className={styles['calling__video-box']}>
      {cameraOn && stream ? (
        <video
          ref={(el) => {
            videoRef.current = el ?? undefined;
          }}
          autoPlay
          playsInline
          muted
          className={styles['calling__video-stream']}
        />
      ) : (
        <div className={styles['calling__video-placeholder']}>
          <UserAvatar src={avatarSrc} alt={name} size="80" />
        </div>
      )}
      <div className={styles['calling__video-name']}>{firstName}</div>
    </div>
  );
}

export default function CallingScene() {
  const { state, actions, selfCamera } = useMobileVideoCall();
  const { mode, callContext, media } = state;

  const peer = byId(DM_PEER_ID);
  const self = byId(SELF_ID);
  const calleeName =
    callContext === 'dm'
      ? peer.name
      : callContext === 'channel'
        ? `#${CHANNEL_NAME}`
        : ROSTER.slice(1, 4)
            .map((p) => p.name.split(' ')[0])
            .join(', ');

  // 6 s demo auto-answer
  useEffect(() => {
    const id = setTimeout(() => actions.accept(), AUTO_ANSWER_MS);
    return () => clearTimeout(id);
  }, [actions]);

  return (
    <div className={styles['calling']}>
      {/* Top bar: close + dots */}
      <div className={styles['calling__topbar']}>
        <IconButton
          icon={<Icon glyph={<CloseIcon />} size="20" />}
          onClick={actions.cancelCall}
          aria-label="Cancel call"
          size="small"
          style="inverted"
          className={styles['calling__nav-btn']}
        />
        <IconButton
          icon={<Icon glyph={<DotsHorizontalIcon />} size="20" />}
          onClick={() => actions.setSettingsOpen(true)}
          aria-label="More options"
          size="small"
          style="inverted"
          className={styles['calling__nav-btn']}
        />
      </div>

      {/* Main content */}
      <div className={styles['calling__content']}>
        {/* Peer info */}
        <div className={styles['calling__info']}>
          <UserAvatar
            src={callContext === 'dm' ? peer.avatarSrc : undefined}
            alt={calleeName}
            size="48"
          />
          <h1 className={styles['calling__title']}>
            Calling {calleeName}&hellip;
          </h1>
          <p className={styles['calling__subtitle']}>
            Waiting for them to answer.
          </p>
        </div>

        {/* Self-view box */}
        <SelfPreview
          stream={selfCamera.stream}
          cameraOn={mode === 'video' && media.cameraOn}
          name={self.name}
          avatarSrc={self.avatarSrc}
        />

        {/* Quick controls: Mic + Camera */}
        <div className={styles['calling__quick-controls']}>
          <div className={styles['calling__quick-control']}>
            <button
              type="button"
              className={[
                styles['calling__circle-btn'],
                media.micOn
                  ? styles['calling__circle-btn--mic-on']
                  : styles['calling__circle-btn--off'],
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
            <span className={styles['calling__quick-label']}>
              {media.micOn ? 'Mute' : 'Unmute'}
            </span>
          </div>

          {mode === 'video' && (
            <div className={styles['calling__quick-control']}>
              <button
                type="button"
                className={[
                  styles['calling__circle-btn'],
                  media.cameraOn
                    ? styles['calling__circle-btn--cam-on']
                    : styles['calling__circle-btn--off'],
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-label={
                  media.cameraOn ? 'Turn camera off' : 'Turn camera on'
                }
                onClick={selfCamera.toggle}
              >
                <Icon
                  glyph={
                    media.cameraOn ? (
                      <VideoOutlineIcon />
                    ) : (
                      <VideoOffOutlineIcon />
                    )
                  }
                  size="28"
                />
              </button>
              <span className={styles['calling__quick-label']}>
                {media.cameraOn ? 'Stop Video' : 'Start Video'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* CTA: red Cancel button */}
      <div className={styles['calling__cta']}>
        <Button
          emphasis="primary"
          destructive
          size="large"
          leadingIcon={<Icon glyph={<PhoneHangupIcon />} size="20" />}
          className={styles['calling__cancel-btn']}
          onClick={actions.cancelCall}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
