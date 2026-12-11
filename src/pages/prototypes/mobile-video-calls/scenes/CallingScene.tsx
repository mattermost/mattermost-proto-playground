import { useEffect } from 'react';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { Icon } from '@mattermost/compass-ui/components/icon';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import { CHANNEL_NAME, DM_PEER_ID, ROSTER } from '../mobileVideoCallsData';
import styles from './CallingScene.module.scss';

const byId = (id: string) => ROSTER.find((p) => p.id === id) ?? ROSTER[0];

/** Demo auto-answer after 6 s — simulates the callee picking up. */
const AUTO_ANSWER_MS = 6000;

export default function CallingScene() {
  const { state, actions } = useMobileVideoCall();
  const { mode, callContext } = state;

  const peer = byId(DM_PEER_ID);
  const calleeName =
    callContext === 'dm'
      ? peer.name
      : callContext === 'channel'
        ? `#${CHANNEL_NAME}`
        : ROSTER.slice(1, 4)
            .map((p) => p.name.split(' ')[0])
            .join(', ');

  const modeLabel =
    mode === 'video'
      ? 'Video call'
      : mode === 'phone'
        ? 'Phone call'
        : 'Audio call';

  // 6 s demo auto-answer
  useEffect(() => {
    const id = setTimeout(() => actions.accept(), AUTO_ANSWER_MS);
    return () => clearTimeout(id);
  }, [actions]);

  return (
    <div className={styles['calling']}>
      <div className={styles['calling__topbar']}>
        <span className={styles['calling__header-label']}>Calling&hellip;</span>
      </div>

      <div className={styles['calling__body']}>
        <div className={styles['calling__avatar-wrap']}>
          {/* Staggered pulse rings behind avatar */}
          <span className={styles['calling__pulse-ring']} aria-hidden />
          <span className={styles['calling__pulse-ring']} aria-hidden />
          <span className={styles['calling__pulse-ring']} aria-hidden />
          <span className={styles['calling__avatar-img']}>
            <UserAvatar
              alt={calleeName}
              src={callContext === 'dm' ? peer.avatarSrc : undefined}
              size="96"
            />
          </span>
        </div>

        <div className={styles['calling__info']}>
          <span className={styles['calling__name']}>{calleeName}</span>
          <span className={styles['calling__mode']}>{modeLabel}</span>
        </div>
      </div>

      <div className={styles['calling__footer']}>
        <button
          type="button"
          className={styles['calling__hangup']}
          aria-label="Cancel call"
          onClick={actions.cancelCall}
        >
          <Icon glyph={<PhoneHangupIcon />} size="32" />
        </button>
        <span className={styles['calling__hangup-label']}>Cancel</span>
      </div>
    </div>
  );
}
