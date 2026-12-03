import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { MessageActions } from '@mattermost/compass-ui';
import ChannelHeader from '@/components/ui/ChannelHeader/ChannelHeader';
import ChannelShell from '@/components/ui/ChannelShell/ChannelShell';
import Chip from '@/components/ui/Chip/Chip';
import Tag from '@/components/ui/LabelTag/LabelTag';
import Message from '@/components/ui/Message/Message';
import MessageReactions from '@/components/ui/MessageReactions/MessageReactions';
import MessageSeparator from '@/components/ui/MessageSeparator/MessageSeparator';
import Modal from '@/components/ui/Modal/Modal';
import RightSidebar, { RightSidebarHeader } from '@/components/ui/RightSidebar';
import Scrollbars from '@/components/ui/Scrollbars/Scrollbars';
import UserAvatar from '@/components/ui/UserAvatar/UserAvatar';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import shellStyles from '@/components/ui/ChannelShell/ChannelShell.module.scss';
import ClassificationPill, {
  ClassificationDot,
} from '@/pages/attribute-system/ClassificationPill';
import type { HubAttribute } from '@/pages/AttributeManagementHub/hubData';
import PostAttributeSummary, {
  AttributeRow,
  MAX_VISIBLE_VALUES,
  composerSeedsFromPost,
  resolveAttributes,
  type ResolvedAttribute,
  type RowItem,
} from './PostAttributeSummary';
import { PostAttributeAddMenu } from './postAttributeAddMenu';
import PostMessageBody from './PostMessageBody';
import ThreadReplyMessageInput from './ThreadReplyMessageInput';
import {
  addAttributeToPost,
  buildPostAttributesFromComposer,
  channelDefaultValueId,
  formatChannelPostTime,
  postScopedAttributes,
  removeAttributeFromPost,
  updateAttributeValueOnPost,
  type PostAttributeValue,
} from './postViewData';
import {
  CHANNEL_FEED,
  THREAD_REPLIES,
  attributeKey,
  continuesPrevious,
  placementOption,
  portionMark,
  type AttributeSlot,
  type CompactLead,
  type Grouping,
  type PlacementId,
  type PlacementPost,
  type PostDisplay,
} from './postPlacementData';
import threadStyles from './ChannelThreadView.module.scss';
import styles from './PostAttributePlacementView.module.scss';

export interface PostAttributePlacementViewProps {
  placement: PlacementId;
  display: PostDisplay;
  grouping: Grouping;
  compactLead: CompactLead;
  /**
   * Hover card Edit: `inline` puts the post into Edit post (message and
   * attributes together); `modal` opens the Post attributes modal.
   */
  editMode?: 'inline' | 'modal';
}

/** Shared handlers every post row needs. */
interface PlacementContext {
  attributesById: Map<string, HubAttribute>;
  /** `narrow`: the request came from the thread panel, so edit it there. */
  onEditAttributes: (postId: string, narrow?: boolean) => void;
  onAddAttribute: (postId: string, anchor: HTMLElement) => void;
  onOpenThread: () => void;
  /** Inline edit: the editor for this post, or null when it isn't being edited. */
  editorFor: (post: PlacementPost, narrow: boolean) => ReactNode | null;
}

/* ---------------------------------------------------------------------------
 * Value renderers — one per style. Classification always uses its color.
 * ------------------------------------------------------------------------- */

function valueChip(item: ResolvedAttribute): RowItem {
  return {
    key: item.id,
    node: item.isClassification ? (
      <ClassificationPill
        valueId={item.valueId}
        label={item.label}
        size="Small"
      />
    ) : (
      <Chip as="div" size="Small">
        {item.label}
      </Chip>
    ),
  };
}

/** Compass Tag X-Small (16px, 10px text), the label tag used beside usernames. */
function valueTag(item: ResolvedAttribute): RowItem {
  return {
    key: item.id,
    node: item.isClassification ? (
      <ClassificationPill
        valueId={item.valueId}
        label={item.label}
        size="X-Small"
      />
    ) : (
      <Tag label={item.label} size="X-Small" />
    ),
  };
}

/**
 * Chip Small with Compass's compact spacing (the same step Medium takes to
 * Medium Compact): 2px top/bottom, 6px sides → 18px, same 10px text.
 */
