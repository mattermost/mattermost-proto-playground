import { useState } from 'react';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import MagnifyIcon from '@mattermost/compass-icons/components/magnify';
import PhoneIcon from '@mattermost/compass-icons/components/phone';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import PhoneInTalkIcon from '@mattermost/compass-icons/components/phone-in-talk';
import {
  ComposeBar,
  ConnectionBanner,
  ConversationHeader,
  CurrentCallBar,
  JoinCallBanner,
  OxideIconButton,
  OxideOverflowMenu,
  OxideScreen,
  PostList,
  channelPosts,
  oxideChannel,
  type OxideCalls,
  type OxideOutbox,
  type OxidePost,
} from '@mattermost/compass-proto';
import { AttachSheet, FailedSendSheet, PostActionsSheet } from './PostSheets';

type ChannelSceneProps = {
  channelId: string;
  outbox: OxideOutbox;
  onBack: () => void;
  /** Saves or unsaves a post (Save tile in the actions sheet). */
  onToggleSave: (postId: string) => void;
  followedThreadIds: string[];
  onToggleFollow: (rootId: string) => void;
  onOpenThread: (rootId: string) => void;
  onSearchChannel: (channelName: string) => void;
  /** Shared call state (`useOxideCall`). */
  calls: OxideCalls;
  /** Start this channel's call, or join the one running here. */
  onJoinCall: () => void;
  /** Bring up the call screen for the call I am in. */
  onOpenCall: () => void;
};

const KIND_LABEL = {
  public: 'Public',
  private: 'Private',
  direct: 'Direct',
  group: 'Group',
  archived: 'Archived',
};

/** Channel screen (ChannelScreen): header, banner, timeline, compose. */
export default function ChannelScene({
  channelId,
  outbox,
  onBack,
  onToggleSave,
  followedThreadIds,
  onToggleFollow,
  onOpenThread,
  onSearchChannel,
  calls,
  onJoinCall,
  onOpenCall,
}: ChannelSceneProps) {
  const channel = oxideChannel(channelId);
  const posts = channelPosts(outbox.posts, channelId);
  const [actionsFor, setActionsFor] = useState<OxidePost | null>(null);
  const [failedFor, setFailedFor] = useState<OxidePost | null>(null);
  const [attachOpen, setAttachOpen] = useState(false);

  const isDm = channel.kind === 'direct' || channel.kind === 'group';

  // Header call entry (CallEntry.kt): in this call a DM returns to the
  // screen and other channels offer Leave; else Join a running call or Start.
  const running = calls.runningIn(channelId);
  const inThisCall = calls.current?.channelId === channelId;
  const callEntry = inThisCall
    ? channel.kind === 'direct'
      ? { label: 'Return to call', glyph: <PhoneInTalkIcon />, run: onOpenCall }
      : { label: 'Leave call', glyph: <PhoneHangupIcon />, run: calls.leave }
    : running
      ? { label: 'Join call', glyph: <PhoneInTalkIcon />, run: onJoinCall }
      : { label: 'Start call', glyph: <PhoneIcon />, run: onJoinCall };
  const firstUnread = channel.unread
    ? posts.find((p) => p.userId !== 'me' && !p.day)?.id
    : undefined;

  return (
    <>
      <OxideScreen
        header={
          <ConversationHeader
            title={channel.name}
            subtitle={
              isDm
                ? KIND_LABEL[channel.kind]
                : `${channel.memberCount ?? 1} members · ${KIND_LABEL[channel.kind]}`
            }
            onBack={onBack}
            backUnread
            onTitleClick={() => undefined}
            actions={
              <>
                <OxideIconButton
                  glyph={callEntry.glyph}
                  label={callEntry.label}
                  onClick={callEntry.run}
                />
                <OxideOverflowMenu
                  label="More channel actions"
                  items={[
                    {
                      label: 'Search this channel',
                      glyph: <MagnifyIcon />,
                      onClick: () => onSearchChannel(channel.name),
                    },
                    {
                      label: 'Summarize',
                      glyph: <CreationOutlineIcon />,
                      onClick: () => undefined,
                    },
                  ]}
                />
              </>
            }
          />
        }
        subheader={
          <>
            <ConnectionBanner queued={outbox.pending} />
            {running && !inThisCall ? (
              <JoinCallBanner
                participantIds={running.participants.map((p) => p.userId)}
                startedAt={running.startedAt}
                now={calls.now}
                onJoin={onJoinCall}
              />
            ) : null}
            {calls.current ? (
              <CurrentCallBar
                call={calls.current}
                now={calls.now}
                onOpen={onOpenCall}
                onToggleMute={calls.toggleMute}
                onLeave={calls.leave}
              />
            ) : null}
          </>
        }
        footer={
          <ComposeBar
            placeholder={`Write to ${channel.name}`}
            typing={
              channelId === 'incident-response'
                ? 'Aiko Tan is typing…'
                : undefined
            }
            onSend={(text) => outbox.send(channelId, text)}
            onAttach={() => setAttachOpen(true)}
          />
        }
      >
        <PostList
          posts={posts}
          allPosts={outbox.posts}
          newMessagesBeforeId={firstUnread}
          followedThreadIds={followedThreadIds}
          onToggleFollow={onToggleFollow}
          onOpenThread={onOpenThread}
          onLongPress={setActionsFor}
          onFailedClick={setFailedFor}
          onReact={outbox.react}
          onAddReaction={setActionsFor}
        />
      </OxideScreen>

      <PostActionsSheet
        post={actionsFor}
        onClose={() => setActionsFor(null)}
        onReply={() => {
          if (actionsFor) onOpenThread(actionsFor.rootId ?? actionsFor.id);
          setActionsFor(null);
        }}
        onReact={(emoji) => {
          if (actionsFor) outbox.react(actionsFor.id, emoji);
          setActionsFor(null);
        }}
        onSave={() => {
          if (actionsFor) onToggleSave(actionsFor.id);
          setActionsFor(null);
        }}
        onDelete={() => {
          if (actionsFor) outbox.remove(actionsFor.id);
          setActionsFor(null);
        }}
      />
      <FailedSendSheet
        post={failedFor}
        onClose={() => setFailedFor(null)}
        onRetry={() => {
          if (failedFor) outbox.retry(failedFor.id);
          setFailedFor(null);
        }}
        onDelete={() => {
          if (failedFor) outbox.remove(failedFor.id);
          setFailedFor(null);
        }}
      />
      <AttachSheet open={attachOpen} onClose={() => setAttachOpen(false)} />
    </>
  );
}
