import { useState, type ReactNode } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { EmptyState } from '@mattermost/compass-ui/components/empty-state';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { SectionNotice } from '@mattermost/compass-ui/components/section-notice';
import { Tag } from '@mattermost/compass-ui/components/tag';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { UserAvatarGroup } from '@mattermost/compass-ui/components/user-avatar-group';
import AccountMultipleOutlineIcon from '@mattermost/compass-icons/components/account-multiple-outline';
import AccountPlusOutlineIcon from '@mattermost/compass-icons/components/account-plus-outline';
import ArchiveOutlineIcon from '@mattermost/compass-icons/components/archive-outline';
import BookmarkOutlineIcon from '@mattermost/compass-icons/components/bookmark-outline';
import LinkVariantIcon from '@mattermost/compass-icons/components/link-variant';
import PencilOutlineIcon from '@mattermost/compass-icons/components/pencil-outline';
import RestoreIcon from '@mattermost/compass-icons/components/restore';
import ViewGridPlusOutlineIcon from '@mattermost/compass-icons/components/view-grid-plus-outline';
import AlertCircleOutlineIcon from '@mattermost/compass-icons/components/alert-circle-outline';
import AtIcon from '@mattermost/compass-icons/components/at';
import ClockOutlineIcon from '@mattermost/compass-icons/components/clock-outline';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import EyeOffOutlineIcon from '@mattermost/compass-icons/components/eye-off-outline';
import PlayOutlineIcon from '@mattermost/compass-icons/components/play-outline';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import { Dashboard } from '../../spaces/components/Dashboard';
import {
  locate,
  placeAt,
  withoutId,
  type AddOption,
  type DashboardItem,
} from '../../spaces/components/dashboardLayout';
import type { DashboardSection } from '../../spaces/spaceTemplates';
import { BullseyeArrowIcon } from '@mattermost/compass-proto';
import { ActivityCard } from '../components/ActivityCard';
import { AskAiButton } from '../components/AskAiButton';
import {
  SpaceTitleMenu,
  type SpaceMenuOption,
} from '../components/SpaceTitleMenu';
import { EditBookmarksModal } from '../components/EditBookmarksModal';
import { BoardPreview } from '../components/BoardPreview';
import { BookmarksWidget } from '../components/BookmarksWidget';
import { ItemGlyph } from '../components/itemGlyph';
import type { Bookmark, SpaceLayout } from '../spaceWidgets';
import { StatusPicker, StatusPill } from '../components/StatusPicker';
import {
  ACTIVITY_PREVIEW,
  KIND_LABEL,
  RUN_STATUS,
  canManage,
  canOpenOverview,
  canSeeItem,
  inSidebar,
  itemsIn,
  person,
  statusOf,
  type Activity,
  type Attention,
  type AttentionKind,
  type Space,
  type SpaceItem,
} from '../spacesBasicData';
import styles from './OverviewScene.module.scss';

const ATTENTION_ICON: Record<AttentionKind, ReactNode> = {
  blocking: <AlertCircleOutlineIcon />,
  mention: <AtIcon />,
  waiting: <ClockOutlineIcon />,
};

const ATTENTION_LABEL: Record<AttentionKind, string> = {
  blocking: 'Blocking',
  mention: 'Mentioned you',
  waiting: 'Waiting on you',
};

// Blockers first, then mentions, then everything else waiting on you.
/** Recent activity shows this many until someone asks for all of it. */
const ACTIVITY_LIMIT = 4;

const ATTENTION_ORDER: AttentionKind[] = ['blocking', 'mention', 'waiting'];

const plural = (n: number, one: string, many: string) =>
  n === 1 ? one : `${n} ${many}`;

/**
 * Stand-in for the summary an agent would write from the Space's channels,
 * pages, boards and runs. It only counts what this person can open.
 */
/** One row in Needs your attention: from a channel, page, board or run, or from an agent. */
interface NeedRow {
  key: string;
  kind: AttentionKind;
  label: string;
  detail: string;
  /** Where it happens, for the summary. */
  where: string;
  icon: ReactNode;
  modifier: string;
  onOpen: () => void;
  /** What the agent says when asked about this row. */
  answer: string;
}