function compactChip(label: string) {
  return (
    <Chip as="div" size="Small" className={styles['placement__chip--compact']}>
      {label}
    </Chip>
  );
}

function valueCompactChip(item: ResolvedAttribute): RowItem {
  return {
    key: item.id,
    node: item.isClassification ? (
      <ClassificationPill
        valueId={item.valueId}
        label={item.label}
        size="Small Compact"
      />
    ) : (
      compactChip(item.label)
    ),
  };
}

/**
 * Label + value in an outlined token. Classification uses the same token; its
 * level color comes from a dot before the value, as in the text style.
 */
function labeledToken(item: ResolvedAttribute): RowItem {
  return {
    key: item.id,
    node: (
      <span className={styles['placement__token']}>
        <span className={styles['placement__token-label']}>{item.name}</span>
        <span className={styles['placement__token-value']}>
          {item.isClassification && (
            <ClassificationDot valueId={item.valueId} />
          )}
          {item.label}
        </span>
      </span>
    ),
  };
}

function textPair(item: ResolvedAttribute): RowItem {
  return {
    key: item.id,
    node: (
      <span className={styles['placement__text-pair']}>
        {item.isClassification ? (
          <ClassificationDot valueId={item.valueId} />
        ) : (
          <span className={styles['placement__text-label']}>{item.name}</span>
        )}
        <span className={styles['placement__text-value']}>{item.label}</span>
      </span>
    ),
  };
}

/* ---------------------------------------------------------------------------
 * Attribute rows: the shared one-line row (Channel · thread uses it too), with
 * the overflow chip drawn in each option's own style.
 * ------------------------------------------------------------------------- */

function moreChip(label: string) {
  return (
    <Chip as="div" size="Small" className={styles['placement__more-chip']}>
      {label}
    </Chip>
  );
}

type PlacementRowProps = Omit<
  Parameters<typeof AttributeRow>[0],
  'renderOverflow'
> & {
  tone?: 'chips' | 'compact-chips' | 'tags' | 'text';
};

function PlacementAttributeRow({ tone = 'chips', ...rest }: PlacementRowProps) {
  // Overflow uses the same component as the values, so it is the same height.
  const renderOverflow = (label: string) =>
    tone === 'text' ? (
      <span className={styles['placement__text-more']}>{label}</span>
    ) : tone === 'tags' ? (
      <Tag label={label} size="X-Small" />
    ) : tone === 'compact-chips' ? (
      compactChip(label)
    ) : (
      moreChip(label)
    );
  return <AttributeRow {...rest} renderOverflow={renderOverflow} />;
}

/* ---------------------------------------------------------------------------
 * Per-option attribute display.
 * ------------------------------------------------------------------------- */

