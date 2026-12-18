import { useEffect } from 'react';
import { Spinner } from '@mattermost/compass-ui/components/spinner';
import { Button } from '@mattermost/compass-ui/components/button';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import { DM_PEER_ID, ROSTER } from '../mobileVideoCallsData';

const byId = (id: string) => ROSTER.find((p) => p.id === id) ?? ROSTER[0];

/** Connecting duration before transitioning to active. */
const JOINING_MS = 1600;

export default function JoiningScene() {
  const { state, actions } = useMobileVideoCall();
  const { callerId, formFactor } = state;
  const isTablet = formFactor === 'tablet';

  const caller = byId(callerId ?? DM_PEER_ID);

  // Auto-transition to active after connecting delay
  useEffect(() => {
    const id = setTimeout(() => actions.joined(), JOINING_MS);
    return () => clearTimeout(id);
  }, [actions]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--spacing-l)',
        height: '100%',
        paddingTop: 'var(--device-safe-top, 62px)',
        paddingLeft: 'var(--spacing-xxl)',
        paddingRight: 'var(--spacing-xxl)',
        paddingBottom: 'var(--spacing-xxl)',
        boxSizing: 'border-box',
        backgroundColor: 'var(--calls-bg)',
        color: '#fff',
        fontSize: isTablet ? 'var(--font-size-300)' : 'var(--font-size-200)',
        lineHeight: isTablet
          ? 'var(--line-height-300)'
          : 'var(--line-height-200)',
      }}
    >
      <UserAvatar
        alt={caller.name}
        src={caller.avatarSrc}
        size={isTablet ? '96' : '80'}
      />
      <Spinner size="32" />
      <span>Joining call with {caller.name}…</span>
      <span
        style={{
          opacity: 0.72,
          fontSize: 'var(--font-size-75)',
          lineHeight: 'var(--line-height-75)',
        }}
      >
        Connecting…
      </span>
      <Button
        emphasis="tertiary"
        size="small"
        style={{ color: 'rgba(255,255,255,0.72)' } as React.CSSProperties}
        onClick={actions.cancelCall}
      >
        Cancel
      </Button>
    </div>
  );
}
