import { useState } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import PhoneIcon from '@mattermost/compass-icons/components/phone';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import { useCallTimer } from '../../../video-calls/hooks/useCallTimer';
import styles from './MobileCrossAppPip.module.scss';

export type PipPlatform = 'ios' | 'android';

export interface MobileCrossAppPipProps {
  platform: PipPlatform;
  mode: 'video' | 'audio' | 'phone';
  micOn: boolean;
  callStartedAt: number | null;
  remoteParticipantName?: string;
  onReturnToApp?: () => void;
  onLeave?: () => void;
  onMicToggle?: () => void;
}

export default function MobileCrossAppPip({
  platform,
  mode,
  micOn,
  callStartedAt,
  remoteParticipantName = 'Participant',
  onReturnToApp,
  onLeave,
  onMicToggle,
}: MobileCrossAppPipProps) {
  const { label: timer } = useCallTimer(callStartedAt);
  const [pipCorner] = useState<'top-right'>('top-right');
  const isVideo = mode === 'video';

  return (
    <div
      className={[
        styles['pip-backdrop'],
        styles[`pip-backdrop--${platform}`],
      ].join(' ')}
    >
      {/* Mock OS background */}
      <div className={styles['pip-backdrop__os-bg']}>
        <div className={styles['pip-backdrop__home-indicator']} />
        <div className={styles['pip-backdrop__status-bar']}>
          <span className={styles['pip-backdrop__time']}>9:41</span>
          <span className={styles['pip-backdrop__signals']}>●●● ◀</span>
        </div>
        <div className={styles['pip-backdrop__screen-content']}>
          <div className={styles['pip-backdrop__app-row']}>
            {['Messages', 'Maps', 'Safari', 'Music'].map((app) => (
              <div key={app} className={styles['pip-backdrop__app-icon']}>
                <span className={styles['pip-backdrop__app-label']}>{app}</span>
              </div>
            ))}
          </div>
          <p className={styles['pip-backdrop__hint']}>
            {platform === 'ios' ? 'iOS Home Screen' : 'Android Home Screen'}
          </p>
        </div>
      </div>

      {/* PiP overlay window */}
      <div
        className={[
          styles['pip-window'],
          styles[`pip-window--${pipCorner}`],
          isVideo ? styles['pip-window--video'] : styles['pip-window--audio'],
        ].join(' ')}
      >
        {isVideo ? (
          <div className={styles['pip-window__video-bg']} />
        ) : (
          <div className={styles['pip-window__audio-bg']}>
            <span className={styles['pip-window__name']}>
              {remoteParticipantName}
            </span>
            <span className={styles['pip-window__timer']}>{timer}</span>
          </div>
        )}

        {/* PiP controls overlay */}
        <div className={styles['pip-window__controls']}>
          <IconButton
            icon={
              <Icon
                glyph={micOn ? <MicrophoneIcon /> : <MicrophoneOffIcon />}
                size="20"
              />
            }
            onClick={onMicToggle}
            aria-label={micOn ? 'Mute' : 'Unmute'}
            size="small"
            className={styles['pip-window__ctrl-btn']}
          />
          <IconButton
            icon={<Icon glyph={<PhoneHangupIcon />} size="20" />}
            onClick={onLeave}
            aria-label="Leave call"
            size="small"
            className={[
              styles['pip-window__ctrl-btn'],
              styles['pip-window__leave-btn'],
            ].join(' ')}
          />
          <IconButton
            icon={<Icon glyph={<PhoneIcon />} size="20" />}
            onClick={onReturnToApp}
            aria-label="Return to Mattermost"
            size="small"
            className={styles['pip-window__ctrl-btn']}
          />
        </div>

        {isVideo && (
          <div className={styles['pip-window__timer-badge']}>{timer}</div>
        )}
      </div>

      {/* Return-to-app banner (iOS style) */}
      {platform === 'ios' && (
        <button
          type="button"
          className={styles['pip-backdrop__return-banner']}
          onClick={onReturnToApp}
        >
          <span className={styles['pip-backdrop__return-icon']}>📞</span>
          <span className={styles['pip-backdrop__return-label']}>
            Touch to return to Mattermost
          </span>
        </button>
      )}
    </div>
  );
}