function OptionAttributes({
  placement,
  attributes,
  previous,
  onEdit,
  inlineCompact,
}: {
  placement: PlacementId;
  attributes: ResolvedAttribute[];
  /** Attributes of the post before this one, for J · Classification + changes. */
  previous?: ResolvedAttribute[];
  onEdit: () => void;
  /** Compact with the message on the same line: show a fixed few values. */
  inlineCompact: boolean;
}) {
  if (attributes.length === 0) return null;
  const common = { hoverAttributes: attributes, onEdit };

  switch (placement) {
    case 'today':
      return (
        <PlacementAttributeRow
          {...common}
          items={attributes.map(valueChip)}
          mode={{ kind: 'max', count: 2 }}
          hoverAlways
        />
      );
    case 'chips-header':
      return (
        <PlacementAttributeRow
          {...common}
          items={attributes.map(valueChip)}
          mode={
            inlineCompact
              ? { kind: 'max', count: MAX_VISIBLE_VALUES }
              : { kind: 'fit' }
          }
        />
      );
    case 'tags-above':
    case 'tags-header':
      return (
        <PlacementAttributeRow
          {...common}
          tone="tags"
          items={attributes.map(valueTag)}
          mode={
            inlineCompact
              ? { kind: 'max', count: MAX_VISIBLE_VALUES }
              : { kind: 'fit' }
          }
        />
      );
    case 'chips-compact-header':
      return (
        <PlacementAttributeRow
          {...common}
          tone="compact-chips"
          items={attributes.map(valueCompactChip)}
          mode={
            inlineCompact
              ? { kind: 'max', count: MAX_VISIBLE_VALUES }
              : { kind: 'fit' }
          }
        />
      );
    case 'a':
    case 'b':
      return (
        <PlacementAttributeRow
          {...common}
          items={attributes.map(labeledToken)}
          mode={
            inlineCompact
              ? { kind: 'max', count: MAX_VISIBLE_VALUES }
              : { kind: 'fit' }
          }
        />
      );
    case 'd':
    case 'd-header':
      return (
        <PlacementAttributeRow
          {...common}
          tone="text"
          items={attributes.map(textPair)}
          mode={
            inlineCompact
              ? { kind: 'max', count: MAX_VISIBLE_VALUES }
              : { kind: 'fit' }
          }
        />
      );
    case 'changes': {
      const before = new Set(
        (previous ?? []).map((item) => `${item.id}=${item.valueId}`),
      );
      const changed = previous
        ? attributes.filter(
            (item) =>
              item.isClassification ||
              !before.has(`${item.id}=${item.valueId}`),
          )
        : attributes;
      return (
        <PlacementAttributeRow
          {...common}
          items={changed.map(valueChip)}
          mode={
            inlineCompact
              ? { kind: 'max', count: MAX_VISIBLE_VALUES }
              : { kind: 'fit' }
          }
          extraHidden={attributes.length - changed.length}
          extraLabel={(count) => `${count} same`}
        />
      );
    }
    case 'portion': {
      const rest = attributes.filter(
        (item) => !item.isClassification && item.id !== 'caveat',
      );
      if (rest.length === 0) return null;
      return (
        <PlacementAttributeRow
          {...common}
          items={rest.map(valueChip)}
          mode={
            inlineCompact
              ? { kind: 'max', count: MAX_VISIBLE_VALUES }
              : { kind: 'fit' }
          }
        />
      );
    }
    default:
      return null;
  }
}

function PortionMarkBadge({
  attributes,
}: {
  attributes: PostAttributeValue[];
}) {
  const mark = portionMark(attributes);
  const classification = attributes.find(
    (row) => row.attributeId === 'classification',
  )?.valueId;
  if (!mark || !classification) return null;
  return (
    <span className={styles['placement__portion']}>
      <ClassificationPill
        valueId={classification}
        label={`(${mark})`}
        size="Small"
      />
    </span>
  );
}

/* ---------------------------------------------------------------------------
 * Post row.
 * ------------------------------------------------------------------------- */

