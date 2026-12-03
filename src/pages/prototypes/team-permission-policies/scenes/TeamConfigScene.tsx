import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import AccountMultipleOutlineIcon from '@mattermost/compass-icons/components/account-multiple-outline';
import AlertCircleOutlineIcon from '@mattermost/compass-icons/components/alert-circle-outline';
import ArchiveOutlineIcon from '@mattermost/compass-icons/components/archive-outline';
import ArrowLeftIcon from '@mattermost/compass-icons/components/arrow-left';
import CheckCircleIcon from '@mattermost/compass-icons/components/check-circle';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import ChevronLeftIcon from '@mattermost/compass-icons/components/chevron-left';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import FilterVariantIcon from '@mattermost/compass-icons/components/filter-variant';
import LinkVariantOffIcon from '@mattermost/compass-icons/components/link-variant-off';
import MagnifyIcon from '@mattermost/compass-icons/components/magnify';
import PencilOutlineIcon from '@mattermost/compass-icons/components/pencil-outline';
import SyncIcon from '@mattermost/compass-icons/components/sync';
import AdminPanel from '@/components/ui/AdminPanel/AdminPanel';
import Button from '@/components/ui/Button/Button';
import ConsolePageHeader from '@/components/ui/ConsolePageHeader/ConsolePageHeader';
import ConsoleSidebar from '@/components/ui/ConsoleSidebar/ConsoleSidebar';
import sidebarStyles from '@/components/ui/ConsoleSidebar/ConsoleSidebar.module.scss';
import Icon from '@/components/ui/Icon/Icon';
import IconButton from '@/components/ui/IconButton/IconButton';
import LabelTag from '@/components/ui/LabelTag/LabelTag';
import Scrollbars from '@/components/ui/Scrollbars/Scrollbars';
import SearchInput from '@/components/ui/SearchInput/SearchInput';
import Switch from '@/components/ui/Switch/Switch';
import TextInput from '@/components/ui/TextInput/TextInput';
import ToastBanner from '@/components/ui/ToastBanner/ToastBanner';
import UserAvatar from '@/components/ui/UserAvatar/UserAvatar';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import { HUB_SIDEBAR_CATEGORIES } from '@/pages/AttributeManagementHub/hubSidebar';
import PolicyEditor from '../components/PolicyEditor';
import {
  ATTR_VALUES,
  SEED_POLICIES,
  TEAM_NAME,
  permissionLabel,
  roleLabel,
  type TeamPermissionPolicy,
} from '../teamPermissionPoliciesData';
import styles from '../TeamPermissionPolicies.module.scss';

type PanelMode = 'list' | 'edit';

type MemberRow = {
  id: string;
  name: string;
  handle: string;
  email: string;
  role: 'Team Admin' | 'System Admin' | 'Member';
  status: 'meets' | 'missing';
  lastEvaluated: string;
  source: 'policy-managed' | 'group-synced' | 'manually-added';
};

const MEMBERS: MemberRow[] = [
  {
    id: 'u1',
    name: 'Sofia Bauer',
    handle: 'sofia.bauer',
    email: 'sofia.bauer@sample.mattermost.com',
    role: 'Team Admin',
    status: 'meets',
    lastEvaluated: '12 min ago',
    source: 'policy-managed',
  },
  {
    id: 'u2',
    name: 'Leonard Riley',
    handle: 'leonard.riley',
    email: 'leonard.riley@sample.mattermost.com',
    role: 'System Admin',
    status: 'meets',
    lastEvaluated: '12 min ago',
    source: 'manually-added',
  },
  {
    id: 'u3',
    name: 'Aiko Tan',
    handle: 'aiko.tan',
    email: 'aiko.tan@sample.mattermost.com',
    role: 'Member',
    status: 'missing',
    lastEvaluated: '12 min ago',
    source: 'manually-added',
  },
];

let policySeq = 3;

function clonePolicy(policy: TeamPermissionPolicy): TeamPermissionPolicy {
  return structuredClone(policy);
}

/**
 * System Console → User Management → Teams → [team] Team Configuration.
 * Full existing page sections, plus Permission Policies for placement review.
 */
