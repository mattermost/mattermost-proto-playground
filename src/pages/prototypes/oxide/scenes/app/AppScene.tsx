import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { MobileNavStack } from '@mattermost/compass-proto';
import {
  CallScreen,
  NetworkModeSheet,
  NetworkStatusSheet,
  OXIDE_ME,
  OXIDE_POSTS,
  OXIDE_SERVERS,
  OxideTabScaffold,
  ServersDrawer,
  useOxideCall,
  useOxideOutbox,
  type OxideHomeTab,
  type OxidePost,
  type OxidePresence,
} from '@mattermost/compass-proto';
import styles from '../../Oxide.module.scss';
import { APP_SCREENS, type AppScreen } from '../../oxide.scenes';
import ChannelScene from '../channel/ChannelScene';
import ThreadScene from '../channel/ThreadScene';
import HomeTab from '../home/HomeTab';
import ActivityTab from '../tabs/ActivityTab';
import {
  activityItems,
  type ActivityFilter,
  type ActivityItem,
} from '../tabs/activityItems';
import SavedTab from '../tabs/SavedTab';
import SearchTab from '../tabs/SearchTab';
import YouTab from '../tabs/YouTab';

type AppOverlay =
  'servers' | 'network-status' | 'network-mode' | 'about' | null;

export type AppNav = {
  tab: OxideHomeTab;
  screen: AppScreen;
  channelId: string;
  threadId: string;
  /** The full call screen is up (minimized: false, the call goes on). */
  call: boolean;
};

type AppSceneProps = {
  nav: AppNav;
  /** Team picked during onboarding; Home opens on it. */
  initialTeamId?: string;
  onNavChange: (next: Partial<AppNav>) => void;
  onLogOut: () => void;
};

/**
 * The signed-in app. Lives inside `OxidePrototype` so it can own the outbox
 * (`useOxideOutbox` reads the network posture) and share one set of posts
 * with every tab, channel and thread.
 */
