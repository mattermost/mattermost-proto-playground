import {
  OXIDE_ME,
  OXIDE_POSTS,
  oxideChannel,
  oxideUser,
  threadReplies,
  type FeedRowKind,
  type OxidePost,
} from '@mattermost/compass-proto';

export type ActivityFilter = 'all' | 'mentions' | 'threads' | 'dms' | 'sent';

export interface ActivityItem {
  id: string;
  kind: FeedRowKind;
  post: OxidePost;
  name: string;
  avatar?: string;
  context: string;
  unread: boolean;
  /** Open this thread instead of the channel. */
  threadId?: string;
}

/** Posts that start out unread in Activity. */
const INITIALLY_UNREAD = ['ir-4', 'dm-aiko-1', 'ir-1', 'gm-field-1'];

function channelLabel(channelId: string) {
  const channel = oxideChannel(channelId);
  return channel.name;
}

/** Sort key for fixture times ("7:05 AM", "Yesterday", "Mon"). */
function timeKey(time: string) {
  const match = /^(\d+):(\d+) (AM|PM)$/.exec(time);
  if (!match) return time === 'Yesterday' ? -1 : -2;
  const hours = (Number(match[1]) % 12) + (match[3] === 'PM' ? 12 : 0);
  return hours * 60 + Number(match[2]);
}

/**
 * Builds the Activity feed from the outbox posts: mentions of me, threads I
 * follow (latest reply), direct / group messages and what I sent.
 */
export function activityItems(
  posts: OxidePost[],
  readIds: string[],
  followedThreadIds: string[],
): ActivityItem[] {
  const mention = `@${OXIDE_ME.username}`;
  const items: ActivityItem[] = [];
  const isUnread = (id: string) =>
    INITIALLY_UNREAD.includes(id) && !readIds.includes(id);

  for (const post of posts) {
    const channel = oxideChannel(post.channelId);
    const isDm = channel.kind === 'direct' || channel.kind === 'group';
    const author = oxideUser(post.userId);

    if (post.userId === 'me') {
      if (post.system) continue;
      items.push({
        id: `sent-${post.id}`,
        kind: 'sent',
        post,
        name: 'You',
        avatar: OXIDE_ME.avatar,
        context: isDm
          ? `Sent to ${channel.name}`
          : `Sent in ${channelLabel(post.channelId)}`,
        unread: false,
      });
      continue;
    }
    if (isDm) {
      items.push({
        id: `dm-${post.id}`,
        kind: 'direct',
        post,
        name: author.name,
        avatar: author.avatar,
        context: channel.kind === 'group' ? 'Group message' : 'Direct message',
        unread: isUnread(post.id),
      });
      continue;
    }
    if (post.body.includes(mention)) {
      items.push({
        id: `mention-${post.id}`,
        kind: 'mention',
        post,
        name: author.name,
        avatar: author.avatar,
        context: `Mention in ${channelLabel(post.channelId)}`,
        unread: isUnread(post.id),
        threadId: post.rootId,
      });
    }
  }

  for (const rootId of followedThreadIds) {
    const replies = threadReplies(posts, rootId);
    const last = replies[replies.length - 1];
    if (!last) continue;
    const author = oxideUser(last.userId);
    items.push({
      id: `thread-${rootId}`,
      kind: 'thread',
      post: last,
      name: last.userId === 'me' ? 'You' : author.name,
      avatar: author.avatar,
      context: `Thread in ${channelLabel(last.channelId)}`,
      unread: isUnread(rootId),
      threadId: rootId,
    });
  }

  // Newest first. Posts sent in the prototype come after every fixture post.
  const key = new Map(
    posts.map((p, i) => [
      p.id,
      i >= OXIDE_POSTS.length ? 10_000 + i : timeKey(p.time),
    ]),
  );
  return items.sort(
    (a, b) => (key.get(b.post.id) ?? 0) - (key.get(a.post.id) ?? 0),
  );
}

export function matchesFilter(item: ActivityItem, filter: ActivityFilter) {
  if (filter === 'all') return true;
  if (filter === 'mentions') return item.kind === 'mention';
  if (filter === 'threads') return item.kind === 'thread';
  if (filter === 'dms') return item.kind === 'direct';
  return item.kind === 'sent';
}
