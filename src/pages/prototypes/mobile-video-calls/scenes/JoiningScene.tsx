import { useEffect } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Spinner } from '@mattermost/compass-ui/components/spinner';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import CloseIcon from '@mattermost/compass-icons/components/close';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import {
  CHANNEL_NAME,
  DM_PEER_ID,
  ROSTER,
  groupChatName,
} from '../mobileVideoCallsData';
import styles from './JoiningScene.module.scss';

const byId = (id: string) => ROSTER.find((p) => p.id === id) ?? ROSTER[0];

/** Connecting duration before transitioning to active. */
const JOINING_MS = 1600;

export default function JoiningScene() {
  const { state, actions } = useMobileVideoCall();
  const { callContext, count } = state;

  const peer = byId(DM_PEER_ID);

  const calleeName =
    callContext === 'dm'
      ? peer.name
      : callContext === 'gm'
        ? groupChatName(count)
        : CHANNEL_NAME;

  // Auto-transition to active after connecting delay
  useEffect(() => {
    const id = setTimeout(() => actions.joined(), JOINING_MS);
    return () => clearTimeout(id);
  }, [actions]);

  return (
    <div className={styles['joining']}>
      {/* Top bar: close + dots */}
      <div className={styles['joining__topbar']}>
        <IconButton
          icon={<Icon glyph={<CloseIcon />} size="20" />}
          onClick={actions.cancelCall}
          aria-label="Cancel"
          size="small"
          style="inverted"
          className={styles['joining__nav-btn']}
        />
        <IconButton
          icon={<Icon glyph={<DotsHorizontalIcon />} size="20" />}
          onClick={() => actions.setSettingsOpen(true)}
          aria-label="More options"
          size="small"
          style="inverted"
          className={styles['joining__nav-btn']}
        />
      </div>

      {/* Main content */}
      <div className={styles['joining__content']}>
        <div className={styles['joining__info']}>
          {callContext === 'dm' && (
            <UserAvatar src={peer.avatarSrc} alt={peer.name} size="48" />
          )}
          <h1 className={styles['joining__title']}>
            Joining call with {calleeName}…
          </h1>
          <p className={styles['joining__subtitle']}>Connecting…</p>
        </div>

        <Spinner size="32" />
      </div>

      {/* CTA: cancel */}
      <div className={styles['joining__cta']}>
        <Button
          emphasis="primary"
          destructive
          size="large"
          leadingIcon={<Icon glyph={<PhoneHangupIcon />} size="20" />}
          className={styles['joining__cancel-btn']}
          onClick={actions.cancelCall}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
