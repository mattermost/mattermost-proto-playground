import { useState } from 'react';
import AccountOutlineIcon from '@mattermost/compass-icons/components/account-outline';
import CheckIcon from '@mattermost/compass-icons/components/check';
import EmoticonHappyOutlineIcon from '@mattermost/compass-icons/components/emoticon-happy-outline';
import LogoutVariantIcon from '@mattermost/compass-icons/components/logout-variant';
import ServerVariantIcon from '@mattermost/compass-icons/components/server-variant';
import SettingsOutlineIcon from '@mattermost/compass-icons/components/settings-outline';
import {
  OXIDE_ME,
  OxideAlertDialog,
  OxideScreen,
  OxideSheet,
  OxideSheetAction,
  OxideTopBar,
  YouFooter,
  YouIdentity,
  YouRow,
  YouSection,
  type OxidePresence,
} from '@mattermost/compass-proto';
import styles from './YouTab.module.scss';

const PRESENCE: { id: OxidePresence; label: string }[] = [
  { id: 'online', label: 'Online' },
  { id: 'away', label: 'Away' },
  { id: 'dnd', label: 'Do Not Disturb' },
  { id: 'offline', label: 'Offline' },
];

type YouTabProps = {
  /** Chosen status; lives in AppScene so it survives tab changes. */
  presence: OxidePresence;
  onPresenceChange: (presence: OxidePresence) => void;
  serverName: string;
  /** Unsent messages, for the log out warning. */
  unsent: number;
  onSwitchServer: () => void;
  onAbout: () => void;
  onLogOut: () => void;
  onConnectionClick: () => void;
};

/** You tab (YouScreen): identity, status, profile and settings, server, log out. */
export default function YouTab({
  presence,
  onPresenceChange,
  serverName,
  unsent,
  onSwitchServer,
  onAbout,
  onLogOut,
  onConnectionClick,
}: YouTabProps) {
  const [presenceOpen, setPresenceOpen] = useState(false);
  const [logOutOpen, setLogOutOpen] = useState(false);
  const presenceLabel =
    PRESENCE.find((p) => p.id === presence)?.label ?? 'Set a status';

  return (
    <OxideScreen
      surface="page"
      header={
        <OxideTopBar
          title="You"
          iosTitle="Profile"
          onConnectionClick={onConnectionClick}
        />
      }
    >
      <YouIdentity
        name={OXIDE_ME.name}
        username={OXIDE_ME.username}
        avatarSrc={OXIDE_ME.avatar}
        presence={presence}
        email="leonard.riley@ops.example"
      />
      <YouSection>
        <YouRow
          glyph={<CheckIcon />}
          label={presenceLabel}
          onClick={() => setPresenceOpen(true)}
        />
        <YouRow
          glyph={<EmoticonHappyOutlineIcon />}
          label="Set a custom status"
        />
      </YouSection>
      <YouSection>
        <YouRow glyph={<AccountOutlineIcon />} label="Your Profile" />
        <YouRow glyph={<SettingsOutlineIcon />} label="Settings" />
      </YouSection>
      <YouSection>
        <YouRow
          glyph={<ServerVariantIcon />}
          label="Switch server"
          onClick={onSwitchServer}
        />
      </YouSection>
      <YouSection>
        <YouRow
          glyph={<LogoutVariantIcon />}
          label="Log out"
          destructive
          onClick={() => setLogOutOpen(true)}
        />
      </YouSection>
      <YouFooter onClick={onAbout}>Mattermost EXP 0.9.0 (412)</YouFooter>

      <OxideSheet
        open={presenceOpen}
        onClose={() => setPresenceOpen(false)}
        label="Status"
        showTitle
      >
        {PRESENCE.map((option) => (
          <OxideSheetAction
            key={option.id}
            glyph={
              <span
                className={`${styles['you-tab__dot']} ${styles[`you-tab__dot--${option.id}`]}`}
              />
            }
            label={option.label}
            selected={presence === option.id}
            onClick={() => {
              onPresenceChange(option.id);
              setPresenceOpen(false);
            }}
          />
        ))}
      </OxideSheet>

      <OxideAlertDialog
        open={logOutOpen}
        title={`Are you sure you want to log out of ${serverName}?`}
        confirmLabel="Log out"
        destructive
        onConfirm={() => {
          setLogOutOpen(false);
          onLogOut();
        }}
        onCancel={() => setLogOutOpen(false)}
      >
        <p>All associated data will be removed.</p>
        {unsent > 0 ? (
          <p>
            <strong>
              {unsent} {unsent === 1 ? 'message has' : 'messages have'} not been
              sent yet and will be lost.
            </strong>
          </p>
        ) : null}
      </OxideAlertDialog>
    </OxideScreen>
  );
}
