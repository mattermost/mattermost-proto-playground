import { useMobileVideoCall } from '../mobileVideoCallContext';

export default function ActiveCallScene() {
  const { state, participants } = useMobileVideoCall();
  const isTablet = state.formFactor === 'tablet';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--spacing-m)',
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
      <span>Active call — {participants.length} participants</span>
      <span style={{ opacity: 0.72 }}>
        {state.mode} mode · {state.view} view
      </span>
      <span style={{ opacity: 0.56, fontSize: 'var(--font-size-75)' }}>
        Full scene built in Phase 2
      </span>
    </div>
  );
}
