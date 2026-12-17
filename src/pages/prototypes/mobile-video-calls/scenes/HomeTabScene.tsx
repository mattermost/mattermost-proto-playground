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
  buildDefaultChannelsSidebarModel,
  type ChannelsSidebarModel,
  type ChannelsSidebarItemModel,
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
import { avatars } from '@/fixtures/avatarRegistry';
import avatarStaffTeam from '@/assets/avatars/Staff Team.png';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import { SELF_ID, DM_PEER_ID } from '../mobileVideoCallsData';
import styles from './HomeTabScene.module.scss';

const bodyText = mobileMessageStyles['mobile-message__body-text'];

const TAB_ORDER: MobileTabBarTab[] = [
  'home',
  'search',
  'mentions',
  'saved',
  'profile',
];

const TAB_TRANSITION_MS = 300;

/** Mark one sidebar row as callActive by display name. */
function withCallActive(
  model: ChannelsSidebarModel,
  targetName: string,
): ChannelsSidebarModel {
  const mark = (item: ChannelsSidebarItemModel) =>
    item.name === targetName
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ({ ...item, callActive: true } as any)
      : item;
  return {
    topGroupItems: model.topGroupItems.map(mark),
    groups: model.groups.map((g) => ({ ...g, items: g.items.map(mark) })),
  };
}

/**
 * Prepend the prototype's DM peer (Marco Rinaldi) and the GM to the DMs group.
 * buildDefaultChannelsSidebarModel doesn't include these specific conversations.
 */
function withPrototypeDms(model: ChannelsSidebarModel): ChannelsSidebarModel {
  const dmRow: ChannelsSidebarItemModel = {
    name: 'Marco Rinaldi',
    leadingVisual: 'direct-message',
    avatarSrc: avatars[DM_PEER_ID],
    avatarAlt: 'Marco Rinaldi',
    showAvatarStatus: true,
  };
  const gmRow: ChannelsSidebarItemModel = {
    name: 'Aiko, Arjun, Danielle',
    leadingVisual: 'group-message',
    memberCount: 4,
  };
  return {
    ...model,
    groups: model.groups.map((g) =>
      g.key === 'direct-messages'
        ? { ...g, items: [dmRow, gmRow, ...g.items] }
        : g,
    ),
  };
}

type TransitionDirection = 'forward' | 'back';

export default function HomeTabScene() {
  const { state, actions } = useMobileVideoCall();
  const { callContext, phase, callerId } = state;

  const hasActiveCall = phase !== 'idle' && phase !== 'pre-join';
  const myCall = hasActiveCall && callerId === SELF_ID;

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
    const timeoutId = window.setTimeout(
      () => setOutgoingTab(null),
      TAB_TRANSITION_MS,
    );
    return () => {
      cancelAnimationFrame(outerId);
      cancelAnimationFrame(innerId);
      window.clearTimeout(timeoutId);
    };
  }, [displayedTab, outgoingTab, entered]);

  const baseModel = buildDefaultChannelsSidebarModel({
    avatars,
    showUnreadsCategory: true,
  });
  const modelWithDms = withPrototypeDms(baseModel);

  const callActiveName =
    callContext === 'dm'
      ? 'Marco Rinaldi'
      : callContext === 'gm'
        ? 'Aiko, Arjun, Danielle'
        : 'UX Design';

  const model =
    hasActiveCall && (myCall || callContext === 'dm')
      ? withCallActive(modelWithDms, callActiveName)
      : modelWithDms;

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
                avatarAikoTan={avatars['aiko-tan']}
                avatarArjunPatel={avatars['arjun-patel']}
                avatarDanielleOkoro={avatars['danielle-okoro']}
                avatarDariusCole={avatars['darius-cole']}
                avatarDavidLiang={avatars['david-liang']}
                avatarEmmaNovak={avatars['emma-novak']}
                avatarEthanBrooks={avatars['ethan-brooks']}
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
                  avatarSrc={avatars['sofia-bauer']}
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
                  avatarSrc={avatars['marco-rinaldi']}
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
                  avatarSrc={avatars['leonard-riley']}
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
            avatarSrc={avatars['leonard-riley']}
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
        profileSrc={avatars['leonard-riley']}
        profileAlt="Leonard Riley"
      />
    </div>
  );
}