function PlacementPostRow({
  post,
  previous,
  placement,
  display,
  grouping,
  compactLead,
  context,
  narrow = false,
  showReplyCount = false,
  tourFocus,
}: {
  post: PlacementPost;
  previous?: PlacementPost;
  placement: PlacementId;
  display: PostDisplay;
  grouping: Grouping;
  compactLead: CompactLead;
  context: PlacementContext;
  narrow?: boolean;
  showReplyCount?: boolean;
  tourFocus?: string;
}) {
  const option = placementOption(placement);
  const compact = display === 'compact';
  // Compact leads the first line with any before-text slot, so only the
  // thread panel changes where values sit.
  const slot: AttributeSlot =
    !compact && narrow ? (option.narrowSlot ?? option.slot) : option.slot;
  const consecutive =
    grouping === 'grouped' && continuesPrevious(post, previous);
  const resolved = resolveAttributes(post.attributes, context.attributesById);
  const previousResolved = previous
    ? resolveAttributes(previous.attributes, context.attributesById)
    : undefined;
  const showAttributes = resolved.length > 0 && !consecutive;
  const onEdit = () => context.onEditAttributes(post.id, narrow);
  const portion =
    placement === 'portion' && !consecutive ? (
      <PortionMarkBadge attributes={post.attributes} />
    ) : null;
  const inlineCompact = compact && compactLead === 'inline';
  const editor = context.editorFor(post, narrow);

  const attributesAt = (where: AttributeSlot) =>
    showAttributes && !editor && slot === where ? (
      <div
        className={[
          styles['placement__slot'],
          styles[`placement__slot--${where}`],
        ].join(' ')}
        data-tour-focus={tourFocus}
      >
        <OptionAttributes
          placement={placement}
          attributes={resolved}
          previous={previousResolved}
          onEdit={onEdit}
          inlineCompact={
            inlineCompact && (where === 'above' || where === 'header')
          }
        />
      </div>
    ) : null;

  const footer = (
    <>
      {post.reactions && (
        <div className={styles['placement__reactions']}>
          <MessageReactions reactions={post.reactions} showAddReaction />
        </div>
      )}
      {showReplyCount && post.replyCount != null && (
        <button
          type="button"
          className={styles['placement__replies']}
          onClick={(event) => {
            event.stopPropagation();
            context.onOpenThread();
          }}
        >
          {post.replyCount} replies
        </button>
      )}
    </>
  );

  const actions = (
    <div
      className={styles['placement__actions']}
      onClick={(event) => event.stopPropagation()}
      role="presentation"
    >
      <MessageActions
        type={narrow ? 'RHS' : 'Center Channel'}
        onAddAttribute={(anchor) => context.onAddAttribute(post.id, anchor)}
      />
    </div>
  );

  const rowClass = [
    styles['placement__post'],
    compact ? styles['placement__post--compact'] : '',
    consecutive ? styles['placement__post--consecutive'] : '',
    post.isThreadRoot ? styles['placement__post--clickable'] : '',
  ]
    .filter(Boolean)
    .join(' ');

  const onRowClick = post.isThreadRoot ? context.onOpenThread : undefined;
  const bodyClass = [
    shellStyles['channel-shell__post-text'],
    styles['placement__body'],
  ].join(' ');

  if (compact) {
    const name = !consecutive ? (
      <span className={styles['placement__compact-name']}>{post.author}:</span>
    ) : null;
    const before = slot === 'above' || slot === 'header';
    const beforeAttributes = before ? attributesAt(slot) : null;
    const ownLine = before && !inlineCompact && beforeAttributes != null;

    // Same line: name, attributes and portion mark lead the first line of the
    // message, so the text starts right after them and wraps under the name.
    // A grouped post has none of these, and gets no lead (no stray indent).
    const lead = ownLine ? (
      portion
    ) : name || beforeAttributes || portion ? (
      <>
        {name}
        {beforeAttributes}
        {portion}
      </>
    ) : null;

    return (
      <div className={rowClass} onClick={onRowClick} role="presentation">
        {!editor && actions}
        <span className={styles['placement__compact-time']}>
          {post.timestamp}
        </span>
        <div className={styles['placement__content']}>
          {ownLine && (
            <div className={styles['placement__compact-lead']}>
              {name}
              {beforeAttributes}
            </div>
          )}
          {editor ?? (
            <PostMessageBody
              body={post.body}
              className={bodyClass}
              lead={lead ?? undefined}
            />
          )}
          {footer}
        </div>
      </div>
    );
  }

  return (
    <div className={rowClass} onClick={onRowClick} role="presentation">
      {!editor && actions}
      <div className={styles['placement__gutter']}>
        {consecutive ? (
          <span className={styles['placement__hover-time']}>
            {post.timestamp}
          </span>
        ) : (
          <UserAvatar src={post.avatarSrc} alt={post.author} size="32" />
        )}
      </div>
      <div className={styles['placement__content']}>
        {!consecutive && (
          <div className={styles['placement__header']}>
            <span className={styles['placement__name']}>{post.author}</span>
            <span className={styles['placement__time']}>{post.timestamp}</span>
            {attributesAt('header')}
          </div>
        )}
        {attributesAt('above')}
        {editor ?? (
          <PostMessageBody
            body={post.body}
            className={bodyClass}
            lead={portion ?? undefined}
          />
        )}
        {footer}
      </div>
    </div>
  );
}

/** I · Change dividers: a separator row wherever the attribute set changes. */
function ChangeDivider({
  attributes,
  onEdit,
  compact,
  tourFocus,
}: {
  attributes: ResolvedAttribute[];
  onEdit: () => void;
  compact: boolean;
  tourFocus?: string;
}) {
  return (
    <div
      className={[
        styles['placement__divider'],
        compact ? styles['placement__divider--compact'] : '',
      ]
        .filter(Boolean)
        .join(' ')}
      data-tour-focus={tourFocus}
    >
      {attributes.length === 0 ? (
        <span className={styles['placement__divider-empty']}>
          No attributes
        </span>
      ) : (
        <div className={styles['placement__divider-values']}>
          <PlacementAttributeRow
            items={attributes.map(valueChip)}
            mode={{ kind: 'fit' }}
            hoverAttributes={attributes}
            onEdit={onEdit}
            hoverAlways
            rowClassName={styles['placement__divider-row']}
          />
        </div>
      )}
    </div>
  );
}

