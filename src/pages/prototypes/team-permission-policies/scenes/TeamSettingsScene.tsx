import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import AccountMultipleOutlineIcon from '@mattermost/compass-icons/components/account-multiple-outline';
import AlertCircleOutlineIcon from '@mattermost/compass-icons/components/alert-circle-outline';
import ArrowLeftIcon from '@mattermost/compass-icons/components/arrow-left';
import ChevronLeftIcon from '@mattermost/compass-icons/components/chevron-left';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import DotsVerticalIcon from '@mattermost/compass-icons/components/dots-vertical';
import FormatListBulletedIcon from '@mattermost/compass-icons/components/format-list-bulleted';
import ForumOutlineIcon from '@mattermost/compass-icons/components/forum-outline';
import InformationOutlineIcon from '@mattermost/compass-icons/components/information-outline';
import PencilOutlineIcon from '@mattermost/compass-icons/components/pencil-outline';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import ShieldOutlineIcon from '@mattermost/compass-icons/components/shield-outline';
import TrashCanOutlineIcon from '@mattermost/compass-icons/components/trash-can-outline';
import Button from '@/components/ui/Button/Button';
import ChannelHeader from '@/components/ui/ChannelHeader/ChannelHeader';
import ChannelShell from '@/components/ui/ChannelShell/ChannelShell';
import Icon from '@/components/ui/Icon/Icon';
import IconButton from '@/components/ui/IconButton/IconButton';
import MenuItem from '@/components/ui/MenuItem/MenuItem';
import Message from '@/components/ui/Message/Message';
import MessageSeparator from '@/components/ui/MessageSeparator/MessageSeparator';
import Modal from '@/components/ui/Modal/Modal';
import PopoverMenu from '@/components/ui/PopoverMenu/PopoverMenu';
import Scrollbars from '@/components/ui/Scrollbars/Scrollbars';
import SearchInput from '@/components/ui/SearchInput/SearchInput';
import ToastBanner from '@/components/ui/ToastBanner/ToastBanner';
import { useOutsideClose } from '@/hooks/useOutsideClose';
import avatarAiko from '@/assets/avatars/Aiko Tan.png';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import avatarSofia from '@/assets/avatars/Sofia Bauer.png';
import shellStyles from '@/components/ui/ChannelShell/ChannelShell.module.scss';
import PolicyEditor from '../components/PolicyEditor';
import {
  ATTR_VALUES,
  SEED_POLICIES,
  TEAM_NAME,
  permissionLabel,
  roleLabel,
  type TeamPermissionPolicy,
} from '../teamPermissionPoliciesData';
import type { TeamPermissionPoliciesSceneId } from '../teamPermissionPoliciesScenes';
import styles from '../TeamPermissionPolicies.module.scss';

type NavKey =
  | 'info'
  | 'access'
  | 'membership'
  | 'channel-membership'
  | 'permission-policies';

type PanelMode = 'list' | 'edit';

export type TeamSettingsSceneProps = {
  sceneId: TeamPermissionPoliciesSceneId;
};

let policySeq = 3;

function clonePolicy(policy: TeamPermissionPolicy): TeamPermissionPolicy {
  return structuredClone(policy);
}

