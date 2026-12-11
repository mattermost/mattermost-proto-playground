import { useEffect } from 'react';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { Icon } from '@mattermost/compass-ui/components/icon';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import PhoneIcon from '@mattermost/compass-icons/components/phone';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import { DM_PEER_ID, ROSTER } from '../mobileVideoCallsData';
import styles from './IncomingCallScene.module.scss';

const byId = (id: string) => ROSTER.find((p) => p.id === id) ?? ROSTER[0];

/** Incoming call rings for 30 s before auto-missing. */
const RING_TIMEOUT_MS = 30_000;

export default function IncomingCallScene() {
  const { state, actions } = useMobileVideoCall();
  const { mode, callerId } = state;

  const caller = byId(callerId ?? DM_PEER_ID);

  const callTypeLabel =
    mode === 'video'
      ? 'Incoming video call'
      : mode === 'phone'
        ? 'Incoming phone call'
        : 'Incoming audio call';

  // 30 s timeout → missed call
  useEffect(() => {
    const id = setTimeout(() => actions.missIncoming(), RING_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [actions]);

  return (
    <div className={styles['incoming']}>
      <div className={styles['incoming__topbar']}>
        <span className={styles['incoming__call-type']}>{callTypeLabel}</span>
      </div>

      <div className={styles['incoming__body']}>
        <div className={styles['incoming__avatar-wrap']}>
          <span className={styles['incoming__pulse-ring']} aria-hidden />
          <span className={styles['incoming__pulse-ring']} aria-hidden />
          <span className={styles['incoming__avatar-img']}>
            <UserAvatar alt={caller.name} src={caller.avatarSrc} size="96" />
          </span>
        </div>

        <div className={styles['incoming__info']}>
          <span className={styles['incoming__name']}>{caller.name}</span>
          <span className={styles['incoming__subtitle']}>
            {mode === 'phone' ? 'Mobile · +1 312-555-0174' : 'Mattermost call'}
          </span>
        </div>
      </div>

      <div className={styles['incoming__footer']}>
        <button
          type="button"
          className={[
            styles['incoming__btn'],
            styles['incoming__btn--decline'],
          ].join(' ')}
          aria-label="Decline call"
          onClick={actions.decline}
        >
          <Icon glyph={<PhoneHangupIcon />} size="20" />
          Decline
        </button>

        <button
          type="button"
          className={[
            styles['incoming__btn'],
            styles['incoming__btn--accept'],
          ].join(' ')}
          aria-label="Accept call"
          onClick={() => actions.accept()}
        >
          <Icon glyph={<PhoneIcon />} size="20" />
          Accept
        </button>
      </div>
    </div>
  );
}
