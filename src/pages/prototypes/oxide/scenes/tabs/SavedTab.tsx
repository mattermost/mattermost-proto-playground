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
export default function SavedTab({
  posts,
  onOpen,
  onConnectionClick,
}: SavedTabProps) {
  const saved = posts.filter((p) => p.saved).reverse();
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
