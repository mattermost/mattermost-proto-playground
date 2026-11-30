import { useMemo, useState, type ReactNode } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { SpaceItemHeader } from '../components/SpaceItemHeader';
import { Checkbox } from '@mattermost/compass-ui/components/checkbox';
import { Chip } from '@mattermost/compass-ui/components/chip';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { RightSidebarHeader } from '@mattermost/compass-ui/components/right-sidebar-header';
import { SegmentedControl } from '@mattermost/compass-ui/components/segmented-control';
import { RunBoard } from './RunBoard';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { Tag } from '@mattermost/compass-ui/components/tag';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { UserAvatarGroup } from '@mattermost/compass-ui/components/user-avatar-group';
import AccountMultipleOutlineIcon from '@mattermost/compass-icons/components/account-multiple-outline';
import AccountOutlineIcon from '@mattermost/compass-icons/components/account-outline';
import BookOutlineIcon from '@mattermost/compass-icons/components/book-outline';
import BullhornOutlineIcon from '@mattermost/compass-icons/components/bullhorn-outline';
import CalendarOutlineIcon from '@mattermost/compass-icons/components/calendar-outline';
import CheckIcon from '@mattermost/compass-icons/components/check';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import ClockOutlineIcon from '@mattermost/compass-icons/components/clock-outline';
import CloseIcon from '@mattermost/compass-icons/components/close';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import FlagOutlineIcon from '@mattermost/compass-icons/components/flag-outline';
import FormatListBulletedIcon from '@mattermost/compass-icons/components/format-list-bulleted';
import InformationOutlineIcon from '@mattermost/compass-icons/components/information-outline';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import LightningBoltOutlineIcon from '@mattermost/compass-icons/components/lightning-bolt-outline';
import LinkVariantIcon from '@mattermost/compass-icons/components/link-variant';
import OpenInNewIcon from '@mattermost/compass-icons/components/open-in-new';
import PencilOutlineIcon from '@mattermost/compass-icons/components/pencil-outline';
import PlayOutlineIcon from '@mattermost/compass-icons/components/play-outline';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import ProductChannelsIcon from '@mattermost/compass-icons/components/product-channels';
import TimelineTextOutlineIcon from '@mattermost/compass-icons/components/timeline-text-outline';
import type { RunActivityKind, RunDetail, RunItemState } from '../runDetails';
import type { PackRun } from '../spacePacks';
import { PEOPLE } from '../spacesData';
import styles from './RunScene.module.scss';

export interface RunSceneProps {
  run: PackRun;
  detail: RunDetail;
  /** The Space this run belongs to. The run doesn't repeat its status. */
  spaceName: string;
  /** Mission, workstream or cell the run serves, in the Space's words. */
  group?: { word: string; label: string };
  onOpenSpace: () => void;
}

const ACTIVITY_GLYPH: Record<RunActivityKind, ReactNode> = {
  checklist: <FormatListBulletedIcon />,
  summary: <PencilOutlineIcon />,
  update: <BullhornOutlineIcon />,
  owner: <AccountOutlineIcon />,
  started: <PlayOutlineIcon />,
};

/** Playbooks shows people by username. Fixture ids double as usernames. */
function Person({ id }: { id: string }) {
  const person = PEOPLE[id];
  if (!person) return null;
  return (
    <Chip size="small" leadingAvatar={{ src: person.avatar, alt: '' }}>
      @{id}
    </Chip>
  );
}

function avatars(ids: string[]) {
  return ids
    .filter((id) => PEOPLE[id])
    .map((id) => ({
      key: id,
      src: PEOPLE[id]!.avatar,
      name: PEOPLE[id]!.name,
    }));
}

function InfoRow({
  glyph,
  label,
  children,
}: {
  glyph: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className={styles['run-scene__info-row']}>
      <dt className={styles['run-scene__info-label']}>
        <Icon glyph={glyph} size="16" />
        {label}
      </dt>
      <dd className={styles['run-scene__info-value']}>{children}</dd>
    </div>
  );
}

/**
 * A playbook run as Playbooks shows it: a 56px header, summary, status
 * update, task sections and Finish in a centred column, and the Info panel
 * on the right.
 */
