import { useEffect, useRef, useState } from 'react';
import {
  MobileHome,
  MobileTabBar,
  MobileTeamSidebar,
  MobileChannelsSidebar,
  MobileMentions,
  MobileSavedMessages,
  MobileSearch,
  MobileSearchSuggestions,
  MobileProfile,
  MobileMenuItem,
  MobileMessage,
  mobileMessageStyles,
  type ChannelsSidebarModel,
  type MobileTabBarTab,
} from '@mattermost/compass-proto';
import { MessageSeparator } from '@mattermost/compass-ui/components/message-separator';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import AccountOutlineIcon from '@mattermost/compass-icons/components/account-outline';
import CheckCircleIcon from '@mattermost/compass-icons/components/check-circle';
import CogOutlineIcon from '@mattermost/compass-icons/components/cog-outline';
import EmoticonHappyOutlineIcon from '@mattermost/compass-icons/components/emoticon-happy-outline';
import ExitToAppIcon from '@mattermost/compass-icons/components/exit-to-app';
import avatarStaffTeam from '@/assets/avatars/Staff Team.png';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import avatarMarco from '@/assets/avatars/Marco Rinaldi.png';
import avatarAikoTan from '@/assets/avatars/Aiko Tan.png';
import avatarArjunPatel from '@/assets/avatars/Arjun Patel.png';
import avatarDanielle from '@/assets/avatars/Danielle Okoro.png';
import avatarDariusCole from '@/assets/avatars/Darius Cole.png';
import avatarDavidLiang from '@/assets/avatars/David Liang.png';
import avatarEmmaNovak from '@/assets/avatars/Emma Novak.png';
import avatarEthanBrooks from '@/assets/avatars/Ethan Brooks.png';
import avatarSofia from '@/assets/avatars/Sofia Bauer.png';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import { SELF_ID } from '../mobileVideoCallsData';
import styles from './HomeTabScene.module.scss';

const bodyText = mobileMessageStyles['mobile-message__body-text'];

const TAB_ORDER: MobileTabBarTab[] = [
  'home',
  'search',
  'mentions',
  'saved',
  'profile',
];

/** Matches `--duration-moderate` (300 ms). */
const TAB_TRANSITION_MS = 300;

function buildModel(
  callContext: 'dm' | 'gm' | 'channel',
  hasActiveCall: boolean,
  callerId: string,
): ChannelsSidebarModel {
  const myCall = hasActiveCall && callerId === SELF_ID;

  const dmItem = {
    name: 'Marco Rinaldi',
    leadingVisual: 'direct-message' as const,
    avatarSrc: avatarMarco,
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
        items: [channelItem],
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
            avatarSrc: avatarDanielle,
            avatarAlt: 'Danielle Okoro',
            showAvatarStatus: true,
          },
          {
            name: 'Darius Cole',
            leadingVisual: 'direct-message' as const,
            avatarSrc: avatarDariusCole,
            avatarAlt: 'Darius Cole',
          },
        ],
      },
    ],
  };
}

type TransitionDirection = 'forward' | 'back';

