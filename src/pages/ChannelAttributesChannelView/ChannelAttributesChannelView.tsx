import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import CogOutlineIcon from '@mattermost/compass-icons/components/cog-outline';
import Checkbox from '@/components/ui/Checkbox/Checkbox';
import FixedPopoverMenu from '@/components/ui/FixedPopoverMenu/FixedPopoverMenu';
import Icon from '@/components/ui/Icon/Icon';
import IconButton from '@/components/ui/IconButton/IconButton';
import PopoverMenu, {
  PopoverMenuDivider,
  PopoverMenuTitle,
} from '@/components/ui/PopoverMenu/PopoverMenu';
import SceneSwitcher from '@/components/navigation/SceneSwitcher/SceneSwitcher';
import { usePrototypeChrome } from '@/contexts/PrototypeChromeContext';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import AdminNotifyDmView from '@/pages/AttributeHubTeamSettings/AdminNotifyDmView';
import ChannelAttributesView from '@/pages/AttributeHubTeamSettings/ChannelAttributesView';
import ChannelClassificationBanner from '@/pages/AttributeHubTeamSettings/ChannelClassificationBanner';
import ChannelSettingsModal from '@/pages/AttributeHubTeamSettings/ChannelSettingsModal';
import UnarchiveChannelView, {
  type UnarchiveChannelVariant,
} from '@/pages/AttributeHubTeamSettings/UnarchiveChannelView';
import { CHANNEL_VIEW_FIGMA_SEED } from '@/pages/AttributeHubTeamSettings/channelViewData';
import {
  clearChannelAttributeDetailParams,
  clearChannelNewAttributeParams,
  syncChannelAttributeDetailParams,
  syncChannelAttributesTabParams,
  syncChannelNewAttributeParams,
} from '@/pages/AttributeHubTeamSettings/channelData';
import { THREAD_ROOT, type ThreadDemoPost } from '@/pages/AttributeHubTeamSettings/postViewData';
import styles from './ChannelAttributesChannelView.module.scss';

type ChannelViewScene =
  | 'channel-view'
  | 'bot-message'
  | 'bot-created'
  | 'unarchive-plain'
  | 'unarchive-modal'
  | 'unarchive-error'
  | 'unarchive-flagged';

const ROLE_SCENES = [
  { id: 'admin', label: 'Channel admin' },
  { id: 'member', label: 'Member' },
] as const;

const VIEW_SCENES = [
  { id: 'channel-view', label: 'Channel view' },
  { id: 'bot-message', label: 'Bot message' },
  { id: 'bot-created', label: 'New channel' },
  { id: 'unarchive-plain', label: 'Unarchive plain' },
  { id: 'unarchive-modal', label: 'Unarchive fields' },
  { id: 'unarchive-error', label: 'Unarchive error' },
  { id: 'unarchive-flagged', label: 'Unarchive flagged' },
] as const;

const HEADER_LAYOUT_SCENES = [
  { id: 'stacked', label: 'Stacked' },
  { id: 'inline', label: 'Inline' },
] as const;

type HeaderLayout = (typeof HEADER_LAYOUT_SCENES)[number]['id'];

const RHS_SCENES = [
  { id: 'info', label: 'Info RHS' },
  { id: 'thread', label: 'Thread RHS' },
] as const;

type RhsPanel = (typeof RHS_SCENES)[number]['id'];

const GLOBAL_BANNER = {
  valueId: 's',
  label: 'SECRET',
} as const;

const FIGMA_LEONARD_POST: ThreadDemoPost = {
  ...THREAD_ROOT,
  avatarSrc: avatarLeonard,
  attributes: [
    { attributeId: 'classification', valueId: 'u', overridden: true },
    { attributeId: 'caveat', valueId: 'cav-noforn', overridden: true },
    { attributeId: 'mission-phase', valueId: 'mp-exec', overridden: true },
    { attributeId: 'engagement-tempo', valueId: 'et-surge', overridden: true },
  ],
};

function parseSceneId(id: string | null): ChannelViewScene {
  switch (id) {
    case 'bot-message':
    case 'bot-created':
    case 'unarchive-plain':
    case 'unarchive-modal':
    case 'unarchive-error':
    case 'unarchive-flagged':
      return id;
    default:
      return 'channel-view';
  }
}

function unarchiveVariant(scene: ChannelViewScene): UnarchiveChannelVariant | null {
  switch (scene) {
    case 'unarchive-plain':
      return 'plain';
    case 'unarchive-modal':
      return 'fields';
    case 'unarchive-error':
      return 'error';
    case 'unarchive-flagged':
      return 'flagged';
    case 'channel-view':
    case 'bot-message':
    case 'bot-created':
      return null;
    default: {
      const exhaustive: never = scene;
      return exhaustive;
    }
  }
}

