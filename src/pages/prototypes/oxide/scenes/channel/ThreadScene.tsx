import { useState } from 'react';
import { MessageSeparator } from '@mattermost/compass-ui/components/message-separator';
import {
  ComposeBar,
  ConnectionBanner,
  ConversationHeader,
  OxideScreen,
  PostList,
  ThreadFollowChip,
  oxideChannel,
  threadReplies,
  type OxideOutbox,
  type OxidePost,
} from '@mattermost/compass-proto';
import { FailedSendSheet, PostActionsSheet } from './PostSheets';
import styles from './ThreadScene.module.scss';

type ThreadSceneProps = {
  rootId: string;
  outbox: OxideOutbox;
  onBack: () => void;
  /** Saves or unsaves a post (Save tile in the actions sheet). */
  onToggleSave: (postId: string) => void;
  following: boolean;
  onToggleFollow: () => void;
  onOpenChannel: (channelId: string) => void;
};

/** Thread screen (ThreadScreen): root post, replies divider, replies. */
export default function ThreadScene({
  rootId,
  outbox,
  onBack,
  onToggleSave,
  following,
  onToggleFollow,
  onOpenChannel,
}: ThreadSceneProps) {
  const root = outbox.posts.find((p) => p.id === rootId);
  const replies = threadReplies(outbox.posts, rootId);
  const channel = oxideChannel(root?.channelId ?? '');
  const [actionsFor, setActionsFor] = useState<OxidePost | null>(null);
  const [failedFor, setFailedFor] = useState<OxidePost | null>(null);

  return (
    <>
      <OxideScreen
        header={
          <ConversationHeader
            title="Thread"
            subtitle={`in ${channel.name}`}
            onBack={onBack}
            onTitleClick={() => onOpenChannel(channel.id)}
            actions={
              <ThreadFollowChip
                following={following}
                onToggle={onToggleFollow}
              />
            }
          />
        }
        subheader={<ConnectionBanner queued={outbox.pending} />}
        footer={
          <ComposeBar
            placeholder="Reply…"
            onSend={(text) => outbox.send(channel.id, text, rootId)}
          />
        }
      >
        {root ? (
          <div className={styles['thread-scene']}>
            <PostList
              posts={[{ ...root, day: undefined }]}
              onLongPress={setActionsFor}
              onReact={outbox.react}
            />
            <MessageSeparator
              className={styles['thread-scene__divider']}
              type="reply-count"
              label={`${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}`}
            />
            <PostList
              posts={replies}
              onLongPress={setActionsFor}
              onFailedClick={setFailedFor}
              onReact={outbox.react}
            />
          </div>
        ) : null}
      </OxideScreen>
      <PostActionsSheet
        post={actionsFor}
        onClose={() => setActionsFor(null)}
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
    </>
  );
}
