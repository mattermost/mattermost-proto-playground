import { Spinner } from '@mattermost/compass-ui/components/spinner';
import { useMobileVideoCall } from '../mobileVideoCallContext';

export default function JoiningScene() {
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
      <Spinner size="32" />
      <span>Joining call…</span>
    </div>
  );
}