/** A question to the Space's agent about one row. */
export interface AskAbout {
  title: string;
  detail: string;
  kind: AttentionKind;
  answer: string;
}

/**
 * Stand-in for the summary an agent would write from the Space's channels,
 * pages, boards and runs. It only counts what this person can open.
 */
function summarize(rows: NeedRow[]) {
  const count = (kind: AttentionKind) =>
    rows.filter((row) => row.kind === kind).length;
  const blocking = count('blocking');
  const mentions = count('mention');
  const waiting = count('waiting');
  const parts: string[] = [];
  if (blocking)
    parts.push(
      `${plural(blocking, 'One thing is', 'things are')} blocking this Space.`,
    );
  if (mentions)
    parts.push(
      `${plural(mentions, 'One message mentions', 'messages mention')} you.`,
    );
  if (waiting)
    parts.push(
      `${plural(waiting, 'One more thing waits', 'more wait')} on you.`,
    );
  if (rows[0]) parts.push(`Start with ${rows[0].where}.`);
  return parts.join(' ');
}

/** Agent work that waits on a person, for Needs your attention. */
export interface AgentNeed {
  id: string;
  title: string;
  agent: string;
  /** The agent asked a question, rather than finishing something to review. */
  ask: boolean;
  at: string;
  /** The agent's question or result, for Ask AI. */
  detail?: string;
}

export interface OverviewSceneProps {
  space: Space;
  items: SpaceItem[];
  activity: Activity[];
  attention: Attention[];
  viewer: string;
  onOpenItem: (id: string) => void;
  onAdd: () => void;
  onInvite: () => void;
  onStatus: (statusId: string | null) => void;
  onEditStatuses: () => void;
  onArchive: () => void;
  onRestore: () => void;
  /** All Spaces, for bookmarks to other Spaces. */
  spaces: Space[];
  onOpenSpace: (id: string) => void;
  /** Where the widgets sit and what they show. */
  layout: SpaceLayout;
  onLayoutChange: (next: SpaceLayout) => void;
  /** Agent work that waits on you. */
  agentWork?: AgentNeed[];
  onOpenAgentWork?: (id: string) => void;
  /** Asks the Space's agent about one row. Omit when there's no agent. */
  onAskAbout?: (about: AskAbout) => void;
}

/**
 * The Space's own page: its status, what needs you, how its runs are going,
 * who's in it and what happened lately. The sidebar already lists its
 * channels, pages and boards, so they aren't repeated here. Everything is
 * filtered to what the viewer can open.
 */
export default function OverviewScene(props: OverviewSceneProps) {
  const { space, viewer } = props;
  if (!canOpenOverview(space, viewer)) return <LockedOverview {...props} />;
  return <Overview {...props} />;
}

