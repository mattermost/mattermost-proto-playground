import BookmarkOutlineIcon from '@mattermost/compass-icons/components/bookmark-outline';
import {
  FeedRow,
  OxideEmptyState,
  OxideScreen,
  OxideTopBar,
  mentionText,
  oxideChannel,
  oxideUser,
  type OxidePost,
} from '@mattermost/compass-proto';

type SavedTabProps = {
  posts: OxidePost[];
  onOpen: (post: OxidePost) => void;
  onConnectionClick: () => void;
};

/** Saved tab (SavedScreen): saved posts, newest first. */
const DAY_RANK: Record<string, number> = { Today: 0, Yesterday: 1 };

/** Minutes since midnight for "7:20 AM"; 0 for a day label ("Mon"). */
function minutesOf(time: string) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(time);
  if (!match) return 0;
  const hours =
    (Number(match[1]) % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  return hours * 60 + Number(match[2]);
}

/**
 * Saved posts, newest first across channels. Posts carry a display time and,
 * on the first post of a day, its label; a post belongs to the last day label
 * above it in its channel.
 */
function savedNewestFirst(posts: OxidePost[]) {
  const dayOf = new Map<string, number>();
  const current: Record<string, number> = {};
  for (const post of posts) {
    if (post.day) current[post.channelId] = DAY_RANK[post.day] ?? 2;
    dayOf.set(post.id, current[post.channelId] ?? 0);
  }
  return posts
    .map((post, index) => ({ post, index }))
    .filter(({ post }) => post.saved)
    .sort(
      (a, b) =>
        (dayOf.get(a.post.id) ?? 0) - (dayOf.get(b.post.id) ?? 0) ||
        minutesOf(b.post.time) - minutesOf(a.post.time) ||
        b.index - a.index,
    )
    .map(({ post }) => post);
}

export default function SavedTab({
  posts,
  onOpen,
  onConnectionClick,
}: SavedTabProps) {
  const saved = savedNewestFirst(posts);
  return (
    <OxideScreen
      surface="page"
      header={
        <OxideTopBar title="Saved" onConnectionClick={onConnectionClick} />
      }
    >
      {saved.length ? (
        saved.map((post) => {
          const author = oxideUser(post.userId);
          return (
            <FeedRow
              key={post.id}
              list="saved"
              name={author.name}
              avatarSrc={author.avatar}
              time={post.time}
              context={`in ${oxideChannel(post.channelId).name}`}
              body={mentionText(post.body)}
              onClick={() => onOpen(post)}
            />
          );
        })
      ) : (
        <OxideEmptyState
          glyph={<BookmarkOutlineIcon />}
          title="No saved messages"
          subtitle="Save messages to find them quickly later."
        />
      )}
    </OxideScreen>
  );
}
