import { Message, MessageInput } from '@mattermost/compass-proto';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { PEOPLE, SPACE } from '../spacesData';
import styles from './SpaceChannel.module.scss';

const POSTS = [
  {
    by: 'jthomas',
    at: '9:02 AM',
    text: 'Morning. Finance spray is contained, sessions revoked. Mary is writing it up.',
  },
  {
    by: 'playbooks',
    at: '9:15 AM',
    text: 'INC-1294 joined Operation: Credential Spray Campaign. Its alert matched the campaign IOC set.',
  },
  {
    by: 'kchegg',
    at: '10:41 AM',
    text: 'Two new SentryMBA hosting ranges. Added to IOC set v3 in the Space library.',
  },
  {
    by: 'agent',
    at: '11:30 AM',
    text: 'Sitrep for week 3 is saved as a page in the Space. Short version: no new successes since Oct 14, hardening at 3 of 5, one unit blocked on an exception.',
  },
];

export interface SpaceChannelProps {
  name?: string;
  /** The open channel, for the composer placeholder. */
  channel?: string;
  posts?: { by: string; at: string; text: string }[];
}

/**
 * A Space channel's feed and composer. Which Space it belongs to is shown in
 * the channel header's description.
 */
export function SpaceChannel({ name, channel, posts }: SpaceChannelProps) {
  const feed = posts ?? POSTS;

  return (
    <>
      <Scrollbar className={styles['space-channel__scroll']}>
        <div className={styles['space-channel__posts']}>
          {feed.map((p) => {
            const person = PEOPLE[p.by]!;
            return (
              <Message
                key={p.at}
                avatarSrc={person.avatar}
                avatarAlt={person.name}
                username={person.name}
                timestamp={p.at}
                isBot={person.isBot}
              >
                {p.text}
              </Message>
            );
          })}
        </div>
      </Scrollbar>
      <div className={styles['space-channel__composer']}>
        <MessageInput
          placeholder={`Write to ${channel ?? name ?? SPACE.shortName}`}
        />
      </div>
    </>
  );
}
