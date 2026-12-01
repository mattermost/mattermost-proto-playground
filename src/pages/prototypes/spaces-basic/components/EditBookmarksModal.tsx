import { useEffect, useRef, useState } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { Modal, ModalOverlay } from '@mattermost/compass-ui/components/modal';
import { SegmentedControl } from '@mattermost/compass-ui/components/segmented-control';
import { Select } from '@mattermost/compass-ui/components/select';
import { TextInput } from '@mattermost/compass-ui/components/text-input';
import ArrowDownIcon from '@mattermost/compass-icons/components/arrow-down';
import ArrowUpIcon from '@mattermost/compass-icons/components/arrow-up';
import PaperclipIcon from '@mattermost/compass-icons/components/paperclip';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import TrashCanOutlineIcon from '@mattermost/compass-icons/components/trash-can-outline';
import { KIND_LABEL, type Space, type SpaceItem } from '../spacesBasicData';
import type { Bookmark, BookmarkKind, BookmarkSize } from '../spaceWidgets';
import { BookmarkGlyph } from './BookmarksWidget';
import styles from './EditBookmarksModal.module.scss';

type NewBookmark = Omit<Bookmark, 'id'>;

const SIZE_HINT: Record<BookmarkSize, string> = {
  small: 'Icon and title. Fits the most in a row.',
  medium: 'Icon, title and a line about each bookmark.',
  large: 'A small preview of each bookmark, then its title.',
};

const KIND_NAME: Record<BookmarkKind, string> = {
  link: 'Link',
  file: 'File',
  space: 'Space',
  item: 'Board or page',
};

export interface EditBookmarksModalProps {
  open: boolean;
  /** Start on the add form, e.g. from an empty widget. */
  startAdding?: boolean;
  bookmarks: Bookmark[];
  size: BookmarkSize;
  /** Spaces the viewer can open, other than this one. */
  spaces: Space[];
  /** Boards, channels, pages and runs the viewer can open. */
  items: SpaceItem[];
  itemById: (id: string) => SpaceItem | undefined;
  onClose: () => void;
  onSave: (bookmarks: Bookmark[], size: BookmarkSize) => void;
}

/**
 * Everything about a bookmarks widget in one place: the card style, and
 * the bookmarks themselves (add, reorder, remove). Nothing changes until
 * Save.
 */
export function EditBookmarksModal(props: EditBookmarksModalProps) {
  // A fresh draft each time it opens.
  const [session, setSession] = useState(0);
  const [wasOpen, setWasOpen] = useState(props.open);
  if (props.open !== wasOpen) {
    setWasOpen(props.open);
    if (props.open) setSession((n) => n + 1);
  }
  return (
    <ModalOverlay open={props.open} onClose={props.onClose}>
      <Editor key={session} {...props} />
    </ModalOverlay>
  );
}

