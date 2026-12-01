import { useMemo, useState } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { CardButton } from '@mattermost/compass-ui/components/card-button';
import { EmptyState } from '@mattermost/compass-ui/components/empty-state';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { Dropdown } from '@mattermost/compass-ui/components/dropdown';
import { Tabs } from '@mattermost/compass-ui/components/tabs';
import { Tag } from '@mattermost/compass-ui/components/tag';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import AccountOutlineIcon from '@mattermost/compass-icons/components/account-outline';
import FileTextOutlineIcon from '@mattermost/compass-icons/components/file-text-outline';
import ForumOutlineIcon from '@mattermost/compass-icons/components/forum-outline';
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import PlayOutlineIcon from '@mattermost/compass-icons/components/play-outline';
import SourceBranchIcon from '@mattermost/compass-icons/components/source-branch';
import { AgentAvatar } from '../components/AgentAvatar';
import { ListeningTo } from '../components/ListeningTo';
import { Menu } from '../components/BoardToolbar';
import { ChatScroll } from '../components/ChatScroll';
import { WorkConversation } from '../components/WorkConversation';
import { AgentChatBox } from '../components/AgentChatBox';
import { AgentMessages as Messages } from '../components/AgentMessages';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import { SpaceChildHeader } from '../components/SpaceChildHeader';
import {
  STATE_LABEL,
  STATE_TAG,
  answerWork,
  approveWork,
  askAboutWork,
  latestMessage,
  nowLabel,
  sendChat,
  type AgentChat,
  type AgentWorkItem,
  type SpaceAgent,
  type SpaceAgents,
} from '../spaceAgents';
import { ME, PEOPLE } from '../spacesData';
import styles from './AgentsScene.module.scss';

type Filter = 'all' | 'needs' | 'working' | 'done' | 'chats';

type Row =
  { type: 'work'; item: AgentWorkItem } | { type: 'chat'; chat: AgentChat };

const ORDER = { 'needs-input': 0, ready: 1, working: 2, done: 3 } as const;

const WHERE_GLYPH = {
  Run: <PlayOutlineIcon />,
  Channel: <GlobeIcon />,
  Page: <FileTextOutlineIcon />,
  Space: <LayersOutlineIcon />,
};

export interface AgentsSceneProps {
  spaceName: string;
  agents: SpaceAgents;
  onChange: (next: SpaceAgents) => void;
  /** The work item or chat to show. */
  focusId: string | null;
  onFocus: (id: string | null) => void;
  onAddAgent: () => void;
  onOpenSpace: () => void;
  /**
   * One list in sections (Needs you, Working, Chats, Done), with no filter
   * tabs or agent picker. For Spaces with only a few agents.
   */
  grouped?: boolean;
}

function nameOf(id: string, agents: SpaceAgent[]) {
  if (id === ME.id) return 'You';
  return (
    agents.find((agent) => agent.id === id)?.name ?? PEOPLE[id]?.name ?? id
  );
}

/** "You, Jackson Thomas and Ops agent". */
function peopleLine(chat: AgentChat, agents: SpaceAgent[]) {
  const names = [
    ...chat.people.map((id) => nameOf(id, agents)),
    nameOf(chat.agentId, agents),
  ];
  return names.length > 1
    ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
    : names[0];
}

/** What an agent does in the Space, for the agent picker. */
function roleOf(agent: SpaceAgent, agents: SpaceAgent[]) {
  if (agent.lead) return 'Runs this Space';
  if (agent.reportsTo)
    return `Takes work from ${nameOf(agent.reportsTo, agents)}`;
  return `Added by ${nameOf(agent.addedBy, agents)}`;
}

/**
 * Agents in a Space, as an inbox. The header says which agent runs the Space
 * and who it hands work to. The list mixes their work with the chats people had
 * with them, things that wait on you first. Agents work across runs, channels
 * and pages, so this is the one place to follow them without visiting each.
 */
