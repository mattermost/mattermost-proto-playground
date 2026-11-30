import { useEffect, useState } from 'react';
import {
  BookOpenVariantOutlineIcon,
  BullseyeArrowIcon,
  ChannelsSidebarCategory,
  ChannelsSidebarHeader,
  ChannelsSidebarNavigator,
  channelsSidebarStyles,
} from '@mattermost/compass-proto';
import { ChannelSidebarItem } from '@mattermost/compass-ui/components/channel-sidebar-item';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { HealthDot } from './HealthDot';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import EyeOutlineIcon from '@mattermost/compass-icons/components/eye-outline';
import FileTextOutlineIcon from '@mattermost/compass-icons/components/file-text-outline';
import FlagOutlineIcon from '@mattermost/compass-icons/components/flag-outline';
import CheckboxMarkedCircleOutlineIcon from '@mattermost/compass-icons/components/checkbox-marked-circle-outline';
import HomeVariantOutlineIcon from '@mattermost/compass-icons/components/home-variant-outline';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import LockIcon from '@mattermost/compass-icons/components/lock';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import PlayOutlineIcon from '@mattermost/compass-icons/components/play-outline';
import {
  rollupNodes,
  type EnvironmentFixture,
  type RollupNode,
  type SpaceFixture,
} from '../environments';
import type { Health } from '../spacesData';
import styles from './SpacesSidebar.module.scss';

export type SidebarActive =
  'home' | 'assigned' | `space:${string}` | `child:${string}`;

export interface SidebarChild {
  spaceId: string;
  id: string;
  name: string;
  kind: string;
}

export interface SpacesSidebarProps {
  environment: EnvironmentFixture;
  leak: boolean;
  active: SidebarActive;
  /** Channels, the board, docs, and playbook runs for the open Space. */
  linked?: { spaceId: string; nodes: RollupNode[] };
  /** Status for a Space row. Falls back to the fixture when omitted. `null` means the Space has no status, so no dot. */
  healthById?: Record<string, Health | null>;
  /** Expands this Space, e.g. one that was just created. */
  revealId?: string;
  /** Shows a New Space row. */
  onNewSpace?: () => void;
  /** Omit to hide the Home row. */
  onHome?: () => void;
  /** Omit to hide the Assigned to me row. */
  onAssigned?: () => void;
  onOpenSpace: (spaceId: string) => void;
  onOpenChild: (child: SidebarChild) => void;
}

function childGlyph(kind: string) {
  switch (kind.toLowerCase()) {
    case 'board':
      return <BullseyeArrowIcon />;
    case 'run':
      // Playbooks marks runs with a play glyph in its sidebar.
      return <PlayOutlineIcon />;
    case 'page':
      return <FileTextOutlineIcon />;
    case 'agents':
      return <CreationOutlineIcon />;
    case 'doc':
    case 'record':
      return <BookOpenVariantOutlineIcon />;
    default:
      // Missions, cells, and workstreams are groups inside the Space, not
      // Spaces of their own, so they never take the Space glyph.
      return <FlagOutlineIcon />;
  }
}

function spaceHealth(space: SpaceFixture): Health {
  if (space.freshness === 'stale') return 'critical';
  if (space.freshness === 'review-due') return 'warning';
  const state = (space.state ?? '').toLowerCase();
  if (state.includes('critical') || state.includes('blocked'))
    return 'critical';
  if (
    state.includes('risk') ||
    state.includes('plan') ||
    state.includes('wait')
  ) {
    return 'warning';
  }
  return 'nominal';
}

