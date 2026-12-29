import PhoneInTalkIcon from '@mattermost/compass-icons/components/phone-in-talk';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { oxideUser } from '../../fixtures/oxideFixtures';
import { formatCallTimer } from '../../hooks/useOxideCall';
import { cx } from '../../utils/cx';
import styles from './JoinCallBanner.module.scss';

/** At most this many faces; the rest read as "+N". */
const MAX_AVATARS = 3;

export interface JoinCallBannerProps {
  /** People in the call (user ids), in join order. */
  participantIds: string[];
  /** When the call started (epoch ms). */
  startedAt: number;
  /** Epoch ms, ticking, for the timer. */
  now: number;
  /** The call is at its participant limit: no join. */
  full?: boolean;
  onJoin: () => void;
}

/**
 * The green "Join call" strip under the channel header (JoinCallBanner.kt):
 * shown while the channel has a running call I am not in. The whole strip
 * joins. At the participant limit it turns grey and can't be tapped.
 */
export default function JoinCallBanner({
  participantIds,
  startedAt,
  now,
  full = false,
  onJoin,
}: JoinCallBannerProps) {
  const shown = participantIds.slice(0, MAX_AVATARS);
  const others = participantIds.length - shown.length;
  const names = participantIds.map((id) => oxideUser(id).name);
  const label = full ? 'Participant limit reached' : 'Join call';

  return (
    <button
      type="button"
      className={cx(
        styles['join-call-banner'],
        full && styles['join-call-banner--full'],
      )}
      disabled={full}
      onClick={onJoin}
      aria-label={`${label}. ${names.slice(0, MAX_AVATARS).join(', ')}${
        others > 0 ? `, +${others}` : ''
      } in the call`}
    >
      {full ? null : <Icon glyph={<PhoneInTalkIcon />} size="16" />}
      <span className={styles['join-call-banner__label']}>{label}</span>
      {full ? null : (
        <span className={styles['join-call-banner__timer']}>
          {formatCallTimer(now, startedAt)}
        </span>
      )}
      <span className={styles['join-call-banner__stack']} aria-hidden>
        {shown.map((id) => {
          const user = oxideUser(id);
          return (
            <span key={id} className={styles['join-call-banner__face']}>
              <UserAvatar size="24" src={user.avatar} alt="" name={user.name} />
            </span>
          );
        })}
        {others > 0 ? (
          <span
            className={cx(
              styles['join-call-banner__face'],
              styles['join-call-banner__more'],
            )}
          >
            +{others}
          </span>
        ) : null}
      </span>
    </button>
  );
}
