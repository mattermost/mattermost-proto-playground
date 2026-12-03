import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import ChannelHeader from '@/components/ui/ChannelHeader/ChannelHeader';
import ChannelShell from '@/components/ui/ChannelShell/ChannelShell';
import { MessageMoreOptionsMenu } from '@mattermost/compass-ui';
import FixedPopoverMenu from '@/components/ui/FixedPopoverMenu/FixedPopoverMenu';
import Message from '@/components/ui/Message/Message';
import MessageReactions from '@/components/ui/MessageReactions/MessageReactions';
import MessageSeparator from '@/components/ui/MessageSeparator/MessageSeparator';
import Modal from '@/components/ui/Modal/Modal';
import Scrollbars from '@/components/ui/Scrollbars/Scrollbars';
import RightSidebar, {
  RightSidebarHeader,
} from '@/components/ui/RightSidebar';
import type {
  AttrType,
  DisplayWhere,
} from '@/pages/AttributeManagementHub/hubData';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import shellStyles from '@/components/ui/ChannelShell/ChannelShell.module.scss';
import PostAttributeSummary, {
  AttributePostRow,
  composerSeedsFromPost,
} from './PostAttributeSummary';
import summaryStyles from './PostAttributeSummary.module.scss';
import PostAttributesThreadSidebar, {
  type AttributeRevealMode,
} from './PostAttributesThreadSidebar';
import { PostAttributeAddMenu } from './postAttributeAddMenu';
import { CHANNEL_COMPOSER_SEED } from './composerAttributeValue';
import { continuesPrevious } from './postPlacementData';
import PostMessageBody from './PostMessageBody';
import ThreadReplyMessageInput from './ThreadReplyMessageInput';
import ChannelHeaderAttributeChips from './ChannelHeaderAttributeChips';
import ChannelAttributeHeaderStack from './ChannelAttributeHeaderStack';
import ChannelClassificationBanner from './ChannelClassificationBanner';
import {
  CHANNEL_INFO_SEED,
  channelClassificationBanner,
  type ChannelDemoState,
} from './channelViewData';
import {
  CHANNEL_THREAD_FEED_AFTER,
  CHANNEL_THREAD_FEED_BEFORE,
  RESTRICTED_VALUE_ID,
  THREAD_ROOT,
  addAttributeToPost,
  addCustomAttributeToPost,
  addCustomAttributeValueOnPost,
  buildPostAttributesFromComposer,
  formatChannelPostTime,
  postScopedAttributes,
  removeAttributeFromPost,
  removeCustomAttributeFromPost,
  updateAttributeValueOnPost,
  updateCustomAttributeOnPost,
  type ThreadDemoPost,
} from './postViewData';
import styles from './ChannelThreadView.module.scss';

export type { AttributeRevealMode };

export interface ChannelThreadViewProps {
  onCreateAttribute?: () => void;
  onEditAttribute?: (attributeId: string) => void;
  /** Opens Channel settings › Attributes. */
  onManageAttributes?: () => void;
  /**
   * Viewer can create/modify attributes (channel admin). Members don't get
   * Manage attributes or Create new attribute.
   */
  canManageAttributes?: boolean;
  /**
   * Filled shows the example attribute set on the channel composer.
   * Blank (default) shows only required attributes.
   */
  showComposerExamples?: boolean;
  /**
   * When false, the channel has no required post attributes, so composers
   * start empty instead of attaching classification and report type.
   */
  attachRequiredAttributes?: boolean;
  /**
   * `thread` — channel + RHS (default).
   * `modal` — same screen, attributes editor modal starts open.
   */
  attributeReveal?: AttributeRevealMode;
  /** Leonard's post starts in inline edit (message + attributes together). */
  startEditingInline?: boolean;
  /**
   * Viewer is a member: shortly after load an admin changes the Caveat on
   * Leonard's post to a value this viewer isn't read into. The post updates
   * in place to "Restricted" — no refresh, and the old value never lingers.
   */
  simulateRestrictedChange?: boolean;
  /**
   * With attributeReveal="modal": this attribute was just picked from
   * + Add attribute, so its row starts empty with the value picker open.
   */
  startAddingAttributeId?: string | null;
  /**
   * What the hover card's Edit does. `inline` (proposed): the post goes into
   * Edit post, message and attributes together. `modal` (current): the Post
   * attributes modal opens.
   */
  editAttributesMode?: 'inline' | 'modal';
}

