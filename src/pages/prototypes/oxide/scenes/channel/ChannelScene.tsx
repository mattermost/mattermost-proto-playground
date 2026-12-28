import { useState } from 'react';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import MagnifyIcon from '@mattermost/compass-icons/components/magnify';
import PhoneIcon from '@mattermost/compass-icons/components/phone';
import PhoneInTalkIcon from '@mattermost/compass-icons/components/phone-in-talk';
import {
  ComposeBar,
  ConnectionBanner,
  ConversationHeader,
  OxideIconButton,
  OxideOverflowMenu,
  OxideScreen,
  PostList,
  channelPosts,
  oxideChannel,
  type OxideOutbox,
  type OxidePost,
} from '@/oxide';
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
}: ChannelSceneProps) {
  const channel = oxideChannel(channelId);
  const posts = channelPosts(outbox.posts, channelId);
  const [actionsFor, setActionsFor] = useState<OxidePost | null>(null);
  const [failedFor, setFailedFor] = useState<OxidePost | null>(null);
  const [attachOpen, setAttachOpen] = useState(false);

  const isDm = channel.kind === 'direct' || channel.kind === 'group';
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
                  glyph={
                    channel.callActive ? <PhoneInTalkIcon /> : <PhoneIcon />
                  }
                  label={channel.callActive ? 'Join call' : 'Start call'}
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
        subheader={<ConnectionBanner queued={outbox.pending} />}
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
