import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ChannelHeader from '@/components/ui/ChannelHeader/ChannelHeader';
import ChannelShell from '@/components/ui/ChannelShell/ChannelShell';
import Message from '@/components/ui/Message/Message';
import MessageInput from '@/components/ui/MessageInput/MessageInput';
import MessageSeparator from '@/components/ui/MessageSeparator/MessageSeparator';
import Scrollbars from '@/components/ui/Scrollbars/Scrollbars';
import shellStyles from '@/components/ui/ChannelShell/ChannelShell.module.scss';
import SceneSwitcher from '@/components/navigation/SceneSwitcher/SceneSwitcher';
import WalkthroughFocusProvider from '@/components/walkthrough/WalkthroughFocusProvider';
import { usePrototypeChrome } from '@/contexts/PrototypeChromeContext';
import avatarAikoTan from '@/assets/avatars/Aiko Tan.png';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import avatarSofia from '@/assets/avatars/Sofia Bauer.png';
import ChannelSettingsModal from '@/pages/AttributeHubTeamSettings/ChannelSettingsModal';
import ChannelThreadView from '@/pages/AttributeHubTeamSettings/ChannelThreadView';
import PostAttributePlacementView from '@/pages/AttributeHubTeamSettings/PostAttributePlacementView';
import {
  PLACEMENT_OPTIONS,
  PLACEMENT_STYLES,
  parsePlacement,
  placementOption,
  type CompactLead,
  type Grouping,
  type PlacementStyle,
  type PostDisplay,
} from '@/pages/AttributeHubTeamSettings/postPlacementData';
import {
  clearChannelAttributeDetailParams,
  clearChannelNewAttributeParams,
  syncChannelAttributeDetailParams,
  syncChannelAttributesTabParams,
  syncChannelNewAttributeParams,
} from '@/pages/AttributeHubTeamSettings/channelData';
import styles from './PostAttributesChannelSettings.module.scss';

export type PostAttributesView =
  | 'channel'
  | 'channel-thread'
  | 'compose'
  | 'attrs-modal'
  | 'edit-inline'
  | 'placement';

const VIEW_SCENES = [
  { id: 'channel', label: 'Channel settings' },
  { id: 'channel-thread', label: 'Channel · thread' },
  { id: 'compose', label: 'Compose' },
  { id: 'attrs-modal', label: 'Edit · modal' },
  { id: 'edit-inline', label: 'Edit · inline' },
  { id: 'placement', label: 'Placement' },
] as const;

function positionScenes(style: PlacementStyle) {
  return PLACEMENT_OPTIONS.filter((option) => option.style === style).map(
    (option) => ({ id: option.id, label: option.label }),
  );
}

const COMPACT_LEAD_SCENES = [
  { id: 'inline', label: 'Same line' },
  { id: 'newline', label: 'New line' },
] as const;

function parseCompactLead(id: string | null): CompactLead {
  return id === 'newline' ? 'newline' : 'inline';
}

const DISPLAY_SCENES = [
  { id: 'standard', label: 'Standard' },
  { id: 'compact', label: 'Compact' },
] as const;

const GROUPING_SCENES = [
  { id: 'grouped', label: 'Grouped' },
  { id: 'every', label: 'Every post' },
] as const;

function parseDisplay(id: string | null): PostDisplay {
  return id === 'compact' ? 'compact' : 'standard';
}

function parseGrouping(id: string | null): Grouping {
  return id === 'every' ? 'every' : 'grouped';
}

type LiveChange = 'none' | 'restricted';

const CHANGE_SCENES = [
  { id: 'none', label: 'None' },
  { id: 'restricted', label: 'Value restricted' },
] as const;

function parseChange(id: string | null): LiveChange {
  return id === 'restricted' ? 'restricted' : 'none';
}

type EditAttributesMode = 'inline' | 'modal';

/** Prototype-only comparison: what the hover card's Edit opens. */
const EDIT_MODE_SCENES = [
  { id: 'inline', label: 'Inline edit (proposed)' },
  { id: 'modal', label: 'Modal (current)' },
] as const;

function parseEditMode(id: string | null): EditAttributesMode {
  return id === 'modal' ? 'modal' : 'inline';
}

