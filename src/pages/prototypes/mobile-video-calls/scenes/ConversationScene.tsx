import { useState } from 'react';
import {
  MobileNavigationBar,
  MobileMessageInput,
  MobileMessage,
  CallCard,
  mobileMessageStyles,
  type CallCardProps,
} from '@mattermost/compass-proto';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import PhoneIcon from '@mattermost/compass-icons/components/phone';
import { MessageSeparator } from '@mattermost/compass-ui/components/message-separator';
import { avatars } from '@/fixtures/avatarRegistry';
import { useCallTimer } from '../../video-calls/hooks/useCallTimer';

/** Format duration as "X minutes" (Figma style) or "< 1 minute" for very short calls. */
function fmtDuration(totalSeconds: number): string {
  const mins = Math.floor(Math.max(0, totalSeconds) / 60);
  if (mins < 1) return '< 1 minute';
  return `${mins} ${mins === 1 ? 'minute' : 'minutes'}`;
}
import { useMobileVideoCall } from '../mobileVideoCallContext';
import {
  CHANNEL_NAME,
  DM_PEER_ID,
  ROSTER,
  SELF_ID,
} from '../mobileVideoCallsData';
import MobileChannelCallBanner from '../components/MobileChannelCallBanner';
import StartCallSheet from '../components/sheets/StartCallSheet';
import styles from './ConversationScene.module.scss';

const bodyText = mobileMessageStyles['mobile-message__body-text'];
const byId = (id: string) => ROSTER.find((p) => p.id === id) ?? ROSTER[0];
const clock = (ms: number) =>
  new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

interface CallPostModel {
  authorId: string;
  timestamp: string;
  card: CallCardProps;
}

