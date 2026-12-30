import { useState } from 'react';
import { MobileSearchField } from '@mattermost/compass-proto';
import {
  ChannelRow,
  OXIDE_CHANNELS,
  OxideSheet,
  oxideUser,
} from '@mattermost/compass-proto';
import styles from './FindChannelsSheet.module.scss';

type FindChannelsSheetProps = {
  open: boolean;
  onClose: () => void;
  onOpenChannel: (channelId: string) => void;
};

const RECENT = [
  'incident-response',
  'field-reports',
  'dm-aiko',
  'logistics',
  'town-square',
];

/** Find channels sheet (FindChannelsSheetContent.kt): 92% tall, sidebar colours. */
export default function FindChannelsSheet({
  open,
  onClose,
  onOpenChannel,
}: FindChannelsSheetProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const channels = q
    ? Object.values(OXIDE_CHANNELS).filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          // A DM also matches its partner's username.
          (c.userId !== undefined &&
            oxideUser(c.userId).username.toLowerCase().includes(q)),
      )
    : RECENT.map((id) => OXIDE_CHANNELS[id]);

  return (
    <OxideSheet
      open={open}
      onClose={onClose}
      label="Find channels"
      tone="sidebar"
      tall
    >
      <div className={styles['find-channels-sheet__field']}>
        <MobileSearchField
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search people or channels"
          aria-label="Search people or channels"
        />
      </div>
      <h3 className={styles['find-channels-sheet__label']}>
        {q ? 'Channels' : 'Recent'}
      </h3>
      {channels.length ? (
        channels.map((channel) => {
          const user = channel.userId ? oxideUser(channel.userId) : undefined;
          return (
            <ChannelRow
              key={channel.id}
              name={channel.name}
              kind={channel.kind}
              avatarSrc={user?.avatar}
              presence={user?.presence}
              unread={channel.unread}
              mentions={channel.mentions}
              onClick={() => onOpenChannel(channel.id)}
            />
          );
        })
      ) : (
        <p className={styles['find-channels-sheet__empty']}>
          No matches. Try a different name or username.
        </p>
      )}
    </OxideSheet>
  );
}