function ChildRows({
  spaceId,
  nodes,
  active,
  onOpenChild,
}: {
  spaceId: string;
  nodes: RollupNode[];
  active: SidebarActive;
  onOpenChild: (child: SidebarChild) => void;
}) {
  if (nodes.length === 0) {
    return <p className={styles['spaces-sidebar__empty']}>Nothing here</p>;
  }
  return nodes.map((node) => (
    <ChannelSidebarItem
      key={node.id}
      className={styles['spaces-sidebar__child']}
      name={node.name}
      leadingVisual={
        node.leaked ? (
          <Icon glyph={<LockIcon />} />
        ) : node.kind.toLowerCase() === 'channel' ? (
          // Channels use the standard public and private channel glyphs.
          node.private ? (
            'private'
          ) : (
            'public'
          )
        ) : (
          <Icon glyph={childGlyph(node.kind)} />
        )
      }
      active={active === `child:${node.id}`}
      status={node.mentions ? 'mention' : undefined}
      mentionCount={node.mentions}
      formatMentionLabel={(count) => `${count} waiting on you`}
      hideMenu
      onClick={() =>
        onOpenChild({
          spaceId,
          id: node.id,
          name: node.name,
          kind: node.kind,
        })
      }
    />
  ));
}

/**
 * One Spaces category: each Space expands to the runs, channels and pages it
 * holds. The team's own channel categories and the personal Watching section
 * sit below it.
 */
export function SpacesSidebar({
  environment,
  leak,
  active,
  linked,
  healthById,
  revealId,
  onNewSpace,
  onHome,
  onAssigned,
  onOpenSpace,
  onOpenChild,
}: SpacesSidebarProps) {
  const [expanded, setExpanded] = useState<string | null>(
    environment.spaces.find((space) => space.tenure === 'temporary')?.id ??
      null,
  );
  useEffect(() => {
    if (revealId) setExpanded(revealId);
  }, [revealId]);
  // Opening a Space expands it, so its Agents, runs and channels are in reach.
  useEffect(() => {
    if (!active.startsWith('space:')) return;
    const id = active.slice('space:'.length);
    if (environment.spaces.some((space) => space.id === id)) setExpanded(id);
  }, [active, environment.spaces]);
  // Channel rows outside a Space still open in the first Space's context.
  const homeSpaceId = environment.spaces[0]?.id ?? '';

  return (
    <div className={channelsSidebarStyles['channels-sidebar']}>
      <ChannelsSidebarHeader teamName={environment.audience} />
      <ChannelsSidebarNavigator />

      {onHome || onAssigned || onNewSpace ? (
        <div className={channelsSidebarStyles['channels-sidebar__top-group']}>
          {onHome ? (
            <ChannelSidebarItem
              name="Home"
              leadingVisual={<Icon glyph={<HomeVariantOutlineIcon />} />}
              active={active === 'home'}
              hideMenu
              onClick={onHome}
            />
          ) : null}
          {onAssigned ? (
            <ChannelSidebarItem
              name="Assigned to me"
              leadingVisual={
                <Icon glyph={<CheckboxMarkedCircleOutlineIcon />} />
              }
              active={active === 'assigned'}
              hideMenu
              onClick={onAssigned}
            />
          ) : null}
          {onNewSpace ? (
            <ChannelSidebarItem
              name="New Space"
              leadingVisual={<Icon glyph={<PlusIcon />} />}
              hideMenu
              onClick={onNewSpace}
            />
          ) : null}
        </div>
      ) : null}

      <div className={channelsSidebarStyles['channels-sidebar__scroll-view']}>
        <Scrollbar color="--sidebar-text-rgb">
          <div
            className={
              channelsSidebarStyles['channels-sidebar__channel-groups']
            }
          >
            <SpaceGroup
              label="Spaces"
              spaces={environment.spaces}
              leak={leak}
              expanded={expanded}
              active={active}
              onExpanded={setExpanded}
              linked={linked}
              healthById={healthById}
              onOpenSpace={onOpenSpace}
              onOpenChild={onOpenChild}
            />

            <FloorGroup
              label="Command"
              items={environment.floors.command}
              active={active}
              onOpen={(name) =>
                onOpenChild({
                  spaceId: homeSpaceId,
                  id: `channel:${name}`,
                  name,
                  kind: 'Channel',
                })
              }
            />
            <FloorGroup
              label="Current ops"
              items={environment.floors.currentOps}
              active={active}
              onOpen={(name) =>
                onOpenChild({
                  spaceId: homeSpaceId,
                  id: `channel:${name}`,
                  name,
                  kind: 'Channel',
                })
              }
            />
            <FloorGroup
              label="Support"
              items={environment.floors.support}
              active={active}
              onOpen={(name) =>
                onOpenChild({
                  spaceId: homeSpaceId,
                  id: `channel:${name}`,
                  name,
                  kind: 'Channel',
                })
              }
            />

            <div
              className={
                channelsSidebarStyles['channels-sidebar__channel-group']
              }
            >
              <ChannelsSidebarCategory label="Watching" />
              {environment.watching.map((name) => (
                <ChannelSidebarItem
                  key={name}
                  name={name}
                  leadingVisual={<Icon glyph={<EyeOutlineIcon />} />}
                  hideMenu
                />
              ))}
            </div>
          </div>
        </Scrollbar>
      </div>
    </div>
  );
}

