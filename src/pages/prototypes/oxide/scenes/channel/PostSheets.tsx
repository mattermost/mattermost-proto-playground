import ArrowRightBoldOutlineIcon from '@mattermost/compass-icons/components/arrow-right-bold-outline';
import BookmarkIcon from '@mattermost/compass-icons/components/bookmark';
import BookmarkOutlineIcon from '@mattermost/compass-icons/components/bookmark-outline';
import CameraOutlineIcon from '@mattermost/compass-icons/components/camera-outline';
import ClockOutlineIcon from '@mattermost/compass-icons/components/clock-outline';
import ContentCopyIcon from '@mattermost/compass-icons/components/content-copy';
import FileGenericOutlineIcon from '@mattermost/compass-icons/components/file-generic-outline';
import ImageOutlineIcon from '@mattermost/compass-icons/components/image-outline';
import LinkVariantIcon from '@mattermost/compass-icons/components/link-variant';
import MarkAsUnreadIcon from '@mattermost/compass-icons/components/mark-as-unread';
import PinOutlineIcon from '@mattermost/compass-icons/components/pin-outline';
import RefreshIcon from '@mattermost/compass-icons/components/refresh';
import ReplyOutlineIcon from '@mattermost/compass-icons/components/reply-outline';
import TrashCanOutlineIcon from '@mattermost/compass-icons/components/trash-can-outline';
import { Icon } from '@mattermost/compass-ui/components/icon';
import {
  OxideSheet,
  OxideSheetAction,
  type OxidePost,
} from '@mattermost/compass-proto';
import styles from './PostSheets.module.scss';

const QUICK_REACTIONS = ['👍', '❤️', '😄', '🎉', '✅'];

type PostActionsSheetProps = {
  post: OxidePost | null;
  onClose: () => void;
  onReply?: () => void;
  onReact: (emoji: string) => void;
  onSave?: () => void;
  onDelete: () => void;
};

/** Long-press actions for a post (PostActionsMenu.kt). */
export function PostActionsSheet({
  post,
  onClose,
  onReply,
  onReact,
  onSave,
  onDelete,
}: PostActionsSheetProps) {
  const pending = post?.delivery && post.delivery !== 'sent';
  return (
    <OxideSheet open={!!post} onClose={onClose} label="Message actions">
      {pending ? (
        <>
          <OxideSheetAction
            glyph={<TrashCanOutlineIcon />}
            label="Cancel send"
            destructive
            onClick={onDelete}
          />
          <OxideSheetAction
            glyph={<ContentCopyIcon />}
            label="Copy text"
            onClick={onClose}
          />
        </>
      ) : (
        <>
          <div className={styles['post-sheets__reactions']}>
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className={styles['post-sheets__emoji']}
                aria-label={`React with ${emoji}`}
                onClick={() => onReact(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
          <div className={styles['post-sheets__tiles']}>
            {[
              {
                label: 'Reply',
                glyph: <ReplyOutlineIcon />,
                onClick: onReply ?? onClose,
              },
              {
                label: 'Forward',
                glyph: <ArrowRightBoldOutlineIcon />,
                onClick: onClose,
              },
              {
                label: post?.saved ? 'Saved' : 'Save',
                glyph: post?.saved ? <BookmarkIcon /> : <BookmarkOutlineIcon />,
                onClick: onSave ?? onClose,
              },
            ].map((tile) => (
              <button
                key={tile.label}
                type="button"
                className={styles['post-sheets__tile']}
                onClick={tile.onClick}
              >
                <Icon glyph={tile.glyph} size="24" />
                {tile.label}
              </button>
            ))}
          </div>
          <OxideSheetAction
            glyph={<MarkAsUnreadIcon />}
            label="Mark unread"
            onClick={onClose}
          />
          <OxideSheetAction
            glyph={<ClockOutlineIcon />}
            label="Remind me"
            onClick={onClose}
          />
          <OxideSheetAction
            glyph={<PinOutlineIcon />}
            label="Pin to channel"
            onClick={onClose}
          />
          <OxideSheetAction
            glyph={<LinkVariantIcon />}
            label="Copy link"
            onClick={onClose}
          />
          <OxideSheetAction
            glyph={<ContentCopyIcon />}
            label="Copy text"
            onClick={onClose}
          />
          {post?.userId === 'me' ? (
            <OxideSheetAction
              glyph={<TrashCanOutlineIcon />}
              label="Delete"
              destructive
              onClick={onDelete}
            />
          ) : null}
        </>
      )}
    </OxideSheet>
  );
}

type FailedSendSheetProps = {
  post: OxidePost | null;
  onClose: () => void;
  onRetry: () => void;
  onDelete: () => void;
};

/** Failed send (FailedSendSheet.kt): Try again or Delete, no title. */
export function FailedSendSheet({
  post,
  onClose,
  onRetry,
  onDelete,
}: FailedSendSheetProps) {
  return (
    <OxideSheet open={!!post} onClose={onClose} label="Message not sent">
      <OxideSheetAction
        glyph={<RefreshIcon />}
        label="Try again"
        onClick={onRetry}
      />
      <OxideSheetAction
        glyph={<TrashCanOutlineIcon />}
        label="Delete"
        destructive
        onClick={onDelete}
      />
    </OxideSheet>
  );
}

type AttachSheetProps = { open: boolean; onClose: () => void };

/** Attach sheet (ComposeAttachSheet.kt). */
export function AttachSheet({ open, onClose }: AttachSheetProps) {
  return (
    <OxideSheet open={open} onClose={onClose} label="Attach">
      <OxideSheetAction
        glyph={<ImageOutlineIcon />}
        label="Photo library"
        onClick={onClose}
      />
      <OxideSheetAction
        glyph={<FileGenericOutlineIcon />}
        label="Files"
        onClick={onClose}
      />
      <OxideSheetAction
        glyph={<CameraOutlineIcon />}
        label="Camera"
        onClick={onClose}
      />
      <OxideSheetAction
        glyph={<ClockOutlineIcon />}
        label="Schedule message"
        onClick={onClose}
      />
    </OxideSheet>
  );
}
