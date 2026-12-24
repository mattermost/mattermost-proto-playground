import {
  buildChannelsSidebarModelFromFixtures,
  workspaceChannels,
  workspaceCurrentUserId,
  workspaceTeam,
  workspaceUsers,
} from '@mattermost/compass-proto';
import { avatars } from '@/fixtures/avatarRegistry';

export const ACTIVE_CHANNEL_ID = 'cyber-defense-hq/security-alerts';

export const universalSearchChannelsSidebarModel =
  buildChannelsSidebarModelFromFixtures({
    channels: workspaceChannels,
    users: workspaceUsers,
    currentUserId: workspaceCurrentUserId,
    teamId: workspaceTeam.id,
    activeChannelId: ACTIVE_CHANNEL_ID,
    avatars,
    showUnreadsCategory: true,
  });
