import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { Button } from '@mattermost/compass-ui/components/button';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import { DM_PEER_ID, ROSTER } from '../mobileVideoCallsData';

export default function IncomingCallScene() {
  const { state } = useMobileVideoCall();
  const peer = ROSTER.find((p) => p.id === DM_PEER_ID);
  const isTablet = state.formFactor === 'tablet';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--spacing-xl)',
        height: '100%',
        padding: 'var(--spacing-xxl)',
        boxSizing: 'border-box',
        backgroundColor: '#1e1e1e',
        color: '#fff',
        fontSize: isTablet ? 'var(--font-size-300)' : 'var(--font-size-200)',
        lineHeight: isTablet
          ? 'var(--line-height-300)'
          : 'var(--line-height-200)',
      }}
    >
      {peer && (
        <UserAvatar
          alt={peer.name}
          src={peer.avatarSrc}
          size={isTablet ? '96' : '80'}
        />
      )}
      <span
        style={
          { fontWeight: 'var(--font-weight-semibold)' } as React.CSSProperties
        }
      >
        Incoming {state.mode === 'video' ? 'video' : 'audio'} call
      </span>
      <div style={{ display: 'flex', gap: 'var(--spacing-l)' }}>
        <Button emphasis="primary" destructive disabled>
          Decline
        </Button>
        <Button emphasis="primary" disabled>
          Accept
        </Button>
      </div>
      <span style={{ opacity: 0.72, fontSize: 'var(--font-size-75)' }}>
        Full scene built in Phase 2
      </span>
    </div>
  );
}
