export type TeamPermissionPoliciesSceneId =
  | 'policies-list'
  | 'policy-editor'
  | 'team-config';

export type TeamPermissionPoliciesScene = {
  id: TeamPermissionPoliciesSceneId;
  title: string;
  lead: string;
};

export const TEAM_PERMISSION_POLICIES_SCENES: TeamPermissionPoliciesScene[] = [
  {
    id: 'policies-list',
    title: 'Permission policies list',
    lead: 'Team Settings modal with a Permission Policies nav item — create and manage multiple team-scoped policies.',
  },
  {
    id: 'policy-editor',
    title: 'Edit team policy',
    lead: 'Full policy editor inside Team Settings: who it applies to, attribute requirements, and overridden permissions — including bots.',
  },
  {
    id: 'team-config',
    title: 'Team Configuration',
    lead: 'System Console → User Management → Teams → team detail. Permission policies applied to this team, with drill-in to edit.',
  },
];

export const TEAM_PERMISSION_POLICIES_SWITCHER_SCENES = [
  { id: 'policies-list', label: 'Team Settings list' },
  { id: 'policy-editor', label: 'Team Settings editor' },
  { id: 'team-config', label: 'Team Configuration' },
] as const;
