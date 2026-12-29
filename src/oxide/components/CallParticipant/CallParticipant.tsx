import HandRightIcon from '@mattermost/compass-icons/components/hand-right';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import {
  oxideUser,
  type OxideCallParticipant,
} from '../../fixtures/oxideFixtures';
import { cx } from '../../utils/cx';
import styles from './CallParticipant.module.scss';

export interface CallParticipantProps {
  participant: OxideCallParticipant;
  /** Talking now: two green halos round the avatar. */
  speaking?: boolean;
  /** Shows "HOST" under the name (not in a DM). */
  host?: boolean;
  /** 72 instead of 96 when the grid overflows. */
  compact?: boolean;
}

/**
 * One person on the call screen (ParticipantCard.kt + CallAvatar.kt): the
 * avatar with speaking halos, a mute badge bottom-right and a reaction or
 * raised hand top-right, then the name ("{name} (you)") and HOST.
 */
export default function CallParticipant({
  participant,
  speaking = false,
  host = false,
  compact = false,
}: CallParticipantProps) {
  const user = oxideUser(participant.userId);
  const isMe = participant.userId === 'me';
  const name = isMe ? `${user.name} (you)` : user.name;
  const status = [
    participant.muted ? 'muted' : 'unmuted',
    speaking ? 'talking' : null,
    participant.raisedHandAt ? 'hand raised' : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div
      className={cx(
        styles['call-participant'],
        compact && styles['call-participant--compact'],
        speaking && styles['call-participant--speaking'],
      )}
      role="listitem"
      aria-label={`${name}${host ? ', host' : ''}, ${status}`}
    >
      <div className={styles['call-participant__avatar']} aria-hidden>
        <UserAvatar
          size={compact ? '72' : '96'}
          src={user.avatar}
          alt=""
          name={user.name}
        />
        <span
          className={cx(
            styles['call-participant__mute'],
            !participant.muted && styles['call-participant__mute--live'],
          )}
        >
          <Icon
            glyph={
              participant.muted ? <MicrophoneOffIcon /> : <MicrophoneIcon />
            }
            size={compact ? '16' : '20'}
          />
        </span>
        {participant.reaction || participant.raisedHandAt ? (
          <span className={styles['call-participant__top']}>
            {participant.reaction ? (
              <span className={styles['call-participant__emoji']}>
                {participant.reaction}
              </span>
            ) : (
              <span className={styles['call-participant__hand']}>
                <Icon glyph={<HandRightIcon />} size={compact ? '16' : '24'} />
              </span>
            )}
          </span>
        ) : null}
      </div>
      <span className={styles['call-participant__name']}>{name}</span>
      {host ? (
        <span className={styles['call-participant__host']}>HOST</span>
      ) : null}
    </div>
  );
}