function PostList({
  posts,
  placement,
  display,
  grouping,
  compactLead,
  context,
  narrow = false,
  focusPostId,
  afterFirst,
}: {
  posts: PlacementPost[];
  placement: PlacementId;
  display: PostDisplay;
  grouping: Grouping;
  compactLead: CompactLead;
  context: PlacementContext;
  narrow?: boolean;
  focusPostId?: string;
  /** Rendered after the first post (the thread's "N replies" divider). */
  afterFirst?: ReactNode;
}) {
  return (
    <>
      {posts.map((current, index) => {
        const previous = posts[index - 1];
        const divider =
          placement === 'dividers' &&
          (index === 0 ||
            attributeKey(previous.attributes) !==
              attributeKey(current.attributes));
        const focus =
          current.id === focusPostId ? 'post-attr-placement' : undefined;
        return (
          <div
            key={current.id}
            className={styles['placement__item']}
            data-post-id={current.id}
          >
            {divider && (
              <ChangeDivider
                attributes={resolveAttributes(
                  current.attributes,
                  context.attributesById,
                )}
                onEdit={() => context.onEditAttributes(current.id)}
                compact={display === 'compact'}
                tourFocus={focus}
              />
            )}
            <PlacementPostRow
              post={current}
              previous={divider ? undefined : previous}
              placement={placement}
              display={display}
              grouping={grouping}
              compactLead={compactLead}
              context={context}
              narrow={narrow}
              showReplyCount={!narrow}
              tourFocus={placement === 'dividers' ? undefined : focus}
            />
            {index === 0 && afterFirst}
          </div>
        );
      })}
    </>
  );
}

/**
 * Placement study for post attributes. One feed and one thread, rendered with
 * the selected option, display density and grouping rule, on content that
 * mixes code blocks, inline code, quotes and lists. Every option keeps the
 * values before the message text. Hover a row with hidden values for the full
 * list; Edit (or the post's Add attribute action) opens the same Post
 * attributes modal as Channel · thread, and changes show immediately.
 */
