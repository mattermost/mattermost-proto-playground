import { useState, type ReactNode } from 'react';
import AtIcon from '@mattermost/compass-icons/components/at';
import BellOutlineIcon from '@mattermost/compass-icons/components/bell-outline';
import FilterVariantIcon from '@mattermost/compass-icons/components/filter-variant';
import ForumOutlineIcon from '@mattermost/compass-icons/components/forum-outline';
import MessageTextOutlineIcon from '@mattermost/compass-icons/components/message-text-outline';
import PlaylistCheckIcon from '@mattermost/compass-icons/components/playlist-check';
import SendOutlineIcon from '@mattermost/compass-icons/components/send-outline';
import {
  FeedRow,
  OxideAlertDialog,
  OxideEmptyState,
  OxideFilterChips,
  OxideIconButton,
  OxideScreen,
  OxideTopBar,
  mentionText,
} from '@mattermost/compass-proto';
import {
  matchesFilter,
  type ActivityFilter,
  type ActivityItem,
} from './activityItems';

const EMPTY: Record<
  ActivityFilter,
  { glyph: ReactNode; title: string; subtitle: string }
> = {
  all: {
    glyph: <BellOutlineIcon />,
    title: 'No activity yet',
    subtitle:
      'Mentions, replies, direct messages and what you send show up here.',
  },
  mentions: {
    glyph: <AtIcon />,
    title: 'No mentions yet',
    subtitle: "When someone @mentions you, it'll show up here.",
  },
  threads: {
    glyph: <ForumOutlineIcon />,
    title: 'No thread activity',
    subtitle: 'Replies in threads you follow show up here.',
  },
  dms: {
    glyph: <MessageTextOutlineIcon />,
    title: 'No direct messages',
    subtitle: 'Your direct and group messages show up here.',
  },
  sent: {
    glyph: <SendOutlineIcon />,
    title: 'Nothing sent yet',
    subtitle: 'Messages you send show up here, with where you sent them.',
  },
};

type ActivityTabProps = {
  items: ActivityItem[];
  filter: ActivityFilter;
  onFilterChange: (filter: ActivityFilter) => void;
  onMarkAllRead: () => void;
  onOpen: (item: ActivityItem) => void;
  onConnectionClick: () => void;
};

/** Activity tab (ActivityScreen): filter chips over one mixed feed. */
export default function ActivityTab({
  items,
  filter,
  onFilterChange,
  onMarkAllRead,
  onOpen,
  onConnectionClick,
}: ActivityTabProps) {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const unreadOf = (f: ActivityFilter) =>
    items.filter((i) => i.unread && matchesFilter(i, f)).length;
  const shown = items.filter(
    (i) => matchesFilter(i, filter) && (!unreadOnly || i.unread),
  );
  const empty = unreadOnly
    ? {
        glyph: <BellOutlineIcon />,
        title: "You're all caught up",
        subtitle:
          'Nothing unread here. Turn off the unread filter to see everything.',
      }
    : EMPTY[filter];

  return (
    <OxideScreen
      surface="feed"
      header={
        <OxideTopBar
          title="Activity"
          onConnectionClick={onConnectionClick}
          actions={
            <>
              <OxideIconButton
                glyph={<PlaylistCheckIcon />}
                label="Mark all activity as read"
                tone="header"
                onClick={() => setConfirmOpen(true)}
              />
              <OxideIconButton
                glyph={<FilterVariantIcon />}
                label={
                  unreadOnly ? 'Show all activity' : 'Show unread activity only'
                }
                tone="header"
                pressed={unreadOnly}
                onClick={() => setUnreadOnly((v) => !v)}
              />
            </>
          }
        />
      }
      subheader={
        <OxideFilterChips
          label="Filter activity"
          value={filter}
          onChange={onFilterChange}
          options={[
            { id: 'all', label: 'All' },
            { id: 'mentions', label: 'Mentions', count: unreadOf('mentions') },
            { id: 'threads', label: 'Threads', count: unreadOf('threads') },
            { id: 'dms', label: 'DMs', count: unreadOf('dms') },
            { id: 'sent', label: 'Sent' },
          ]}
        />
      }
    >
      {shown.length ? (
        shown.map((item) => (
          <FeedRow
            key={item.id}
            kind={item.kind}
            name={item.name}
            avatarSrc={item.avatar}
            time={item.post.time}
            context={item.context}
            body={mentionText(item.post.body)}
            unread={item.unread}
            failedSend={item.post.delivery === 'failed'}
            onClick={() => onOpen(item)}
          />
        ))
      ) : (
        <OxideEmptyState
          glyph={empty.glyph}
          title={empty.title}
          subtitle={empty.subtitle}
        />
      )}
      <OxideAlertDialog
        open={confirmOpen}
        title="Mark all activity as read?"
        confirmLabel="Mark read"
        onConfirm={() => {
          onMarkAllRead();
          setConfirmOpen(false);
        }}
        onCancel={() => setConfirmOpen(false)}
      >
        This clears the unread status of every mention, thread and conversation
        here.
      </OxideAlertDialog>
    </OxideScreen>
  );
}
