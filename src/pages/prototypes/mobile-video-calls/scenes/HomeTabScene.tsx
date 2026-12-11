import {
  MobileHome,
  MobileTabBar,
  MobileTeamSidebar,
  MobileChannelsSidebar,
  type ChannelsSidebarModel,
} from '@mattermost/compass-proto';
import avatarStaffTeam from '@/assets/avatars/Staff Team.png';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import avatarAikoTan from '@/assets/avatars/Aiko Tan.png';
import avatarArjunPatel from '@/assets/avatars/Arjun Patel.png';
import avatarDanielle from '@/assets/avatars/Danielle Okoro.png';
import avatarDariusCole from '@/assets/avatars/Darius Cole.png';
import avatarDavidLiang from '@/assets/avatars/David Liang.png';
import avatarEmmaNovak from '@/assets/avatars/Emma Novak.png';
import avatarEthanBrooks from '@/assets/avatars/Ethan Brooks.png';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import { SELF_ID } from '../mobileVideoCallsData';

/**
 * Build a sidebar model that marks the active-call conversation with callActive.
 * Note: callActive is a MobileChannelSidebarItem-only prop not in ChannelsSidebarItemModel,
 * but toMobileItem() spreads all fields, so it passes through at runtime.
 */
function buildModel(
  callContext: 'dm' | 'gm' | 'channel',
  hasActiveCall: boolean,
  callerId: string,
  avatars: {
    aikoTan: string;
    arjunPatel: string;
    danielle: string;
    dariusCole: string;
    davidLiang: string;
    emmaNovak: string;
    ethanBrooks: string;
  },
): ChannelsSidebarModel {
  // callActive=true when user is in the call or the call is theirs
  const myCall = hasActiveCall && callerId === SELF_ID;

  const dmItem = {
    name: 'Marco Rinaldi',
    leadingVisual: 'direct-message' as const,
    avatarSrc: avatars.arjunPatel, // placeholder; real Marco avatar handled via avatarXxx props
    avatarAlt: 'Marco Rinaldi',
    showAvatarStatus: true,
    ...(callContext === 'dm' && hasActiveCall
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ({ callActive: true } as any)
      : {}),
  };

  const gmItem = {
    name: 'Aiko, Arjun, Danielle',
    leadingVisual: 'group-message' as const,
    memberCount: 4,
    ...(callContext === 'gm' && hasActiveCall
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ({ callActive: myCall } as any)
      : {}),
  };

  const channelItem = {
    name: 'ux-design',
    leadingVisual: 'public' as const,
    ...(callContext === 'channel' && hasActiveCall
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ({ callActive: myCall } as any)
      : {}),
  };

  return {
    topGroupItems: [],
    groups: [
      {
        key: 'unreads',
        category: { label: 'Unreads', showChevron: true },
        items: [dmItem],
      },
      {
        key: 'channels',
        category: {
          label: 'Channels',
          showChevron: true,
          showPlusButton: true,
        },
        items: [
          channelItem,
          { name: 'design-system', leadingVisual: 'public' as const },
          { name: 'engineering', leadingVisual: 'private' as const },
        ],
      },
      {
        key: 'dms',
        category: {
          label: 'Direct messages',
          showChevron: true,
          showPlusButton: true,
        },
        items: [
          dmItem,
          gmItem,
          {
            name: 'Danielle Okoro',
            leadingVisual: 'direct-message' as const,
            avatarSrc: avatars.danielle,
            avatarAlt: 'Danielle Okoro',
            showAvatarStatus: true,
          },
          {
            name: 'Darius Cole',
            leadingVisual: 'direct-message' as const,
            avatarSrc: avatars.dariusCole,
            avatarAlt: 'Darius Cole',
          },
        ],
      },
    ],
  };
}

export default function HomeTabScene() {
  const { state, actions } = useMobileVideoCall();
  const { callContext, phase, callerId } = state;

  const hasActiveCall = phase !== 'idle' && phase !== 'pre-join';

  const model = buildModel(callContext, hasActiveCall, callerId, {
    aikoTan: avatarAikoTan,
    arjunPatel: avatarArjunPatel,
    danielle: avatarDanielle,
    dariusCole: avatarDariusCole,
    davidLiang: avatarDavidLiang,
    emmaNovak: avatarEmmaNovak,
    ethanBrooks: avatarEthanBrooks,
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        backgroundColor: 'var(--sidebar-bg)',
      }}
    >
      <MobileHome
        teamSidebar={
          <MobileTeamSidebar
            activeTeamId="contributors"
            onSelectTeam={() => {}}
            teams={[
              {
                id: 'contributors',
                name: 'Contributors',
                src: avatarStaffTeam,
              },
            ]}
          />
        }
        channelsSidebar={
          <MobileChannelsSidebar
            teamName="Contributors"
            subtitle="Community"
            showUnreadsCategory
            model={model}
            onItemClick={() => actions.setNavScreen('channel')}
            avatarAikoTan={avatarAikoTan}
            avatarArjunPatel={avatarArjunPatel}
            avatarDanielleOkoro={avatarDanielle}
            avatarDariusCole={avatarDariusCole}
            avatarDavidLiang={avatarDavidLiang}
            avatarEmmaNovak={avatarEmmaNovak}
            avatarEthanBrooks={avatarEthanBrooks}
          />
        }
      />
      <MobileTabBar
        activeTab="home"
        onTabChange={() => {}}
        profileSrc={avatarLeonard}
        profileAlt="Leonard Riley"
      />
    </div>
  );
}
