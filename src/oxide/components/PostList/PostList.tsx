import { Fragment, useLayoutEffect, useRef } from 'react';
import { MessageSeparator } from '@mattermost/compass-ui/components/message-separator';
import {
  oxideUser,
  threadParticipants,
  threadReplies,
  type OxidePost,
} from '../../fixtures/oxideFixtures';
import { PostRow } from '../PostRow';
import styles from './PostList.module.scss';

export interface PostListProps {
  /** Posts to draw, oldest first (`channelPosts(...)` or a thread). */
  posts: OxidePost[];
  /** Every post, to count replies for thread footers. */
  allPosts?: OxidePost[];
  /** Draw "NEW MESSAGES" before this post. */
  newMessagesBeforeId?: string;
  /** Thread ids I follow (footer state). */
  followedThreadIds?: string[];
  onToggleFollow?: (rootId: string) => void;
  /** Tap a root post or its footer. Omit inside a thread. */
  onOpenThread?: (rootId: string) => void;
  onLongPress?: (post: OxidePost) => void;
  onFailedClick?: (post: OxidePost) => void;
  onReact?: (postId: string, emoji: string) => void;
  onAddReaction?: (post: OxidePost) => void;
}

/**
 * A timeline built from fixture posts: date separators, the NEW MESSAGES
 * line, consecutive-author grouping and thread footers, drawn with
 * `PostRow` and Compass `MessageSeparator`. Scrolls to the newest post when
 * one is added.
 */
export default function PostList({
  posts,
  allPosts = posts,
  newMessagesBeforeId,
  followedThreadIds = [],
  onToggleFollow,
  onOpenThread,
  onLongPress,
  onFailedClick,
  onReact,
  onAddReaction,
}: PostListProps) {
  const endRef = useRef<HTMLDivElement>(null);

  // Keep the newest post in view (the shells use a reversed list).
  useLayoutEffect(() => {
    const scroller = endRef.current?.closest('.simplebar-content-wrapper');
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }, [posts.length]);

  return (
    <div className={styles['post-list']}>
      {posts.map((post, i) => {
        const prev = posts[i - 1];
        const author = oxideUser(post.userId);
        const replies = threadReplies(allPosts, post.id);
        const newLine = post.id === newMessagesBeforeId;
        const grouped =
          !!prev &&
          !post.day &&
          !newLine &&
          !post.system &&
          !prev.system &&
          prev.userId === post.userId &&
          !post.priority &&
          threadReplies(allPosts, prev.id).length === 0;
        return (
          <Fragment key={post.id}>
            {post.day ? (
              <MessageSeparator
                className={styles['post-list__separator']}
                label={post.day}
              />
            ) : null}
            {newLine ? (
              <MessageSeparator
                className={styles['post-list__separator']}
                type="new-messages"
              />
            ) : null}
            <PostRow
              authorName={author.name}
              avatarSrc={author.avatar}
              time={post.time}
              body={post.body}
              grouped={grouped}
              delivery={post.delivery}
              priority={post.priority}
              edited={post.edited}
              pinned={post.pinned}
              saved={post.saved}
              system={post.system}
              image={post.image}
              reactions={post.reactions?.map((r) => ({
                emoji: r.emoji,
                count: r.count,
                byCurrentUser: r.byMe,
              }))}
              onReactionClick={
                onReact ? (emoji) => onReact(post.id, emoji) : undefined
              }
              onAddReaction={
                onAddReaction ? () => onAddReaction(post) : undefined
              }
              thread={
                onOpenThread && replies.length
                  ? {
                      replyCount: replies.length,
                      participants: threadParticipants(allPosts, post.id).map(
                        (u) => ({
                          name: u.name,
                          avatarSrc: u.avatar,
                        }),
                      ),
                      following: followedThreadIds.includes(post.id),
                      onFollowToggle: onToggleFollow
                        ? () => onToggleFollow(post.id)
                        : undefined,
                    }
                  : undefined
              }
              onOpenThread={
                onOpenThread ? () => onOpenThread(post.id) : undefined
              }
              onLongPress={onLongPress ? () => onLongPress(post) : undefined}
              onFailedClick={
                onFailedClick ? () => onFailedClick(post) : undefined
              }
            />
          </Fragment>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}
