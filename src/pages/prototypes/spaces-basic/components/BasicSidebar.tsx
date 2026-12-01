import { useEffect, useState } from 'react';
import {
  ChannelsSidebarCategory,
  ChannelsSidebarHeader,
  ChannelsSidebarNavigator,
  channelsSidebarStyles,
} from '@mattermost/compass-proto';
import { ChannelSidebarItem } from '@mattermost/compass-ui/components/channel-sidebar-item';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import ArchiveOutlineIcon from '@mattermost/compass-icons/components/archive-outline';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import LockOutlineIcon from '@mattermost/compass-icons/components/lock-outline';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import {
  TEAM_CHANNELS,
  canOpenOverview,
  canSeeItem,
  inSidebar,
  itemsIn,
  type Space,
  type SpaceItem,
} from '../spacesBasicData';
import { ItemGlyph } from './itemGlyph';
import styles from './BasicSidebar.module.scss';

export type Route =
  | { type: 'space'; id: string }
  | { type: 'item'; id: string }
  /** A Space's Agents page. `id` is the Space. */
  | { type: 'agents'; id: string };

export interface BasicSidebarProps {
  spaces: Space[];
  items: SpaceItem[];
  viewer: string;
  route: Route;
  onNewSpace: () => void;
  onOpenSpace: (id: string) => void;
  onOpenItem: (id: string) => void;
  /** How many agent items wait on you in a Space, or null for no agents. */
  agentsWaiting: (spaceId: string) => number | null;
  onOpenAgents: (spaceId: string) => void;
}

/**
 * Spaces sit in their own category. Each one expands to the items you can
 * open. Items you can't open never show, and a Space whose overview you
 * can't open shows a lock but still lists your items.
 */
export function BasicSidebar({
  spaces,
  items,
  viewer,
  route,
  onNewSpace,
  onOpenSpace,
  onOpenItem,
  agentsWaiting,
  onOpenAgents,
}: BasicSidebarProps) {
  const activeSpaceId =
    route.type === 'space' || route.type === 'agents'
      ? route.id
      : items.find((item) => item.id === route.id)?.spaceId;
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    activeSpaceId ? { [activeSpaceId]: true } : {},
  );
  // Opening a Space, or something in it, expands it.
  useEffect(() => {
    if (activeSpaceId) {
      setExpanded((prev) =>
        prev[activeSpaceId] ? prev : { ...prev, [activeSpaceId]: true },
      );
    }
  }, [activeSpaceId]);

  const visible = spaces.filter((space) => inSidebar(space, items, viewer));
  const current = visible.filter((space) => !space.archived);
  const archived = visible.filter((space) => space.archived);

  const spaceRow = (space: Space) => {
    const open = Boolean(expanded[space.id]);
    const locked = !canOpenOverview(space, viewer);
    const children = itemsIn(items, space.id).filter((item) =>
      canSeeItem(item, viewer),
    );
    // Agents belong to the overview: only its members see them.
    const waiting = locked || space.archived ? null : agentsWaiting(space.id);
    return (
      <div key={space.id}>
        <ChannelSidebarItem
          name={space.name}
          leadingVisual={
            <Icon
              glyph={
                space.archived ? <ArchiveOutlineIcon /> : <LayersOutlineIcon />
              }
            />
          }
          trailingVisual={
            locked ? (
              <span
                className={styles['basic-sidebar__lock']}
                aria-label="You can't open this Space's overview"
                role="img"
              >
                <Icon glyph={<LockOutlineIcon />} size="12" />
              </span>
            ) : undefined
          }
          hideMenu
          active={route.type === 'space' && route.id === space.id}
          expanded={open}
          onExpandedChange={(next) =>
            setExpanded((prev) => ({ ...prev, [space.id]: next }))
          }
          controlsId={`basic-space-${space.id}`}
          toggleLabel={`Show contents of ${space.name}`}
          onClick={() => onOpenSpace(space.id)}
        />
        <div
          id={`basic-space-${space.id}`}
          className={`${styles['basic-sidebar']} ${
            open ? styles['basic-sidebar--expanded'] : ''
          }`}
          aria-hidden={!open}
          inert={!open}
        >
          <div className={styles['basic-sidebar__children']}>
            {waiting !== null ? (
              <ChannelSidebarItem
                className={styles['basic-sidebar__child']}
                name="Agents"
                leadingVisual={<Icon glyph={<CreationOutlineIcon />} />}
                active={route.type === 'agents' && route.id === space.id}
                status={waiting ? 'mention' : undefined}
                mentionCount={waiting || undefined}
                formatMentionLabel={(count) => `${count} waiting on you`}
                hideMenu
                onClick={() => onOpenAgents(space.id)}
              />
            ) : null}
            {children.length === 0 && waiting === null ? (
              <p className={styles['basic-sidebar__empty']}>Nothing here yet</p>
            ) : (
              children.map((item) => (
                <ChannelSidebarItem
                  key={item.id}
                  className={styles['basic-sidebar__child']}
                  name={item.name}
                  leadingVisual={
                    item.kind === 'channel' ? (
                      item.private ? (
                        'private'
                      ) : (
                        'public'
                      )
                    ) : (
                      <ItemGlyph item={item} />
                    )
                  }
                  active={route.type === 'item' && route.id === item.id}
                  hideMenu
                  onClick={() => onOpenItem(item.id)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={channelsSidebarStyles['channels-sidebar']}>
      <ChannelsSidebarHeader teamName="Cyber Defense HQ" />
      <ChannelsSidebarNavigator />

      <div className={channelsSidebarStyles['channels-sidebar__top-group']}>
        <ChannelSidebarItem
          name="New Space"
          leadingVisual={<Icon glyph={<PlusIcon />} />}
          hideMenu
          onClick={onNewSpace}
        />
      </div>

      <div className={channelsSidebarStyles['channels-sidebar__scroll-view']}>
        <Scrollbar color="--sidebar-text-rgb">
          <div
            className={
              channelsSidebarStyles['channels-sidebar__channel-groups']
            }
          >
            <div
              className={
                channelsSidebarStyles['channels-sidebar__channel-group']
              }
            >
              <ChannelsSidebarCategory label="Spaces" />
              {current.map(spaceRow)}
            </div>

            <div
              className={
                channelsSidebarStyles['channels-sidebar__channel-group']
              }
            >
              <ChannelsSidebarCategory label="Channels" />
              {TEAM_CHANNELS.filter(
                (channel) =>
                  (!channel.private || viewer !== 'amccall') &&
                  // A channel in a Space is listed under its Space only.
                  !items.some(
                    (item) =>
                      item.kind === 'channel' &&
                      item.name === channel.name &&
                      item.spaceId,
                  ),
              ).map((channel) => (
                <ChannelSidebarItem
                  key={channel.name}
                  name={channel.name}
                  leadingVisual={channel.private ? 'private' : 'public'}
                  hideMenu
                />
              ))}
            </div>

            {archived.length > 0 ? (
              <div
                className={
                  channelsSidebarStyles['channels-sidebar__channel-group']
                }
              >
                <ChannelsSidebarCategory label="Archived" />
                {archived.map(spaceRow)}
              </div>
            ) : null}
          </div>
        </Scrollbar>
      </div>
    </div>
  );
}
