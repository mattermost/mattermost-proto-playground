import {
  MobileNavigationBar,
  MobileMessageInput,
  MobileTabBar,
} from '@mattermost/compass-proto';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import { CHANNEL_NAME, DM_PEER_ID, ROSTER } from '../mobileVideoCallsData';

export default function ConversationScene() {
  const { state, actions } = useMobileVideoCall();
  const { callContext } = state;
  const peerName =
    callContext === 'dm'
      ? (ROSTER.find((p) => p.id === DM_PEER_ID)?.name ?? 'DM')
      : callContext === 'gm'
        ? ROSTER.slice(1, 4)
            .map((p) => p.name.split(' ')[0])
            .join(', ')
        : CHANNEL_NAME;
  const variant =
    callContext === 'dm' ? 'dm' : callContext === 'gm' ? 'gm' : 'channel';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        backgroundColor: 'var(--center-channel-bg)',
      }}
    >
      <MobileNavigationBar
        name={peerName}
        variant={variant}
        onBackClick={() => actions.setNavScreen('home')}
      />
      <Scrollbar style={{ flex: '1 1 auto', minHeight: 0 }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            minHeight: '100%',
            padding: 'var(--spacing-m)',
            boxSizing: 'border-box',
            color: 'rgba(var(--center-channel-color-rgb), 0.72)',
            fontSize: 'var(--font-size-200)',
            lineHeight: 'var(--line-height-200)',
          }}
        >
          <span>Conversation stub — scenes built in Phase 2</span>
        </div>
      </Scrollbar>
      <MobileMessageInput />
      <MobileTabBar activeTab="home" onTabChange={() => {}} />
    </div>
  );
}