/**
 * Leonard's post in this prototype: the message uses markdown (so every
 * surface has to render it) and carries the channel's required Report type.
 */
const LEONARD_MARKDOWN_BODY = [
  '**Ops brief** for the week: sustainment window opens *Thursday*.',
  '- Confirm `tempo` and classification on outbound posts',
  '- Sync with Program ALPHA leadership, notes in [ALPHA sync doc](#)',
].join('\n');

const LEONARD_POST_ID = THREAD_ROOT.id;

/** Where a post is being edited inline (the thread root shows in both). */
type PostLocation = 'center' | 'rhs';

function ClickableThreadPost({
  postId,
  selected,
  onOpen,
  onClickCapture,
  children,
}: {
  postId: string;
  selected: boolean;
  onOpen: (postId: string) => void;
  onClickCapture?: (event: React.MouseEvent<HTMLDivElement>) => void;
  children: ReactNode;
}) {
  return (
    <div
      onClickCapture={onClickCapture}
      className={[
        styles['channel-thread-view__thread-root-wrap'],
        styles['channel-thread-view__thread-root-wrap--clickable'],
        selected ? styles['channel-thread-view__thread-root-wrap--selected'] : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={() => onOpen(postId)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen(postId);
        }
      }}
      role="button"
      tabIndex={0}
    >
      {children}
    </div>
  );
}

