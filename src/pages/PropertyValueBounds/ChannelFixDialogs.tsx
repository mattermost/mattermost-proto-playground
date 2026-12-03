import Modal from '@/components/ui/Modal/Modal';
import Button from '@/components/ui/Button/Button';
import ClassificationPill from '@/pages/attribute-system/ClassificationPill';
import { pillId, plural, type Level } from './valueBoundsModel';
import styles from './ChannelFixDialogs.module.scss';

export interface LowerChannelDialogProps {
  channelName: string;
  to: Level;
  /** Posts that sit above `to`. */
  posts: { count: number; highest: Level };
  onClose: () => void;
  /** Offered where archiving is a real way forward (a channel's own Info). */
  onArchive?: () => void;
}

/**
 * Shown when lowering a channel would leave posts above it. The server refuses
 * it (tech spec §4.2, #39856): the posts have to be changed first. Lowering a
 * channel and its posts in one step is refused too.
 */
export function LowerChannelDialog({
  channelName,
  to,
  posts,
  onClose,
  onArchive,
}: LowerChannelDialogProps) {
  return (
    <Modal
      size="Small"
      headerDivider={false}
      footerDivider={false}
      title={`Can't lower ${channelName} to ${to}`}
      onClose={onClose}
      footer={
        <>
          <Button emphasis={onArchive ? 'Tertiary' : 'Primary'} onClick={onClose}>
            Close
          </Button>
          {onArchive && (
            <Button emphasis="Secondary" onClick={onArchive}>
              Archive channel
            </Button>
          )}
        </>
      }
    >
      <div className={styles['fix']}>
        <p className={styles['fix__text']}>
          {plural(posts.count, 'post')} in this channel {posts.count === 1 ? 'is' : 'are'} marked
          up to {posts.highest}. A channel can&apos;t be lower than its posts, so{' '}
          {posts.count === 1 ? 'that post has' : 'those posts have'} to be changed to {to} or
          below first.
        </p>
        {onArchive && (
          <p className={styles['fix__text']}>
            Or archive this channel and continue in one at {to} or below.
          </p>
        )}
      </div>
    </Modal>
  );
}

export interface RaiseChannelDialogProps {
  channelName: string;
  from: Level;
  to: Level;
  onConfirm: () => void;
  onCancel: () => void;
}

/** "Can only be raised" is one-way, so raising asks first. */
export function RaiseChannelDialog({
  channelName,
  from,
  to,
  onConfirm,
  onCancel,
}: RaiseChannelDialogProps) {
  return (
    <Modal
      size="Small"
      headerDivider={false}
      footerDivider={false}
      title={`Raise ${channelName} to ${to}?`}
      onClose={onCancel}
      footer={
        <>
          <Button emphasis="Tertiary" onClick={onCancel}>
            Cancel
          </Button>
          <Button emphasis="Primary" onClick={onConfirm}>
            Raise
          </Button>
        </>
      }
    >
      <div className={styles['fix']}>
        <div className={styles['fix__change']}>
          <ClassificationPill valueId={pillId(from)} label={from} />
          <span aria-hidden>→</span>
          <ClassificationPill valueId={pillId(to)} label={to} />
        </div>
        <p className={styles['fix__text']}>It can&apos;t be lowered again after this.</p>
      </div>
    </Modal>
  );
}

export interface ArchiveChannelDialogProps {
  channelName: string;
  limitLevel: Level;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ArchiveChannelDialog({
  channelName,
  limitLevel,
  onConfirm,
  onCancel,
}: ArchiveChannelDialogProps) {
  return (
    <Modal
      size="Small"
      headerDivider={false}
      footerDivider={false}
      title={`Archive ${channelName}?`}
      onClose={onCancel}
      footer={
        <>
          <Button emphasis="Tertiary" onClick={onCancel}>
            Cancel
          </Button>
          <Button emphasis="Primary" destructive onClick={onConfirm}>
            Archive channel
          </Button>
        </>
      }
    >
      <div className={styles['fix']}>
        <p className={styles['fix__text']}>
          Members can still read and search it, but nobody can post. It can be unarchived
          later.
        </p>
        <p className={styles['fix__text']}>
          Continue the work in a channel at {limitLevel} or below.
        </p>
      </div>
    </Modal>
  );
}
