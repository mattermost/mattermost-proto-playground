import { useState } from 'react';
import AccountOutlineIcon from '@mattermost/compass-icons/components/account-outline';
import BellOffOutlineIcon from '@mattermost/compass-icons/components/bell-off-outline';
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import LinkVariantIcon from '@mattermost/compass-icons/components/link-variant';
import MarkAsUnreadIcon from '@mattermost/compass-icons/components/mark-as-unread';
import PinOutlineIcon from '@mattermost/compass-icons/components/pin-outline';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import StarOutlineIcon from '@mattermost/compass-icons/components/star-outline';
import {
  ChannelListHeader,
  ChannelRow,
  FindChannelsRow,
  OXIDE_CATEGORIES,
  OXIDE_SERVERS,
  OXIDE_TEAMS,
  OxideScreen,
  OxideSheet,
  OxideSheetAction,
  ShortcutTiles,
  SidebarCategory,
  TeamSwitcherSheet,
  oxideChannel,
  oxideUser,
  type OxideChannel,
} from '@mattermost/compass-proto';
import FindChannelsSheet from './FindChannelsSheet';

type Overlay = 'teams' | 'plus' | 'find' | { channelId: string } | null;

type HomeTabProps = {
  /** Active team and channel mute overrides live in AppScene, so they survive tab changes. */
  teamId: string;
  onTeamChange: (teamId: string) => void;
  muted: Record<string, boolean>;
  onMutedChange: (channelId: string, muted: boolean) => void;
  onOpenChannel: (channelId: string) => void;
  onOpenThreads: () => void;
  /** Channel ids whose last send failed (from the outbox). */
  failedChannelIds: string[];
  /** App-level overlays, owned by the orchestrator so every tab can open them. */
  onServersClick: () => void;
  onNetworkStatusClick: () => void;
  onNetworkModeClick: () => void;
  onAboutClick: () => void;
};