function PolicyCardMenu({
  policyName,
  onEdit,
  onDelete,
}: {
  policyName: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useOutsideClose(menuRef, open, () => setOpen(false));

  return (
    <div className={styles['tpp__policy-menu-anchor']} ref={menuRef}>
      <IconButton
        size="Small"
        aria-label={`More actions for ${policyName}`}
        aria-expanded={open}
        aria-haspopup="menu"
        icon={<Icon size="16" glyph={<DotsVerticalIcon />} />}
        onClick={() => setOpen((value) => !value)}
      />
      {open && (
        <div className={styles['tpp__policy-menu']}>
          <PopoverMenu aria-label={`${policyName} actions`}>
            <MenuItem
              label="Edit policy"
              leadingVisual={<Icon size="16" glyph={<PencilOutlineIcon />} />}
              onClick={() => {
                setOpen(false);
                onEdit();
              }}
            />
            <MenuItem
              label="Delete policy"
              destructive
              leadingVisual={<Icon size="16" glyph={<TrashCanOutlineIcon />} />}
              onClick={() => {
                setOpen(false);
                onDelete();
              }}
            />
          </PopoverMenu>
        </div>
      )}
    </div>
  );
}

export default function TeamSettingsScene({ sceneId }: TeamSettingsSceneProps) {
  const [activeNav, setActiveNav] = useState<NavKey>('permission-policies');
  const [panelMode, setPanelMode] = useState<PanelMode>(
    sceneId === 'policy-editor' ? 'edit' : 'list',
  );
  const [policies, setPolicies] =
    useState<TeamPermissionPolicy[]>(SEED_POLICIES);
  const [draft, setDraft] = useState<TeamPermissionPolicy | null>(() =>
    sceneId === 'policy-editor' ? clonePolicy(SEED_POLICIES[0]!) : null,
  );
  const [baseline, setBaseline] = useState<TeamPermissionPolicy | null>(() =>
    sceneId === 'policy-editor' ? clonePolicy(SEED_POLICIES[0]!) : null,
  );
  const [savedToast, setSavedToast] = useState(false);
  const [listSearch, setListSearch] = useState('');

  useEffect(() => {
    setActiveNav('permission-policies');
    if (sceneId === 'policy-editor') {
      const seed = policies[0] ?? SEED_POLICIES[0];
      if (seed) {
        setDraft(clonePolicy(seed));
        setBaseline(clonePolicy(seed));
        setPanelMode('edit');
      }
    } else {
      setPanelMode('list');
      setDraft(null);
      setBaseline(null);
    }
    // Only react to scene deep-links; ignore local policy list churn.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneId]);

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

  const openEditor = (policy: TeamPermissionPolicy) => {
    setDraft(clonePolicy(policy));
    setBaseline(clonePolicy(policy));
    setPanelMode('edit');
    setActiveNav('permission-policies');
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
    setActiveNav('permission-policies');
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

  const navItem = (key: NavKey, label: string, icon: ReactNode) => (
    <button
      type="button"
      className={[
        styles['tpp__nav-item'],
        activeNav === key ? styles['tpp__nav-item--active'] : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={() => {
        setActiveNav(key);
        if (key !== 'permission-policies') {
          setPanelMode('list');
          setDraft(null);
          setBaseline(null);
        }
      }}
    >
      <span className={styles['tpp__nav-icon']}>{icon}</span>
      {label}
    </button>
  );

  const renderPermissionPolicies = () => {
    if (panelMode === 'edit' && draft) {
      return (
        <PolicyEditor
          policy={draft}
          onChange={setDraft}
          onDelete={() => deletePolicy(draft.id)}
        />
      );
    }

    return (
      <>
        <div className={styles['tpp__list-header']}>
          <div className={styles['tpp__list-header-copy']}>
            <h2 className={styles['tpp__section-title']}>
              Permission Policies
            </h2>
            <p className={styles['tpp__section-lead']}>
              Create team-scoped policies that override what guests, members,
              admins, or bots can do in {TEAM_NAME} based on their attributes.
            </p>
          </div>
          <Button
            className={styles['tpp__create-btn']}
            emphasis="Primary"
            size="Medium"
            leadingIcon={<Icon size="16" glyph={<PlusIcon />} />}
            onClick={createPolicy}
          >
            Add policy
          </Button>
        </div>

        <div className={styles['tpp__list-search']}>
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
              ? 'No permission policies yet. Add one to get started…'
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
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openEditor(policy);
                  }
                }}
              >
                <span className={styles['tpp__list-name']}>{policy.name}</span>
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
                <div
                  className={styles['tpp__policy-actions']}
                  onClick={(event) => event.stopPropagation()}
                  onKeyDown={(event) => event.stopPropagation()}
                >
                  <PolicyCardMenu
                    policyName={policy.name}
                    onEdit={() => openEditor(policy)}
                    onDelete={() => deletePolicy(policy.id)}
                  />
                </div>
              </div>
            ))}
            <div className={styles['tpp__list-pagination']}>
              <span className={styles['tpp__list-page-text']}>
                1 - {filteredPolicies.length} of {filteredPolicies.length}
              </span>
              <IconButton
                size="Small"
                aria-label="Previous page"
                disabled
                icon={<Icon size="16" glyph={<ChevronLeftIcon />} />}
              />
              <IconButton
                size="Small"
                aria-label="Next page"
                disabled
                icon={<Icon size="16" glyph={<ChevronRightIcon />} />}
              />
            </div>
          </div>
        )}
      </>
    );
  };

  const settingsModal = (
    <div className={styles['tpp__dialog']}>
      <Modal size="Large" title="Team Settings" onClose={() => {}} noBodyPadding>
        <div className={styles['tpp__split']}>
          <nav className={styles['tpp__nav']} aria-label="Team settings">
            {navItem(
              'info',
              'Info',
              <Icon size="16" glyph={<InformationOutlineIcon />} />,
            )}
            {navItem(
              'access',
              'Access',
              <Icon size="16" glyph={<AccountMultipleOutlineIcon />} />,
            )}
            {navItem(
              'membership',
              'Team Membership',
              <Icon size="16" glyph={<FormatListBulletedIcon />} />,
            )}
            {navItem(
              'channel-membership',
              'Channel Membership',
              <Icon size="16" glyph={<ForumOutlineIcon />} />,
            )}
            {navItem(
              'permission-policies',
              'Permission Policies',
              <Icon size="16" glyph={<ShieldOutlineIcon />} />,
            )}
          </nav>

          <div className={styles['tpp__pane']}>
            {panelMode === 'edit' && draft && (
              <div className={styles['tpp__back-bar']}>
                <IconButton
                  size="Small"
                  aria-label="Back to permission policies"
                  icon={<Icon size="16" glyph={<ArrowLeftIcon />} />}
                  onClick={backToList}
                />
                <h2 className={styles['tpp__back-bar-title']}>
                  Edit permission policy: {draft.name.trim() || 'Untitled'}
                </h2>
              </div>
            )}

            <div className={styles['tpp__content']}>
              {activeNav === 'permission-policies' &&
                renderPermissionPolicies()}

              {activeNav === 'membership' && (
                <div className={styles['tpp__section-header']}>
                  <h2 className={styles['tpp__section-title']}>
                    Team Membership Rules
                  </h2>
                  <p className={styles['tpp__section-lead']}>
                    Define who can be a member of this team based on user
                    attributes.
                  </p>
                  <div className={styles['tpp__placeholder']}>
                    Attribute rules editor lives in the Team Membership Policies
                    prototype.
                  </div>
                </div>
              )}

              {activeNav === 'channel-membership' && (
                <div className={styles['tpp__section-header']}>
                  <h2 className={styles['tpp__section-title']}>
                    Channel Membership
                  </h2>
                  <p className={styles['tpp__section-lead']}>
                    Existing channel membership rules for channels in this team.
                  </p>
                </div>
              )}

              {activeNav === 'info' && (
                <div className={styles['tpp__section-header']}>
                  <h2 className={styles['tpp__section-title']}>Team info</h2>
                  <p className={styles['tpp__section-lead']}>
                    Team name, description, and icon for {TEAM_NAME}.
                  </p>
                </div>
              )}

              {activeNav === 'access' && (
                <div className={styles['tpp__section-header']}>
                  <h2 className={styles['tpp__section-title']}>Access</h2>
                  <p className={styles['tpp__section-lead']}>
                    Discovery and join settings for this team.
                  </p>
                </div>
              )}
            </div>

            {panelMode === 'edit' && isDirty && (
              <footer className={styles['tpp__unsaved']}>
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
          </div>
        </div>
      </Modal>
    </div>
  );

  return (
    <div className={styles.tpp}>
      <ChannelShell
        teamName={TEAM_NAME}
        userAvatarSrc={avatarLeonard}
        userAvatarAlt="Leonard Riley"
        channelHeader={
          <ChannelHeader
            type="Channel"
            name="field-coordination"
            memberCount={28}
            pinnedCount={2}
            favorited
            description="Operations and coordination for Program ALPHA."
          />
        }
        overlay={
          <div className={styles['tpp__overlay']} role="presentation">
            <button
              type="button"
              className={styles['tpp__backdrop']}
              aria-label="Dismiss team settings"
            />
            {settingsModal}
          </div>
        }
      >
        <div className={styles['tpp__messages']}>
          <div className={shellStyles['channel-shell__messages']}>
            <Scrollbars>
              <div className={styles['tpp__messages-list']}>
                <MessageSeparator type="Day" label="Today" />
                <Message
                  username="Sofia Bauer"
                  avatarSrc={avatarSofia}
                  avatarAlt="Sofia Bauer"
                  timestamp="09:12"
                >
                  Team permission policies let us keep ALPHA read-only for
                  unclassified members without changing other teams.
                </Message>
                <Message
                  username="Aiko Tan"
                  avatarSrc={avatarAiko}
                  avatarAlt="Aiko Tan"
                  timestamp="09:18"
                >
                  Open Team Settings → Permission Policies to create or edit
                  those overrides.
                </Message>
                <Message
                  username="Leonard Riley"
                  avatarSrc={avatarLeonard}
                  avatarAlt="Leonard Riley"
                  timestamp="09:24"
                >
                  Bot file access stays scoped to Dragon Spacecraft bots only.
                </Message>
              </div>
            </Scrollbars>
          </div>
        </div>
      </ChannelShell>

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
