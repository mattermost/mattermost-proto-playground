import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import OpenInNewIcon from '@mattermost/compass-icons/components/open-in-new';
import InformationOutlineIcon from '@mattermost/compass-icons/components/information-outline';
import BellOffOutlineIcon from '@mattermost/compass-icons/components/bell-off-outline';
import BellOutlineIcon from '@mattermost/compass-icons/components/bell-outline';
import CogOutlineIcon from '@mattermost/compass-icons/components/cog-outline';
import BookmarkOutlineIcon from '@mattermost/compass-icons/components/bookmark-outline';
import AccountOutlineIcon from '@mattermost/compass-icons/components/account-outline';
import LockOutlineIcon from '@mattermost/compass-icons/components/lock-outline';
import FolderMoveOutlineIcon from '@mattermost/compass-icons/components/folder-move-outline';
import AppsIcon from '@mattermost/compass-icons/components/apps';
import ExitToAppIcon from '@mattermost/compass-icons/components/exit-to-app';
import ArchiveOutlineIcon from '@mattermost/compass-icons/components/archive-outline';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import ChannelHeader from '@/components/ui/ChannelHeader/ChannelHeader';
import ChannelShell from '@/components/ui/ChannelShell/ChannelShell';
import FixedPopoverMenu from '@/components/ui/FixedPopoverMenu/FixedPopoverMenu';
import Icon from '@/components/ui/Icon/Icon';
import MenuItem from '@/components/ui/MenuItem/MenuItem';
import Message from '@/components/ui/Message/Message';
import MessageInput from '@/components/ui/MessageInput';
import PopoverMenu, {
  PopoverMenuDivider,
} from '@/components/ui/PopoverMenu/PopoverMenu';
import Scrollbars from '@/components/ui/Scrollbars/Scrollbars';
import SceneSwitcher from '@/components/navigation/SceneSwitcher/SceneSwitcher';
import { usePrototypeChrome } from '@/contexts/PrototypeChromeContext';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import shellStyles from '@/components/ui/ChannelShell/ChannelShell.module.scss';
import ChannelSettingsModal from '@/pages/AttributeHubTeamSettings/ChannelSettingsModal';
import ConvertPrivateModal from './ConvertPrivateModal';
import type { ConvertPrivateVariant } from './requiredChannelAttributes';
import styles from './ConvertPrivateFlow.module.scss';

const CHANNEL_NAME = 'Hellohello';

const SCENES = [
  { id: 'convert-plain', label: 'Convert plain' },
  { id: 'convert-fields', label: 'Convert fields' },
  { id: 'convert-flagged', label: 'Convert flagged' },
  { id: 'info-fields', label: 'Info fields' },
  { id: 'info-plain', label: 'Info plain' },
  { id: 'info-error', label: 'Info error' },
  { id: 'info-flagged', label: 'Info flagged' },
] as const;

type FlowScene = (typeof SCENES)[number]['id'];

type MenuRow =
  | { type: 'divider' }
  | {
      type: 'item';
      label: string;
      icon: ReactNode;
      destructive?: boolean;
      submenu?: boolean;
      action?: 'convert' | 'settings';
    };

const MENU: MenuRow[] = [
  { type: 'item', label: 'Open in new window', icon: <OpenInNewIcon /> },
  { type: 'divider' },
  { type: 'item', label: 'View Info', icon: <InformationOutlineIcon /> },
  { type: 'item', label: 'Mute Channel', icon: <BellOffOutlineIcon /> },
  {
    type: 'item',
    label: 'Notification Preferences',
    icon: <BellOutlineIcon />,
  },
  {
    type: 'item',
    label: 'Channel Settings',
    icon: <CogOutlineIcon />,
    action: 'settings',
  },
  {
    type: 'item',
    label: 'Bookmarks Bar',
    icon: <BookmarkOutlineIcon />,
    submenu: true,
  },
  { type: 'divider' },
  { type: 'item', label: 'Members', icon: <AccountOutlineIcon /> },
  { type: 'divider' },
  {
    type: 'item',
    label: 'Convert to private channel',
    icon: <LockOutlineIcon />,
    action: 'convert',
  },
  {
    type: 'item',
    label: 'Move to…',
    icon: <FolderMoveOutlineIcon />,
    submenu: true,
  },
  { type: 'item', label: 'More actions…', icon: <AppsIcon />, submenu: true },
  { type: 'divider' },
  {
    type: 'item',
    label: 'Leave Channel',
    icon: <ExitToAppIcon />,
    destructive: true,
  },
  {
    type: 'item',
    label: 'Archive Channel',
    icon: <ArchiveOutlineIcon />,
    destructive: true,
  },
];

function parseScene(id: string | null): FlowScene {
  switch (id) {
    case 'convert-plain':
    case 'convert-fields':
    case 'convert-flagged':
    case 'info-fields':
    case 'info-plain':
    case 'info-error':
    case 'info-flagged':
      return id;
    default:
      return 'convert-fields';
  }
}

function isInfoScene(scene: FlowScene): boolean {
  switch (scene) {
    case 'info-fields':
    case 'info-plain':
    case 'info-error':
    case 'info-flagged':
      return true;
    case 'convert-plain':
    case 'convert-fields':
    case 'convert-flagged':
      return false;
    default: {
      const exhaustive: never = scene;
      return exhaustive;
    }
  }
}

function variantFor(scene: FlowScene): ConvertPrivateVariant {
  switch (scene) {
    case 'convert-plain':
    case 'info-plain':
      return 'plain';
    case 'convert-fields':
    case 'info-fields':
      return 'fields';
    case 'info-error':
      return 'error';
    case 'convert-flagged':
    case 'info-flagged':
      return 'flagged';
    default: {
      const exhaustive: never = scene;
      return exhaustive;
    }
  }
}