export default function ChannelThreadView({
  onCreateAttribute,
  onEditAttribute,
  onManageAttributes,
  canManageAttributes = true,
  attributeReveal = 'thread',
  showComposerExamples = false,
  attachRequiredAttributes = true,
  startEditingInline = false,
  simulateRestrictedChange = false,
  startAddingAttributeId = null,
  editAttributesMode = 'inline',
}: ChannelThreadViewProps) {
  const manageAttributes = canManageAttributes ? onManageAttributes : undefined;
  const startWithModal = attributeReveal === 'modal';
  /** Compose: thread closed, channel composer's + menu open on load. */
  const startComposing = attributeReveal === 'compose';

  const [threadSidebarOpen, setThreadSidebarOpen] = useState(
    !startComposing && !startEditingInline,
  );
  /** RHS expanded: wide enough that values sit on the author line there too. */
  const [threadExpanded, setThreadExpanded] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState(LEONARD_POST_ID);
  const [attributesModalPostId, setAttributesModalPostId] = useState<
    string | null
  >(() => (startWithModal ? LEONARD_POST_ID : null));
  const [channel] = useState<ChannelDemoState>(CHANNEL_INFO_SEED);
  const classificationBanner = channelClassificationBanner(channel);
  const channelClassificationValueId =
    channel.attributes.find((row) => row.attributeId === 'classification')
      ?.valueId ?? 's';
  const [leonardPost, setLeonardPost] = useState<ThreadDemoPost>(() => {
    const [classification, caveat, ...rest] = THREAD_ROOT.attributes;
    const post: ThreadDemoPost = {
      ...THREAD_ROOT,
      avatarSrc: avatarLeonard,
      body: LEONARD_MARKDOWN_BODY,
      minutes: 618,
      // Three people assigned: one chip on the post, each person in the card.
      attributes: [
        classification,
        caveat,
        {
          attributeId: 'assignees',
          valueId: 'aiko-tan,sofia-bauer,marco-rinaldi',
          overridden: true,
        },
        { attributeId: 'report-type', valueId: 'rt-sitrep', overridden: true },
        ...rest,
      ],
    };
    return startWithModal && startAddingAttributeId
      ? addAttributeToPost(post, startAddingAttributeId, { startEmpty: true })
      : post;
  });
  const [editing, setEditing] = useState<{
    postId: string;
    where: PostLocation;
  } | null>(() =>
    startEditingInline ? { postId: LEONARD_POST_ID, where: 'center' } : null,
  );
  /** Attribute just added from the modal's + Add attribute — its picker opens. */
  const [modalNewAttributeId, setModalNewAttributeId] = useState<
    string | null
  >(() => (startWithModal ? startAddingAttributeId : null));
  const [addPickerFromModal, setAddPickerFromModal] = useState(false);
  /** "..." menu (More actions) on the viewer's own posts. Only Edit is wired. */
  const [moreMenu, setMoreMenu] = useState<{
    postId: string;
    where: PostLocation;
  } | null>(null);
  const moreMenuAnchorRef = useRef<HTMLElement | null>(null);

  const startEditing = useCallback((postId: string, where: PostLocation) => {
    setMoreMenu(null);
    setAttributesModalPostId(null);
    setEditing({ postId, where });
  }, []);

  const openMoreMenu = useCallback(
    (postId: string, where: PostLocation, anchor: HTMLElement) => {
      moreMenuAnchorRef.current = anchor;
      setMoreMenu((current) =>
        current?.postId === postId && current.where === where
          ? null
          : { postId, where },
      );
    },
    [],
  );

  useEffect(() => {
    if (!simulateRestrictedChange) return undefined;
    const timer = window.setTimeout(() => {
      setLeonardPost((current) => ({
        ...current,
        attributes: current.attributes.map((row) =>
          row.attributeId === 'caveat'
            ? { ...row, valueId: RESTRICTED_VALUE_ID }
            : row,
        ),
      }));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [simulateRestrictedChange]);
  const [userPosts, setUserPosts] = useState<ThreadDemoPost[]>([]);
  const [postShowWhereById] = useState<Record<string, DisplayWhere[]>>({});
  const [addPickerOpen, setAddPickerOpen] = useState(false);
  const [addPickerPostId, setAddPickerPostId] = useState<string | null>(null);
  const addPickerAnchorRef = useRef<HTMLElement | null>(null);

  const allPostAttributes = useMemo(() => postScopedAttributes(), []);

  const postAttributesById = useMemo(() => {
    const map = new Map(
      allPostAttributes.map((attribute) => [attribute.id, attribute]),
    );
    return map;
  }, [allPostAttributes]);

  const selectedPost = useMemo(() => {
    if (selectedPostId === LEONARD_POST_ID) return leonardPost;
    return userPosts.find((post) => post.id === selectedPostId) ?? leonardPost;
  }, [leonardPost, selectedPostId, userPosts]);

  const attributesModalPost = useMemo(() => {
    if (!attributesModalPostId) return null;
    if (attributesModalPostId === LEONARD_POST_ID) return leonardPost;
    return (
      userPosts.find((post) => post.id === attributesModalPostId) ?? leonardPost
    );
  }, [attributesModalPostId, leonardPost, userPosts]);

  const addPickerPost = useMemo(() => {
    if (!addPickerPostId) return null;
    if (addPickerPostId === LEONARD_POST_ID) return leonardPost;
    return userPosts.find((post) => post.id === addPickerPostId) ?? leonardPost;
  }, [addPickerPostId, leonardPost, userPosts]);

  const openThread = useCallback((postId: string) => {
    setSelectedPostId(postId);
    setThreadSidebarOpen(true);
  }, []);

  const openAttributesModal = useCallback((postId: string) => {
    setAttributesModalPostId(postId);
  }, []);

  const closeAttributesModal = useCallback(() => {
    setAttributesModalPostId(null);
    setModalNewAttributeId(null);
  }, []);

  /** Admin-only: closes the post editor so Channel settings isn't stacked behind it. */
  const openManageAttributes = useMemo(
    () =>
      manageAttributes
        ? () => {
            closeAttributesModal();
            manageAttributes();
          }
        : undefined,
    [manageAttributes, closeAttributesModal],
  );

  const openAddAttributePicker = useCallback(
    (postId: string, anchor: HTMLElement) => {
      addPickerAnchorRef.current = anchor;
      setAddPickerPostId(postId);
      setAddPickerOpen(true);
    },
    [],
  );

  const closeAddAttributePicker = useCallback(() => {
    setAddPickerOpen(false);
    setAddPickerPostId(null);
    setAddPickerFromModal(false);
  }, []);

  const applyPostUpdate = useCallback(
    (postId: string, updater: (post: ThreadDemoPost) => ThreadDemoPost) => {
      if (postId === LEONARD_POST_ID) {
        setLeonardPost((current) => updater(current));
        return;
      }
      setUserPosts((current) =>
        current.map((post) => (post.id === postId ? updater(post) : post)),
      );
    },
    [],
  );

  const handlePost = useCallback(
    ({
      body,
      attachedIds,
      valuesById,
    }: {
      body: string;
      attachedIds: string[];
      valuesById: Record<string, string>;
    }) => {
      const id = `post-user-${Date.now()}`;
      setUserPosts((current) => {
        const last =
          current[current.length - 1]?.minutes ??
          CHANNEL_THREAD_FEED_AFTER[CHANNEL_THREAD_FEED_AFTER.length - 1]
            ?.minutes ??
          0;
        const newPost: ThreadDemoPost = {
          id,
          author: 'Leonard Riley',
          avatarSrc: avatarLeonard,
          avatarAlt: 'Leonard Riley',
          timestamp: formatChannelPostTime(),
          minutes: last + 1,
          body,
          attributes: buildPostAttributesFromComposer(attachedIds, valuesById),
        };
        return [...current, newPost];
      });
      setSelectedPostId(id);
      setThreadSidebarOpen(true);
      // Bring the new post into view, as sending does in the app.
      window.setTimeout(() => {
        document
          .querySelector(`[data-post-id="${id}"]`)
          ?.scrollIntoView({ block: 'end' });
      }, 0);
    },
    [],
  );

  const handleAddAttribute = useCallback(
    (postId: string, attributeId: string) => {
      applyPostUpdate(postId, (post) => addAttributeToPost(post, attributeId));
    },
    [applyPostUpdate],
  );

  /** From the modal: the row starts empty and its value picker opens at once. */
  const handleAddAttributeFromModal = useCallback(
    (postId: string, attributeId: string) => {
      applyPostUpdate(postId, (post) =>
        addAttributeToPost(post, attributeId, { startEmpty: true }),
      );
      setModalNewAttributeId(attributeId);
    },
    [applyPostUpdate],
  );

  const handleSaveInlineEdit = useCallback(
    (
      postId: string,
      {
        body,
        attachedIds,
        valuesById,
      }: {
        body: string;
        attachedIds: string[];
        valuesById: Record<string, string>;
      },
    ) => {
      applyPostUpdate(postId, (post) => ({
        ...post,
        body: body.trim() ? body : post.body,
        // Unchanged values keep their state and position; only edits are
        // re-evaluated, and newly added attributes go last.
        attributes: buildPostAttributesFromComposer(attachedIds, valuesById)
          .map(
            (row) =>
              post.attributes.find(
                (prev) =>
                  prev.attributeId === row.attributeId &&
                  prev.valueId === row.valueId,
              ) ?? row,
          )
          .sort((a, b) => {
            const rank = (id: string) => {
              const index = post.attributes.findIndex(
                (prev) => prev.attributeId === id,
              );
              return index === -1 ? Number.MAX_SAFE_INTEGER : index;
            };
            return rank(a.attributeId) - rank(b.attributeId);
          }),
      }));
      setEditing(null);
    },
    [applyPostUpdate],
  );

  const handleAddCustomAttribute = useCallback(
    (postId: string, type: AttrType) => {
      applyPostUpdate(postId, (post) => addCustomAttributeToPost(post, type));
    },
    [applyPostUpdate],
  );

  const handleUpdateCustomAttribute = useCallback(
    (
      postId: string,
      attributeId: string,
      patch: Parameters<typeof updateCustomAttributeOnPost>[2],
    ) => {
      applyPostUpdate(postId, (post) =>
        updateCustomAttributeOnPost(post, attributeId, patch),
      );
    },
    [applyPostUpdate],
  );

  const handleAddCustomAttributeValue = useCallback(
    (postId: string, attributeId: string, label: string) => {
      applyPostUpdate(postId, (post) =>
        addCustomAttributeValueOnPost(post, attributeId, label),
      );
    },
    [applyPostUpdate],
  );

  const handleRemoveAttribute = useCallback(
    (postId: string, attributeId: string) => {
      applyPostUpdate(postId, (post) =>
        removeAttributeFromPost(post, attributeId),
      );
    },
    [applyPostUpdate],
  );

  const handleRemoveCustomAttribute = useCallback(
    (postId: string, attributeId: string) => {
      applyPostUpdate(postId, (post) =>
        removeCustomAttributeFromPost(post, attributeId),
      );
    },
    [applyPostUpdate],
  );

  const handleRenameCustomAttribute = useCallback(
    (postId: string, attributeId: string, name: string) => {
      applyPostUpdate(postId, (post) =>
        updateCustomAttributeOnPost(post, attributeId, { name }),
      );
    },
    [applyPostUpdate],
  );

  const handleUpdateAttributeValue = useCallback(
    (postId: string, attributeId: string, valueId: string) => {
      applyPostUpdate(postId, (post) =>
        updateAttributeValueOnPost(post, attributeId, valueId),
      );
    },
    [applyPostUpdate],
  );

  const summaryHandlers = (postId: string) => ({
    onEditAttribute,
    onRemoveAttribute: (attributeId: string) =>
      handleRemoveAttribute(postId, attributeId),
    onRemoveCustomAttribute: (attributeId: string) =>
      handleRemoveCustomAttribute(postId, attributeId),
    onRenameCustomAttribute: (attributeId: string, name: string) =>
      handleRenameCustomAttribute(postId, attributeId, name),
    onUpdateCustomAttribute: (
      attributeId: string,
      patch: Parameters<typeof updateCustomAttributeOnPost>[2],
    ) => handleUpdateCustomAttribute(postId, attributeId, patch),
    onAddCustomAttributeValue: (attributeId: string, label: string) =>
      handleAddCustomAttributeValue(postId, attributeId, label),
    onUpdateAttributeValue: (attributeId: string, valueId: string) =>
      handleUpdateAttributeValue(postId, attributeId, valueId),
    showWhereById: postShowWhereById,
    onManageAttributes: openManageAttributes,
  });

  /**
   * Hover card Edit (and the add menu's Edit). Proposed: inline Edit post.
   * Current: the Post attributes modal.
   */
  const editAttributes = useCallback(
    (postId: string, where: PostLocation) => {
      if (editAttributesMode === 'modal') openAttributesModal(postId);
      else startEditing(postId, where);
    },
    [editAttributesMode, openAttributesModal, startEditing],
  );

  /** Message and attributes editable together (ThreadReplyMessageInput edit). */
  const renderInlineEditor = (post: ThreadDemoPost, where: PostLocation) => (
    <div
      className={styles['channel-thread-view__inline-edit']}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      role="presentation"
    >
      <ThreadReplyMessageInput
        placeholder="Edit the message"
        width={where === 'rhs' ? 'narrow' : undefined}
        initialDraft={post.body}
        initialAttributes={composerSeedsFromPost(post, postAttributesById)}
        attachRequired={attachRequiredAttributes}
        postAttributes={allPostAttributes}
        showWhereById={postShowWhereById}
        channelClassificationValueId={channelClassificationValueId}
        onManageAttributes={openManageAttributes}
        onPost={(payload) => handleSaveInlineEdit(post.id, payload)}
        editMode={{ onCancel: () => setEditing(null) }}
      />
    </div>
  );

  const editorFor = (post: ThreadDemoPost, where: PostLocation) =>
    editing?.postId === post.id && editing.where === where
      ? renderInlineEditor(post, where)
      : undefined;

  /** Center feed in order; the viewer (Leonard) authored the root and userPosts. */
  const centerFeed: { post: ThreadDemoPost; own: boolean }[] = [
    ...CHANNEL_THREAD_FEED_BEFORE.map((post) => ({ post, own: false })),
    { post: leonardPost, own: true },
    ...CHANNEL_THREAD_FEED_AFTER.map((post) => ({ post, own: false })),
    ...userPosts.map((post) => ({ post, own: true })),
  ];

  const renderCenterPost = (
    { post, own }: { post: ThreadDemoPost; own: boolean },
    index: number,
  ) => {
    const previous = centerFeed[index - 1]?.post;
    const isLeonardRoot = post.id === LEONARD_POST_ID;
    const row = (
      <AttributePostRow
        post={post}
        postAttributesById={postAttributesById}
        showWhereById={postShowWhereById}
        consecutive={continuesPrevious(post, previous)}
        timestamp={isLeonardRoot ? '10:18' : post.timestamp}
        className={own ? styles['channel-thread-view__thread-root'] : undefined}
        tourFocus={isLeonardRoot ? 'post-attr-pills' : undefined}
        onAddAttribute={(anchor) => openAddAttributePicker(post.id, anchor)}
        onMoreActions={
          own ? (anchor) => openMoreMenu(post.id, 'center', anchor) : undefined
        }
        onEditAttributes={
          own ? () => editAttributes(post.id, 'center') : undefined
        }
        editor={editorFor(post, 'center')}
        footer={
          isLeonardRoot ? (
            <MessageReactions
              reactions={[
                { emoji: '👍', count: 2, byCurrentUser: true },
                { emoji: '✅', count: 1 },
              ]}
              showAddReaction
            />
          ) : undefined
        }
      >
        <PostMessageBody
          body={post.body}
          className={shellStyles['channel-shell__post-text']}
        />
      </AttributePostRow>
    );
    if (!own) return <div key={post.id}>{row}</div>;
    return (
      <ClickableThreadPost
        key={post.id}
        postId={post.id}
        selected={threadSidebarOpen && selectedPostId === post.id}
        onOpen={openThread}
      >
        {row}
      </ClickableThreadPost>
    );
  };

  return (
    <>
      <ChannelShell
        userAvatarSrc={avatarLeonard}
        userAvatarAlt="Leonard Riley"
        channelHeader={
          <ChannelAttributeHeaderStack
            layout="inline"
            titleBar={
              <ChannelHeader
                type="Channel"
                name="field-coordination"
                memberCount={28}
                pinnedCount={2}
                favorited
                metaSlot={
                  <ChannelHeaderAttributeChips
                    channel={channel}
                    responsiveOverflow
                  />
                }
              />
            }
            banner={
              classificationBanner ? (
                <ChannelClassificationBanner
                  valueId={classificationBanner.valueId}
                  label={classificationBanner.label}
                />
              ) : undefined
            }
          />
        }
        trailing={
          threadSidebarOpen ? (
            <RightSidebar
              alignBody="start"
              className={[
                shellStyles['channel-shell__right-sidebar'],
                styles['channel-thread-view__rhs'],
                threadExpanded ? styles['channel-thread-view__rhs--expanded'] : '',
              ]
                .filter(Boolean)
                .join(' ')}
              header={
                <ChannelAttributeHeaderStack
                  layout="inline"
                  titleBar={
                    <RightSidebarHeader
                      title="Thread"
                      secondaryTitle="field-coordination"
                      metaSlot={
                        <ChannelHeaderAttributeChips
                          channel={channel}
                          responsiveOverflow
                        />
                      }
                      onExpand={() => setThreadExpanded((open) => !open)}
                      onClose={() => setThreadSidebarOpen(false)}
                    />
                  }
                  banner={
                    classificationBanner ? (
                      <ChannelClassificationBanner
                        valueId={classificationBanner.valueId}
                        label={classificationBanner.label}
                      />
                    ) : undefined
                  }
                />
              }
              footer={
                <div className={shellStyles['channel-shell__message-input']}>
                  <ThreadReplyMessageInput
                    key={attachRequiredAttributes ? 'required' : 'optional'}
                    placeholder="Reply to thread…"
                    width="narrow"
                    postAttributes={allPostAttributes}
                    showWhereById={postShowWhereById}
                    channelClassificationValueId={channelClassificationValueId}
                    attachRequired={attachRequiredAttributes}
                    onCreateAttribute={onCreateAttribute}
                    onManageAttributes={openManageAttributes}
                  />
                </div>
              }
            >
              <PostAttributesThreadSidebar
                post={selectedPost}
                onManageAttributes={openManageAttributes}
                postAttributesById={postAttributesById}
                onAddAttribute={(attributeId) =>
                  handleAddAttribute(selectedPostId, attributeId)
                }
                onAddCustomAttribute={(type) =>
                  handleAddCustomAttribute(selectedPostId, type)
                }
                onUpdateCustomAttribute={(attributeId, patch) =>
                  handleUpdateCustomAttribute(
                    selectedPostId,
                    attributeId,
                    patch,
                  )
                }
                onAddCustomAttributeValue={(attributeId, label) =>
                  handleAddCustomAttributeValue(
                    selectedPostId,
                    attributeId,
                    label,
                  )
                }
                onRemoveAttribute={(attributeId) =>
                  handleRemoveAttribute(selectedPostId, attributeId)
                }
                onRemoveCustomAttribute={(attributeId) =>
                  handleRemoveCustomAttribute(selectedPostId, attributeId)
                }
                onRenameCustomAttribute={(attributeId, name) =>
                  handleRenameCustomAttribute(
                    selectedPostId,
                    attributeId,
                    name,
                  )
                }
                onUpdateAttributeValue={(attributeId, valueId) =>
                  handleUpdateAttributeValue(
                    selectedPostId,
                    attributeId,
                    valueId,
                  )
                }
                showWhereById={postShowWhereById}
                onEditAttribute={onEditAttribute}
                onOpenAddAttributePicker={openAddAttributePicker}
                onOpenAttributesModal={openAttributesModal}
                showReplies={selectedPostId === LEONARD_POST_ID}
                display="post-rows"
                editingPostId={
                  editing?.where === 'rhs' ? editing.postId : null
                }
                renderEditor={(post) => renderInlineEditor(post, 'rhs')}
                onEditPost={(postId) => editAttributes(postId, 'rhs')}
                onMoreActions={(postId, anchor) =>
                  openMoreMenu(postId, 'rhs', anchor)
                }
              />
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
                  summaryStyles['post-list'],
                ].join(' ')}
              >
                <MessageSeparator type="Date" label="Today" />
                {centerFeed.map(renderCenterPost)}
              </div>
            </Scrollbars>
          </div>

          <div className={shellStyles['channel-shell__message-input']}>
            <ThreadReplyMessageInput
              key={`${showComposerExamples ? 'filled' : 'blank'}-${
                attachRequiredAttributes ? 'required' : 'optional'
              }`}
              placeholder="Write to field-coordination"
              defaultMenuOpen={startComposing}
              attachRequired={attachRequiredAttributes}
              initialAttributes={
                showComposerExamples ? CHANNEL_COMPOSER_SEED : undefined
              }
              postAttributes={allPostAttributes}
              showWhereById={postShowWhereById}
              channelClassificationValueId={channelClassificationValueId}
              onCreateAttribute={onCreateAttribute}
              onManageAttributes={openManageAttributes}
              onPost={handlePost}
            />
          </div>
        </>
      </ChannelShell>

      {addPickerPost && addPickerPostId && (
        <PostAttributeAddMenu
          open={addPickerOpen}
          onClose={closeAddAttributePicker}
          anchorRef={addPickerAnchorRef}
          align={addPickerFromModal || !threadSidebarOpen ? 'start' : 'end'}
          attachedIds={addPickerPost.attributes.map((row) => row.attributeId)}
          attributes={allPostAttributes}
          // From the modal it is a plain "pick one to add" list; the modal
          // already shows current values, so no summary or Edit link here.
          post={addPickerFromModal ? undefined : addPickerPost}
          onEditAttributes={
            addPickerFromModal
              ? undefined
              : () => {
                  closeAddAttributePicker();
                  editAttributes(
                    addPickerPostId,
                    threadSidebarOpen &&
                      addPickerAnchorRef.current?.closest(
                        `.${styles['channel-thread-view__rhs']}`,
                      )
                      ? 'rhs'
                      : 'center',
                  );
                }
          }
          onPickAttribute={(attributeId) =>
            addPickerFromModal
              ? handleAddAttributeFromModal(addPickerPostId, attributeId)
              : handleAddAttribute(addPickerPostId, attributeId)
          }
          onCreateNew={canManageAttributes ? onCreateAttribute : undefined}
          onManageAttributes={openManageAttributes}
        />
      )}

      <FixedPopoverMenu
        open={moreMenu != null}
        onClose={() => setMoreMenu(null)}
        anchorRef={moreMenuAnchorRef}
        align="end"
      >
        <div
          role="presentation"
          onClickCapture={(event) => {
            const item = (event.target as HTMLElement).closest(
              '[role="menuitem"], button, li',
            );
            if (moreMenu && item?.textContent?.trim().startsWith('Edit')) {
              startEditing(moreMenu.postId, moreMenu.where);
            } else {
              setMoreMenu(null);
            }
          }}
        >
          <MessageMoreOptionsMenu showFlagOption={false} />
        </div>
      </FixedPopoverMenu>

      {attributesModalPost && attributesModalPostId && (
        <div
          className={styles['channel-thread-view__attr-overlay']}
          role="presentation"
        >
          <button
            type="button"
            className={styles['channel-thread-view__attr-scrim']}
            aria-label="Close post attributes"
            onClick={closeAttributesModal}
          />
          <div className={styles['channel-thread-view__attr-dialog']}>
            <Modal
              title="Post attributes"
              subtitle={`${attributesModalPost.author} · field-coordination`}
              size="Medium"
              onClose={closeAttributesModal}
              noBodyPadding
            >
              <div className={styles['channel-thread-view__attr-modal-body']}>
                <Message
                  className={styles['channel-thread-view__attr-modal-message']}
                  avatarSrc={attributesModalPost.avatarSrc}
                  avatarAlt={attributesModalPost.avatarAlt}
                  username={attributesModalPost.author}
                  timestamp={attributesModalPost.timestamp}
                  showMessageActions={false}
                >
                  <PostAttributeSummary
                    post={attributesModalPost}
                    postAttributesById={postAttributesById}
                    {...summaryHandlers(attributesModalPostId)}
                    defaultExpanded
                    hideSummary
                    detailsPlacement="below"
                    valueControl="chip"
                    autoOpenAttributeId={modalNewAttributeId}
                    classificationCeiling={channelClassificationValueId}
                    onAddAttributeClick={(anchor) => {
                      setAddPickerFromModal(true);
                      openAddAttributePicker(attributesModalPostId, anchor);
                    }}
                  >
                    <PostMessageBody
                      body={attributesModalPost.body}
                      className={shellStyles['channel-shell__post-text']}
                      tourFocus="post-modal-message"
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