function Editor({
  startAdding,
  bookmarks,
  size,
  spaces,
  items,
  itemById,
  onClose,
  onSave,
}: EditBookmarksModalProps) {
  const [draft, setDraft] = useState(bookmarks);
  const [style, setStyle] = useState(size);
  const [adding, setAdding] = useState(Boolean(startAdding));
  const [pending, setPending] = useState<NewBookmark | null>(null);

  const move = (index: number, by: number) =>
    setDraft((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(index + by, 0, moved!);
      return next;
    });

  const add = () => {
    if (!pending) return;
    setDraft((prev) => [...prev, { ...pending, id: `bookmark-${Date.now()}` }]);
    setPending(null);
    setAdding(false);
  };

  if (adding) {
    return (
      <Modal
        title="Add bookmark"
        onClose={onClose}
        showBackButton
        onBack={() => setAdding(false)}
        backLabel="Back to bookmarks"
        footer={
          <>
            <Button emphasis="tertiary" onClick={() => setAdding(false)}>
              Back
            </Button>
            <Button emphasis="primary" disabled={!pending} onClick={add}>
              Add bookmark
            </Button>
          </>
        }
      >
        <BookmarkForm
          spaces={spaces}
          items={items}
          onChange={setPending}
          onSubmit={add}
        />
      </Modal>
    );
  }

  return (
    <Modal
      title="Edit bookmarks"
      onClose={onClose}
      scrollable
      footer={
        <>
          <Button emphasis="tertiary" onClick={onClose}>
            Cancel
          </Button>
          <Button emphasis="primary" onClick={() => onSave(draft, style)}>
            Save
          </Button>
        </>
      }
    >
      <div className={styles['edit-bookmarks']}>
        <section className={styles['edit-bookmarks__section']}>
          <h3 className={styles['edit-bookmarks__label']}>Card style</h3>
          <SegmentedControl
            aria-label="Card style"
            size="small"
            value={style}
            onChange={(key) => setStyle(key as BookmarkSize)}
            options={[
              { key: 'small', label: 'Small' },
              { key: 'medium', label: 'Medium' },
              { key: 'large', label: 'Large' },
            ]}
          />
          <p className={styles['edit-bookmarks__hint']}>{SIZE_HINT[style]}</p>
        </section>

        <section className={styles['edit-bookmarks__section']}>
          <div className={styles['edit-bookmarks__head']}>
            <h3 className={styles['edit-bookmarks__label']}>
              Bookmarks{draft.length ? ` (${draft.length})` : ''}
            </h3>
            <Button
              emphasis="tertiary"
              size="small"
              leadingIcon={<PlusIcon />}
              onClick={() => setAdding(true)}
            >
              Add bookmark
            </Button>
          </div>
          {draft.length === 0 ? (
            <p className={styles['edit-bookmarks__hint']}>
              No bookmarks yet. Add links, files, Spaces, boards or pages.
            </p>
          ) : (
            <ol className={styles['edit-bookmarks__list']}>
              {draft.map((bookmark, index) => (
                <li key={bookmark.id} className={styles['edit-bookmarks__row']}>
                  <span className={styles['edit-bookmarks__glyph']}>
                    <BookmarkGlyph
                      bookmark={bookmark}
                      item={
                        bookmark.targetId
                          ? itemById(bookmark.targetId)
                          : undefined
                      }
                    />
                  </span>
                  <span className={styles['edit-bookmarks__name']}>
                    {bookmark.title}
                    <span className={styles['edit-bookmarks__kind']}>
                      {bookmark.kind === 'item' && bookmark.targetId
                        ? (KIND_LABEL[
                            itemById(bookmark.targetId)?.kind ?? 'board'
                          ]?.one ?? KIND_NAME.item)
                        : KIND_NAME[bookmark.kind]}
                    </span>
                  </span>
                  <IconButton
                    size="x-small"
                    icon={<ArrowUpIcon />}
                    aria-label={`Move ${bookmark.title} up`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  />
                  <IconButton
                    size="x-small"
                    icon={<ArrowDownIcon />}
                    aria-label={`Move ${bookmark.title} down`}
                    disabled={index === draft.length - 1}
                    onClick={() => move(index, 1)}
                  />
                  <IconButton
                    size="x-small"
                    icon={<TrashCanOutlineIcon />}
                    aria-label={`Remove ${bookmark.title}`}
                    onClick={() =>
                      setDraft((prev) =>
                        prev.filter((other) => other.id !== bookmark.id),
                      )
                    }
                  />
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </Modal>
  );
}

type Tab = BookmarkKind;

/** A link, a file, another Space, or a board, page, channel or run. */
function BookmarkForm({
  spaces,
  items,
  onChange,
  onSubmit,
}: {
  spaces: Space[];
  items: SpaceItem[];
  /** The bookmark so far, or null while it's incomplete. */
  onChange: (bookmark: NewBookmark | null) => void;
  onSubmit: () => void;
}) {
  const [tab, setTab] = useState<Tab>('link');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [targetId, setTargetId] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const boards = items.filter((item) => item.kind === 'board');
  const others = items.filter((item) => item.kind !== 'board');
  const target =
    tab === 'space'
      ? spaces.find((space) => space.id === targetId)
      : items.find((item) => item.id === targetId);

  useEffect(() => {
    const name = title.trim();
    if (tab === 'link') {
      const clean = url.trim();
      onChange(
        /^https?:\/\/\S+\.\S+/.test(clean)
          ? {
              kind: 'link',
              url: clean,
              title: name || clean.replace(/^https?:\/\//, ''),
            }
          : null,
      );
    } else if (tab === 'file') {
      onChange(fileName ? { kind: 'file', title: name || fileName } : null);
    } else {
      onChange(
        target ? { kind: tab, targetId, title: name || target.name } : null,
      );
    }
  }, [tab, title, url, fileName, targetId, target, onChange]);

  return (
    <form
      className={styles['edit-bookmarks']}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <SegmentedControl
        aria-label="Bookmark type"
        size="small"
        value={tab}
        onChange={(key) => {
          setTab(key as Tab);
          setTargetId('');
        }}
        options={[
          { key: 'link', label: 'Link' },
          { key: 'file', label: 'File' },
          { key: 'space', label: 'Space' },
          { key: 'item', label: 'Board or page' },
        ]}
      />
      {tab === 'link' ? (
        <TextInput
          label="URL"
          value={url}
          placeholder="https://"
          onChange={(event) => setUrl(event.target.value)}
        />
      ) : null}
      {tab === 'file' ? (
        <div className={styles['edit-bookmarks__file']}>
          <input
            ref={fileRef}
            type="file"
            hidden
            onChange={(event) =>
              setFileName(event.target.files?.[0]?.name ?? '')
            }
          />
          <Button
            emphasis="tertiary"
            size="small"
            leadingIcon={<PaperclipIcon />}
            onClick={() => fileRef.current?.click()}
          >
            {fileName ? 'Choose another file' : 'Choose a file'}
          </Button>
          <span className={styles['edit-bookmarks__hint']}>
            {fileName || 'Nothing chosen'}
          </span>
        </div>
      ) : null}
      {tab === 'space' ? (
        <Select
          label="Space"
          placeholder="Choose a Space"
          value={targetId || undefined}
          zIndex={1100}
          onChange={setTargetId}
          options={spaces.map((space) => ({
            value: space.id,
            label: space.name,
          }))}
        />
      ) : null}
      {tab === 'item' ? (
        <Select
          label="Board, page, channel or run"
          placeholder="Choose one"
          value={targetId || undefined}
          zIndex={1100}
          onChange={setTargetId}
          options={[...boards, ...others].map((item, index, list) => ({
            value: item.id,
            label: item.name,
            secondaryLabel: KIND_LABEL[item.kind].one,
            dividerAfter:
              item.kind === 'board' && list[index + 1]?.kind !== 'board',
          }))}
        />
      ) : null}
      <TextInput
        label="Title (optional)"
        value={title}
        placeholder={
          tab === 'file'
            ? fileName || 'Uses the file name'
            : tab === 'link'
              ? 'Uses the address'
              : (target?.name ?? 'Uses its name')
        }
        onChange={(event) => setTitle(event.target.value)}
      />
    </form>
  );
}
