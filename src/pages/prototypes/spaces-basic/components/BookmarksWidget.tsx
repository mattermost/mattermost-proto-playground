import type { ReactNode } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Button } from '@mattermost/compass-ui/components/button';
import FileExcelOutlineIcon from '@mattermost/compass-icons/components/file-excel-outline';
import FilePdfOutlineIcon from '@mattermost/compass-icons/components/file-pdf-outline';
import FileWordOutlineIcon from '@mattermost/compass-icons/components/file-word-outline';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import LinkVariantIcon from '@mattermost/compass-icons/components/link-variant';
import PaperclipIcon from '@mattermost/compass-icons/components/paperclip';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import { KIND_LABEL, type Space, type SpaceItem } from '../spacesBasicData';
import { BOARD_CARDS, type Bookmark, type BookmarkSize } from '../spaceWidgets';
import { ItemGlyph } from './itemGlyph';
import styles from './BookmarksWidget.module.scss';

const extOf = (title: string) => title.split('.').pop()?.toLowerCase() ?? '';

function fileGlyph(title: string): ReactNode {
  const ext = extOf(title);
  if (ext === 'pdf') return <FilePdfOutlineIcon />;
  if (ext === 'xlsx' || ext === 'csv') return <FileExcelOutlineIcon />;
  if (ext === 'docx' || ext === 'doc') return <FileWordOutlineIcon />;
  return <PaperclipIcon />;
}

/** A bookmark's icon: the item's own glyph, or link, Space or file type. */
export function BookmarkGlyph({
  bookmark,
  item,
  size = '16',
}: {
  bookmark: Bookmark;
  item?: SpaceItem;
  size?: '16' | '24';
}) {
  if (bookmark.kind === 'item' && item)
    return <ItemGlyph item={item} size={size} />;
  return (
    <Icon
      size={size}
      glyph={
        bookmark.kind === 'link' ? (
          <LinkVariantIcon />
        ) : bookmark.kind === 'space' ? (
          <LayersOutlineIcon />
        ) : (
          fileGlyph(bookmark.title)
        )
      }
    />
  );
}