type ViewerRole = 'admin' | 'member';

const ROLE_SCENES = [
  { id: 'admin', label: 'Channel admin' },
  { id: 'member', label: 'Member' },
] as const;

type ComposerFill = 'blank' | 'filled' | 'none';

const COMPOSER_SCENES = [
  { id: 'blank', label: 'Blank' },
  { id: 'filled', label: 'Filled' },
  { id: 'none', label: 'No required' },
] as const;

function parseComposer(id: string | null): ComposerFill {
  if (id === 'filled' || id === 'none') return id;
  return 'blank';
}

function parseRole(id: string | null): ViewerRole {
  return id === 'member' ? 'member' : 'admin';
}

function parseViewId(id: string | null): PostAttributesView {
  if (id === 'channel-thread') return 'channel-thread';
  if (id === 'compose') return 'compose';
  if (id === 'attrs-modal' || id === 'attrs-above') return 'attrs-modal';
  if (id === 'edit-inline') return 'edit-inline';
  if (id === 'placement') return 'placement';
  return 'channel';
}

/**
 * Focused post-attributes prototype: Channel settings, Channel · thread with
 * hover summary → Edit modal, and a scene that starts with the editor open.
 */
export default function PostAttributesChannelSettings() {
  const { setCenterSlot } = usePrototypeChrome();
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useState<PostAttributesView>(() =>
    parseViewId(searchParams.get('view')),
  );
  const role = parseRole(searchParams.get('role'));
  const composerFill = parseComposer(searchParams.get('composer'));
  const liveChange = parseChange(searchParams.get('change'));
  const editMode = parseEditMode(searchParams.get('edit'));
  const placement = parsePlacement(searchParams.get('option'));
  const display = parseDisplay(searchParams.get('display'));
  const grouping = parseGrouping(searchParams.get('group'));
  const compactLead = parseCompactLead(searchParams.get('lead'));
  const placementStyle = placementOption(placement).style;
  /** Sets one query param; the default value removes it. */
  const setParam = useCallback(
    (key: string, value: string, defaultValue: string) => {
      setSearchParams(
        (prev) => {
          const nextParams = new URLSearchParams(prev);
          if (value === defaultValue) nextParams.delete(key);
          else nextParams.set(key, value);
          return nextParams;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );
  const handleChangeChange = useCallback(
    (id: string) => {
      setSearchParams(
        (prev) => {
          const nextParams = new URLSearchParams(prev);
          if (parseChange(id) === 'restricted') {
            // The masked case is about what a member sees.
            nextParams.set('change', 'restricted');
            nextParams.set('role', 'member');
          } else {
            nextParams.delete('change');
          }
          return nextParams;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );
  const handleComposerChange = useCallback(
    (id: string) => {
      setSearchParams(
        (prev) => {
          const nextParams = new URLSearchParams(prev);
          const composer = parseComposer(id);
          if (composer === 'blank') nextParams.delete('composer');
          else nextParams.set('composer', composer);
          return nextParams;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );
  const handleRoleChange = useCallback(
    (id: string) => {
      setSearchParams(
        (prev) => {
          const nextParams = new URLSearchParams(prev);
          if (parseRole(id) === 'admin') nextParams.delete('role');
          else nextParams.set('role', 'member');
          return nextParams;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );
  const [modalOpen, setModalOpen] = useState(
    () => parseViewId(searchParams.get('view')) === 'channel',
  );
  const [channelSettingsFromThreadOpen, setChannelSettingsFromThreadOpen] =
    useState(false);
  const [channelSettingsSession, setChannelSettingsSession] = useState(0);

  useEffect(() => {
    const next = parseViewId(searchParams.get('view'));
    setView(next);
    setModalOpen(next === 'channel');
  }, [searchParams]);

  const handleViewChange = useCallback(
    (id: string) => {
      const next = parseViewId(id);
      setView(next);
      setSearchParams(
        (prev) => {
          const nextParams = new URLSearchParams(prev);
          if (next === 'channel') nextParams.delete('view');
          else nextParams.set('view', next);
          return nextParams;
        },
        { replace: true },
      );
      setModalOpen(next === 'channel');
      setChannelSettingsFromThreadOpen(false);
    },
    [setSearchParams],
  );

  useLayoutEffect(() => {
    setCenterSlot(
      <div className={styles['scene__switchers']}>
        <SceneSwitcher
          scenes={[...VIEW_SCENES]}
          activeId={view}
          onChange={handleViewChange}
          ariaLabel="Post attributes views"
        />
        {view === 'placement' && (
          <SceneSwitcher
            label="Style"
            scenes={PLACEMENT_STYLES}
            activeId={placementStyle}
            onChange={(id) =>
              setParam(
                'option',
                positionScenes(id as PlacementStyle)[0].id,
                'today',
              )
            }
            ariaLabel="Attribute style"
          />
        )}
        {view === 'placement' && (
          <SceneSwitcher
            label="Position"
            scenes={positionScenes(placementStyle)}
            activeId={placement}
            onChange={(id) => setParam('option', id, 'today')}
            ariaLabel="Attribute position"
          />
        )}
        {view === 'placement' && (
          <SceneSwitcher
            label="Display"
            scenes={[...DISPLAY_SCENES]}
            activeId={display}
            onChange={(id) => setParam('display', id, 'standard')}
            ariaLabel="Message display"
          />
        )}
        {view === 'placement' && display === 'compact' && (
          <SceneSwitcher
            label="Compact text"
            scenes={[...COMPACT_LEAD_SCENES]}
            activeId={compactLead}
            onChange={(id) => setParam('lead', id, 'inline')}
            ariaLabel="Where the message starts in compact display"
          />
        )}
        {view === 'placement' && (
          <SceneSwitcher
            label="Consecutive"
            scenes={[...GROUPING_SCENES]}
            activeId={grouping}
            onChange={(id) => setParam('group', id, 'grouped')}
            ariaLabel="Consecutive posts"
          />
        )}
        {view !== 'channel' && view !== 'placement' && (
          <SceneSwitcher
            label="Viewing as"
            scenes={[...ROLE_SCENES]}
            activeId={role}
            onChange={handleRoleChange}
            ariaLabel="Viewer role"
          />
        )}
        {view !== 'channel' && view !== 'placement' && (
          <SceneSwitcher
            label="Composer"
            scenes={[...COMPOSER_SCENES]}
            activeId={composerFill}
            onChange={handleComposerChange}
            ariaLabel="Composer starting state"
          />
        )}
        {view !== 'channel' && (
          <SceneSwitcher
            label="Edit attributes"
            scenes={[...EDIT_MODE_SCENES]}
            activeId={editMode}
            onChange={(id) => setParam('edit', id, 'inline')}
            ariaLabel="What Edit on the attributes hover card opens"
          />
        )}
        {view === 'channel-thread' && (
          <SceneSwitcher
            label="Admin change"
            scenes={[...CHANGE_SCENES]}
            activeId={liveChange}
            onChange={handleChangeChange}
            ariaLabel="Simulated admin change to the post"
          />
        )}
      </div>,
    );
    return () => setCenterSlot(null);
  }, [
    view,
    handleViewChange,
    role,
    handleRoleChange,
    composerFill,
    handleComposerChange,
    liveChange,
    handleChangeChange,
    placement,
    display,
    grouping,
    compactLead,
    placementStyle,
    editMode,
    setParam,
    setCenterSlot,
  ]);

  const openChannelNewAttribute = useCallback(() => {
    syncChannelNewAttributeParams();
    setChannelSettingsSession((current) => current + 1);
    setChannelSettingsFromThreadOpen(true);
  }, []);

  const openChannelEditAttribute = useCallback((attributeId: string) => {
    syncChannelAttributeDetailParams(attributeId);
    setChannelSettingsSession((current) => current + 1);
    setChannelSettingsFromThreadOpen(true);
  }, []);

  const openChannelManageAttributes = useCallback(() => {
    syncChannelAttributesTabParams();
    setChannelSettingsSession((current) => current + 1);
    setChannelSettingsFromThreadOpen(true);
  }, []);

  const closeChannelSettingsFromThread = useCallback(() => {
    clearChannelNewAttributeParams();
    clearChannelAttributeDetailParams();
    setChannelSettingsFromThreadOpen(false);
  }, []);

  const showThreadScene = view !== 'channel';

  if (view === 'placement') {
    return (
      <WalkthroughFocusProvider>
        <div className={styles['scene']}>
          <PostAttributePlacementView
            key={`${display}-${grouping}`}
            placement={placement}
            display={display}
            grouping={grouping}
            compactLead={compactLead}
            editMode={editMode}
          />
        </div>
      </WalkthroughFocusProvider>
    );
  }

  if (showThreadScene) {
    return (
      <WalkthroughFocusProvider>
        <div className={styles['scene']}>
          <ChannelThreadView
            key={`${view}-${liveChange}`}
            attributeReveal={
              view === 'attrs-modal'
                ? 'modal'
                : view === 'compose'
                  ? 'compose'
                  : 'thread'
            }
            onCreateAttribute={openChannelNewAttribute}
            onEditAttribute={openChannelEditAttribute}
            onManageAttributes={openChannelManageAttributes}
            canManageAttributes={role === 'admin'}
            showComposerExamples={composerFill === 'filled'}
            attachRequiredAttributes={composerFill !== 'none'}
            startEditingInline={view === 'edit-inline'}
            startAddingAttributeId={
              view === 'attrs-modal' ? searchParams.get('add') : null
            }
            editAttributesMode={editMode}
            simulateRestrictedChange={
              view === 'channel-thread' && liveChange === 'restricted'
            }
          />

          {channelSettingsFromThreadOpen && (
            <div className={styles['scene__overlay']} role="presentation">
              <button
                type="button"
                className={styles['scene__backdrop']}
                aria-label="Close Channel settings"
                onClick={closeChannelSettingsFromThread}
              />
              <div className={styles['scene__dialog']}>
                <ChannelSettingsModal
                  key={channelSettingsSession}
                  channelName="alpha-coordination"
                  onClose={closeChannelSettingsFromThread}
                />
              </div>
            </div>
          )}
        </div>
      </WalkthroughFocusProvider>
    );
  }

  return (
    <div className={styles['scene']}>
      <ChannelShell
        userAvatarSrc={avatarLeonard}
        userAvatarAlt="Leonard Riley"
        channelHeader={
          <ChannelHeader
            type="Channel"
            name="alpha-coordination"
            memberCount={28}
            pinnedCount={2}
            favorited
          />
        }
      >
        <>
          <div className={shellStyles['channel-shell__messages']}>
            <Scrollbars>
              <div className={shellStyles['channel-shell__messages-list']}>
                <MessageSeparator type="Date" label="Today" />
                <Message
                  avatarSrc={avatarSofia}
                  avatarAlt="Sofia Bauer"
                  username="Sofia Bauer"
                  timestamp="09:12"
                >
                  <p className={shellStyles['channel-shell__post-text']}>
                    Open Channel settings to create attributes for this channel
                    and its posts.
                  </p>
                </Message>
                <Message
                  avatarSrc={avatarAikoTan}
                  avatarAlt="Aiko Tan"
                  username="Aiko Tan"
                  timestamp="09:18"
                >
                  <p className={shellStyles['channel-shell__post-text']}>
                    Attributes on posts help everyone see what each message
                    covers.
                  </p>
                </Message>
              </div>
            </Scrollbars>
          </div>
          <div className={shellStyles['channel-shell__message-input']}>
            <MessageInput placeholder="Write to alpha-coordination" />
          </div>
        </>
      </ChannelShell>

      {modalOpen && (
        <div className={styles['scene__overlay']} role="presentation">
          <button
            type="button"
            className={styles['scene__backdrop']}
            aria-label="Close Channel settings"
            onClick={() => setModalOpen(false)}
          />
          <div className={styles['scene__dialog']}>
            <ChannelSettingsModal
              channelName="alpha-coordination"
              onClose={() => setModalOpen(false)}
            />
          </div>
        </div>
      )}

      {!modalOpen && (
        <button
          type="button"
          className={styles['scene__reopen']}
          onClick={() => setModalOpen(true)}
        >
          Reopen Channel settings
        </button>
      )}
    </div>
  );
}