export default function TeamConfigScene() {
  const [panelMode, setPanelMode] = useState<PanelMode>('list');
  const [policies, setPolicies] =
    useState<TeamPermissionPolicy[]>(SEED_POLICIES);
  const [draft, setDraft] = useState<TeamPermissionPolicy | null>(null);
  const [baseline, setBaseline] = useState<TeamPermissionPolicy | null>(null);
  const [listSearch, setListSearch] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  const [syncGroups, setSyncGroups] = useState(false);
  const [anyoneJoin, setAnyoneJoin] = useState(true);
  const [emailDomainOn, setEmailDomainOn] = useState(false);
  const [abacMembershipOn, setAbacMembershipOn] = useState(true);
  const [showMemberDetails, setShowMemberDetails] = useState(false);
  const [memberFilter, setMemberFilter] = useState('');

  useEffect(() => {
    if (!savedToast) return;
    const timer = window.setTimeout(() => setSavedToast(false), 4000);
    return () => window.clearTimeout(timer);
  }, [savedToast]);

  const isDirty = useMemo(() => {
    if (!draft || !baseline) return false;
    const isPersisted = policies.some((row) => row.id === draft.id);
    if (!isPersisted) return true;
    return JSON.stringify(draft) !== JSON.stringify(baseline);
  }, [draft, baseline, policies]);

  const filteredPolicies = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    if (!q) return policies;
    return policies.filter((policy) => {
      const nameHit = policy.name.toLowerCase().includes(q);
      const roleHit = roleLabel(policy.role).toLowerCase().includes(q);
      const permHit = policy.permissionIds.some((id) =>
        permissionLabel(id).toLowerCase().includes(q),
      );
      return nameHit || roleHit || permHit;
    });
  }, [policies, listSearch]);

  const filteredMembers = useMemo(() => {
    const q = memberFilter.trim().toLowerCase();
    if (!q) return MEMBERS;
    return MEMBERS.filter(
      (row) =>
        row.name.toLowerCase().includes(q) ||
        row.handle.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q),
    );
  }, [memberFilter]);

  const openEditor = (policy: TeamPermissionPolicy) => {
    setDraft(clonePolicy(policy));
    setBaseline(clonePolicy(policy));
    setPanelMode('edit');
  };

  const backToList = () => {
    setPanelMode('list');
    setDraft(null);
    setBaseline(null);
  };

  const createPolicy = () => {
    policySeq += 1;
    const next: TeamPermissionPolicy = {
      id: `pol-new-${policySeq}`,
      name: 'New team policy',
      role: 'members',
      conditions: [
        {
          id: 'c1',
          attributeId: 'clearance',
          value: ATTR_VALUES.clearance[0] ?? '',
        },
      ],
      permissionIds: ['channel_write_access'],
    };
    setDraft(clonePolicy(next));
    setBaseline(clonePolicy(next));
    setPanelMode('edit');
  };

  const saveDraft = () => {
    if (!draft) return;
    setPolicies((rows) => {
      const exists = rows.some((row) => row.id === draft.id);
      return exists
        ? rows.map((row) => (row.id === draft.id ? clonePolicy(draft) : row))
        : [...rows, clonePolicy(draft)];
    });
    backToList();
    setSavedToast(true);
  };

  const undoDraft = () => {
    if (!baseline) return;
    setDraft(clonePolicy(baseline));
  };

  const deletePolicy = (policyId: string) => {
    setPolicies((rows) => rows.filter((row) => row.id !== policyId));
    if (draft?.id === policyId) backToList();
  };

  return (
    <div className={styles.console}>
      <ConsoleSidebar
        className={sidebarStyles['console-sidebar--product']}
        avatarSrc={avatarLeonard}
        avatarAlt="Leonard Riley"
        username="leonard.riley"
        categories={HUB_SIDEBAR_CATEGORIES}
        activeItemId="teams"
      />

      <div className={styles['console__center']}>
        {panelMode === 'edit' && draft ? (
          <>
            <div className={styles['tmc__back-bar']}>
              <IconButton
                size="Small"
                aria-label="Back to team configuration"
                icon={<Icon size="16" glyph={<ArrowLeftIcon />} />}
                onClick={backToList}
              />
              <h2 className={styles['tmc__back-bar-title']}>
                Edit permission policy: {draft.name.trim() || 'Untitled'}
              </h2>
            </div>

            <div className={styles['console__scroll']}>
              <Scrollbars>
                <div className={styles['console__content']}>
                  <PolicyEditor
                    policy={draft}
                    onChange={setDraft}
                    onDelete={() => deletePolicy(draft.id)}
                  />
                </div>
              </Scrollbars>
            </div>

            {isDirty && (
              <footer className={styles['tmc__unsaved']}>
                <span className={styles['tpp__unsaved-status']}>
                  <Icon
                    size="16"
                    className={styles['tpp__unsaved-icon']}
                    glyph={<AlertCircleOutlineIcon />}
                  />
                  You have unsaved changes
                </span>
                <span className={styles['tpp__unsaved-actions']}>
                  <Button emphasis="Tertiary" size="Small" onClick={undoDraft}>
                    Undo
                  </Button>
                  <Button emphasis="Primary" size="Small" onClick={saveDraft}>
                    Save
                  </Button>
                </span>
              </footer>
            )}
          </>
        ) : (
          <>
            <ConsolePageHeader title="Team Configuration" backButton />
            <div
              className={[
                styles['console__scroll'],
                styles['console__scroll--gray'],
              ].join(' ')}
            >
              <Scrollbars>
                <div className={styles['console__content']}>
                  {/* ── Team Profile ── */}
                  <AdminPanel
                    title="Team Profile"
                    subtitle="Summary of the team, including team name and description."
                  >
                    <div className={styles['tmc__profile']}>
                      <div className={styles['tmc__profile-fields']}>
                        <div className={styles['tmc__field']}>
                          <label className={styles['tmc__field-label']}>
                            Team Name:
                          </label>
                          <TextInput defaultValue={TEAM_NAME} />
                          <p className={styles['tmc__field-help']}>
                            This name will appear on your sign-in screen and at
                            the top of the left sidebar.
                          </p>
                        </div>
                        <div className={styles['tmc__field']}>
                          <label className={styles['tmc__field-label']}>
                            Description:
                          </label>
                          <TextInput defaultValue="Operations and coordination for Program ALPHA." />
                          <p className={styles['tmc__field-help']}>
                            Team description provides additional information to
                            help users select the right team. Maximum of 50
                            characters.
                          </p>
                        </div>
                      </div>
                      <div className={styles['tmc__icon-col']}>
                        <span className={styles['tmc__field-label']}>
                          Team Icon
                        </span>
                        <div className={styles['tmc__icon-tile']}>
                          <span>PA</span>
                          <button
                            type="button"
                            className={styles['tmc__icon-edit']}
                            aria-label="Edit team icon"
                          >
                            <Icon size="12" glyph={<PencilOutlineIcon />} />
                          </button>
                        </div>
                        <p className={styles['tmc__field-help']}>
                          Upload a picture in BMP, JPG, JPEG, or PNG format.
                          Maximum file size: 50MB
                        </p>
                      </div>
                    </div>
                    <div className={styles['tmc__archive']}>
                      <Button
                        emphasis="Tertiary"
                        destructive
                        leadingIcon={
                          <Icon size="16" glyph={<ArchiveOutlineIcon />} />
                        }
                      >
                        Archive Team
                      </Button>
                    </div>
                  </AdminPanel>

                  {/* ── Team Management ── */}
                  <AdminPanel
                    title="Team Management"
                    subtitle="Choose between inviting members manually or syncing members automatically from groups."
                  >
                    <Switch
                      checked={syncGroups}
                      onChange={(e) => setSyncGroups(e.currentTarget.checked)}
                      secondaryLabel={
                        <>
                          When enabled, adding and removing users from groups
                          will add or remove them from this team. The only way
                          of inviting members to this team is by adding the
                          groups they belong to.{' '}
                          <span className={styles['tmc__inline-link']}>
                            Learn More
                          </span>
                        </>
                      }
                    >
                      Sync Group Members
                    </Switch>
                    <div className={styles['tmc__switch-divider']} />
                    <Switch
                      checked={anyoneJoin}
                      onChange={(e) => setAnyoneJoin(e.currentTarget.checked)}
                      secondaryLabel="This team can be discovered allowing anyone with an account to join this team."
                    >
                      Anyone can join this team
                    </Switch>
                    <div className={styles['tmc__switch-divider']} />
                    <Switch
                      checked={emailDomainOn}
                      onChange={(e) =>
                        setEmailDomainOn(e.currentTarget.checked)
                      }
                      secondaryLabel="Users can only join the team if their email matches one of the specified domains"
                    >
                      Only specific email domains can join this team
                    </Switch>
                    {emailDomainOn && (
                      <div className={styles['tmc__nested-input']}>
                        <label className={styles['tmc__field-label']}>
                          Comma Separated Email Domain List
                        </label>
                        <TextInput placeholder="mattermost.com" />
                      </div>
                    )}
                    <div className={styles['tmc__switch-divider']} />
                    <Switch
                      checked={abacMembershipOn && !syncGroups}
                      disabled={syncGroups}
                      onChange={(e) =>
                        setAbacMembershipOn(e.currentTarget.checked)
                      }
                      secondaryLabel="Control who can be a member of this team based on their user attributes. Unavailable when group sync is enabled."
                    >
                      Manage membership with attribute based membership policies
                    </Switch>
                  </AdminPanel>

                  {/* ── Membership policies (existing ABAC) ── */}
                  {abacMembershipOn && !syncGroups && (
                    <AdminPanel
                      title="Membership Policy"
                      subtitle="Attribute-based access control rules governing who can be a member of this team."
                      headerActions={
                        <div className={styles['tmc__panel-actions']}>
                          <Button
                            emphasis="Tertiary"
                            size="Small"
                            destructive
                            leadingIcon={
                              <Icon size="16" glyph={<LinkVariantOffIcon />} />
                            }
                          >
                            Disconnect from policy
                          </Button>
                          <Button
                            emphasis="Secondary"
                            size="Small"
                            leadingIcon={
                              <Icon size="16" glyph={<SyncIcon />} />
                            }
                          >
                            Sync now
                          </Button>
                        </div>
                      }
                    >
                      <div className={styles['tmc__property-list']}>
                        <div className={styles['tmc__property-row']}>
                          <div className={styles['tmc__property-key']}>
                            Policy
                          </div>
                          <div className={styles['tmc__property-value']}>
                            <span className={styles['tmc__property-link']}>
                              Program ALPHA Clearance
                            </span>{' '}
                            <LabelTag
                              label="System-level"
                              type="Info Dim"
                              size="X-Small"
                            />
                          </div>
                        </div>
                        <div className={styles['tmc__property-row']}>
                          <div className={styles['tmc__property-key']}>
                            Access rules
                          </div>
                          <div className={styles['tmc__property-value']}>
                            <code className={styles['tmc__code']}>
                              Clearance is &quot;Secret&quot;
                            </code>{' '}
                            AND{' '}
                            <code className={styles['tmc__code']}>
                              Program in [&quot;ALPHA&quot;]
                            </code>
                          </div>
                        </div>
                        <div className={styles['tmc__property-row']}>
                          <div className={styles['tmc__property-key']}>
                            Last sync
                          </div>
                          <div className={styles['tmc__property-value']}>
                            2026-05-21 09:14 (12 minutes ago)
                          </div>
                        </div>
                      </div>

                      <div className={styles['tmc__stat-grid']}>
                        <div className={styles['tmc__stat']}>
                          <span className={styles['tmc__stat-label']}>
                            Meeting criteria
                          </span>
                          <span
                            className={[
                              styles['tmc__stat-value'],
                              styles['tmc__stat-value--good'],
                            ].join(' ')}
                          >
                            87
                          </span>
                        </div>
                        <div className={styles['tmc__stat']}>
                          <span className={styles['tmc__stat-label']}>
                            Not meeting criteria
                          </span>
                          <span
                            className={[
                              styles['tmc__stat-value'],
                              styles['tmc__stat-value--bad'],
                            ].join(' ')}
                          >
                            3
                          </span>
                        </div>
                        <div className={styles['tmc__stat']}>
                          <span className={styles['tmc__stat-label']}>
                            Total members
                          </span>
                          <span className={styles['tmc__stat-value']}>90</span>
                        </div>
                      </div>

                      <Button
                        emphasis="Tertiary"
                        size="Small"
                        leadingIcon={
                          <Icon
                            size="16"
                            glyph={<AccountMultipleOutlineIcon />}
                          />
                        }
                        onClick={() => setShowMemberDetails((v) => !v)}
                      >
                        {showMemberDetails ? 'Hide' : 'View'} member details
                        (90)
                      </Button>

                      {showMemberDetails && (
                        <>
                          <div className={styles['tmc__diag-toolbar']}>
                            <div className={styles['tmc__diag-search']}>
                              <TextInput
                                size="Small"
                                placeholder="Filter members"
                                leadingIcon={
                                  <Icon size="16" glyph={<MagnifyIcon />} />
                                }
                                value={memberFilter}
                                onChange={(e) =>
                                  setMemberFilter(e.currentTarget.value)
                                }
                              />
                            </div>
                            <Button
                              emphasis="Tertiary"
                              size="Small"
                              leadingIcon={
                                <Icon size="16" glyph={<FilterVariantIcon />} />
                              }
                            >
                              All sources
                            </Button>
                          </div>
                          <div className={styles['tmc__diag-table']}>
                            <div className={styles['tmc__diag-head']}>
                              <span style={{ flex: 2 }}>User</span>
                              <span style={{ flex: 1.2 }}>Policy status</span>
                              <span style={{ flex: 1 }}>Last evaluated</span>
                              <span style={{ flex: 1.2 }}>Source</span>
                            </div>
                            {filteredMembers.map((row) => (
                              <div
                                key={row.id}
                                className={styles['tmc__diag-row']}
                              >
                                <div
                                  className={styles['tmc__member-id']}
                                  style={{ flex: 2 }}
                                >
                                  <UserAvatar
                                    name={row.name}
                                    alt={row.name}
                                    size="24"
                                  />
                                  <div className={styles['tmc__member-id-text']}>
                                    <span
                                      className={styles['tmc__member-id-name']}
                                    >
                                      {row.name}
                                    </span>
                                    <span
                                      className={
                                        styles['tmc__member-id-handle']
                                      }
                                    >
                                      @{row.handle}
                                    </span>
                                  </div>
                                </div>
                                <span
                                  className={[
                                    styles['tmc__status-pill'],
                                    row.status === 'meets'
                                      ? styles['tmc__status-pill--meets']
                                      : styles['tmc__status-pill--missing'],
                                  ].join(' ')}
                                  style={{ flex: 1.2 }}
                                >
                                  <Icon
                                    size="12"
                                    glyph={<CheckCircleIcon />}
                                  />
                                  {row.status === 'meets'
                                    ? 'Meets'
                                    : 'Does not meet'}
                                </span>
                                <span style={{ flex: 1 }}>
                                  {row.lastEvaluated}
                                </span>
                                <span style={{ flex: 1.2 }}>
                                  {row.source === 'policy-managed'
                                    ? 'Policy-managed'
                                    : row.source === 'group-synced'
                                      ? 'Group-synced'
                                      : 'Manually added'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </AdminPanel>
                  )}

                  {/* ── Permission Policies (new) ── */}
                  <AdminPanel
                    title="Permission Policies"
                    subtitle={`Team-scoped attribute-based permission overrides for ${TEAM_NAME}.`}
                    showButton
                    buttonLabel="Add policy"
                    onButtonClick={createPolicy}
                  >
                    <div className={styles['tmc__list-search']}>
                      <SearchInput
                        size="Medium"
                        placeholder="Search"
                        aria-label="Search permission policies"
                        value={listSearch}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          setListSearch(e.currentTarget.value)
                        }
                        onClear={() => setListSearch('')}
                      />
                    </div>

                    {filteredPolicies.length === 0 ? (
                      <p className={styles['tpp__empty']}>
                        {policies.length === 0
                          ? 'No permission policies applied to this team yet.'
                          : 'No policies match your search.'}
                      </p>
                    ) : (
                      <div className={styles['tpp__list-table']}>
                        <div className={styles['tpp__list-table-head']}>
                          <span>Name</span>
                          <span>Role</span>
                          <span>Permissions</span>
                          <span />
                        </div>
                        {filteredPolicies.map((policy) => (
                          <div
                            key={policy.id}
                            className={styles['tpp__list-table-row']}
                            role="button"
                            tabIndex={0}
                            onClick={() => openEditor(policy)}
                            onKeyDown={(event) => {
                              if (
                                event.key === 'Enter' ||
                                event.key === ' '
                              ) {
                                event.preventDefault();
                                openEditor(policy);
                              }
                            }}
                          >
                            <span className={styles['tpp__list-name']}>
                              {policy.name}
                            </span>
                            <span className={styles['tpp__list-cell']}>
                              {roleLabel(policy.role)}
                            </span>
                            <span className={styles['tpp__list-cell']}>
                              {policy.permissionIds.length === 0
                                ? '—'
                                : policy.permissionIds
                                    .map((id) => permissionLabel(id))
                                    .join(', ')}
                            </span>
                            <span />
                          </div>
                        ))}
                        <div className={styles['tpp__list-pagination']}>
                          <span className={styles['tpp__list-page-text']}>
                            1 - {filteredPolicies.length} of{' '}
                            {filteredPolicies.length}
                          </span>
                          <IconButton
                            size="Small"
                            aria-label="Previous page"
                            disabled
                            icon={
                              <Icon size="16" glyph={<ChevronLeftIcon />} />
                            }
                          />
                          <IconButton
                            size="Small"
                            aria-label="Next page"
                            disabled
                            icon={
                              <Icon size="16" glyph={<ChevronRightIcon />} />
                            }
                          />
                        </div>
                      </div>
                    )}
                  </AdminPanel>

                  {/* ── Groups ── */}
                  <AdminPanel
                    title="Groups"
                    subtitle="Group members will be added to the team."
                    showButton
                    buttonLabel="Add Group"
                  >
                    <div className={styles['tmc__groups-empty']}>
                      No groups specified yet
                    </div>
                  </AdminPanel>

                  {/* ── Members ── */}
                  <AdminPanel
                    title="Members"
                    subtitle="A list of users who are currently in the team right now"
                    showButton
                    buttonLabel="Add Members"
                  >
                    <div className={styles['tmc__members-toolbar']}>
                      <div className={styles['tmc__diag-search']}>
                        <TextInput
                          size="Medium"
                          placeholder="Search"
                          leadingIcon={
                            <Icon size="16" glyph={<MagnifyIcon />} />
                          }
                        />
                      </div>
                      <button
                        type="button"
                        className={styles['tmc__filters-link']}
                      >
                        <Icon size="16" glyph={<FilterVariantIcon />} />
                        Filters
                      </button>
                    </div>
                    <div className={styles['tmc__members-table']}>
                      <div className={styles['tmc__members-head']}>
                        <span style={{ flex: 2 }}>Name</span>
                        <span style={{ flex: 1, textAlign: 'right' }}>
                          Role
                        </span>
                      </div>
                      {MEMBERS.map((row) => (
                        <div
                          key={`mem-${row.id}`}
                          className={styles['tmc__members-row']}
                        >
                          <div
                            className={styles['tmc__member-id']}
                            style={{ flex: 2 }}
                          >
                            <UserAvatar
                              name={row.name}
                              alt={row.name}
                              size="24"
                            />
                            <div className={styles['tmc__member-id-text']}>
                              <span className={styles['tmc__member-id-name']}>
                                {row.name}
                              </span>
                              <span className={styles['tmc__member-id-handle']}>
                                {row.email}
                              </span>
                            </div>
                          </div>
                          <div className={styles['tmc__members-role']}>
                            {row.role === 'System Admin' ? (
                              <span className={styles['tmc__role-static']}>
                                System Admin
                              </span>
                            ) : (
                              <button
                                type="button"
                                className={styles['tmc__role-dropdown']}
                              >
                                {row.role}
                                <Icon size="12" glyph={<ChevronDownIcon />} />
                              </button>
                            )}
                            <button
                              type="button"
                              className={styles['tmc__remove-link']}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                      <div className={styles['tmc__members-pagination']}>
                        <span className={styles['tpp__list-page-text']}>
                          1 - {MEMBERS.length} of {MEMBERS.length}
                        </span>
                        <IconButton
                          size="Small"
                          aria-label="Previous page"
                          disabled
                          icon={
                            <Icon size="16" glyph={<ChevronLeftIcon />} />
                          }
                        />
                        <IconButton
                          size="Small"
                          aria-label="Next page"
                          disabled
                          icon={
                            <Icon size="16" glyph={<ChevronRightIcon />} />
                          }
                        />
                      </div>
                    </div>
                  </AdminPanel>
                </div>
              </Scrollbars>
            </div>

            <div className={styles['tmc__page-footer']}>
              <Button emphasis="Primary" disabled>
                Save
              </Button>
              <Button emphasis="Quaternary">Cancel</Button>
            </div>
          </>
        )}
      </div>

      {savedToast && (
        <div className={styles['tpp__toast']}>
          <ToastBanner
            type="Success"
            message="Settings saved"
            onDismiss={() => setSavedToast(false)}
          />
        </div>
      )}
    </div>
  );
}
