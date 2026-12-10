import { Button } from '@mattermost/compass-ui/components/button';
import { useMobileVideoCall } from '../mobileVideoCallContext';

export default function PreJoinScene() {
  const { state } = useMobileVideoCall();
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
      <span>Pre-join — built in Phase 2</span>
      <Button emphasis="primary" disabled>
        Start call
      </Button>
    </div>
  );
}