/**
 * Channel view with attribute chips in the header and configurable classification
 * banners — global, channel, and reply (thread RHS). Matches Channel Attributes
 * Figma (4863:33132). Also demos admin bot notify DM and unarchive-with-required.
 */
export default function ChannelAttributesChannelView() {
  const { setCenterSlot } = usePrototypeChrome();
  const [searchParams, setSearchParams] = useSearchParams();
  const settingsTriggerRef = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<ChannelViewScene>(() =>
    parseSceneId(searchParams.get('view')),
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showGlobalBanner, setShowGlobalBanner] = useState(true);
  const [showChannelBanner, setShowChannelBanner] = useState(true);
  const [showReplyBanner, setShowReplyBanner] = useState(true);
  const [showChannelHeaderText, setShowChannelHeaderText] = useState(false);
  const [showBookmarksBar, setShowBookmarksBar] = useState(true);
  const [headerAttributeLayout, setHeaderAttributeLayout] =
    useState<HeaderLayout>('inline');
  const [rhsPanel, setRhsPanel] = useState<RhsPanel>(() =>
    searchParams.get('rhs') === 'info' ? 'info' : 'thread',
  );
  const [focusChannelName, setFocusChannelName] = useState<string | null>(() =>
    searchParams.get('channel'),
  );
  const [labeledChannels, setLabeledChannels] = useState<string[]>([]);
  const markClassificationSet = useCallback((channelName: string) => {
    setLabeledChannels((current) =>
      current.includes(channelName) ? current : [...current, channelName],
    );
  }, []);
  const [channelSettingsOpen, setChannelSettingsOpen] = useState(false);
  const [channelSettingsSession, setChannelSettingsSession] = useState(0);

  useEffect(() => {
    setScene(parseSceneId(searchParams.get('view')));
  }, [searchParams]);

  const handleSceneChange = useCallback(
    (id: string) => {
      const next = parseSceneId(id);
      setScene(next);
      setSearchParams(
        (prev) => {
          const nextParams = new URLSearchParams(prev);
          if (next === 'channel-view') nextParams.delete('view');
          else nextParams.set('view', next);
          return nextParams;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const role = searchParams.get('role') === 'member' ? 'member' : 'admin';
  const handleRoleChange = useCallback(
    (id: string) => {
      setSearchParams(
        (prev) => {
          const nextParams = new URLSearchParams(prev);
          if (id === 'member') nextParams.set('role', 'member');
          else nextParams.delete('role');
          return nextParams;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  useLayoutEffect(() => {
    setCenterSlot(
      <div className={styles['scene__switchers']}>
        <SceneSwitcher
          scenes={[...VIEW_SCENES]}
          activeId={scene}
          onChange={handleSceneChange}
          ariaLabel="Channel attributes views"
        />
        {scene === 'channel-view' && (
          <SceneSwitcher
            label="Viewing as"
            scenes={[...ROLE_SCENES]}
            activeId={role}
            onChange={handleRoleChange}
            ariaLabel="Viewer role"
          />
        )}
      </div>,
    );
    return () => setCenterSlot(null);
  }, [scene, handleSceneChange, role, handleRoleChange, setCenterSlot]);

  const openChannelNewAttribute = useCallback(() => {
    syncChannelNewAttributeParams();
    setChannelSettingsSession((current) => current + 1);
    setChannelSettingsOpen(true);
  }, []);

  const openChannelManageAttributes = useCallback(() => {
    syncChannelAttributesTabParams();
    setChannelSettingsSession((current) => current + 1);
    setChannelSettingsOpen(true);
  }, []);

  const openChannelEditAttribute = useCallback((attributeId: string) => {
    syncChannelAttributeDetailParams(attributeId);
    setChannelSettingsSession((current) => current + 1);
    setChannelSettingsOpen(true);
  }, []);

  const closeChannelSettings = useCallback(() => {
    clearChannelNewAttributeParams();
    clearChannelAttributeDetailParams();
    setChannelSettingsOpen(false);
  }, []);

  const openChannelFromBot = (channelName: string) => {
    setFocusChannelName(channelName);
    setRhsPanel('info');
    setScene('channel-view');
    setSearchParams(
      (prev) => {
        const nextParams = new URLSearchParams(prev);
        nextParams.delete('view');
        nextParams.set('channel', channelName);
        nextParams.set('rhs', 'info');
        return nextParams;
      },
      { replace: true },
    );
  };

  const unarchive = unarchiveVariant(scene);
  if (unarchive) {
    return <UnarchiveChannelView key={scene} variant={unarchive} />;
  }

  return (
    <>
    <div
      className={styles['scene']}
      hidden={scene !== 'bot-message'}
    >
      <AdminNotifyDmView
        labeledChannels={labeledChannels}
        onOpenChannel={openChannelFromBot}
      />
    </div>
    <div
      className={styles['scene']}
      hidden={scene !== 'bot-created'}
    >
      <AdminNotifyDmView
        variant="created-channel"
        labeledChannels={labeledChannels}
        onOpenChannel={openChannelFromBot}
      />
    </div>
    <div
      className={styles['scene']}
      hidden={scene !== 'channel-view'}
    >
      <div className={styles['scene__settings']} ref={settingsTriggerRef}>
        <IconButton
          aria-label="Display settings"
          aria-haspopup="dialog"
          aria-expanded={settingsOpen}
          size="Medium"
          icon={<Icon size="20" glyph={<CogOutlineIcon />} />}
          onClick={() => setSettingsOpen((open) => !open)}
        />
        <FixedPopoverMenu
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          anchorRef={settingsTriggerRef}
          align="end"
          minWidthFloor={280}
        >
          <PopoverMenu aria-label="Display settings">
            <PopoverMenuTitle>Display settings</PopoverMenuTitle>
            <div className={styles['scene__settings-body']}>
              <p className={styles['scene__settings-group-label']}>Banners</p>
              <div className={styles['scene__settings-checks']}>
                <Checkbox
                  checked={showGlobalBanner}
                  onChange={(event) => setShowGlobalBanner(event.target.checked)}
                >
                  Global banner
                </Checkbox>
                <Checkbox
                  checked={showChannelBanner}
                  onChange={(event) => setShowChannelBanner(event.target.checked)}
                >
                  Channel banner
                </Checkbox>
                <Checkbox
                  checked={showReplyBanner}
                  onChange={(event) => setShowReplyBanner(event.target.checked)}
                >
                  Reply banner
                </Checkbox>
              </div>

              <PopoverMenuDivider />

              <p className={styles['scene__settings-group-label']}>Header</p>
              <div className={styles['scene__settings-checks']}>
                <Checkbox
                  checked={showChannelHeaderText}
                  onChange={(event) =>
                    setShowChannelHeaderText(event.target.checked)
                  }
                >
                  Channel header text
                </Checkbox>
                <Checkbox
                  checked={showBookmarksBar}
                  onChange={(event) => setShowBookmarksBar(event.target.checked)}
                >
                  Bookmarks bar
                </Checkbox>
              </div>

              <SceneSwitcher
                label="Header layout"
                scenes={[...HEADER_LAYOUT_SCENES]}
                activeId={headerAttributeLayout}
                onChange={(id) =>
                  setHeaderAttributeLayout(id === 'inline' ? 'inline' : 'stacked')
                }
                ariaLabel="Header attribute layout"
              />

              <PopoverMenuDivider />

              <SceneSwitcher
                label="Right sidebar"
                scenes={[...RHS_SCENES]}
                activeId={rhsPanel}
                onChange={(id) => setRhsPanel(id === 'thread' ? 'thread' : 'info')}
                ariaLabel="Right sidebar panel"
              />
            </div>
          </PopoverMenu>
        </FixedPopoverMenu>
      </div>

      <div className={styles['scene__viewport']}>
        <ChannelAttributesView
          key={`${rhsPanel}-${headerAttributeLayout}-${focusChannelName ?? 'default'}-${searchParams.get('create') ?? ''}`}
          initialChannelSeed={CHANNEL_VIEW_FIGMA_SEED}
          initialLeonardPost={FIGMA_LEONARD_POST}
          focusChannelName={focusChannelName ?? undefined}
          initialInfoSidebarOpen={rhsPanel === 'info'}
          initialThreadOpen={rhsPanel === 'thread' && !focusChannelName}
          bannerVisibility={{
            channel: showChannelBanner,
            reply: showReplyBanner,
          }}
          showChannelHeaderText={showChannelHeaderText}
          showBookmarksBar={showBookmarksBar}
          headerAttributeLayout={headerAttributeLayout}
          replyClassificationCeiling={GLOBAL_BANNER}
          globalBanner={
            showGlobalBanner ? (
              <ChannelClassificationBanner
                valueId={GLOBAL_BANNER.valueId}
                label={GLOBAL_BANNER.label}
              />
            ) : undefined
          }
          onCreateAttribute={openChannelNewAttribute}
          onEditAttribute={openChannelEditAttribute}
          onManageAttributes={openChannelManageAttributes}
          canManageAttributes={role === 'admin'}
          onClassificationSet={markClassificationSet}
          initialCreateOpen={searchParams.get('create') === '1'}
        />
      </div>

      {channelSettingsOpen && (
        <div className={styles['scene__overlay']} role="presentation">
          <button
            type="button"
            className={styles['scene__backdrop']}
            aria-label="Close Channel settings"
            onClick={closeChannelSettings}
          />
          <div className={styles['scene__dialog']}>
            <ChannelSettingsModal
              key={channelSettingsSession}
              channelName="field-coordination"
              onClose={closeChannelSettings}
            />
          </div>
        </div>
      )}
    </div>
    </>
  );
}