function useCallPost(): CallPostModel | null {
  const { state, actions, participants } = useMobileVideoCall();
  const { callContext, phase } = state;
  const inCall = phase === 'calling' || phase === 'active';

  const { seconds: ongoingSeconds } = useCallTimer(
    callContext !== 'dm' ? state.ongoingStartedAt : null,
  );

  const people = (joined: boolean) =>
    participants
      .filter((p) => joined || p.id !== SELF_ID)
      .map((p) => ({ key: p.id, name: p.name, src: p.avatarSrc }));

  if (callContext !== 'dm') {
    const mine = state.callerId === SELF_ID;
    const starter = byId(state.callerId);
    const minutes = Math.floor(ongoingSeconds / 60);
    const when =
      mine && phase !== 'ongoing'
        ? 'just now'
        : `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
    const timestamp = mine
      ? clock(state.callStartedAt ?? state.ongoingStartedAt)
      : '10:03 AM';

    if (
      phase === 'ongoing' ||
      (phase === 'pre-join' && state.joinMode === 'join-group')
    ) {
      return {
        authorId: starter.id,
        timestamp,
        card: {
          state: 'active',
          title: 'Call started',
          meta: `${when} by ${starter.name}`,
          participants: people(false),
          onJoin: phase === 'ongoing' ? () => actions.startCall() : undefined,
        },
      };
    }

    if (phase === 'active') {
      return {
        authorId: starter.id,
        timestamp,
        card: {
          state: 'joined',
          title: 'Call started',
          meta: `${when} by ${starter.name}`,
          participants: people(true),
          onLeave: actions.leave,
        },
      };
    }

    if (phase === 'idle' && state.endedDurationSec > 0 && state.endedAt) {
      return {
        authorId: SELF_ID,
        timestamp: clock(state.endedAt),
        card: {
          state: 'ended',
          title: 'Call ended',
          meta: `Ended at ${clock(state.endedAt)} • ${fmtDuration(state.endedDurationSec)}`,
          recordingLabel:
            state.recordingsMade > 0
              ? `${state.recordingsMade} ${state.recordingsMade === 1 ? 'recording' : 'recordings'}`
              : undefined,
        },
      };
    }

    return null;
  }

  // DM
  const caller = byId(state.callerId);
  const now = clock(Date.now());

  if (phase === 'calling') {
    return {
      authorId: caller.id,
      timestamp: now,
      card: {
        state: 'calling',
        title: 'Calling\u2026',
        onCancel: actions.cancelCall,
      },
    };
  }

  if (inCall) {
    return {
      authorId: caller.id,
      timestamp: now,
      card: {
        state: 'joined',
        title: 'Call started',
        meta: `just now by ${caller.name}`,
        participants: people(true),
        onLeave: actions.leave,
      },
    };
  }

  if (phase === 'incoming' || phase === 'joining') {
    return {
      authorId: caller.id,
      timestamp: now,
      card: {
        state: 'active',
        title:
          phase === 'incoming' ? 'Incoming call\u2026' : 'Joining call\u2026',
        meta: phase === 'joining' ? 'Connecting\u2026' : undefined,
        participants: people(false),
        onJoin: phase === 'incoming' ? () => actions.accept() : undefined,
      },
    };
  }

  if (phase === 'idle' && state.declinedCall) {
    return {
      authorId: DM_PEER_ID,
      timestamp: now,
      card: {
        state: 'ended',
        title: 'Call ended',
        meta: 'Call declined',
        trailing: (
          <Button
            emphasis="tertiary"
            size="small"
            leadingIcon={<Icon glyph={<PhoneIcon />} />}
            onClick={() => actions.startCall()}
          >
            Call back
          </Button>
        ),
      },
    };
  }

  if (phase === 'idle' && state.canceledCall) {
    return {
      authorId: SELF_ID,
      timestamp: now,
      card: {
        state: 'ended',
        title: 'Call ended',
        meta: 'You canceled the call',
      },
    };
  }

  if (phase === 'idle' && state.missedCall) {
    return {
      authorId: DM_PEER_ID,
      timestamp: now,
      card: {
        state: 'ended',
        title: 'Call ended',
        meta: 'Missed call',
        trailing: (
          <Button
            emphasis="tertiary"
            size="small"
            leadingIcon={<Icon glyph={<PhoneIcon />} />}
            onClick={() => actions.startCall()}
          >
            Call back
          </Button>
        ),
      },
    };
  }

  if (phase === 'idle' && state.endedDurationSec > 0 && state.endedAt) {
    return {
      authorId: caller.id,
      timestamp: clock(state.endedAt),
      card: {
        state: 'ended',
        title: 'Call ended',
        meta: `Ended at ${clock(state.endedAt)} • ${fmtDuration(state.endedDurationSec)}`,
        recordingLabel:
          state.recordingsMade > 0
            ? `${state.recordingsMade} ${state.recordingsMade === 1 ? 'recording' : 'recordings'}`
            : undefined,
      },
    };
  }

  return null;
}

export default function ConversationScene() {
  const { state, actions } = useMobileVideoCall();
  const { callContext, phase } = state;
  const [startCallOpen, setStartCallOpen] = useState(false);
  const callPost = useCallPost();

  const { seconds: ongoingSeconds } = useCallTimer(
    phase === 'ongoing' ? state.ongoingStartedAt : null,
  );

  const peerName =
    callContext === 'dm'
      ? (ROSTER.find((p) => p.id === DM_PEER_ID)?.name ?? 'DM')
      : callContext === 'gm'
        ? ROSTER.slice(1, 4)
            .map((p) => p.name.split(' ')[0])
            .join(', ')
        : CHANNEL_NAME;

  const variant =
    callContext === 'dm' ? 'dm' : callContext === 'gm' ? 'gm' : 'channel';

  const memberCount =
    callContext === 'gm' ? 4 : callContext === 'channel' ? 12 : undefined;

  const showBanner = phase === 'ongoing' && callContext !== 'dm';
  const bannerCount = state.groupCount;

  const peer = byId(DM_PEER_ID);
  const sofia = byId('sofia-bauer');

  return (
    <div className={styles['conversation-scene']}>
      <MobileNavigationBar
        variant={variant}
        name={peerName}
        memberCount={memberCount}
        onBackClick={() => actions.setNavScreen('home')}
        trailingActions={
          <>
            <IconButton
              icon={<Icon glyph={<PhoneIcon />} />}
              style="inverted"
              size="medium"
              aria-label="Start a call"
              onClick={() => setStartCallOpen(true)}
            />
            <IconButton
              icon={<Icon glyph={<DotsHorizontalIcon />} />}
              style="inverted"
              size="medium"
              aria-label="More options"
              onClick={() => setStartCallOpen(true)}
            />
          </>
        }
      />

      {/* Ongoing call banner */}
      {showBanner && (
        <MobileChannelCallBanner
          participantCount={bannerCount}
          elapsedSeconds={ongoingSeconds}
          onJoin={() => actions.startCall()}
        />
      )}

      {/* Message list */}
      <Scrollbar className={styles['message-list']}>
        <div className={styles['message-list__inner']}>
          <MessageSeparator type="date" label="Today" />

          {callContext === 'dm' ? (
            <>
              <MobileMessage
                avatarSrc={peer.avatarSrc}
                avatarAlt={peer.name}
                username={peer.name}
                timestamp="9:14 AM"
              >
                <p className={bodyText}>
                  Hey, are you free for a quick call later?
                </p>
              </MobileMessage>
              <MobileMessage
                avatarSrc={avatars['leonard-riley']}
                avatarAlt="Leonard Riley"
                username="Leonard Riley"
                timestamp="9:16 AM"
              >
                <p className={bodyText}>Sure, give me 10 minutes!</p>
              </MobileMessage>
            </>
          ) : callContext === 'gm' ? (
            <>
              <MobileMessage
                avatarSrc={sofia.avatarSrc}
                avatarAlt={sofia.name}
                username={sofia.name}
                timestamp="10:00 AM"
              >
                <p className={bodyText}>
                  Can we jump on a quick call to sync on the design review?
                </p>
              </MobileMessage>
              <MobileMessage
                avatarSrc={avatars['leonard-riley']}
                avatarAlt="Leonard Riley"
                username="Leonard Riley"
                timestamp="10:02 AM"
              >
                <p className={bodyText}>Works for me. Starting now?</p>
              </MobileMessage>
            </>
          ) : (
            <>
              <MobileMessage
                avatarSrc={sofia.avatarSrc}
                avatarAlt={sofia.name}
                username={sofia.name}
                timestamp="10:00 AM"
              >
                <p className={bodyText}>
                  Team, quick design review call in 5 — join when you're ready!
                </p>
              </MobileMessage>
              <MobileMessage
                avatarSrc={peer.avatarSrc}
                avatarAlt={peer.name}
                username={peer.name}
                timestamp="10:03 AM"
              >
                <p className={bodyText}>On it, jumping in now.</p>
              </MobileMessage>
            </>
          )}

          {/* CallCard post */}
          {callPost && (
            <div className={styles['call-card-wrap']}>
              <MobileMessage
                avatarSrc={byId(callPost.authorId).avatarSrc}
                avatarAlt={byId(callPost.authorId).name}
                username={byId(callPost.authorId).name}
                timestamp={callPost.timestamp}
              >
                <CallCard {...callPost.card} />
              </MobileMessage>
            </div>
          )}
        </div>
      </Scrollbar>

      <div className={styles['composer']}>
        <div className={styles['composer-spacer']} />
        <div className={styles['composer-sheet']}>
          <MobileMessageInput />
        </div>
      </div>

      <StartCallSheet
        open={startCallOpen}
        onClose={() => setStartCallOpen(false)}
      />
    </div>
  );
}