function Overview({
  space,
  items,
  activity,
  attention,
  viewer,
  onOpenItem,
  onAdd,
  onInvite,
  onStatus,
  onEditStatuses,
  onArchive,
  onRestore,
  spaces,
  onOpenSpace,
  layout,
  onLayoutChange,
  agentWork = [],
  onOpenAgentWork,
  onAskAbout,
}: OverviewSceneProps) {
  const manage = canManage(space, viewer);
  const editable = manage && !space.archived;
  const contents = itemsIn(items, space.id);
  const visible = contents.filter((item) => canSeeItem(item, viewer));
  const hidden = contents.length - visible.length;
  const owner = person(space.ownerId);
  const status = statusOf(space);
  const members = [
    space.ownerId,
    ...space.memberIds.filter((id) => id !== space.ownerId),
  ].map(person);
  const recent = activity.filter((entry) =>
    visible.some((item) => item.id === entry.itemId),
  );
  const itemById = (id: string) => visible.find((item) => item.id === id);
  const needs = attention
    .filter(
      (entry) =>
        itemById(entry.itemId) &&
        (!entry.forIds || entry.forIds.includes(viewer)),
    )
    .sort(
      (a, b) =>
        ATTENTION_ORDER.indexOf(a.kind) - ATTENTION_ORDER.indexOf(b.kind),
    );
  const rows: NeedRow[] = [
    ...needs.map((entry): NeedRow => {
      const item = itemById(entry.itemId)!;
      const who = entry.by ? person(entry.by) : undefined;
      return {
        key: entry.id,
        kind: entry.kind,
        label: who ? `${who.name}: ${entry.text}` : entry.text,
        detail: `${ATTENTION_LABEL[entry.kind]} · ${item.name} · ${entry.at}`,
        where: item.name,
        icon: ATTENTION_ICON[entry.kind],
        modifier: entry.kind,
        onOpen: () => onOpenItem(item.id),
        answer:
          entry.ai ??
          `I’m looking at ${item.name} for you. I only read what you can open.`,
      };
    }),
    ...agentWork.map((work): NeedRow => ({
      key: `agent-${work.id}`,
      kind: 'waiting',
      label: `${work.agent}: ${work.title}`,
      detail: `${work.ask ? 'Needs your answer' : 'Ready for your review'} · Agents · ${work.at}`,
      where: 'Agents',
      icon: <CreationOutlineIcon />,
      modifier: 'agent',
      onOpen: () => onOpenAgentWork?.(work.id),
      answer: work.detail
        ? `${work.agent}: ${work.detail}`
        : `${work.agent} is on it. Open it on the Agents page to answer.`,
    })),
  ].sort(
    (a, b) => ATTENTION_ORDER.indexOf(a.kind) - ATTENTION_ORDER.indexOf(b.kind),
  );
  const runs = visible.filter((item) => item.kind === 'run');

  // Widgets. The dashboard draws their titles and edit chrome.
  const [arranging, setArranging] = useState(false);
  // The bookmarks widget being edited, and whether to start on Add.
  const [editingBookmarks, setEditingBookmarks] = useState<{
    id: string;
    adding: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [allActivity, setAllActivity] = useState(false);
  const { sections, bookmarks, boards, bookmarkSizes } = layout;
  const setSections = (next: DashboardSection[]) =>
    onLayoutChange({ ...layout, sections: next });
  const canOpenBookmark = (bookmark: Bookmark) => {
    if (bookmark.kind === 'space') {
      const target = spaces.find((other) => other.id === bookmark.targetId);
      return Boolean(target && inSidebar(target, items, viewer));
    }
    if (bookmark.kind === 'item') {
      const target = items.find((other) => other.id === bookmark.targetId);
      return Boolean(target && canSeeItem(target, viewer));
    }
    return true;
  };
  const openBookmark = (bookmark: Bookmark) => {
    if (bookmark.kind === 'space' && bookmark.targetId)
      onOpenSpace(bookmark.targetId);
    if (bookmark.kind === 'item' && bookmark.targetId)
      onOpenItem(bookmark.targetId);
  };
  const viewerBoards = items.filter(
    (item) => item.kind === 'board' && canSeeItem(item, viewer),
  );

  const widgets: Record<string, DashboardItem> = {
    attention: {
      id: 'attention',
      title: 'Needs your attention',
      titleExtra:
        rows.length > 0 ? (
          <span className={styles['overview__count']}>{rows.length}</span>
        ) : undefined,
      body:
        contents.length === 0 ? (
          <EmptyState
            className={styles['overview__empty']}
            title="Nothing in this Space yet"
            titleLevel={3}
            description="Add the channels, pages, boards and runs that belong together. They show in the sidebar under this Space."
            action={
              editable
                ? { children: 'Add to Space', onClick: onAdd }
                : undefined
            }
          />
        ) : rows.length === 0 ? (
          <p className={styles['overview__quiet']}>
            Nothing needs you right now.
          </p>
        ) : (
          <>
            <div className={styles['overview__summary']}>
              <Icon glyph={<CreationOutlineIcon />} size="16" />
              <p className={styles['overview__summary-text']}>
                {summarize(rows)}
                <span className={styles['overview__summary-note']}>
                  Summarized by AI from what you can open
                </span>
              </p>
            </div>
            <div
              className={styles['overview__rows']}
              role="group"
              aria-label="Needs your attention"
            >
              {rows.map((row) => (
                <div key={row.key} className={styles['overview__need']}>
                  <MenuItem
                    className={styles[`overview__need--${row.modifier}`]}
                    label={row.label}
                    secondaryLabel={row.detail}
                    secondaryLabelPosition="below"
                    leadingVisual={<Icon glyph={row.icon} />}
                    onClick={row.onOpen}
                  />
                  {onAskAbout ? (
                    <span className={styles['overview__need-ask']}>
                      <AskAiButton
                        about={row.label}
                        onClick={() =>
                          onAskAbout({
                            title: row.label,
                            detail: row.detail,
                            kind: row.kind,
                            answer: row.answer,
                          })
                        }
                      />
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </>
        ),
    },
    runs: {
      id: 'runs',
      title: 'Playbook runs',
      aside: runs.length
        ? `${runs.filter((run) => run.run?.status !== 'finished').length} in progress`
        : undefined,
      body:
        runs.length === 0 ? (
          <p className={styles['overview__quiet']}>
            No playbook runs in this Space yet.
          </p>
        ) : (
          <div
            className={styles['overview__rows']}
            role="group"
            aria-label="Playbook runs"
          >
            {runs.map((run) => {
              const state = RUN_STATUS[run.run?.status ?? 'on-track'];
              const runOwner = run.run ? person(run.run.ownerId) : undefined;
              return (
                <MenuItem
                  key={run.id}
                  label={run.name}
                  secondaryLabel={
                    runOwner ? `${run.detail} · ${runOwner.name}` : run.detail
                  }
                  secondaryLabelPosition="below"
                  leadingVisual={<Icon glyph={<PlayOutlineIcon />} />}
                  trailingElement
                  trailingVisual={
                    <StatusPill color={state.color} label={state.label} />
                  }
                  onClick={() => onOpenItem(run.id)}
                />
              );
            })}
          </div>
        ),
    },
    members: {
      id: 'members',
      title: 'Members',
      aside: 'Can open this overview',
      body: (
        <>
          <ul className={styles['overview__people']}>
            {members.slice(0, 6).map((member) => (
              <li key={member.id} className={styles['overview__person']}>
                <UserAvatar src={member.avatar} alt="" size="24" />
                <span className={styles['overview__person-name']}>
                  {member.name}
                </span>
                {member.id === space.ownerId ? (
                  <Tag label="Owner" size="x-small" />
                ) : null}
              </li>
            ))}
          </ul>
          {members.length > 6 ? (
            <p className={styles['overview__more']}>
              and {members.length - 6} more
            </p>
          ) : null}
        </>
      ),
    },
    activity: {
      id: 'activity',
      title: 'Recent activity',
      body:
        recent.length === 0 ? (
          <p className={styles['overview__quiet']}>Nothing yet</p>
        ) : (
          <>
            <ul className={styles['overview__activity']}>
              {(allActivity ? recent : recent.slice(0, ACTIVITY_LIMIT)).map(
                (entry) => {
                  const who = person(entry.by);
                  const item = itemById(entry.itemId);
                  return (
                    <li key={entry.id} className={styles['overview__event']}>
                      <UserAvatar src={who.avatar} alt="" size="32" />
                      <div className={styles['overview__event-body']}>
                        <div className={styles['overview__event-head']}>
                          <span className={styles['overview__event-name']}>
                            {who.name}
                          </span>
                          <span className={styles['overview__event-time']}>
                            {entry.at}
                          </span>
                        </div>
                        <p className={styles['overview__event-text']}>
                          {entry.added
                            ? 'Added this to the Space'
                            : `${entry.text.charAt(0).toUpperCase()}${entry.text.slice(1)}`}
                          {item && !entry.added ? (
                            <>
                              {' in '}
                              <button
                                type="button"
                                className={styles['overview__event-link']}
                                onClick={() => onOpenItem(item.id)}
                              >
                                {item.name}
                              </button>
                            </>
                          ) : null}
                        </p>
                        {item ? (
                          <ActivityCard
                            preview={ACTIVITY_PREVIEW[entry.id]}
                            item={item}
                            onOpen={() => onOpenItem(item.id)}
                          />
                        ) : null}
                      </div>
                    </li>
                  );
                },
              )}
            </ul>
            {recent.length > ACTIVITY_LIMIT ? (
              <button
                type="button"
                className={styles['overview__view-all']}
                aria-expanded={allActivity}
                onClick={() => setAllActivity((on) => !on)}
              >
                {allActivity ? 'Show less' : `View all ${recent.length}`}
              </button>
            ) : null}
          </>
        ),
    },
  };

  Object.entries(bookmarks).forEach(([id, list]) => {
    const size = bookmarkSizes[id] ?? 'medium';
    const edit = () => setEditingBookmarks({ id, adding: false });
    widgets[id] = {
      id,
      title: 'Bookmarks',
      // Owners change bookmarks and their card style in one editor.
      aside:
        editable && list.length ? (
          <Button
            emphasis="tertiary"
            size="x-small"
            leadingIcon={<PencilOutlineIcon />}
            onClick={edit}
          >
            Edit
          </Button>
        ) : undefined,
      onEdit: editable ? edit : undefined,
      body: (
        <BookmarksWidget
          size={size}
          bookmarks={list.filter(canOpenBookmark)}
          spaceById={(target) => spaces.find((other) => other.id === target)}
          itemById={(target) => items.find((item) => item.id === target)}
          onOpen={openBookmark}
          onEdit={
            editable
              ? () => setEditingBookmarks({ id, adding: true })
              : undefined
          }
        />
      ),
    };
  });

  Object.entries(boards).forEach(([id, boardId]) => {
    const board = boardId
      ? items.find((item) => item.id === boardId)
      : undefined;
    const open = Boolean(board && canSeeItem(board, viewer));
    widgets[id] = {
      id,
      title: open && board ? board.name : 'Board',
      titleExtra:
        open && board ? <Tag label="Board" size="x-small" /> : undefined,
      aside:
        open && board ? (
          <button
            type="button"
            className={styles['overview__event-link']}
            onClick={() => onOpenItem(board.id)}
          >
            Open board
          </button>
        ) : undefined,
      actions:
        editable && board
          ? [
              {
                label: 'Show another board',
                glyph: <BullseyeArrowIcon />,
                onSelect: () =>
                  onLayoutChange({
                    ...layout,
                    boards: { ...boards, [id]: null },
                  }),
              },
            ]
          : undefined,
      body: (
        <BoardPreview
          board={open ? board : undefined}
          locked={Boolean(board) && !open}
          boards={viewerBoards}
          canEdit={editable}
          onLink={(next) =>
            onLayoutChange({ ...layout, boards: { ...boards, [id]: next } })
          }
        />
      ),
    };
  });

  const placed = (id: string) => Boolean(locate(sections, id));
  const addOptions: AddOption[] = [
    {
      key: 'bookmarks',
      label: 'Bookmarks',
      detail: 'Links, files, Spaces and boards, one click away',
      glyph: <BookmarkOutlineIcon />,
      onAdd: (spot) => {
        const id = `bookmarks-${Date.now()}`;
        onLayoutChange({
          ...layout,
          sections: placeAt(sections, id, spot),
          bookmarks: { ...bookmarks, [id]: [] },
          bookmarkSizes: { ...bookmarkSizes, [id]: 'medium' },
        });
      },
    },
    {
      key: 'board',
      label: 'Board preview',
      detail: 'Show a board in full, with its columns and cards',
      glyph: <BullseyeArrowIcon />,
      onAdd: (spot) => {
        const id = `board-${Date.now()}`;
        onLayoutChange({
          ...layout,
          sections: placeAt(sections, id, spot),
          boards: { ...boards, [id]: null },
        });
      },
    },
    ...(
      [
        [
          'attention',
          'Needs your attention',
          'Blockers, mentions and work waiting on you',
          <AlertCircleOutlineIcon key="a" />,
        ],
        [
          'runs',
          'Playbook runs',
          'Each run with its own status',
          <PlayOutlineIcon key="r" />,
        ],
        [
          'members',
          'Members',
          'Who can open this overview',
          <AccountMultipleOutlineIcon key="m" />,
        ],
        [
          'activity',
          'Recent activity',
          'What changed across this Space',
          <ClockOutlineIcon key="c" />,
        ],
      ] as const
    ).map(([id, label, detail, glyph]): AddOption => ({
      key: id,
      label,
      detail: placed(id) ? 'Already on this Space' : detail,
      glyph,
      disabled: placed(id),
      onAdd: (spot) => setSections(placeAt(sections, id, spot)),
    })),
  ];

  const removeWidget = (id: string) => {
    const nextBookmarks = { ...bookmarks };
    const nextBoards = { ...boards };
    const nextSizes = { ...bookmarkSizes };
    delete nextBookmarks[id];
    delete nextBoards[id];
    delete nextSizes[id];
    onLayoutChange({
      sections: withoutId(sections, id),
      bookmarks: nextBookmarks,
      boards: nextBoards,
      bookmarkSizes: nextSizes,
    });
  };

  const copyLink = () => {
    const link = `${window.location.origin}${window.location.pathname}#space=${space.id}`;
    void navigator.clipboard?.writeText(link).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };
  const menuOptions: SpaceMenuOption[] = [
    ...(editable
      ? [
          {
            key: 'dashboard',
            label: 'Edit dashboard',
            glyph: <ViewGridPlusOutlineIcon />,
            onSelect: () => setArranging(true),
          },
          {
            key: 'add',
            label: 'Add to Space',
            glyph: <PlusIcon />,
            onSelect: onAdd,
          },
          {
            key: 'invite',
            label: 'Invite people',
            glyph: <AccountPlusOutlineIcon />,
            onSelect: onInvite,
          },
          {
            key: 'statuses',
            label: 'Edit statuses',
            glyph: <PencilOutlineIcon />,
            onSelect: onEditStatuses,
          },
        ]
      : []),
    {
      key: 'copy',
      label: 'Copy link',
      glyph: <LinkVariantIcon />,
      onSelect: copyLink,
      dividerBefore: editable,
    },
    ...(manage
      ? [
          space.archived
            ? {
                key: 'restore',
                label: 'Restore Space',
                glyph: <RestoreIcon />,
                onSelect: onRestore,
                dividerBefore: true,
              }
            : {
                key: 'archive',
                label: 'Archive Space',
                glyph: <ArchiveOutlineIcon />,
                onSelect: onArchive,
                destructive: true,
                dividerBefore: true,
              },
        ]
      : []),
  ];

  return (
    <Scrollbar className={styles['overview__scroll']}>
      <div className={styles['overview']}>
        <header className={styles['overview__header']}>
          <div className={styles['overview__title-row']}>
            <SpaceTitleMenu name={space.name} options={menuOptions} />
            {space.archived ? (
              <Tag label="Archived" />
            ) : (
              <StatusPicker
                statuses={space.statuses}
                value={space.statusId}
                editable={editable}
                onChange={onStatus}
                onEdit={onEditStatuses}
              />
            )}
            {copied ? (
              <span className={styles['overview__copied']} role="status">
                Link copied
              </span>
            ) : null}
            {arranging ? (
              <div className={styles['overview__actions']}>
                <Button
                  emphasis="primary"
                  size="small"
                  onClick={() => setArranging(false)}
                >
                  Done editing
                </Button>
              </div>
            ) : editable ? (
              <div className={styles['overview__actions']}>
                <Button
                  emphasis="tertiary"
                  size="small"
                  leadingIcon={<AccountPlusOutlineIcon />}
                  onClick={onInvite}
                >
                  Invite
                </Button>
                <Button
                  emphasis="primary"
                  size="small"
                  leadingIcon={<PlusIcon />}
                  onClick={onAdd}
                >
                  Add to Space
                </Button>
              </div>
            ) : null}
          </div>
          {space.description ? (
            <p className={styles['overview__description']}>
              {space.description}
            </p>
          ) : null}
          <div className={styles['overview__meta']}>
            <span className={styles['overview__meta-item']}>
              <UserAvatar src={owner.avatar} alt="" size="20" />
              Created by {owner.name} · {space.created}
            </span>
            <span className={styles['overview__meta-item']}>
              <UserAvatarGroup
                size="20"
                max={4}
                avatars={members.map((member) => ({
                  key: member.id,
                  src: member.avatar,
                  name: member.name,
                }))}
              />
              {members.length} {members.length === 1 ? 'member' : 'members'}
            </span>
          </div>
        </header>

        {space.archived ? (
          <SectionNotice
            type="info"
            title="This Space is archived"
            description="It’s read-only and sits under Archived in the sidebar. Its channels, pages, boards and runs are unchanged."
            primaryButtonLabel={manage ? 'Restore' : undefined}
            onPrimaryAction={manage ? onRestore : undefined}
          />
        ) : status?.finished && manage ? (
          <SectionNotice
            type="hint"
            title={`This Space is ${status.label.toLowerCase()}`}
            description="Archive it to move it out of your Spaces. Nothing in it is deleted."
            primaryButtonLabel="Archive Space"
            onPrimaryAction={onArchive}
          />
        ) : null}

        <Dashboard
          quiet
          items={widgets}
          sections={sections}
          onSectionsChange={setSections}
          arranging={arranging}
          addOptions={addOptions}
          onRemove={removeWidget}
        />

        {hidden > 0 ? (
          <div className={styles['overview__hidden']}>
            <Icon glyph={<EyeOffOutlineIcon />} size="16" />
            {hidden === 1
              ? '1 item in this Space isn’t shared with you, so it’s left out here.'
              : `${hidden} items in this Space aren’t shared with you, so they’re left out here.`}
          </div>
        ) : null}
      </div>
      <EditBookmarksModal
        open={editingBookmarks !== null}
        startAdding={editingBookmarks?.adding}
        bookmarks={
          editingBookmarks ? (bookmarks[editingBookmarks.id] ?? []) : []
        }
        size={
          editingBookmarks
            ? (bookmarkSizes[editingBookmarks.id] ?? 'medium')
            : 'medium'
        }
        spaces={spaces.filter(
          (other) => other.id !== space.id && inSidebar(other, items, viewer),
        )}
        items={items.filter((item) => canSeeItem(item, viewer))}
        itemById={(target) => items.find((item) => item.id === target)}
        onClose={() => setEditingBookmarks(null)}
        onSave={(nextBookmarks, nextSize) => {
          if (!editingBookmarks) return;
          onLayoutChange({
            ...layout,
            bookmarks: { ...bookmarks, [editingBookmarks.id]: nextBookmarks },
            bookmarkSizes: {
              ...bookmarkSizes,
              [editingBookmarks.id]: nextSize,
            },
          });
          setEditingBookmarks(null);
        }}
      />
    </Scrollbar>
  );
}

/**
 * You're in something inside this Space but not a member of it. The
 * Space shows in your sidebar so you know where your item belongs, but the
 * overview stays closed.
 */
function LockedOverview({
  space,
  items,
  viewer,
  onOpenItem,
}: OverviewSceneProps) {
  const [requested, setRequested] = useState(false);
  const mine = itemsIn(items, space.id).filter((item) =>
    canSeeItem(item, viewer),
  );
  const owner = person(space.ownerId);
  const via = mine[0]
    ? `${mine[0].name}${mine.length > 1 ? ` and ${mine.length - 1} more` : ''}`
    : 'something it holds';
  return (
    <Scrollbar className={styles['overview__scroll']}>
      <div className={styles['overview']}>
        <EmptyState
          className={styles['overview__locked']}
          title="You can’t open this Space’s overview"
          description={`You see ${space.name} because you’re in ${via}. Ask ${owner.name}, who owns it, to invite you.`}
          action={{
            children: requested ? 'Request sent' : 'Request access',
            disabled: requested,
            onClick: () => setRequested(true),
          }}
        />
        {mine.length > 0 ? (
          <section
            className={styles['overview__panel']}
            aria-labelledby="overview-yours"
          >
            <div className={styles['overview__panel-header']}>
              <h2
                id="overview-yours"
                className={styles['overview__panel-title']}
              >
                What you can open here
              </h2>
            </div>
            <div className={styles['overview__groups']}>
              {mine.map((item) => (
                <MenuItem
                  key={item.id}
                  label={item.name}
                  secondaryLabel={`${KIND_LABEL[item.kind].one} · ${item.detail}`}
                  leadingVisual={<ItemGlyph item={item} />}
                  onClick={() => onOpenItem(item.id)}
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </Scrollbar>
  );
}
