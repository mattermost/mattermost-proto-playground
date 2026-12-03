import { useState } from 'react';
import ChannelHeader from '@/components/ui/ChannelHeader/ChannelHeader';
import ChannelShell from '@/components/ui/ChannelShell/ChannelShell';
import MessageInput from '@/components/ui/MessageInput';
import MessageSeparator from '@/components/ui/MessageSeparator/MessageSeparator';
import Message from '@/components/ui/Message/Message';
import Scrollbars from '@/components/ui/Scrollbars/Scrollbars';
import ChannelClassificationBanner from '@/pages/AttributeHubTeamSettings/ChannelClassificationBanner';
import CreateChannelModal from '@/pages/AttributeHubTeamSettings/CreateChannelModal';
import shellStyles from '@/components/ui/ChannelShell/ChannelShell.module.scss';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import avatarSofia from '@/assets/avatars/Sofia Bauer.png';
import avatarAiko from '@/assets/avatars/Aiko Tan.png';
import Scrim from './Scrim';
import { levelsAtOrBelow, pillId, type Level } from './valueBoundsModel';
import styles from './ChannelUserScene.module.scss';

const SERVER_LEVEL: Level = 'SECRET';
const ALLOWED = levelsAtOrBelow(SERVER_LEVEL);

/**
 * Create channel. Same modal as Channel Attributes › Channel view; the
 * Classification picker only lists levels at or below the server level.
 * Changing an existing channel's value happens in its Info sidebar
 * (ChannelInfoScene), not here.
 */
export default function ChannelUserScene() {
  const [open, setOpen] = useState(true);

  return (
    <div className={styles['scene']}>
      <ChannelShell
        topBanner={<ChannelClassificationBanner valueId={pillId(SERVER_LEVEL)} label={SERVER_LEVEL} />}
        teamName="Operations"
        userAvatarSrc={avatarLeonard}
        userAvatarAlt="Leonard Riley"
        channelHeader={
          <ChannelHeader type="Channel" name="alpha-coordination" memberCount={28} pinnedCount={2} />
        }
      >
        <>
          <div className={shellStyles['channel-shell__messages']}>
            <Scrollbars>
              <div className={shellStyles['channel-shell__messages-list']}>
                <MessageSeparator type="Date" label="Today" />
                <Message avatarSrc={avatarSofia} avatarAlt="Sofia Bauer" username="Sofia Bauer" timestamp="09:12">
                  <p className={shellStyles['channel-shell__post-text']}>
                    Tasking for the next cycle is posted. Collection plan review at 1400.
                  </p>
                </Message>
                <Message avatarSrc={avatarAiko} avatarAlt="Aiko Tan" username="Aiko Tan" timestamp="09:18">
                  <p className={shellStyles['channel-shell__post-text']}>
                    I&apos;ll spin up a separate channel for the collection plan so the
                    working files stay together.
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

      {open ? (
        <Scrim contained onDismiss={() => setOpen(false)}>
          <CreateChannelModal
            onClose={() => setOpen(false)}
            initialName="collection-plan"
            initialPrivacy="private"
            classificationOptionIds={ALLOWED.map(pillId)}
          />
        </Scrim>
      ) : (
        <button type="button" className={styles['scene__reopen']} onClick={() => setOpen(true)}>
          Create channel
        </button>
      )}
    </div>
  );
}