export default function RunScene({
  run,
  detail,
  spaceName,
  group,
  onOpenSpace,
}: RunSceneProps) {
  // Info sits beside the run when there's room, as in Playbooks.
  const [infoOpen, setInfoOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 1200,
  );
  const [following, setFollowing] = useState(true);
  // Checklists read as a list, or as a board with a column per checklist.
  const [view, setView] = useState<'list' | 'board'>('list');
  const [states, setStates] = useState<Record<string, RunItemState>>(() =>
    Object.fromEntries(
      detail.checklists.flatMap((list) =>
        list.items.map((item) => [item.id, item.state]),
      ),
    ),
  );
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const overdue = useMemo(
    () =>
      detail.checklists
        .flatMap((list) => list.items)
        .filter((item) => item.dueOverdue && states[item.id] === 'open').length,
    [detail, states],
  );

  const toggle = (id: string) =>
    setStates((prev) => ({
      ...prev,
      [id]: prev[id] === 'done' ? 'open' : 'done',
    }));

  return (
    <div
      className={`${styles['run-scene']} ${
        infoOpen ? styles['run-scene--info'] : ''
      }`}
    >
      <div className={styles['run-scene__main-wrap']}>
        <SpaceItemHeader
          glyph={<PlayOutlineIcon />}
          title={run.title}
          spaceName={spaceName}
          onOpenSpace={onOpenSpace}
          actions={
            <>
              <IconButton
                size="small"
                icon={<Icon glyph={<LightningBoltOutlineIcon />} />}
                aria-label="Run actions"
              />
              <IconButton
                size="small"
                icon={<Icon glyph={<LinkVariantIcon />} />}
                aria-label="Copy link to run"
              />
              <IconButton
                size="small"
                icon={<Icon glyph={<TimelineTextOutlineIcon />} />}
                aria-label="View timeline"
              />
              <IconButton
                size="small"
                icon={<Icon glyph={<InformationOutlineIcon />} />}
                aria-label="View info"
                toggled={infoOpen}
                onClick={() => setInfoOpen((open) => !open)}
              />
            </>
          }
        />
        <Scrollbar className={styles['run-scene__scroll']}>
          <main
            className={`${styles['run-scene__main']} ${
              view === 'board' ? styles['run-scene__main--wide'] : ''
            }`}
          >
            <section className={styles['run-scene__section']}>
              <div className={styles['run-scene__section-header']}>
                <h2 className={styles['run-scene__section-title']}>Summary</h2>
                {detail.summaryEdited ? (
                  <span className={styles['run-scene__muted']}>
                    Last edited {detail.summaryEdited}
                  </span>
                ) : null}
              </div>
              <p className={styles['run-scene__summary']}>
                {detail.summary || 'Add a run summary'}
              </p>
            </section>

            <section
              className={`${styles['run-scene__update']} ${
                detail.update.overdue
                  ? styles['run-scene__update--overdue']
                  : ''
              }`}
              aria-label="Status update"
            >
              <Icon glyph={<ClockOutlineIcon />} size="20" />
              <span>{detail.update.text}</span>
              <span className={styles['run-scene__update-time']}>
                {detail.update.time}
              </span>
              <div className={styles['run-scene__update-end']}>
                <Button emphasis="primary" size="small">
                  Post update
                </Button>
                <IconButton
                  size="small"
                  icon={<DotsHorizontalIcon />}
                  aria-label="More update options"
                />
              </div>
            </section>

            <section className={styles['run-scene__section']}>
              <div className={styles['run-scene__section-header']}>
                <h2 className={styles['run-scene__section-title']}>Tasks</h2>
                {overdue ? (
                  <Tag
                    label={`${overdue} ${overdue === 1 ? 'task' : 'tasks'} overdue`}
                    type="danger"
                    size="small"
                  />
                ) : null}
                <SegmentedControl
                  className={styles['run-scene__view']}
                  aria-label="Show tasks as"
                  size="small"
                  value={view}
                  onChange={(key) => setView(key as 'list' | 'board')}
                  options={[
                    { key: 'list', label: 'List' },
                    { key: 'board', label: 'Board' },
                  ]}
                />
              </div>

              {view === 'board' ? (
                <RunBoard
                  checklists={detail.checklists}
                  states={states}
                  onToggle={toggle}
                />
              ) : (
                detail.checklists.map((list) => {
                  const open = !collapsed[list.title];
                  const counted = list.items.filter(
                    (item) => states[item.id] !== 'skipped',
                  );
                  const listDone = counted.filter(
                    (item) => states[item.id] === 'done',
                  ).length;
                  const percent = counted.length
                    ? Math.round((listDone / counted.length) * 100)
                    : 0;
                  const listId = `run-list-${list.title.replace(/\s+/g, '-')}`;
                  return (
                    <div key={list.title} className={styles['run-scene__list']}>
                      <button
                        type="button"
                        className={styles['run-scene__list-header']}
                        aria-expanded={open}
                        aria-controls={listId}
                        onClick={() =>
                          setCollapsed((prev) => ({
                            ...prev,
                            [list.title]: open,
                          }))
                        }
                      >
                        <Icon
                          glyph={
                            open ? <ChevronDownIcon /> : <ChevronRightIcon />
                          }
                          size="16"
                        />
                        <span className={styles['run-scene__list-title']}>
                          {list.title}
                        </span>
                        <span className={styles['run-scene__list-count']}>
                          {listDone} / {counted.length} done
                        </span>
                      </button>
                      <div
                        className={styles['run-scene__list-progress']}
                        role="progressbar"
                        aria-label={`${list.title} progress`}
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <span
                          className={styles['run-scene__list-progress-fill']}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <div
                        id={listId}
                        className={`${styles['run-scene__collapse']} ${
                          open ? styles['run-scene__collapse--open'] : ''
                        }`}
                        aria-hidden={!open}
                      >
                        <div className={styles['run-scene__collapse-inner']}>
                          <ul className={styles['run-scene__items']}>
                            {list.items.map((item) => {
                              const state = states[item.id];
                              const closed = state !== 'open';
                              const by = item.assigneeId
                                ? PEOPLE[item.assigneeId]
                                : undefined;
                              return (
                                <li
                                  key={item.id}
                                  className={styles['run-scene__item']}
                                >
                                  <Checkbox
                                    className={styles['run-scene__check']}
                                    checked={state === 'done'}
                                    disabled={state === 'skipped' || !open}
                                    onChange={() => toggle(item.id)}
                                    aria-label={item.title}
                                  />
                                  <div
                                    className={styles['run-scene__item-main']}
                                  >
                                    <span
                                      className={`${styles['run-scene__item-title']} ${
                                        state === 'skipped'
                                          ? styles[
                                              'run-scene__item-title--skipped'
                                            ]
                                          : ''
                                      }`}
                                    >
                                      {item.title}
                                    </span>
                                    {item.description && !closed ? (
                                      <span
                                        className={
                                          styles['run-scene__item-description']
                                        }
                                      >
                                        {item.description}
                                      </span>
                                    ) : null}
                                    {item.note && !closed ? (
                                      <span
                                        className={
                                          styles['run-scene__item-note']
                                        }
                                      >
                                        {item.note}
                                      </span>
                                    ) : null}
                                    {closed ? (
                                      <span
                                        className={
                                          styles['run-scene__item-done']
                                        }
                                      >
                                        {by ? (
                                          <UserAvatar
                                            size="16"
                                            src={by.avatar}
                                            name={by.name}
                                            alt=""
                                          />
                                        ) : null}
                                        <Icon
                                          glyph={
                                            state === 'done' ? (
                                              <CheckIcon />
                                            ) : (
                                              <CloseIcon />
                                            )
                                          }
                                          size="12"
                                        />
                                        {state === 'done' ? 'Done' : 'Skipped'}{' '}
                                        {item.doneAt ?? 'just now'}
                                      </span>
                                    ) : item.assigneeId ||
                                      item.due ||
                                      item.command ? (
                                      <div
                                        className={
                                          styles['run-scene__item-meta']
                                        }
                                      >
                                        {item.assigneeId ? (
                                          <Person id={item.assigneeId} />
                                        ) : null}
                                        {item.due ? (
                                          <Chip
                                            size="small"
                                            error={item.dueOverdue}
                                            leadingIcon={
                                              <CalendarOutlineIcon />
                                            }
                                            className={
                                              item.dueOverdue
                                                ? styles[
                                                    'run-scene__due--overdue'
                                                  ]
                                                : undefined
                                            }
                                          >
                                            {item.due}
                                          </Chip>
                                        ) : null}
                                        {item.command ? (
                                          <code
                                            className={
                                              styles['run-scene__item-command']
                                            }
                                          >
                                            {item.command}
                                          </code>
                                        ) : null}
                                      </div>
                                    ) : null}
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                          <Button
                            emphasis="quaternary"
                            size="small"
                            className={styles['run-scene__add-task']}
                            leadingIcon={<Icon glyph={<PlusIcon />} />}
                            tabIndex={open ? undefined : -1}
                          >
                            Add a task
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              <Button
                emphasis="quaternary"
                size="medium"
                className={styles['run-scene__add-section']}
                leadingIcon={<Icon glyph={<PlusIcon />} />}
              >
                Add a section
              </Button>
            </section>

            <section
              className={styles['run-scene__finish']}
              aria-label="Finish run"
            >
              <Icon glyph={<FlagOutlineIcon />} size="20" />
              <span className={styles['run-scene__finish-text']}>
                Time to wrap up?
              </span>
              <Button emphasis="tertiary" size="medium">
                Finish
              </Button>
            </section>
          </main>
        </Scrollbar>
      </div>

      {infoOpen ? (
        <aside className={styles['run-scene__rhs']} aria-label="Run info">
          <RightSidebarHeader
            title="Info"
            secondaryTitle={run.title}
            onClose={() => setInfoOpen(false)}
          />
          <Scrollbar className={styles['run-scene__scroll']}>
            <div className={styles['run-scene__rhs-body']}>
              <div className={styles['run-scene__rhs-section']}>
                <div className={styles['run-scene__rhs-heading']}>
                  <h3 className={styles['run-scene__rhs-title']}>Overview</h3>
                  <Tag label={detail.sequence} size="small" />
                </div>
                <dl className={styles['run-scene__info']}>
                  <InfoRow glyph={<LayersOutlineIcon />} label="Space">
                    <Button emphasis="link" size="small" onClick={onOpenSpace}>
                      {spaceName}
                    </Button>
                  </InfoRow>
                  {group ? (
                    <InfoRow glyph={<FlagOutlineIcon />} label={group.word}>
                      {group.label}
                    </InfoRow>
                  ) : null}
                  <InfoRow glyph={<BookOutlineIcon />} label="Playbook">
                    <Button emphasis="link" size="small">
                      {detail.playbook}
                    </Button>
                  </InfoRow>
                  <InfoRow glyph={<AccountOutlineIcon />} label="Owner">
                    <Person id={run.ownerId} />
                  </InfoRow>
                  <InfoRow
                    glyph={<AccountMultipleOutlineIcon />}
                    label="Participants"
                  >
                    <UserAvatarGroup
                      size="24"
                      max={4}
                      avatars={avatars(detail.participantIds)}
                    />
                  </InfoRow>
                  <InfoRow glyph={<BullhornOutlineIcon />} label="Followers">
                    <Button
                      emphasis={following ? 'secondary' : 'tertiary'}
                      size="x-small"
                      onClick={() => setFollowing((value) => !value)}
                    >
                      {following ? 'Following' : 'Follow'}
                    </Button>
                    {detail.followerIds.length ? (
                      <UserAvatarGroup
                        size="24"
                        max={4}
                        avatars={avatars(detail.followerIds)}
                      />
                    ) : null}
                  </InfoRow>
                  <InfoRow glyph={<ProductChannelsIcon />} label="Channel">
                    <Button
                      emphasis="link"
                      size="small"
                      trailingIcon={<Icon glyph={<OpenInNewIcon />} />}
                    >
                      {detail.channel}
                    </Button>
                  </InfoRow>
                  <InfoRow glyph={<CalendarOutlineIcon />} label="Started">
                    {detail.started}
                  </InfoRow>
                </dl>
              </div>

              <div className={styles['run-scene__rhs-section']}>
                <div className={styles['run-scene__rhs-heading']}>
                  <h3 className={styles['run-scene__rhs-title']}>
                    Recent activity
                  </h3>
                  {detail.activity.length ? (
                    <Button emphasis="link" size="x-small">
                      View all
                    </Button>
                  ) : null}
                </div>
                {detail.activity.length ? (
                  <ol className={styles['run-scene__activity']}>
                    {detail.activity.map((event) => (
                      <li
                        key={event.at + event.text}
                        className={styles['run-scene__activity-item']}
                      >
                        <span className={styles['run-scene__activity-glyph']}>
                          <Icon glyph={ACTIVITY_GLYPH[event.kind]} size="16" />
                        </span>
                        <span className={styles['run-scene__activity-body']}>
                          <span className={styles['run-scene__muted']}>
                            {event.at}
                          </span>
                          <span>{event.text}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className={styles['run-scene__muted']}>No activity yet.</p>
                )}
              </div>
            </div>
          </Scrollbar>
        </aside>
      ) : null}
    </div>
  );
}
