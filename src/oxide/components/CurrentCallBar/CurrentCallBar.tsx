import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { oxideChannel, oxideUser } from '../../fixtures/oxideFixtures';
import {
  formatCallTimer,
  type OxideCurrentCall,
} from '../../hooks/useOxideCall';
import styles from './CurrentCallBar.module.scss';

export interface CurrentCallBarProps {
  /** The call I am in (`useOxideCall().current`). */
  call: OxideCurrentCall;
  /** Epoch ms, ticking, for the timer. */
  now: number;
  /** Tap the bar → the full call screen. */
  onOpen: () => void;
  onToggleMute: () => void;
  onLeave: () => void;
}

/**
 * The call I am in, docked under the channel header (CurrentCallBar.kt): who
 * is talking, the timer and channel, Mute and Leave. Shown in every channel
 * while I am in a call.
 */
export default function CurrentCallBar({
  call,
  now,
  onOpen,
  onToggleMute,
  onLeave,
}: CurrentCallBarProps) {
  const muted = call.participants.find((p) => p.userId === 'me')?.muted ?? true;
  const speaker = call.speakerId ? oxideUser(call.speakerId) : null;
  const talking = speaker
    ? `${call.speakerId === 'me' ? 'You' : speaker.name} is talking…`
    : 'No one is talking';
  const status =
    call.phase === 'connected'
      ? formatCallTimer(now, call.startedAt)
      : call.phase === 'reconnecting'
        ? 'Reconnecting…'
        : 'Connecting…';

  return (
    <div className={styles['current-call-bar']}>
      <button
        type="button"
        className={styles['current-call-bar__open']}
        onClick={onOpen}
        aria-label={`${talking} Open call`}
      >
        <span className={styles['current-call-bar__lead']} aria-hidden>
          {speaker ? (
            <span className={styles['current-call-bar__speaker']}>
              <UserAvatar
                size="36"
                src={speaker.avatar}
                alt=""
                name={speaker.name}
              />
            </span>
          ) : (
            <Icon glyph={<MicrophoneOffIcon />} size="20" />
          )}
        </span>
        <span className={styles['current-call-bar__text']}>
          <span className={styles['current-call-bar__talking']}>{talking}</span>
          <span className={styles['current-call-bar__meta']}>
            {status} • {oxideChannel(call.channelId).name}
          </span>
        </span>
      </button>
      <button
        type="button"
        className={styles['current-call-bar__button']}
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute' : 'Mute'}
      >
        <Icon
          glyph={muted ? <MicrophoneOffIcon /> : <MicrophoneIcon />}
          size="20"
        />
      </button>
      <span className={styles['current-call-bar__divider']} aria-hidden />
      <button
        type="button"
        className={`${styles['current-call-bar__button']} ${styles['current-call-bar__button--leave']}`}
        onClick={onLeave}
        aria-label="Leave call"
      >
        <Icon glyph={<PhoneHangupIcon />} size="20" />
      </button>
    </div>
  );
}
