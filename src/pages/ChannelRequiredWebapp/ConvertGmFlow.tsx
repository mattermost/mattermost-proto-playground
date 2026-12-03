import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import ChannelHeader from '@/components/ui/ChannelHeader/ChannelHeader';
import ChannelShell from '@/components/ui/ChannelShell/ChannelShell';
import FixedPopoverMenu from '@/components/ui/FixedPopoverMenu/FixedPopoverMenu';
import MenuItem from '@/components/ui/MenuItem/MenuItem';
import Message from '@/components/ui/Message/Message';
import MessageInput from '@/components/ui/MessageInput/MessageInput';
import MessageSeparator from '@/components/ui/MessageSeparator/MessageSeparator';
import PopoverMenu from '@/components/ui/PopoverMenu/PopoverMenu';
import Scrollbars from '@/components/ui/Scrollbars/Scrollbars';
import SceneSwitcher from '@/components/navigation/SceneSwitcher/SceneSwitcher';
import { usePrototypeChrome } from '@/contexts/PrototypeChromeContext';
import avatarEthan from '@/assets/avatars/Ethan Brooks.png';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import avatarSofia from '@/assets/avatars/Sofia Bauer.png';
import shellStyles from '@/components/ui/ChannelShell/ChannelShell.module.scss';
import ConvertGmToChannelModal, {
  type ConvertGmConfirmResult,
  type ConvertGmVariant,
} from './ConvertGmToChannelModal';
import styles from './ConvertGmFlow.module.scss';

const GM_HEADER_NAME = 'Hunar Bhalla, Testing Long Name Panda';
const ADMIN_STATUS = 'Private channel. You are a channel admin.';
const CONVERTED_SYSTEM =
  'You converted this group message into a private channel.';
const FLAGGED_SYSTEM = 'Program has no value, so this channel is flagged.';

export type ConvertGmScene =
  | 'gm-fields'
  | 'gm-plain'
  | 'gm-error'
  | 'gm-flagged'
  | 'gm-duplicate';

const VIEW_SCENES = [
  { id: 'gm-fields', label: 'Fields' },
  { id: 'gm-plain', label: 'Plain' },
  { id: 'gm-error', label: 'Error' },
  { id: 'gm-flagged', label: 'Flagged' },
  { id: 'gm-duplicate', label: 'Duplicate' },
] as const;

type Outcome = 'gm' | 'private' | 'flagged';

function parseSceneId(id: string | null): ConvertGmScene {
  switch (id) {
    case 'gm-fields':
    case 'gm-plain':
    case 'gm-error':
    case 'gm-flagged':
    case 'gm-duplicate':
      return id;
    default:
      return 'gm-fields';
  }
}

function variantForScene(scene: ConvertGmScene): ConvertGmVariant {
  switch (scene) {
    case 'gm-fields':
      return 'fields';
    case 'gm-plain':
      return 'plain';
    case 'gm-error':
      return 'error';
    case 'gm-flagged':
      return 'flagged';
    case 'gm-duplicate':
      return 'duplicate';
    default: {
      const exhaustive: never = scene;
      return exhaustive;
    }
  }
}

function ConvertGmConversation({ variant }: { variant: ConvertGmVariant }) {
  const nameAnchorRef = useRef<HTMLElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(true);
  const [outcome, setOutcome] = useState<Outcome>('gm');
  const [channelName, setChannelName] = useState('');
  const [teamId, setTeamId] = useState('contributors');
  const [teamName, setTeamName] = useState('Contributors');

  const converted = outcome !== 'gm';

  const openMenu = (event: MouseEvent<HTMLButtonElement>) => {
    nameAnchorRef.current = event.currentTarget;
    setMenuOpen((open) => !open);
  };

  const handleConfirm = (result: ConvertGmConfirmResult) => {
    setChannelName(result.name);
    setTeamId(result.teamId);
    setTeamName(result.teamName);
    setOutcome(variant === 'flagged' ? 'flagged' : 'private');
    setModalOpen(false);
  };

  return (
    <div className={styles['scene']}>
      <ChannelShell
        teamName={teamName}
        activeTeamId={teamId}
        userAvatarSrc={avatarLeonard}
        userAvatarAlt="Leonard Riley"
        channelHeader={
          <ChannelHeader
            type={converted ? 'Channel' : 'GM'}
            name={converted ? channelName : GM_HEADER_NAME}
            memberCount={3}
            onNameClick={converted ? undefined : openMenu}
          />
        }
      >
        <>
          {converted && (
            <p className={styles['scene__status']} role="status">
              {ADMIN_STATUS}
            </p>
          )}
          <div className={shellStyles['channel-shell__messages']}>
            <Scrollbars>
              <div className={shellStyles['channel-shell__messages-list']}>
                <MessageSeparator type="Date" label="Today" />
                <Message
                  avatarSrc={avatarSofia}
                  avatarAlt="Hunar Bhalla"
                  username="Hunar Bhalla"
                  timestamp="2:14 PM"
                  showMessageActions={false}
                >
                  <p className={shellStyles['channel-shell__post-text']}>
                    Moving the readout here so we don't lose it in DMs.
                  </p>
                </Message>
                <Message
                  avatarSrc={avatarEthan}
                  avatarAlt="Testing Long Name Panda"
                  username="Testing Long Name Panda"
                  timestamp="2:16 PM"
                  showMessageActions={false}
                >
                  <p className={shellStyles['channel-shell__post-text']}>
                    Copy. I'll stay on this thread.
                  </p>
                </Message>
                {converted && (
                  <p className={styles['scene__system']}>{CONVERTED_SYSTEM}</p>
                )}
                {outcome === 'flagged' && (
                  <p className={styles['scene__system']}>{FLAGGED_SYSTEM}</p>
                )}
              </div>
            </Scrollbars>
          </div>
          <div className={shellStyles['channel-shell__message-input']}>
            <MessageInput
              placeholder={
                converted
                  ? `Write to ${channelName}`
                  : `Write to ${GM_HEADER_NAME}`
              }
            />
          </div>
        </>
      </ChannelShell>

      <FixedPopoverMenu
        open={menuOpen && !converted}
        onClose={() => setMenuOpen(false)}
        anchorRef={nameAnchorRef}
        align="start"
        minWidthFloor={240}
      >
        <PopoverMenu aria-label="Group message menu">
          <MenuItem
            label="Convert to private channel"
            leadingElement={false}
            onClick={() => {
              setMenuOpen(false);
              setModalOpen(true);
            }}
          />
        </PopoverMenu>
      </FixedPopoverMenu>

      {modalOpen && !converted && (
        <ConvertGmToChannelModal
          variant={variant}
          onClose={() => setModalOpen(false)}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  );
}

export default function ConvertGmFlow() {
  const { setCenterSlot } = usePrototypeChrome();
  const [searchParams, setSearchParams] = useSearchParams();
  const [scene, setScene] = useState<ConvertGmScene>(() =>
    parseSceneId(searchParams.get('view')),
  );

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
          if (next === 'gm-fields') nextParams.delete('view');
          else nextParams.set('view', next);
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
        scenes={[...VIEW_SCENES]}
        activeId={scene}
        onChange={handleSceneChange}
        ariaLabel="Convert group message views"
      />,
    );
    return () => setCenterSlot(null);
  }, [scene, handleSceneChange, setCenterSlot]);

  return <ConvertGmConversation key={scene} variant={variantForScene(scene)} />;
}
