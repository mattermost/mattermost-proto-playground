import AlertOutlineIcon from '@mattermost/compass-icons/components/alert-outline';
import ChannelHeader from '@/components/ui/ChannelHeader/ChannelHeader';
import ChannelShell from '@/components/ui/ChannelShell/ChannelShell';
import Icon from '@/components/ui/Icon/Icon';
import Message from '@/components/ui/Message/Message';
import Tag from '@/components/ui/Tags/Tags';
import MessageInput from '@/components/ui/MessageInput';
import MessageSeparator from '@/components/ui/MessageSeparator/MessageSeparator';
import Scrollbars from '@/components/ui/Scrollbars/Scrollbars';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import mattermostLogo from '@/assets/icons/mattermost-logo.svg?url';
import shellStyles from '@/components/ui/ChannelShell/ChannelShell.module.scss';
import styles from './AdminNotifyDmView.module.scss';

/** Sample channels missing Classification — subset of hub unmarked fixtures. */
const CHANNELS_NEEDING_CLASSIFICATION = [
  'Ops Planning',
  'Incident Bridge',
  'Program ALPHA Staff',
  'Sustainment Window',
  'Intel Fusion',
  'Watch Floor',
  'Mission Brief',
  'Logistics Sync',
] as const;

const ADMIN_HANDLE = 'asaad.mahmood';

export type AdminNotifyDmVariant = 'notify' | 'created-channel';

const CREATED_CHANNEL = 'Ops Planning';

export interface AdminNotifyDmViewProps {
  /**
   * `notify` is the system-admin campaign. `created-channel` is the message a
   * channel admin gets when one channel already exists and still needs a value.
   */
  variant?: AdminNotifyDmVariant;
  /** Channel names that already have a Classification value. */
  labeledChannels?: readonly string[];
  /** Opens that channel with channel info so the admin can set the value. */
  onOpenChannel?: (channelName: string) => void;
}

/**
 * DM from the Mattermost system bot after a system admin notifies channel
 * admins that Classification must be set before it can be marked Required.
 */
export default function AdminNotifyDmView({
  variant = 'notify',
  labeledChannels = [],
  onOpenChannel,
}: AdminNotifyDmViewProps) {
  const labeled = new Set(labeledChannels);
  const remaining = CHANNELS_NEEDING_CLASSIFICATION.filter(
    (name) => !labeled.has(name),
  );
  const single = CHANNELS_NEEDING_CLASSIFICATION.length === 1;
  const onlyChannel = CHANNELS_NEEDING_CLASSIFICATION[0];
  return (
    <ChannelShell
      teamName="Program ALPHA"
      userAvatarSrc={avatarLeonard}
      userAvatarAlt="Leonard Riley"
      channelHeader={
        <ChannelHeader
          type="Bot"
          name="Mattermost"
          avatarSrc={mattermostLogo}
          description="System notifications"
          pinnedCount={0}
        />
      }
    >
      <>
        <div className={shellStyles['channel-shell__messages']}>
          <Scrollbars>
            <div className={shellStyles['channel-shell__messages-list']}>
              <MessageSeparator type="Date" label="Today" />

              <Message
                avatarSrc={mattermostLogo}
                avatarAlt="Mattermost"
                username="Mattermost"
                timestamp="2:04 PM"
                isBot
                botLabel="BOT"
                showMessageActions={false}
              >
                {variant === 'created-channel' ? (
                  <>
                    {!labeled.has(CREATED_CHANNEL) && (
                      <p className={styles['admin-notify-dm__priority']}>
                        <Tag
                          label="Urgent"
                          type="Danger"
                          size="X-Small"
                          casing="All Caps"
                          leadingIcon={<Icon size="12" glyph={<AlertOutlineIcon />} />}
                        />
                      </p>
                    )}
                    <p className={shellStyles['channel-shell__post-text']}>
                      <button
                        type="button"
                        className={styles['admin-notify-dm__channel-link']}
                        onClick={() => onOpenChannel?.(CREATED_CHANNEL)}
                      >
                        {CREATED_CHANNEL}
                      </button>{' '}
                      {labeled.has(CREATED_CHANNEL)
                        ? 'has a Classification value.'
                        : 'was created without a Classification value.'}
                    </p>
                  </>
                ) : single && onlyChannel ? (
                  <p className={shellStyles['channel-shell__post-text']}>
                    <button
                      type="button"
                      className={styles['admin-notify-dm__mention']}
                    >
                      @{ADMIN_HANDLE}
                    </button>{' '}
                    {labeled.has(onlyChannel) ? (
                      <>set Classification on {onlyChannel}.</>
                    ) : (
                      <>
                        wants you to set a Classification value on{' '}
                        <button
                          type="button"
                          className={styles['admin-notify-dm__channel-link']}
                          onClick={() => onOpenChannel?.(onlyChannel)}
                        >
                          {onlyChannel}
                        </button>
                        .
                      </>
                    )}
                  </p>
                ) : (
                  <>
                    <p className={shellStyles['channel-shell__post-text']}>
                      <button
                        type="button"
                        className={styles['admin-notify-dm__mention']}
                      >
                        @{ADMIN_HANDLE}
                      </button>{' '}
                      wants you to set a Classification value on these channels:
                    </p>
                    <ul className={styles['admin-notify-dm__checklist']}>
                      {CHANNELS_NEEDING_CLASSIFICATION.map((name) => {
                        const done = labeled.has(name);
                        return (
                          <li key={name}>
                            <input
                              type="checkbox"
                              checked={done}
                              aria-label={
                                done
                                  ? `${name} has a Classification value`
                                  : `${name} still needs a Classification value`
                              }
                              onChange={() => {}}
                            />
                            <button
                              type="button"
                              className={styles['admin-notify-dm__channel-link']}
                              onClick={() => onOpenChannel?.(name)}
                            >
                              {name}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
                {!(variant === 'created-channel' && labeled.has(CREATED_CHANNEL)) && (
                  <p className={shellStyles['channel-shell__post-text']}>
                    Open the channel and set it in Channel info.
                  </p>
                )}
                {variant === 'notify' && (
                  <p className={styles['admin-notify-dm__repeat']}>
                    {remaining.length === 0
                      ? 'Every channel has a value. Notifications have stopped.'
                      : 'Notifications repeat every X years until every channel has a value.'}
                  </p>
                )}
              </Message>
            </div>
          </Scrollbars>
        </div>

        <div className={shellStyles['channel-shell__message-input']}>
          <MessageInput placeholder="Write to Mattermost" />
        </div>
      </>
    </ChannelShell>
  );
}