const hostOf = (url = '') => url.replace(/^https?:\/\//, '').split('/')[0];

type Thumb =
  | 'board'
  | 'doc'
  | 'pdf'
  | 'sheet'
  | 'chat'
  | 'run'
  | 'space'
  | 'link'
  | 'file';

/**
 * A small drawing of what the bookmark points to, for large cards: a
 * board's columns, a page's lines, a sheet's grid. Decorative only.
 */
function Thumbnail({
  kind,
  boardId,
  glyph,
}: {
  kind: Thumb;
  boardId?: string;
  glyph: ReactNode;
}) {
  const cls = (name: string) => styles[`bookmarks__thumb-${name}`];
  let art: ReactNode;
  if (kind === 'board') {
    const columns = (boardId && BOARD_CARDS[boardId]) || [];
    const counts = columns.length
      ? columns.map((column) => Math.min(column.cards.length, 4))
      : [3, 2, 4];
    art = (
      <span className={cls('board')}>
        {counts.map((count, c) => (
          <span key={c} className={cls('column')}>
            {Array.from({ length: count }, (_, i) => (
              <span key={i} className={cls('card')} />
            ))}
          </span>
        ))}
      </span>
    );
  } else if (kind === 'doc' || kind === 'pdf') {
    art = (
      <span
        className={`${cls('page')} ${kind === 'pdf' ? cls('page--pdf') : ''}`}
      >
        <span className={cls('heading')} />
        {[100, 92, 96, 70, 88, 60].map((width, i) => (
          <span
            key={i}
            className={cls('line')}
            style={{ width: `${width}%` }}
          />
        ))}
      </span>
    );
  } else if (kind === 'sheet') {
    art = (
      <span className={cls('sheet')}>
        {Array.from({ length: 20 }, (_, i) => (
          <span
            key={i}
            className={`${cls('cell')} ${i < 4 ? cls('cell--head') : ''}`}
          />
        ))}
      </span>
    );
  } else if (kind === 'chat') {
    art = (
      <span className={cls('chat')}>
        {[78, 56, 90].map((width, i) => (
          <span key={i} className={cls('message')}>
            <span className={cls('avatar')} />
            <span className={cls('bubble')} style={{ width: `${width}%` }} />
          </span>
        ))}
      </span>
    );
  } else if (kind === 'run') {
    art = (
      <span className={cls('run')}>
        {[true, true, false, false].map((done, i) => (
          <span
            key={i}
            className={`${cls('step')} ${done ? cls('step--done') : ''}`}
          />
        ))}
      </span>
    );
  } else {
    art = <span className={cls('icon')}>{glyph}</span>;
  }
  return (
    <span className={styles['bookmarks__thumb']} aria-hidden>
      {art}
    </span>
  );
}

export interface BookmarksWidgetProps {
  /** Already filtered to what the viewer can open. */
  bookmarks: Bookmark[];
  size: BookmarkSize;
  itemById: (id: string) => SpaceItem | undefined;
  spaceById: (id: string) => Space | undefined;
  onOpen: (bookmark: Bookmark) => void;
  /** Owners only: opens the bookmarks editor from an empty widget. */
  onEdit?: () => void;
}

/**
 * Bookmarks as cards: Spaces, boards and other items, links and files.
 * Small cards show the icon and title, medium ones add a line about it, and
 * large ones show a small preview of it. Links open in a new tab. Owners
 * change them, and the card size, in the bookmarks editor.
 */
export function BookmarksWidget({
  bookmarks,
  size,
  itemById,
  spaceById,
  onOpen,
  onEdit,
}: BookmarksWidgetProps) {
  if (bookmarks.length === 0) {
    return (
      <div className={styles['bookmarks']}>
        <div className={styles['bookmarks__empty']}>
          <span>No bookmarks yet.</span>
          {onEdit ? (
            <Button
              emphasis="tertiary"
              size="small"
              leadingIcon={<PlusIcon />}
              onClick={onEdit}
            >
              Add bookmarks
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className={styles['bookmarks']}>
      <ul
        className={`${styles['bookmarks__grid']} ${
          styles[`bookmarks__grid--${size}`]
        }`}
      >
        {bookmarks.map((bookmark) => {
          const item = bookmark.targetId
            ? itemById(bookmark.targetId)
            : undefined;
          const space =
            bookmark.kind === 'space' && bookmark.targetId
              ? spaceById(bookmark.targetId)
              : undefined;
          const glyph = (
            <BookmarkGlyph
              bookmark={bookmark}
              item={item}
              size={size === 'large' ? '24' : '16'}
            />
          );
          const description =
            bookmark.description ??
            (item
              ? `${KIND_LABEL[item.kind].one} · ${item.detail}`
              : space
                ? `Space · ${space.memberIds.length} members`
                : bookmark.kind === 'link'
                  ? hostOf(bookmark.url)
                  : `${extOf(bookmark.title).toUpperCase()} file`);
          const thumb: Thumb = item
            ? item.kind === 'board'
              ? 'board'
              : item.kind === 'pages'
                ? 'doc'
                : item.kind === 'channel'
                  ? 'chat'
                  : 'run'
            : bookmark.kind === 'space'
              ? 'space'
              : bookmark.kind === 'link'
                ? 'link'
                : ((
                    {
                      xlsx: 'sheet',
                      csv: 'sheet',
                      docx: 'doc',
                      doc: 'doc',
                      pdf: 'pdf',
                    } as Record<string, Thumb>
                  )[extOf(bookmark.title)] ?? 'file');

          const content =
            size === 'large' ? (
              <>
                <Thumbnail kind={thumb} boardId={item?.id} glyph={glyph} />
                <span className={styles['bookmarks__large-text']}>
                  <span className={styles['bookmarks__title']}>
                    {bookmark.title}
                  </span>
                  <span className={styles['bookmarks__description']}>
                    {description}
                  </span>
                </span>
              </>
            ) : (
              <>
                <span className={styles['bookmarks__glyph']}>{glyph}</span>
                <span className={styles['bookmarks__text']}>
                  <span className={styles['bookmarks__title']}>
                    {bookmark.title}
                  </span>
                  {size === 'medium' ? (
                    <span className={styles['bookmarks__description']}>
                      {description}
                    </span>
                  ) : null}
                </span>
              </>
            );
          return (
            <li key={bookmark.id} className={styles['bookmarks__item']}>
              {bookmark.kind === 'link' && bookmark.url ? (
                <a
                  className={styles['bookmarks__card']}
                  href={bookmark.url}
                  target="_blank"
                  rel="noreferrer"
                  title={bookmark.url}
                >
                  {content}
                </a>
              ) : (
                <button
                  type="button"
                  className={styles['bookmarks__card']}
                  onClick={() => onOpen(bookmark)}
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