function SpaceGroup({
  label,
  spaces,
  leak,
  expanded,
  active,
  onExpanded,
  linked,
  healthById,
  onOpenSpace,
  onOpenChild,
}: {
  label: string;
  spaces: EnvironmentFixture['spaces'];
  leak: boolean;
  expanded: string | null;
  active: SidebarActive;
  onExpanded: (id: string | null) => void;
  linked?: { spaceId: string; nodes: RollupNode[] };
  healthById?: Record<string, Health | null>;
  onOpenSpace: (spaceId: string) => void;
  onOpenChild: (child: SidebarChild) => void;
}) {
  if (spaces.length === 0) return null;
  return (
    <div className={channelsSidebarStyles['channels-sidebar__channel-group']}>
      <ChannelsSidebarCategory label={label} />
      {spaces.map((space) => {
        const open = expanded === space.id;
        // The open Space lists its runs, channels and pages. Others keep their tree.
        const children =
          linked?.spaceId === space.id
            ? linked.nodes
            : rollupNodes(space.children, leak);
        return (
          <div key={space.id}>
            <ChannelSidebarItem
              name={space.name}
              leadingVisual={<Icon glyph={<LayersOutlineIcon />} />}
              trailingVisual={
                healthById?.[space.id] === null ? undefined : (
                  <HealthDot
                    health={healthById?.[space.id] ?? spaceHealth(space)}
                  />
                )
              }
              hideMenu
              active={active === `space:${space.id}`}
              expanded={open}
              onExpandedChange={(next) => onExpanded(next ? space.id : null)}
              controlsId={`space-${space.id}`}
              toggleLabel={`Show contents of ${space.name}`}
              onClick={() => onOpenSpace(space.id)}
            />
            <div
              id={`space-${space.id}`}
              className={`${styles['spaces-sidebar']} ${
                open ? styles['spaces-sidebar--expanded'] : ''
              }`}
              aria-hidden={!open}
            >
              <div className={styles['spaces-sidebar__children']}>
                <ChildRows
                  spaceId={space.id}
                  nodes={children}
                  active={active}
                  onOpenChild={onOpenChild}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function FloorGroup({
  label,
  items,
  active,
  onOpen,
}: {
  label: string;
  items: EnvironmentFixture['floors']['command'];
  active: SidebarActive;
  onOpen: (name: string) => void;
}) {
  return (
    <div className={channelsSidebarStyles['channels-sidebar__channel-group']}>
      <ChannelsSidebarCategory label={label} />
      {items.map((item) => (
        <ChannelSidebarItem
          key={item.name}
          name={item.name}
          leadingVisual={item.private ? 'private' : 'public'}
          active={active === `child:channel:${item.name}`}
          hideMenu
          onClick={() => onOpen(item.name)}
        />
      ))}
    </div>
  );
}