/** Home tab: channel list on the sidebar colour (ChannelListPane.kt). */
export default function HomeTab({
  teamId,
  onTeamChange,
  muted,
  onMutedChange,
  onOpenChannel,
  onOpenThreads,
  failedChannelIds,
  onServersClick,
  onNetworkStatusClick,
  onNetworkModeClick,
  onAboutClick,
}: HomeTabProps) {
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const close = () => setOverlay(null);

  const team = OXIDE_TEAMS.find((t) => t.id === teamId) ?? OXIDE_TEAMS[0];
  const otherTeams = OXIDE_TEAMS.filter(
    (t) => t.id !== teamId && t.joined !== false,
  );
  const otherMentions = otherTeams.reduce((n, t) => n + (t.mentions ?? 0), 0);

  const renderRow = (channel: OxideChannel) => {
    const user = channel.userId ? oxideUser(channel.userId) : undefined;
    const isMuted = muted[channel.id] ?? channel.muted;
    return (
      <ChannelRow
        key={channel.id}
        name={channel.name}
        kind={channel.kind}
        avatarSrc={user?.avatar}
        presence={user?.presence}
        memberCount={channel.memberIds?.length}
        unread={channel.unread}
        mentions={channel.mentions}
        muted={isMuted}
        callActive={channel.callActive}
        prefetch={channel.prefetch}
        failedSend={channel.failedSend || failedChannelIds.includes(channel.id)}
        onClick={() => onOpenChannel(channel.id)}
        onLongPress={() => setOverlay({ channelId: channel.id })}
      />
    );
  };

  const isUnread = (c: OxideChannel) => !!c.unread || !!c.mentions;
  const longPressed =
    overlay && typeof overlay === 'object'
      ? oxideChannel(overlay.channelId)
      : null;

  return (
    <>
      <OxideScreen
        surface="sidebar"
        header={
          <ChannelListHeader
            title={team.name}
            subtitle={OXIDE_SERVERS[0].name}
            otherTeamsMentions={otherMentions}
            otherTeamsUnread={otherTeams.some((t) => t.unread)}
            onTitleClick={() => setOverlay('teams')}
            onServersClick={onServersClick}
            onPlusClick={() => setOverlay('plus')}
            onConnectionClick={onNetworkStatusClick}
            menuItems={[
              { label: 'Servers', onClick: onServersClick },
              { label: 'Network mode', onClick: onNetworkModeClick },
              { label: 'About Mattermost', onClick: onAboutClick },
            ]}
          />
        }
        subheader={
          <FindChannelsRow
            unreadOnly={unreadOnly}
            onUnreadOnlyChange={setUnreadOnly}
            onFind={() => setOverlay('find')}
          />
        }
      >
        <ShortcutTiles
          shortcuts={[
            { id: 'threads', mentions: 1, unread: true },
            { id: 'drafts', count: 1 },
            { id: 'agents' },
            { id: 'playbooks' },
          ]}
          onOpen={(id) => (id === 'threads' ? onOpenThreads() : undefined)}
        />
        {unreadOnly ? (
          <SidebarCategory title="Unreads">
            {OXIDE_CATEGORIES.flatMap((c) => c.channelIds)
              .map(oxideChannel)
              .filter(isUnread)
              .map(renderRow)}
          </SidebarCategory>
        ) : (
          OXIDE_CATEGORIES.map((category) => {
            const channels = category.channelIds.map(oxideChannel);
            return (
              <SidebarCategory
                key={category.id}
                title={category.name}
                count={channels.length}
                collapsedChildren={channels.filter(isUnread).map(renderRow)}
              >
                {channels.map(renderRow)}
              </SidebarCategory>
            );
          })
        )}
      </OxideScreen>

      <TeamSwitcherSheet
        open={overlay === 'teams'}
        onClose={close}
        teams={OXIDE_TEAMS.filter((t) => t.joined !== false)}
        activeId={teamId}
        onSelect={(id) => {
          onTeamChange(id);
          close();
        }}
        onJoin={close}
      />
      <OxideSheet
        open={overlay === 'plus'}
        onClose={close}
        label="Browse, create, or message"
      >
        <OxideSheetAction
          glyph={<GlobeIcon />}
          label="Browse channels"
          onClick={close}
        />
        <OxideSheetAction
          glyph={<PlusIcon />}
          label="Create new channel"
          onClick={close}
        />
        <OxideSheetAction
          glyph={<AccountOutlineIcon />}
          label="Open a direct message"
          onClick={close}
        />
      </OxideSheet>
      <FindChannelsSheet
        open={overlay === 'find'}
        onClose={close}
        onOpenChannel={(id) => {
          close();
          onOpenChannel(id);
        }}
      />
      <OxideSheet
        open={!!longPressed}
        onClose={close}
        label={longPressed?.name ?? 'Channel'}
        showTitle
      >
        {longPressed ? (
          <>
            <OxideSheetAction
              glyph={<StarOutlineIcon />}
              label="Favorite"
              onClick={close}
            />
            <OxideSheetAction
              glyph={<BellOffOutlineIcon />}
              label={
                (muted[longPressed.id] ?? longPressed.muted) ? 'Unmute' : 'Mute'
              }
              onClick={() => {
                onMutedChange(
                  longPressed.id,
                  !(muted[longPressed.id] ?? longPressed.muted),
                );
                close();
              }}
            />
            <OxideSheetAction
              glyph={<MarkAsUnreadIcon />}
              label={isUnread(longPressed) ? 'Mark as read' : 'Mark as unread'}
              onClick={close}
            />
            <OxideSheetAction
              glyph={<PinOutlineIcon />}
              label={
                longPressed.prefetch
                  ? 'Stop prefetching'
                  : 'Prefetch on slow links'
              }
              detail="Downloads recent posts while the connection is slow. Two channels at a time."
              onClick={close}
            />
            <OxideSheetAction
              glyph={<LinkVariantIcon />}
              label="Copy link"
              onClick={close}
            />
          </>
        ) : null}
      </OxideSheet>
    </>
  );
}
