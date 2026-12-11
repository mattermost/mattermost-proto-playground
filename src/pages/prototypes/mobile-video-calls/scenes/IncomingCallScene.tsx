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
  const { mode, callerId, formFactor } = state;
  const isTablet = formFactor === 'tablet';

  const caller = byId(callerId ?? DM_PEER_ID);
  const modeLabel =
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
      <div className={styles['incoming__body']}>
        <div className={styles['incoming__avatar-wrap']}>
          <span className={styles['incoming__pulse-ring']} aria-hidden />
          <span className={styles['incoming__pulse-ring']} aria-hidden />
          <UserAvatar
            alt={caller.name}
            src={caller.avatarSrc}
            size={isTablet ? '96' : '80'}
          />
        </div>

        <span className={styles['incoming__type-badge']}>{modeLabel}</span>
        <span className={styles['incoming__name']}>{caller.name}</span>
        <span className={styles['incoming__subtitle']}>
          {mode === 'phone' ? 'Mobile · +1 312-555-0174' : 'Mattermost call'}
        </span>
      </div>

      <div className={styles['incoming__footer']}>
        <div className={styles['incoming__action']}>
          <button
            type="button"
            className={[
              styles['incoming__action-btn'],
              styles['incoming__action-btn--decline'],
            ].join(' ')}
            aria-label="Decline call"
            onClick={actions.decline}
          >
            <Icon glyph={<PhoneHangupIcon />} size="32" />
          </button>
          <span className={styles['incoming__action-label']}>Decline</span>
        </div>

        <div className={styles['incoming__action']}>
          <button
            type="button"
            className={[
              styles['incoming__action-btn'],
              styles['incoming__action-btn--accept'],
            ].join(' ')}
            aria-label="Accept call"
            onClick={() => actions.accept()}
          >
            <Icon glyph={<PhoneIcon />} size="32" />
          </button>
          <span className={styles['incoming__action-label']}>Accept</span>
        </div>
      </div>
    </div>
  );
}