export default function PostAttributePlacementView({
  placement,
  display,
  grouping,
  compactLead,
  editMode = 'inline',
}: PostAttributePlacementViewProps) {
  const [feed, setFeed] = useState(CHANNEL_FEED);
  const [replies, setReplies] = useState(THREAD_REPLIES);
  const [threadOpen, setThreadOpen] = useState(true);
  const [modalPostId, setModalPostId] = useState<string | null>(null);
  const [modalNewAttributeId, setModalNewAttributeId] = useState<string | null>(
    null,
  );
  const [addMenu, setAddMenu] = useState<{
    postId: string;
    fromModal: boolean;
  } | null>(null);
  const addAnchorRef = useRef<HTMLElement | null>(null);
  /** Inline edit: which post, and in which list (the root is in both). */
  const [editing, setEditing] = useState<{
    postId: string;
    narrow: boolean;
  } | null>(null);

  const allPostAttributes = useMemo(() => postScopedAttributes(), []);
  const attributesById = useMemo(
    () =>
      new Map(allPostAttributes.map((attribute) => [attribute.id, attribute])),
    [allPostAttributes],
  );

  const findPost = useCallback(
    (postId: string | null) =>
      postId
        ? (feed.find((item) => item.id === postId) ??
          replies.find((item) => item.id === postId) ??
          null)
        : null,
    [feed, replies],
  );

  const updatePost = useCallback(
    (postId: string, updater: (current: PlacementPost) => PlacementPost) => {
      const apply = (list: PlacementPost[]) =>
        list.map((item) => (item.id === postId ? updater(item) : item));
      setFeed(apply);
      setReplies(apply);
    },
    [],
  );

  const openModal = useCallback(
    (postId: string, newAttributeId: string | null = null) => {
      setModalPostId(postId);
      setModalNewAttributeId(newAttributeId);
    },
    [],
  );

  const addAttribute = useCallback(
    (postId: string, attributeId: string) => {
      updatePost(postId, (current) => ({
        ...current,
        ...addAttributeToPost(current, attributeId, { startEmpty: true }),
      }));
      openModal(postId, attributeId);
    },
    [openModal, updatePost],
  );

  const channelClassification = channelDefaultValueId('classification') ?? 's';

  const editorFor = useCallback(
    (post: PlacementPost, narrow: boolean): ReactNode | null => {
      if (editing?.postId !== post.id || editing.narrow !== narrow) {
        return null;
      }
      return (
        <div
          className={threadStyles['channel-thread-view__inline-edit']}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
          role="presentation"
        >
          <ThreadReplyMessageInput
            placeholder="Edit the message"
            width={narrow ? 'narrow' : undefined}
            initialDraft={post.body}
            initialAttributes={composerSeedsFromPost(post, attributesById)}
            attachRequired
            postAttributes={allPostAttributes}
            channelClassificationValueId={channelClassification}
            onPost={({ body, attachedIds, valuesById }) => {
              updatePost(post.id, (current) => ({
                ...current,
                body: body.trim() ? body : current.body,
                attributes: buildPostAttributesFromComposer(
                  attachedIds,
                  valuesById,
                ),
              }));
              setEditing(null);
            }}
            editMode={{ onCancel: () => setEditing(null) }}
          />
        </div>
      );
    },
    [
      allPostAttributes,
      attributesById,
      channelClassification,
      editing,
      updatePost,
    ],
  );

  const context: PlacementContext = useMemo(
    () => ({
      attributesById,
      editorFor,
      // Edit from the thread panel edits the post there.
      onEditAttributes: (postId, narrow = false) => {
        if (editMode === 'modal') openModal(postId);
        else setEditing({ postId, narrow });
      },
      onAddAttribute: (postId, anchor) => {
        addAnchorRef.current = anchor;
        setAddMenu({ postId, fromModal: false });
      },
      onOpenThread: () => setThreadOpen(true),
    }),
    [attributesById, editMode, editorFor, openModal],
  );

  /** The same composer as Channel · thread; a sent post joins the feed. */
  const handlePost = useCallback(
    (target: 'channel' | 'thread') =>
      ({
        body,
        attachedIds,
        valuesById,
      }: {
        body: string;
        attachedIds: string[];
        valuesById: Record<string, string>;
      }) => {
        const list = target === 'channel' ? feed : [...feed, ...replies];
        const last = Math.max(...list.map((item) => item.minutes));
        const created: PlacementPost = {
          id: `placement-user-${Date.now()}`,
          author: 'Leonard Riley',
          avatarSrc: avatarLeonard,
          avatarAlt: 'Leonard Riley',
          timestamp: formatChannelPostTime(),
          minutes: last + 1,
          body,
          attributes: buildPostAttributesFromComposer(attachedIds, valuesById),
        };
        if (target === 'channel') setFeed((current) => [...current, created]);
        else setReplies((current) => [...current, created]);
        // Bring the new post into view, as sending does in the app.
        window.setTimeout(() => {
          document
            .querySelector(`[data-post-id="${created.id}"]`)
            ?.scrollIntoView({ block: 'end' });
        }, 0);
      },
    [feed, replies],
  );

  const composer = (target: 'channel' | 'thread') => (
    <ThreadReplyMessageInput
      placeholder={
        target === 'channel'
          ? 'Write to field-coordination'
          : 'Reply to thread…'
      }
      width={target === 'thread' ? 'narrow' : undefined}
      attachRequired
      chipDensity={placement === 'chips-compact-header' ? 'compact' : 'default'}
      postAttributes={allPostAttributes}
      channelClassificationValueId={channelClassification}
      onPost={handlePost(target)}
    />
  );

  const threadRoot = feed.find((item) => item.isThreadRoot);
  const modalPost = findPost(modalPostId);
  const addMenuPost = findPost(addMenu?.postId ?? null);
  const shared = { placement, display, grouping, compactLead, context };

  return (
    <>
      <ChannelShell
        userAvatarSrc={avatarLeonard}
        userAvatarAlt="Leonard Riley"
        channelHeader={
          <ChannelHeader
            type="Channel"
            name="field-coordination"
            memberCount={28}
            pinnedCount={2}
            favorited
          />
        }
        trailing={
          threadOpen && threadRoot ? (
            <RightSidebar
              alignBody="start"
              className={shellStyles['channel-shell__right-sidebar']}
              header={
                <RightSidebarHeader
                  title="Thread"
                  secondaryTitle="field-coordination"
                  onExpand={() => {}}
                  onClose={() => setThreadOpen(false)}
                />
              }
              footer={
                <div className={shellStyles['channel-shell__message-input']}>
                  {composer('thread')}
                </div>
              }
            >
              <div className={styles['placement__thread']}>
                <PostList
                  {...shared}
                  posts={[threadRoot, ...replies]}
                  narrow
                  afterFirst={
                    <div className={styles['placement__reply-divider']}>
                      <span>{replies.length} replies</span>
                    </div>
                  }
                />
              </div>
            </RightSidebar>
          ) : null
        }
      >
        <>
          <div className={shellStyles['channel-shell__messages']}>
            <Scrollbars>
              <div
                className={[
                  shellStyles['channel-shell__messages-list'],
                  styles['placement__list'],
                ].join(' ')}
              >
                <MessageSeparator type="Date" label="Today" />
                <PostList {...shared} posts={feed} focusPostId="leonard-1" />
              </div>
            </Scrollbars>
          </div>
          <div className={shellStyles['channel-shell__message-input']}>
            {composer('channel')}
          </div>
        </>
      </ChannelShell>

      {addMenu && addMenuPost && (
        <PostAttributeAddMenu
          open
          onClose={() => setAddMenu(null)}
          anchorRef={addAnchorRef}
          align={addMenu.fromModal ? 'start' : 'end'}
          attachedIds={addMenuPost.attributes.map((row) => row.attributeId)}
          attributes={allPostAttributes}
          post={addMenu.fromModal ? undefined : addMenuPost}
          onEditAttributes={
            addMenu.fromModal
              ? undefined
              : () => {
                  const postId = addMenu.postId;
                  setAddMenu(null);
                  context.onEditAttributes(postId);
                }
          }
          onPickAttribute={(attributeId) => {
            const postId = addMenu.postId;
            setAddMenu(null);
            addAttribute(postId, attributeId);
          }}
        />
      )}

      {modalPost && (
        <div
          className={threadStyles['channel-thread-view__attr-overlay']}
          role="presentation"
        >
          <button
            type="button"
            className={threadStyles['channel-thread-view__attr-scrim']}
            aria-label="Close post attributes"
            onClick={() => setModalPostId(null)}
          />
          <div className={threadStyles['channel-thread-view__attr-dialog']}>
            <Modal
              title="Post attributes"
              subtitle={`${modalPost.author} · field-coordination`}
              size="Medium"
              onClose={() => setModalPostId(null)}
              noBodyPadding
            >
              <div
                className={threadStyles['channel-thread-view__attr-modal-body']}
              >
                <Message
                  className={
                    threadStyles['channel-thread-view__attr-modal-message']
                  }
                  avatarSrc={modalPost.avatarSrc}
                  avatarAlt={modalPost.avatarAlt}
                  username={modalPost.author}
                  timestamp={modalPost.timestamp}
                  showMessageActions={false}
                >
                  <PostAttributeSummary
                    post={modalPost}
                    postAttributesById={attributesById}
                    defaultExpanded
                    hideSummary
                    detailsPlacement="below"
                    valueControl="chip"
                    autoOpenAttributeId={modalNewAttributeId}
                    classificationCeiling={channelClassification}
                    onRemoveAttribute={(attributeId) =>
                      updatePost(modalPost.id, (current) => ({
                        ...current,
                        ...removeAttributeFromPost(current, attributeId),
                      }))
                    }
                    onUpdateAttributeValue={(attributeId, valueId) =>
                      updatePost(modalPost.id, (current) => ({
                        ...current,
                        ...updateAttributeValueOnPost(
                          current,
                          attributeId,
                          valueId,
                        ),
                      }))
                    }
                    onAddAttributeClick={(anchor) => {
                      addAnchorRef.current = anchor;
                      setAddMenu({ postId: modalPost.id, fromModal: true });
                    }}
                  >
                    <PostMessageBody
                      body={modalPost.body}
                      className={shellStyles['channel-shell__post-text']}
                    />
                  </PostAttributeSummary>
                </Message>
              </div>
            </Modal>
          </div>
        </div>
      )}
    </>
  );
}
