export type PolicyRole = 'guests' | 'members' | 'team_admins' | 'bots';

export type RoleOption = {
  id: PolicyRole;
  label: string;
  description: string;
};

export const ROLE_OPTIONS: RoleOption[] = [
  {
    id: 'guests',
    label: 'Guest users',
    description: 'Applies only to guest users.',
  },
  {
    id: 'members',
    label: 'Members',
    description:
      'Applies to regular members. Team administrators also fall back to this rule if no admin-specific policy with the same permissions exists.',
  },
  {
    id: 'team_admins',
    label: 'Team administrators',
    description: 'Applies only to team administrators.',
  },
  {
    id: 'bots',
    label: 'Bot accounts',
    description: 'Applies only to bot accounts.',
  },
];

export type AttrSection = 'built-in' | 'custom';

export type AttrDef = {
  id: string;
  label: string;
  key: string;
  section: AttrSection;
  audience: 'user' | 'bot' | 'both';
};

export const ATTRIBUTES: AttrDef[] = [
  {
    id: 'email',
    label: 'Email',
    key: 'email',
    section: 'built-in',
    audience: 'user',
  },
  {
    id: 'verified',
    label: 'Email verified',
    key: 'verified',
    section: 'built-in',
    audience: 'user',
  },
  {
    id: 'createat',
    label: 'Account created',
    key: 'createat',
    section: 'built-in',
    audience: 'both',
  },
  {
    id: 'clearance',
    label: 'Security Clearance',
    key: 'clearance',
    section: 'custom',
    audience: 'both',
  },
  {
    id: 'program',
    label: 'Program',
    key: 'program',
    section: 'custom',
    audience: 'bot',
  },
  {
    id: 'caveat',
    label: 'Caveat',
    key: 'caveat',
    section: 'custom',
    audience: 'bot',
  },
];

export const ATTR_VALUES: Record<string, string[]> = {
  email: ['*@mattermost.com', '*@acme.com'],
  verified: ['true', 'false'],
  createat: ['Last 30 days', 'Last 90 days', 'Last year'],
  clearance: ['Unclassified', 'Confidential', 'Secret', 'Top Secret'],
  program: ['Dragon Spacecraft', 'Watch Floor', 'Delta Ops'],
  caveat: ['NOFORN', 'REL TO USA, GBR', 'ORCON'],
};

export type Condition = {
  id: string;
  attributeId: string;
  value: string;
};

export type PermissionDef = {
  id: string;
  label: string;
  description: string;
};

/** Team-scoped permissions, including channel write access for read-only teams. */
export const AVAILABLE_PERMISSIONS: PermissionDef[] = [
  {
    id: 'channel_write_access',
    label: 'Channel write access',
    description:
      'Allow creating and editing posts in channels. Removing this makes the team read-only for matching subjects.',
  },
  {
    id: 'view_channel',
    label: 'View Channel',
    description: 'Allow viewing channel content and history',
  },
  {
    id: 'create_post',
    label: 'Create Posts',
    description: 'Allow posting messages in a channel',
  },
  {
    id: 'download_files',
    label: 'Download Files',
    description: 'Allow users to download files to their device',
  },
  {
    id: 'upload_files',
    label: 'Upload Files',
    description: 'Allow users to upload files while sending a message',
  },
  {
    id: 'manage_public_channel',
    label: 'Manage Public Channels',
    description: 'Allow creating and managing public channels',
  },
  {
    id: 'invite_user',
    label: 'Invite Members',
    description: 'Allow inviting new members to this team',
  },
];

export type TeamPermissionPolicy = {
  id: string;
  name: string;
  role: PolicyRole;
  conditions: Condition[];
  permissionIds: string[];
};

export const TEAM_NAME = 'Program ALPHA';

export const SEED_POLICIES: TeamPermissionPolicy[] = [
  {
    id: 'pol-readonly',
    name: 'Team read-only',
    role: 'members',
    conditions: [{ id: 'c1', attributeId: 'clearance', value: 'Unclassified' }],
    permissionIds: ['channel_write_access', 'create_post', 'upload_files'],
  },
  {
    id: 'pol-bot-files',
    name: 'Bot file access',
    role: 'bots',
    conditions: [
      { id: 'c1', attributeId: 'program', value: 'Dragon Spacecraft' },
    ],
    permissionIds: ['download_files'],
  },
];

export function roleLabel(role: PolicyRole): string {
  return ROLE_OPTIONS.find((option) => option.id === role)?.label ?? role;
}

export function permissionLabel(id: string): string {
  return AVAILABLE_PERMISSIONS.find((perm) => perm.id === id)?.label ?? id;
}

export function summarizeConditions(policy: TeamPermissionPolicy): string {
  if (policy.conditions.length === 0) return 'No attribute rules';
  return policy.conditions
    .map((condition) => {
      const attr =
        ATTRIBUTES.find((item) => item.id === condition.attributeId)?.label ??
        condition.attributeId;
      return condition.value ? `${attr} = ${condition.value}` : attr;
    })
    .join(' · ');
}