export default function AppScene({
  nav,
  initialTeamId = 'ops',
  onNavChange,
  onLogOut,
}: AppSceneProps) {
  const outbox = useOxideOutbox(OXIDE_POSTS);
  const calls = useOxideCall();
  const [overlay, setOverlay] = useState<AppOverlay>(null);
  const [savedIds, setSavedIds] = useState(() =>
    OXIDE_POSTS.filter((p) => p.saved).map((p) => p.id),
  );
  const [followedThreadIds, setFollowedThreadIds] = useState(['ir-1']);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSubmitted, setSearchSubmitted] = useState('');
  // Tab bodies unmount on tab change, so their lasting choices live here.
  const [teamId, setTeamId] = useState(initialTeamId);
  const [muted, setMuted] = useState<Record<string, boolean>>({});
  const [presence, setPresence] = useState<OxidePresence>(OXIDE_ME.presence);
  const [threadBack, setThreadBack] = useState<AppScreen>('channel');
  const close = () => setOverlay(null);
  const showNetwork = () => setOverlay('network-status');

  // Saved state is local to the prototype, layered over the outbox posts.
  const posts = useMemo(
    () => outbox.posts.map((p) => ({ ...p, saved: savedIds.includes(p.id) })),
    [outbox.posts, savedIds],
  );
  const app = { ...outbox, posts };
  const activity = activityItems(posts, readIds, followedThreadIds);
  const activityBadge = activity.filter(
    (i) => i.unread && i.kind !== 'sent',
  ).length;
  const failedChannelIds = posts
    .filter((p) => p.delivery === 'failed')
    .map((p) => p.channelId);

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  const toggleSave = (id: string) => setSavedIds((ids) => toggle(ids, id));
  const toggleFollow = (id: string) =>
    setFollowedThreadIds((ids) => toggle(ids, id));

  const openChannel = (channelId: string) =>
    onNavChange({ channelId, screen: 'channel' });

  // Start or join the open channel's call, then show the call screen.
  const joinCall = (channelId: string) => {
    calls.join(channelId);
    onNavChange({ call: true });
  };
  // The Call entry point opens the screen with no call yet: join it.
  const { current, join } = calls;
  useEffect(() => {
    if (nav.call && !current) join(nav.channelId);
  }, [nav.call, nav.channelId, current, join]);
  const openThread = (threadId: string, from: AppScreen) => {
    const root = posts.find((p) => p.id === threadId);
    setThreadBack(from);
    onNavChange({
      threadId,
      channelId: root?.channelId ?? nav.channelId,
      screen: 'thread',
    });
  };
  const openPost = (post: OxidePost) =>
    post.rootId ? openThread(post.rootId, 'tabs') : openChannel(post.channelId);
  const openActivity = (item: ActivityItem) => {
    setReadIds((ids) => [...ids, item.post.id, item.threadId ?? item.post.id]);
    if (item.threadId) openThread(item.threadId, 'tabs');
    else openChannel(item.post.channelId);
  };

  const renderTab = () => {
    switch (nav.tab) {
      case 'search':
        return (
          <SearchTab
            posts={posts}
            query={searchQuery}
            onQueryChange={setSearchQuery}
            submitted={searchSubmitted}
            onSubmittedChange={setSearchSubmitted}
            onOpen={openPost}
            onConnectionClick={showNetwork}
          />
        );
      case 'activity':
        return (
          <ActivityTab
            items={activity}
            filter={activityFilter}
            onFilterChange={setActivityFilter}
            onMarkAllRead={() =>
              setReadIds(activity.map((i) => i.threadId ?? i.post.id))
            }
            onOpen={openActivity}
            onConnectionClick={showNetwork}
          />
        );
      case 'saved':
        return (
          <SavedTab
            posts={posts}
            onOpen={openPost}
            onConnectionClick={showNetwork}
          />
        );
      case 'you':
        return (
          <YouTab
            presence={presence}
            onPresenceChange={setPresence}
            serverName={OXIDE_SERVERS[0].name}
            unsent={outbox.pending + outbox.failed}
            onSwitchServer={() => setOverlay('servers')}
            onAbout={() => setOverlay('about')}
            onLogOut={onLogOut}
            onConnectionClick={showNetwork}
          />
        );
      default:
        return (
          <HomeTab
            teamId={teamId}
            onTeamChange={setTeamId}
            muted={muted}
            onMutedChange={(channelId, value) =>
              setMuted((m) => ({ ...m, [channelId]: value }))
            }
            onOpenChannel={openChannel}
            onOpenThreads={() => {
              setActivityFilter('threads');
              onNavChange({ tab: 'activity' });
            }}
            failedChannelIds={failedChannelIds}
            onServersClick={() => setOverlay('servers')}
            onNetworkStatusClick={showNetwork}
            onNetworkModeClick={() => setOverlay('network-mode')}
            onAboutClick={() => setOverlay('about')}
          />
        );
    }
  };

  // A channel or thread is pushed on the current tab's stack.
  const pushedOnTab = (screen: ReactNode) => (
    <OxideTabScaffold
      tab={nav.tab}
      onTabChange={(tab) => onNavChange({ tab, screen: 'tabs' })}
      activityBadge={activityBadge}
      pushed
    >
      {screen}
    </OxideTabScaffold>
  );

  const renderScreen = (key: string) => {
    if (key === 'channel') {
      return pushedOnTab(
        <ChannelScene
          channelId={nav.channelId}
          outbox={app}
          onBack={() => onNavChange({ screen: 'tabs' })}
          onToggleSave={toggleSave}
          followedThreadIds={followedThreadIds}
          onToggleFollow={toggleFollow}
          onOpenThread={(id) => openThread(id, 'channel')}
          calls={calls}
          onJoinCall={() => joinCall(nav.channelId)}
          onOpenCall={() => onNavChange({ call: true })}
          onSearchChannel={() => {
            setSearchQuery(`in:${nav.channelId} `);
            // A new prefilled query: don't show the last search's results under it.
            setSearchSubmitted('');
            onNavChange({ tab: 'search', screen: 'tabs' });
          }}
        />,
      );
    }
    if (key === 'thread') {
      return pushedOnTab(
        <ThreadScene
          rootId={nav.threadId}
          outbox={app}
          onBack={() => onNavChange({ screen: threadBack })}
          onToggleSave={toggleSave}
          following={followedThreadIds.includes(nav.threadId)}
          onToggleFollow={() => toggleFollow(nav.threadId)}
          onOpenChannel={openChannel}
        />,
      );
    }
    return (
      <OxideTabScaffold
        tab={nav.tab}
        onTabChange={(tab) => onNavChange({ tab })}
        activityBadge={activityBadge}
      >
        {renderTab()}
      </OxideTabScaffold>
    );
  };

  return (
    <>
      <MobileNavStack
        className={styles['oxide__stack']}
        screen={nav.screen}
        order={[...APP_SCREENS]}
      >
        {renderScreen}
      </MobileNavStack>
      <CallScreen
        open={nav.call}
        call={calls.current}
        now={calls.now}
        onCollapse={() => onNavChange({ call: false })}
        onLeave={() => {
          calls.leave();
          onNavChange({ call: false });
        }}
        onToggleMute={calls.toggleMute}
        onToggleHand={calls.toggleHand}
        onReact={calls.react}
        onToggleSpeaker={calls.toggleSpeaker}
        onThread={() => {
          if (calls.current) openChannel(calls.current.channelId);
          onNavChange({ call: false });
        }}
      />
      <ServersDrawer
        open={overlay === 'servers'}
        onClose={close}
        servers={OXIDE_SERVERS}
        currentId={OXIDE_SERVERS[0].id}
        onSelect={close}
        onAdd={close}
      />
      <NetworkModeSheet open={overlay === 'network-mode'} onClose={close} />
      <NetworkStatusSheet
        open={overlay === 'network-status' || overlay === 'about'}
        about={overlay === 'about'}
        onClose={close}
        queued={outbox.pending}
        failed={outbox.failed}
      />
    </>
  );
}
