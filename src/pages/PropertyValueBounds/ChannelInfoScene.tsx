import { useState } from 'react';
import Message from '@/components/ui/Message/Message';
import MessageSeparator from '@/components/ui/MessageSeparator/MessageSeparator';
import shellStyles from '@/components/ui/ChannelShell/ChannelShell.module.scss';
import ChannelInfoSidebar from '@/pages/AttributeHubTeamSettings/ChannelInfoSidebar';
import type { ChannelDemoState } from '@/pages/AttributeHubTeamSettings/channelViewData';
import ClassificationPill from '@/pages/attribute-system/ClassificationPill';
import avatarSofia from '@/assets/avatars/Sofia Bauer.png';
import avatarAiko from '@/assets/avatars/Aiko Tan.png';
import ChannelInfoFrame from './ChannelInfoFrame';
import ClassificationPicker from './ClassificationPicker';
import { ArchiveChannelDialog, LowerChannelDialog, RaiseChannelDialog } from './ChannelFixDialogs';
import Scrim from './Scrim';
import {
  levelsAtOrBelow,
  pillId,
  postsAbove,
  rankOf,
  type Level,
} from './valueBoundsModel';
import styles from './ChannelInfoScene.module.scss';

export type ChannelInfoMode = 'raise' | 'locked' | 'posts';

const SERVER_LEVEL: Level = 'SECRET';
const ALLOWED = levelsAtOrBelow(SERVER_LEVEL);
const CHANNEL = 'alpha-coordination';

const START: Record<ChannelInfoMode, Level> = {
  raise: 'CUI',
  locked: 'SECRET',
  posts: 'SECRET',
};

/**
 * Changing a channel's classification where it's actually done: the
 * Classification row in the channel's Info sidebar. Each pick applies right
 * away, so the rules show up as what the menu offers or a confirmation —
 * there's no Save step. The lock on a locked pill speaks for itself.
 */
export default function ChannelInfoScene({ mode }: { mode: ChannelInfoMode }) {
  const [rhsOpen, setRhsOpen] = useState(true);
  const [level, setLevel] = useState<Level>(START[mode]);
  // alpha-coordination already holds a few SECRET posts.
  const posts: Partial<Record<Level, number>> = { SECRET: 3 };
  const [raising, setRaising] = useState<Level | null>(null);
  const [lowering, setLowering] = useState<Level | null>(mode === 'posts' ? 'CUI' : null);
  const [archiving, setArchiving] = useState(false);
  const [archived, setArchived] = useState(false);

  const pick = (to: Level) => {
    if (to === level) return;
    if (mode === 'raise') {
      setRaising(to);
      return;
    }
    if (rankOf(to) < rankOf(level) && postsAbove(posts, to)) {
      setLowering(to);
      return;
    }
    setLevel(to);
  };

  const options = mode === 'raise' ? ALLOWED.filter((l) => rankOf(l) >= rankOf(level)) : ALLOWED;

  const valueSlot =
    mode === 'locked' ? (
      <span className={styles['info-scene__value']}>
        <ClassificationPill valueId={pillId(level)} label={level} locked />
      </span>
    ) : (
      <span className={styles['info-scene__value']}>
        <ClassificationPicker variant="pill" value={level} options={options} onChange={pick} />
      </span>
    );

  const channel: ChannelDemoState = {
    attributes: [
      { attributeId: 'classification', valueId: pillId(level) },
      { attributeId: 'program', valueId: 'pg-aurora' },
      { attributeId: 'caveat', valueId: 'cav-noforn' },
    ],
    customAttributes: [],
    bindingOverrides: {},
  };

  return (
    <ChannelInfoFrame
      channelName={CHANNEL}
      memberCount={28}
      pinnedCount={2}
      level={level}
      serverLevel={SERVER_LEVEL}
      rhsOpen={rhsOpen}
      onRhsOpenChange={setRhsOpen}
      archived={archived}
      sidebar={
        <ChannelInfoSidebar
          channel={channel}
          channelName={CHANNEL}
          valueSlots={{ classification: valueSlot }}
        />
      }
      messages={
        <>
          <MessageSeparator type="Date" label="Today" />
          <Message avatarSrc={avatarSofia} avatarAlt="Sofia Bauer" username="Sofia Bauer" timestamp="09:12">
            <p className={shellStyles['channel-shell__post-text']}>
              Tasking for the next cycle is posted. Collection plan review at 1400.
            </p>
          </Message>
          <Message avatarSrc={avatarAiko} avatarAlt="Aiko Tan" username="Aiko Tan" timestamp="09:18">
            <p className={shellStyles['channel-shell__post-text']}>
              I&apos;ll spin up a separate channel for the collection plan so the working files
              stay together.
            </p>
          </Message>
        </>
      }
      overlays={
        <>
          {raising && (
            <Scrim contained onDismiss={() => setRaising(null)}>
              <RaiseChannelDialog
                channelName={CHANNEL}
                from={level}
                to={raising}
                onCancel={() => setRaising(null)}
                onConfirm={() => {
                  setLevel(raising);
                  setRaising(null);
                }}
              />
            </Scrim>
          )}
          {lowering && postsAbove(posts, lowering) && (
            <Scrim contained onDismiss={() => setLowering(null)}>
              <LowerChannelDialog
                channelName={CHANNEL}
                to={lowering}
                posts={postsAbove(posts, lowering)!}
                onClose={() => setLowering(null)}
                onArchive={() => {
                  setLowering(null);
                  setArchiving(true);
                }}
              />
            </Scrim>
          )}
          {archiving && (
            <Scrim contained onDismiss={() => setArchiving(false)}>
              <ArchiveChannelDialog
                channelName={CHANNEL}
                limitLevel={SERVER_LEVEL}
                onCancel={() => setArchiving(false)}
                onConfirm={() => {
                  setArchived(true);
                  setArchiving(false);
                }}
              />
            </Scrim>
          )}
        </>
      }
    />
  );
}