function statusFor(variant: ConvertPrivateVariant): string {
  const base = `${CHANNEL_NAME} is now a private channel.`;
  switch (variant) {
    case 'flagged':
      return `${base} Program has no value, so this channel is flagged.`;
    case 'plain':
    case 'fields':
      return base;
    case 'error':
      return base;
    default: {
      const exhaustive: never = variant;
      return exhaustive;
    }
  }
}

function FlowSceneBody({ scene }: { scene: FlowScene }) {
  const nameAnchorRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(() => !isInfoScene(scene));
  const [settingsOpen, setSettingsOpen] = useState(() => isInfoScene(scene));
  const [status, setStatus] = useState<string | null>(null);
  const variant = variantFor(scene);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const openConvert = useCallback(() => {
    setMenuOpen(false);
    setConvertOpen(true);
  }, []);

  const openSettings = useCallback(() => {
    setMenuOpen(false);
    setSettingsOpen(true);
  }, []);

  const handleNameClick = (event: MouseEvent<HTMLButtonElement>) => {
    nameAnchorRef.current = event.currentTarget;
    setMenuOpen((open) => !open);
  };

  return (
    <div className={styles['scene']}>
      <ChannelShell
        teamName="Acme Co."
        activeTeamId="acme"
        userAvatarSrc={avatarLeonard}
        userAvatarAlt="Leonard Riley"
        channelHeader={
          <ChannelHeader
            type="Channel"
            name={CHANNEL_NAME}
            memberCount={2}
            onNameClick={handleNameClick}
          />
        }
      >
        <>
          {status && (
            <p className={styles['flow__status']} role="status">
              {status}
            </p>
          )}
          <div className={shellStyles['channel-shell__messages']}>
            <Scrollbars>
              <div className={shellStyles['channel-shell__messages-list']}>
                <Message
                  avatarSrc={avatarLeonard}
                  avatarAlt="Leonard Riley"
                  username="Leonard Riley"
                  timestamp="11:03 PM"
                >
                  <p className={shellStyles['channel-shell__post-text']}>
                    This is the start of Hellohello. Any team member can join
                    and read this channel.
                  </p>
                </Message>
              </div>
            </Scrollbars>
          </div>
          <div className={shellStyles['channel-shell__message-input']}>
            <MessageInput placeholder={`Write to ${CHANNEL_NAME}`} />
          </div>
        </>
      </ChannelShell>

      <FixedPopoverMenu
        open={menuOpen}
        onClose={closeMenu}
        anchorRef={nameAnchorRef}
        align="start"
        minWidthFloor={280}
      >
        <PopoverMenu aria-label={`${CHANNEL_NAME} channel menu`}>
          {MENU.map((row, index) => {
            switch (row.type) {
              case 'divider':
                return <PopoverMenuDivider key={`divider-${index}`} />;
              case 'item':
                return (
                  <MenuItem
                    key={row.label}
                    label={row.label}
                    destructive={row.destructive}
                    leadingVisual={<Icon size="16" glyph={row.icon} />}
                    trailingElement={row.submenu}
                    trailingVisual={
                      row.submenu ? (
                        <Icon size="16" glyph={<ChevronRightIcon />} />
                      ) : undefined
                    }
                    onClick={
                      row.action === 'convert'
                        ? openConvert
                        : row.action === 'settings'
                          ? openSettings
                          : undefined
                    }
                  />
                );
              default: {
                const exhaustive: never = row;
                return exhaustive;
              }
            }
          })}
        </PopoverMenu>
      </FixedPopoverMenu>

      {convertOpen && (
        <ConvertPrivateModal
          channelName={CHANNEL_NAME}
          variant={variant}
          onClose={() => setConvertOpen(false)}
          onConfirm={() => setStatus(statusFor(variant))}
        />
      )}

      {settingsOpen && (
        <div className={styles['flow__settings']} role="presentation">
          <button
            type="button"
            className={styles['flow__backdrop']}
            aria-label="Close Channel settings"
            onClick={() => setSettingsOpen(false)}
          />
          <div className={styles['flow__dialog']}>
            <ChannelSettingsModal
              channelName={CHANNEL_NAME}
              initialTab="info"
              privacyMode={variant}
              initialPrivacy={scene === 'info-fields' ? 'private' : 'public'}
              initialSaveOpen={scene === 'info-fields'}
              onClose={() => setSettingsOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function ConvertPrivateFlow() {
  const { setCenterSlot } = usePrototypeChrome();
  const [searchParams, setSearchParams] = useSearchParams();
  const [scene, setScene] = useState<FlowScene>(() =>
    parseScene(searchParams.get('view')),
  );

  useEffect(() => {
    setScene(parseScene(searchParams.get('view')));
  }, [searchParams]);

  const handleSceneChange = useCallback(
    (id: string) => {
      const next = parseScene(id);
      setScene(next);
      setSearchParams(
        (prev) => {
          const nextParams = new URLSearchParams(prev);
          nextParams.set('view', next);
          return nextParams;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  useLayoutEffect(() => {
    setCenterSlot(
      <SceneSwitcher
        scenes={[...SCENES]}
        activeId={scene}
        onChange={handleSceneChange}
        ariaLabel="Convert to private views"
      />,
    );
    return () => setCenterSlot(null);
  }, [scene, handleSceneChange, setCenterSlot]);

  return <FlowSceneBody key={scene} scene={scene} />;
}