export default function HomeTabScene() {
  const { state, actions } = useMobileVideoCall();
  const { callContext, phase, callerId } = state;

  const hasActiveCall = phase !== 'idle' && phase !== 'pre-join';

  const [activeTeamId, setActiveTeamId] = useState('contributors');
  const [activeTab, setActiveTab] = useState<MobileTabBarTab>('home');
  const [displayedTab, setDisplayedTab] = useState<MobileTabBarTab>('home');
  const [outgoingTab, setOutgoingTab] = useState<MobileTabBarTab | null>(null);
  const [direction, setDirection] = useState<TransitionDirection>('forward');
  const [entered, setEntered] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const displayedTabRef = useRef(displayedTab);
  displayedTabRef.current = displayedTab;

  useEffect(() => {
    if (activeTab === displayedTabRef.current) return;
    const from = TAB_ORDER.indexOf(displayedTabRef.current);
    const to = TAB_ORDER.indexOf(activeTab);
    setDirection(to > from ? 'forward' : 'back');
    setOutgoingTab(displayedTabRef.current);
    setDisplayedTab(activeTab);
    setEntered(false);
  }, [activeTab]);

  useEffect(() => {
    if (entered || !outgoingTab) return;
    let innerId = 0;
    const outerId = requestAnimationFrame(() => {
      innerId = requestAnimationFrame(() => setEntered(true));
    });
    const timeoutId = window.setTimeout(() => {
      setOutgoingTab(null);
    }, TAB_TRANSITION_MS);
    return () => {
      cancelAnimationFrame(outerId);
      cancelAnimationFrame(innerId);
      window.clearTimeout(timeoutId);
    };
  }, [displayedTab, outgoingTab, entered]);

  const model = buildModel(callContext, hasActiveCall, callerId);

  const renderTab = (tab: MobileTabBarTab) => {
    switch (tab) {
      case 'home':
        return (
          <MobileHome
            teamSidebar={
              <MobileTeamSidebar
                activeTeamId={activeTeamId}
                onSelectTeam={setActiveTeamId}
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
        );
      case 'search':
        return (
          <MobileSearch value={searchQuery} onChange={setSearchQuery}>
            <Scrollbar>
              <MobileSearchSuggestions
                options={[
                  {
                    id: 'from',
                    modifier: 'From:',
                    description: ' a specific user',
                    onClick: () =>
                      setSearchQuery((q) => `${q}from:`.trimStart()),
                  },
                  {
                    id: 'in',
                    modifier: 'In:',
                    description: ' a specific channel',
                    onClick: () => setSearchQuery((q) => `${q}in:`.trimStart()),
                  },
                  {
                    id: 'on',
                    modifier: 'On:',
                    description: ' a specific date',
                    onClick: () => setSearchQuery((q) => `${q}on:`.trimStart()),
                  },
                ]}
              />
            </Scrollbar>
          </MobileSearch>
        );
      case 'mentions':
        return (
          <MobileMentions>
            <Scrollbar>
              <div className={styles['tab-list']}>
                <MessageSeparator type="date" label="Today" />
                <MobileMessage
                  avatarSrc={avatarSofia}
                  avatarAlt="Sofia Bauer"
                  username="Sofia Bauer"
                  timestamp="9:02 AM"
                  channelName="UX Design"
                  teamName="Contributors"
                >
                  <p className={bodyText}>
                    @Leonard Riley can you join the Q2 roadmap review at 10:30?
                  </p>
                </MobileMessage>
                <MobileMessage
                  avatarSrc={avatarMarco}
                  avatarAlt="Marco Rinaldi"
                  username="Marco Rinaldi"
                  timestamp="9:14 AM"
                  channelName="Onboarding"
                  teamName="Contributors"
                >
                  <p className={bodyText}>
                    @Leonard Riley would love a second pair of eyes on the
                    onboarding flow.
                  </p>
                </MobileMessage>
              </div>
            </Scrollbar>
          </MobileMentions>
        );
      case 'saved':
        return (
          <MobileSavedMessages>
            <Scrollbar>
              <div className={styles['tab-list']}>
                <MobileMessage
                  avatarSrc={avatarLeonard}
                  avatarAlt="Leonard Riley"
                  username="Leonard Riley"
                  timestamp="Yesterday, 2:30 PM"
                  channelName="UX Design"
                  teamName="Contributors"
                >
                  <p className={bodyText}>
                    Design review notes — final feedback before next sprint.
                  </p>
                </MobileMessage>
              </div>
            </Scrollbar>
          </MobileSavedMessages>
        );
      case 'profile':
        return (
          <MobileProfile
            avatarSrc={avatarLeonard}
            avatarAlt="Leonard Riley"
            displayName="Leonard Riley"
            username="@leonard.riley"
          >
            <Scrollbar>
              <div className={styles['profile-menu']}>
                <MobileMenuItem
                  label="Online"
                  leadingVisual={
                    <Icon
                      size="20"
                      className={styles['profile-status-icon']}
                      glyph={<CheckCircleIcon />}
                    />
                  }
                />
                <MobileMenuItem
                  label="Set a custom status"
                  leadingVisual={
                    <Icon size="20" glyph={<EmoticonHappyOutlineIcon />} />
                  }
                />
                <hr className={styles['profile-menu-divider']} />
                <MobileMenuItem
                  label="Profile"
                  leadingVisual={
                    <Icon size="20" glyph={<AccountOutlineIcon />} />
                  }
                />
                <MobileMenuItem
                  label="Settings"
                  leadingVisual={<Icon size="20" glyph={<CogOutlineIcon />} />}
                />
                <hr className={styles['profile-menu-divider']} />
                <MobileMenuItem
                  label="Sign out"
                  leadingVisual={<Icon size="20" glyph={<ExitToAppIcon />} />}
                />
              </div>
            </Scrollbar>
          </MobileProfile>
        );
    }
  };

  const layerClass = (role: 'incoming' | 'outgoing', animating: boolean) => {
    const cls = [styles['tab-layer']];
    if (!animating) return cls.join(' ');

    if (role === 'outgoing') {
      if (entered) {
        cls.push(
          direction === 'forward'
            ? styles['tab-layer--exit-left']
            : styles['tab-layer--exit-right'],
        );
      }
      return cls.join(' ');
    }

    if (!entered) {
      cls.push(
        direction === 'forward'
          ? styles['tab-layer--from-right']
          : styles['tab-layer--from-left'],
      );
    } else {
      cls.push(styles['tab-layer--entered']);
    }
    return cls.join(' ');
  };

  const animating = outgoingTab != null;

  return (
    <div className={styles['home-shell']}>
      <div className={styles['tab-viewport']}>
        {outgoingTab && (
          <div className={layerClass('outgoing', true)} aria-hidden>
            {renderTab(outgoingTab)}
          </div>
        )}
        <div className={layerClass('incoming', animating)}>
          {renderTab(displayedTab)}
        </div>
      </div>
      <MobileTabBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        profileSrc={avatarLeonard}
        profileAlt="Leonard Riley"
      />
    </div>
  );
}
