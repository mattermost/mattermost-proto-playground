import { useId, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import CloseIcon from '@mattermost/compass-icons/components/close';
import InformationOutlineIcon from '@mattermost/compass-icons/components/information-outline';
import AccountMultipleOutlineIcon from '@mattermost/compass-icons/components/account-multiple-outline';
import CogOutlineIcon from '@mattermost/compass-icons/components/cog-outline';
import FlagOutlineIcon from '@mattermost/compass-icons/components/flag-outline';
import ArchiveOutlineIcon from '@mattermost/compass-icons/components/archive-outline';
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import LockOutlineIcon from '@mattermost/compass-icons/components/lock-outline';
import CheckIcon from '@mattermost/compass-icons/components/check';
import FolderOutlineIcon from '@mattermost/compass-icons/components/folder-outline';
import Icon from '@/components/ui/Icon/Icon';
import IconButton from '@/components/ui/IconButton/IconButton';
import Button from '@/components/ui/Button/Button';
import TextInput from '@/components/ui/TextInput/TextInput';
import TextArea from '@/components/ui/TextArea/TextArea';
import Select from '@/components/ui/Select/Select';
import ConvertPrivateModal from '@/pages/ChannelRequiredWebapp/ConvertPrivateModal';
import type { ConvertPrivateVariant } from '@/pages/ChannelRequiredWebapp/requiredChannelAttributes';
import modalStyles from '@/pages/attribute-system/ChannelSettingsModal.module.scss';
import ChannelAttributesWorkspace from './ChannelAttributesWorkspace';
import styles from './ChannelSettingsModal.module.scss';

export type ChannelSettingsTab =
  | 'info'
  | 'access'
  | 'settings'
  | 'attributes'
  | 'archive';

export type ChannelPrivacyMode = ConvertPrivateVariant;

interface NavItem {
  id: ChannelSettingsTab;
  label: string;
  icon: ReactNode;
  dividerAbove?: boolean;
}

const NAV: NavItem[] = [
  { id: 'info', label: 'Info', icon: <InformationOutlineIcon /> },
  { id: 'access', label: 'Access', icon: <AccountMultipleOutlineIcon /> },
  { id: 'settings', label: 'Settings', icon: <CogOutlineIcon /> },
  { id: 'attributes', label: 'Attributes', icon: <FlagOutlineIcon /> },
  {
    id: 'archive',
    label: 'Archive channel',
    icon: <ArchiveOutlineIcon />,
    dividerAbove: true,
  },
];

function readTab(): ChannelSettingsTab {
  if (typeof window === 'undefined') return 'attributes';
  const tab = new URLSearchParams(window.location.search).get('tab');
  return NAV.some((item) => item.id === tab)
    ? (tab as ChannelSettingsTab)
    : 'attributes';
}

export interface ChannelSettingsModalProps {
  channelName?: string;
  onClose?: () => void;
  initialTab?: ChannelSettingsTab;
  privacyMode?: ChannelPrivacyMode;
  initialPrivacy?: 'public' | 'private';
  /** Opens the public-to-private save dialog on first paint. */
  initialSaveOpen?: boolean;
}

export default function ChannelSettingsModal({
  channelName = 'alpha-coordination',
  onClose,
  initialTab,
  privacyMode,
  initialPrivacy = 'public',
  initialSaveOpen = false,
}: ChannelSettingsModalProps) {
  const titleId = useId();
  const [tab, setTab] = useState<ChannelSettingsTab>(
    () => initialTab ?? readTab(),
  );

  return (
    <div
      className={[
        modalStyles['channel-settings-modal'],
        styles['channel-settings-modal'],
      ].join(' ')}
      style={{ width: '100%', height: '100%' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <header className={modalStyles['channel-settings-modal__header']}>
        <div className={modalStyles['channel-settings-modal__header-titles']}>
          <h2
            id={titleId}
            className={modalStyles['channel-settings-modal__title']}
          >
            Channel Settings
          </h2>
          <span
            className={modalStyles['channel-settings-modal__title-separator']}
            aria-hidden
          />
          <p className={modalStyles['channel-settings-modal__subtitle']}>
            {channelName}
          </p>
        </div>
        <IconButton
          aria-label="Close Channel Settings"
          className={modalStyles['channel-settings-modal__close']}
          icon={<Icon glyph={<CloseIcon />} size="20" />}
          onClick={onClose}
          size="Medium"
        />
      </header>

      <div className={modalStyles['channel-settings-modal__body']}>
        <nav
          className={modalStyles['channel-settings__nav']}
          aria-label="Channel settings sections"
        >
          {NAV.map((item) => {
            const active = item.id === tab;
            return (
              <div
                key={item.id}
                className={modalStyles['channel-settings__nav-group']}
              >
                {item.dividerAbove && (
                  <span
                    className={modalStyles['channel-settings__nav-divider']}
                    aria-hidden
                  />
                )}
                <button
                  type="button"
                  className={[
                    modalStyles['channel-settings__nav-item'],
                    active
                      ? modalStyles['channel-settings__nav-item--active']
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setTab(item.id)}
                >
                  <span
                    className={modalStyles['channel-settings__nav-icon']}
                    aria-hidden
                  >
                    <Icon glyph={item.icon} size="16" />
                  </span>
                  <span className={modalStyles['channel-settings__nav-label']}>
                    {item.label}
                  </span>
                </button>
              </div>
            );
          })}
        </nav>

        <section className={modalStyles['channel-settings__content']}>
          <div hidden={tab !== 'info'}>
            <ChannelInfoPane
              channelName={channelName}
              privacyMode={privacyMode ?? 'plain'}
              initialPrivacy={initialPrivacy}
              initialSaveOpen={initialSaveOpen}
            />
          </div>
          {tab === 'attributes' ? <ChannelAttributesWorkspace /> : null}
          {tab !== 'info' && tab !== 'attributes' ? (
            <TabPlaceholder tab={tab} />
          ) : null}
        </section>
      </div>
    </div>
  );
}

function channelUrl(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `https://ux…most.cloud/acme-co.com/channels/${slug || 'channel'}`;
}

type Privacy = 'public' | 'private';

function ChannelInfoPane({
  channelName,
  privacyMode,
  initialPrivacy,
  initialSaveOpen,
}: {
  channelName: string;
  privacyMode: ChannelPrivacyMode;
  initialPrivacy: Privacy;
  initialSaveOpen: boolean;
}) {
  const nameRef = useRef<HTMLInputElement>(null);
  const categoryHelpId = useId();
  const purposeHelpId = useId();
  const headerHelpId = useId();
  const [name, setName] = useState(channelName);
  const [category, setCategory] = useState('');
  const [purpose, setPurpose] = useState('');
  const [header, setHeader] = useState('');
  const [privacy, setPrivacy] = useState<Privacy>(initialPrivacy);
  const [submitError, setSubmitError] = useState(false);
  const [savedPrivate, setSavedPrivate] = useState(false);
  const [saveOpen, setSaveOpen] = useState(
    initialSaveOpen && initialPrivacy === 'private',
  );
  const showActions = privacy === 'private' && !savedPrivate;

  const selectPublic = () => {
    setPrivacy('public');
    setSubmitError(false);
    setSavedPrivate(false);
    setSaveOpen(false);
  };

  const confirmPrivate = () => {
    if (privacyMode === 'error') {
      setSubmitError(true);
      setPrivacy('public');
      setSavedPrivate(false);
      return;
    }
    setSubmitError(false);
    setSavedPrivate(true);
    setPrivacy('private');
  };

  const status =
    savedPrivate && privacyMode === 'flagged'
      ? 'Channel is private. Program has no value, so this channel is flagged.'
      : savedPrivate
        ? 'Channel is private.'
        : null;

  return (
    <div className={styles['info-pane']}>
      <h2 className={modalStyles['channel-settings__pane-title']}>
        Channel Info
      </h2>

      <div className={styles['info-pane__field']}>
        <TextInput
          ref={nameRef}
          label="Channel name"
          value={name}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            setName(event.target.value)
          }
        />
        <p className={styles['info-pane__url']}>
          <span>URL: {channelUrl(name)}</span>
          <Button
            emphasis="Quaternary"
            size="X-Small"
            className={styles['info-pane__edit']}
            onClick={() => nameRef.current?.focus()}
          >
            Edit
          </Button>
        </p>
      </div>

      <div className={styles['info-pane__types']}>
        <PrivacyCard
          selected={privacy === 'public'}
          title="Public Channel"
          subtitle="Anyone can join"
          tone="public"
          icon={<GlobeIcon />}
          onClick={selectPublic}
        />
        <PrivacyCard
          selected={privacy === 'private'}
          title="Private Channel"
          subtitle="Only invited members"
          tone="private"
          icon={<LockOutlineIcon />}
          onClick={() => setPrivacy('private')}
        />
      </div>

      {submitError && (
        <p className={styles['info-pane__error']} role="alert">
          Couldn&apos;t make this channel private. It is still public.
        </p>
      )}

      {status && (
        <p className={styles['info-pane__status']} role="status">
          {status}
        </p>
      )}

      <div className={styles['info-pane__field']}>
        <Select
          className={
            category
              ? styles['info-pane__category']
              : [
                  styles['info-pane__category'],
                  styles['info-pane__category--empty'],
                ].join(' ')
          }
          value={category}
          aria-label="Choose a default category (optional)"
          aria-describedby={categoryHelpId}
          leadingIcon={<Icon size="16" glyph={<FolderOutlineIcon />} />}
          onChange={(event: ChangeEvent<HTMLSelectElement>) =>
            setCategory(event.target.value)
          }
        >
          <option value="">Choose a default category (optional)</option>
          <option value="channels">Channels</option>
          <option value="off-topic">Off-Topic</option>
          <option value="favorites">Favorites</option>
        </Select>
        <p id={categoryHelpId} className={styles['info-pane__help']}>
          Sets the default sidebar category for users when they join the
          channel.
        </p>
      </div>

      <div className={styles['info-pane__field']}>
        <TextArea
          value={purpose}
          placeholder="Enter a purpose for this channel (optional)"
          aria-label="Purpose"
          aria-describedby={purposeHelpId}
          rows={3}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
            setPurpose(event.target.value)
          }
        />
        <p id={purposeHelpId} className={styles['info-pane__help']}>
          Describe how this channel should be used.
        </p>
      </div>

      <div className={styles['info-pane__field']}>
        <TextArea
          value={header}
          placeholder="Enter a header for this channel"
          aria-label="Header"
          aria-describedby={headerHelpId}
          rows={3}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
            setHeader(event.target.value)
          }
        />
        <p id={headerHelpId} className={styles['info-pane__help']}>
          This is the text that will appear in the header of the channel beside
          the channel name. You can use markdown to include links by typing
          [Link Title](http://example.com).
        </p>
      </div>

      {showActions && (
        <div className={styles['info-pane__actions']}>
          <Button emphasis="Tertiary" onClick={selectPublic}>
            Cancel
          </Button>
          <Button emphasis="Primary" onClick={() => setSaveOpen(true)}>
            Save
          </Button>
        </div>
      )}

      {saveOpen &&
        createPortal(
          <ConvertPrivateModal
            fixed
            channelName={channelName}
            variant={privacyMode}
            onClose={() => setSaveOpen(false)}
            onConfirm={confirmPrivate}
          />,
          document.body,
        )}
    </div>
  );
}

function PrivacyCard({
  selected,
  title,
  subtitle,
  tone,
  icon,
  onClick,
}: {
  selected: boolean;
  title: string;
  subtitle: string;
  tone: 'public' | 'private';
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={[
        styles['info-pane__type'],
        selected ? styles['info-pane__type--selected'] : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-pressed={selected}
      onClick={onClick}
    >
      <span
        className={[
          styles['info-pane__type-icon'],
          tone === 'public' ? styles['info-pane__type-icon--public'] : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-hidden
      >
        <Icon size="20" glyph={icon} />
      </span>
      <span className={styles['info-pane__type-text']}>
        <span className={styles['info-pane__type-title']}>{title}</span>
        <span className={styles['info-pane__type-sub']}>{subtitle}</span>
      </span>
      {selected && (
        <span className={styles['info-pane__type-check']} aria-hidden>
          <Icon size="12" glyph={<CheckIcon />} />
        </span>
      )}
    </button>
  );
}

function TabPlaceholder({ tab }: { tab: ChannelSettingsTab }) {
  const label = NAV.find((n) => n.id === tab)?.label ?? '';
  return (
    <div className={modalStyles['channel-settings__placeholder-wrap']}>
      <h2 className={modalStyles['channel-settings__pane-title']}>{label}</h2>
      <div className={modalStyles['channel-settings__placeholder']}>
        This tab is not built in the channel-settings attributes prototype.
        Switch to Attributes to review the simplified hub list scoped to
        Channels and Posts.
      </div>
    </div>
  );
}
