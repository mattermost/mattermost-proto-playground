import {
  MobileHome,
  MobileTabBar,
  MobileTeamSidebar,
  MobileChannelsSidebar,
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

export default function HomeTabScene() {
  const { actions } = useMobileVideoCall();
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