export default function AgentsScene({
  spaceName,
  agents,
  onChange,
  focusId,
  onFocus,
  onAddAgent,
  onOpenSpace,
  grouped = false,
}: AgentsSceneProps) {
  const [tab, setFilter] = useState<Filter>('all');
  // Sections show everything, so no tab applies.
  const filter: Filter = grouped ? 'all' : tab;
  const [agentFilter, setAgentFilter] = useState<string | null>(null);
  // A new chat with this agent, before its first message.
  const [drafting, setDrafting] = useState<string | null>(null);
  const lead = agents.agents.find((agent) => agent.lead);

  const rows = useMemo(() => {
    const byAgent = <T extends { agentId: string }>(items: T[]) =>
      agentFilter
        ? items.filter((item) => item.agentId === agentFilter)
        : items;
    const work: Row[] = byAgent(agents.work)
      .filter((item) => {
        if (filter === 'chats') return false;
        if (filter === 'needs')
          return item.state === 'needs-input' || item.state === 'ready';
        if (filter === 'working') return item.state === 'working';
        if (filter === 'done') return item.state === 'done';
        return true;
      })
      .sort((a, b) => ORDER[a.state] - ORDER[b.state])
      .map((item) => ({ type: 'work', item }));
    const chats: Row[] =
      filter === 'all' || filter === 'chats'
        ? byAgent(agents.chats).map((chat) => ({ type: 'chat', chat }))
        : [];
    return [...work, ...chats];
  }, [agents, filter, agentFilter]);

  // The same rows, split into sections, when `grouped`.
  const sections = grouped
    ? [
        {
          label: 'Needs you',
          rows: rows.filter(
            (row) =>
              row.type === 'work' &&
              (row.item.state === 'needs-input' || row.item.state === 'ready'),
          ),
        },
        {
          label: 'Working',
          rows: rows.filter(
            (row) => row.type === 'work' && row.item.state === 'working',
          ),
        },
        { label: 'Chats', rows: rows.filter((row) => row.type === 'chat') },
        {
          label: 'Done',
          rows: rows.filter(
            (row) => row.type === 'work' && row.item.state === 'done',
          ),
        },
      ].filter((section) => section.rows.length > 0)
    : [{ label: '', rows }];

  const first = sections[0]?.rows[0];
  const firstId = first
    ? first.type === 'work'
      ? first.item.id
      : first.chat.id
    : null;
  const selectedId = drafting ? null : (focusId ?? firstId);
  const selectedWork = agents.work.find((item) => item.id === selectedId);
  const selectedChat = agents.chats.find((chat) => chat.id === selectedId);
  const agentOf = (id: string) => agents.agents.find((a) => a.id === id);

  const startChat = (agentId: string) => {
    setDrafting(agentId);
    onFocus(null);
  };

  return (
    <div className={styles['agents']}>
      <SpaceChildHeader
        spaceName={spaceName}
        glyph={<CreationOutlineIcon />}
        title="Agents"
        onOpenSpace={onOpenSpace}
        aside={
          agents.agents.length ? (
            <div className={styles['agents__actions']}>
              {lead ? (
                <Button
                  emphasis="primary"
                  size="small"
                  leadingIcon={<Icon glyph={<ForumOutlineIcon />} />}
                  onClick={() => startChat(lead.id)}
                >
                  New chat
                </Button>
              ) : null}
            </div>
          ) : null
        }
      />

      {agents.agents.length === 0 ? (
        <div className={styles['agents__empty']}>
          <EmptyState
            title="No agents in this Space yet"
            description="Add an agent and tell it what to do. It works across everything here that you can open, and reports back on this page."
            action={{
              children: 'Add an agent',
              emphasis: 'primary',
              onClick: onAddAgent,
            }}
          />
        </div>
      ) : (
        <>
          <div className={styles['agents__listening']}>
            <ListeningTo
              inline
              max={5}
              agents={
                agentFilter
                  ? agents.agents.filter((agent) => agent.id === agentFilter)
                  : agents.agents
              }
            />
          </div>
          <div className={styles['agents__panes']}>
            <section
              className={styles['agents__list']}
              aria-label="Agent work and chats"
            >
              {grouped ? null : (
                <div className={styles['agents__filters']}>
                  <Tabs
                    appearance="underlined"
                    aria-label="Show"
                    controls={
                      agents.agents.length > 1 ? (
                        <Menu
                          align="end"
                          trigger={(open, toggle) => (
                            <Dropdown
                              size="small"
                              isOpen={open}
                              aria-label="Show work from"
                              aria-haspopup="menu"
                              aria-expanded={open}
                              onClick={toggle}
                            >
                              {agentFilter
                                ? (agentOf(agentFilter)?.name ?? 'All agents')
                                : 'All agents'}
                            </Dropdown>
                          )}
                        >
                          {(close) => (
                            <>
                              <MenuItem
                                role="menuitemradio"
                                aria-checked={!agentFilter}
                                label="All agents"
                                leadingElement={false}
                                trailingElement={!agentFilter}
                                onClick={() => {
                                  setAgentFilter(null);
                                  close();
                                }}
                              />
                              {agents.agents.map((agent) => (
                                <MenuItem
                                  key={agent.id}
                                  role="menuitemradio"
                                  aria-checked={agentFilter === agent.id}
                                  label={agent.name}
                                  secondaryLabel={roleOf(agent, agents.agents)}
                                  leadingVisual={
                                    <AgentAvatar
                                      agent={agent}
                                      size="small"
                                      plain
                                    />
                                  }
                                  trailingElement={agentFilter === agent.id}
                                  onClick={() => {
                                    setAgentFilter(agent.id);
                                    close();
                                  }}
                                />
                              ))}
                            </>
                          )}
                        </Menu>
                      ) : undefined
                    }
                    activeKey={filter}
                    onChange={(key) => setFilter(key as Filter)}
                    tabs={[
                      { key: 'all', label: 'All' },
                      { key: 'working', label: 'Working' },
                      { key: 'done', label: 'Done' },
                    ]}
                  />
                </div>
              )}
              <Scrollbar>
                <div className={styles['agents__rows']}>
                  {rows.length === 0 ? (
                    <p className={styles['agents__none']}>Nothing here.</p>
                  ) : null}
                  {sections.map((section) => (
                    <div
                      key={section.label || 'all'}
                      role={section.label ? 'group' : undefined}
                      aria-label={section.label || undefined}
                      className={styles['agents__section']}
                    >
                      {section.label ? (
                        <p className={styles['agents__section-head']}>
                          {section.label} {section.rows.length}
                        </p>
                      ) : null}
                      {section.rows.map((row) => {
                        if (row.type === 'work') {
                          const agent = agentOf(row.item.agentId);
                          return (
                            <MenuItem
                              key={row.item.id}
                              className={styles['agents__row']}
                              label={row.item.title}
                              secondaryLabel={`${agent?.name ?? 'Agent'}: ${latestMessage(row.item)}`}
                              leadingVisual={
                                agent ? (
                                  <AgentAvatar
                                    agent={agent}
                                    size="medium"
                                    plain
                                  />
                                ) : undefined
                              }
                              trailingElement
                              trailingVisual={
                                <Tag
                                  label={STATE_LABEL[row.item.state]}
                                  type={STATE_TAG[row.item.state]}
                                  size="x-small"
                                />
                              }
                              active={selectedId === row.item.id}
                              aria-current={selectedId === row.item.id}
                              onClick={() => {
                                setDrafting(null);
                                onFocus(row.item.id);
                              }}
                            />
                          );
                        }
                        const agent = agentOf(row.chat.agentId);
                        const last =
                          row.chat.messages[row.chat.messages.length - 1];
                        return (
                          <MenuItem
                            key={row.chat.id}
                            className={styles['agents__row']}
                            label={row.chat.title}
                            secondaryLabel={`${peopleLine(row.chat, agents.agents)} · ${
                              last
                                ? last.text.length > 64
                                  ? `${last.text.slice(0, 62).trimEnd()}…`
                                  : last.text
                                : ''
                            }`}
                            leadingVisual={
                              agent ? (
                                <AgentAvatar
                                  agent={agent}
                                  size="medium"
                                  plain
                                />
                              ) : undefined
                            }
                            trailingElement
                            trailingVisual={
                              <span className={styles['agents__time']}>
                                <Icon glyph={<ForumOutlineIcon />} size="12" />
                                {row.chat.updated}
                              </span>
                            }
                            mentionCount={row.chat.unread ? 1 : undefined}
                            active={selectedId === row.chat.id}
                            aria-current={selectedId === row.chat.id}
                            onClick={() => {
                              setDrafting(null);
                              onFocus(row.chat.id);
                            }}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </Scrollbar>
            </section>

            <section className={styles['agents__detail']} aria-live="polite">
              {drafting ? (
                <ChatDetail
                  agents={agents.agents}
                  agent={agentOf(drafting)}
                  onPickAgent={setDrafting}
                  onSend={(text) => {
                    const { next, chatId } = sendChat(
                      agents,
                      { agentId: drafting },
                      text,
                      ME.id,
                      nowLabel(),
                    );
                    onChange(next);
                    setDrafting(null);
                    onFocus(chatId);
                  }}
                />
              ) : selectedWork ? (
                <WorkDetail
                  key={selectedWork.id}
                  item={selectedWork}
                  agents={agents.agents}
                  onAnswer={(option) => {
                    // Keep this item open: the list re-sorts once it moves on.
                    onFocus(selectedWork.id);
                    onChange(
                      answerWork(agents, selectedWork.id, option, ME.id),
                    );
                  }}
                  onApprove={() => {
                    onFocus(selectedWork.id);
                    onChange(approveWork(agents, selectedWork.id));
                  }}
                  onAsk={(text) => {
                    onFocus(selectedWork.id);
                    onChange(
                      askAboutWork(
                        agents,
                        selectedWork.id,
                        text,
                        ME.id,
                        nowLabel(),
                      ),
                    );
                  }}
                />
              ) : selectedChat ? (
                <ChatDetail
                  key={selectedChat.id}
                  chat={selectedChat}
                  agents={agents.agents}
                  agent={agentOf(selectedChat.agentId)}
                  onSend={(text) =>
                    onChange(
                      sendChat(
                        agents,
                        { chatId: selectedChat.id },
                        text,
                        ME.id,
                        nowLabel(),
                      ).next,
                    )
                  }
                />
              ) : (
                <p className={styles['agents__none']}>
                  Pick something on the left.
                </p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function WorkDetail({
  item,
  agents,
  onAnswer,
  onApprove,
  onAsk,
}: {
  item: AgentWorkItem;
  agents: SpaceAgent[];
  onAnswer: (option: string) => void;
  onApprove: () => void;
  onAsk: (text: string) => void;
}) {
  const agent = agents.find((a) => a.id === item.agentId);
  const handedBy = item.handedBy
    ? agents.find((a) => a.id === item.handedBy)
    : undefined;
  const assignee = item.assignedTo ? PEOPLE[item.assignedTo] : undefined;
  return (
    <div className={styles['agents__pane']}>
      <ChatScroll
        bodyClassName={styles['agents__pane-body']}
        watch={`${item.id}:${item.state}:${item.messages?.length ?? 0}:${item.steps.filter((step) => step.done).length}`}
      >
        <>
          <div className={styles['agents__title-row']}>
            <h2 className={styles['agents__title']}>{item.title}</h2>
            <Tag
              label={STATE_LABEL[item.state]}
              type={STATE_TAG[item.state]}
              size="x-small"
            />
          </div>
          <ul className={styles['agents__facts']}>
            {agent ? (
              <li>
                <AgentAvatar agent={agent} size="small" plain round />
                <strong>{agent.name}</strong>
                <span>· {item.updated}</span>
              </li>
            ) : null}
            <li>
              <Icon glyph={WHERE_GLYPH[item.where.kind]} size="16" />
              <span>
                In <strong>{item.where.name}</strong>
              </span>
            </li>
            {handedBy ? (
              <li>
                <Icon glyph={<SourceBranchIcon />} size="16" />
                <span>
                  Handed over by <strong>{handedBy.name}</strong>
                </span>
              </li>
            ) : null}
            {assignee ? (
              <li>
                <Icon glyph={<AccountOutlineIcon />} size="16" />
                <span>
                  Assigned to <strong>{assignee.name}</strong>
                </span>
                <UserAvatar
                  src={assignee.avatar}
                  alt={assignee.name}
                  size="20"
                />
              </li>
            ) : null}
          </ul>

          <WorkConversation
            item={item}
            agents={agents}
            onAnswer={onAnswer}
            onApprove={onApprove}
          />
        </>
      </ChatScroll>
      <div className={styles['agents__composer']}>
        <AgentChatBox
          placeholder={`Ask ${agent?.name ?? 'the agent'} about this`}
          label={`Ask ${agent?.name ?? 'the agent'} about this`}
          onSend={onAsk}
        />
      </div>
    </div>
  );
}

function ChatDetail({
  chat,
  agents,
  agent,
  onSend,
  onPickAgent,
}: {
  chat?: AgentChat;
  agents: SpaceAgent[];
  agent?: SpaceAgent;
  onSend: (text: string) => void;
  /** Set for a new chat, so you can pick which agent to talk to. */
  onPickAgent?: (agentId: string) => void;
}) {
  return (
    <div className={styles['agents__pane']}>
      <ChatScroll
        bodyClassName={styles['agents__pane-body']}
        watch={`${chat?.id ?? 'new'}:${chat?.messages.length ?? 0}`}
      >
        <>
          {chat ? (
            <>
              <div className={styles['agents__title-row']}>
                <h2 className={styles['agents__title']}>{chat.title}</h2>
              </div>
              <p className={styles['agents__note']}>
                {peopleLine(chat, agents)}. Everyone in the Space can open this
                chat.
              </p>
              <Messages messages={chat.messages} agents={agents} />
            </>
          ) : (
            <>
              <div className={styles['agents__title-row']}>
                <h2 className={styles['agents__title']}>New chat</h2>
              </div>
              <p className={styles['agents__note']}>
                The chat stays with this Space, so others can pick it up.
              </p>
              {onPickAgent ? (
                <div
                  className={styles['agents__pick']}
                  role="radiogroup"
                  aria-label="Agent"
                >
                  {agents.map((item) => (
                    <CardButton
                      key={item.id}
                      icon={<AgentAvatar agent={item} />}
                      title={item.name}
                      description={item.job}
                      selected={agent?.id === item.id}
                      role="radio"
                      aria-checked={agent?.id === item.id}
                      onClick={() => onPickAgent(item.id)}
                    />
                  ))}
                </div>
              ) : null}
            </>
          )}
        </>
      </ChatScroll>
      <div className={styles['agents__composer']}>
        <AgentChatBox
          placeholder={`Message ${agent?.name ?? 'the agent'}`}
          label={`Message ${agent?.name ?? 'the agent'}`}
          onSend={onSend}
        />
      </div>
    </div>
  );
}
