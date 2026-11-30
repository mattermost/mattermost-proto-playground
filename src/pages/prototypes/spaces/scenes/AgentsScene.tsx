import { useMemo, useState } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { CardButton } from '@mattermost/compass-ui/components/card-button';
import { EmptyState } from '@mattermost/compass-ui/components/empty-state';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { SegmentedControl } from '@mattermost/compass-ui/components/segmented-control';
import { Select } from '@mattermost/compass-ui/components/select';
import { Tag } from '@mattermost/compass-ui/components/tag';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import AccountOutlineIcon from '@mattermost/compass-icons/components/account-outline';
import CheckCircleIcon from '@mattermost/compass-icons/components/check-circle';
import ClockOutlineIcon from '@mattermost/compass-icons/components/clock-outline';
import FileTextOutlineIcon from '@mattermost/compass-icons/components/file-text-outline';
import ForumOutlineIcon from '@mattermost/compass-icons/components/forum-outline';
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import PlayOutlineIcon from '@mattermost/compass-icons/components/play-outline';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import SourceBranchIcon from '@mattermost/compass-icons/components/source-branch';
import { AgentAvatar } from '../components/AgentAvatar';
import { ListeningTo } from '../components/ListeningTo';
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
  nowLabel,
  sendChat,
  waitingOnYou,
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

/** "Ops agent runs this Space and hands work to SITREP agent and Fuel watch." */
function teamLine(agents: SpaceAgent[]) {
  const lead = agents.find((agent) => agent.lead);
  if (!lead) {
    return `${agents.length} ${agents.length === 1 ? 'agent works' : 'agents work'} across runs, channels and pages.`;
  }
  const helpers = agents
    .filter((agent) => agent.reportsTo === lead.id)
    .map((agent) => agent.name);
  if (!helpers.length) return `${lead.name} runs this Space.`;
  const list =
    helpers.length > 1
      ? `${helpers.slice(0, -1).join(', ')} and ${helpers[helpers.length - 1]}`
      : helpers[0];
  return `${lead.name} runs this Space and hands work to ${list}.`;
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
}: AgentsSceneProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const [agentFilter, setAgentFilter] = useState<string | null>(null);
  // A new chat with this agent, before its first message.
  const [drafting, setDrafting] = useState<string | null>(null);
  const lead = agents.agents.find((agent) => agent.lead);
  const waiting = waitingOnYou(agents);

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

  const firstId = rows[0]
    ? rows[0].type === 'work'
      ? rows[0].item.id
      : rows[0].chat.id
    : null;
  const selectedId = drafting ? null : (focusId ?? firstId);
  const selectedWork = agents.work.find((item) => item.id === selectedId);
  const selectedChat = agents.chats.find((chat) => chat.id === selectedId);
  const agentOf = (id: string) => agents.agents.find((a) => a.id === id);

  const counts = {
    needs: waiting,
    working: agents.work.filter((item) => item.state === 'working').length,
    done: agents.work.filter((item) => item.state === 'done').length,
    chats: agents.chats.length,
  };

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
        meta={
          agents.agents.length
            ? `${teamLine(agents.agents)} ${
                waiting
                  ? `${waiting} ${waiting === 1 ? 'thing waits' : 'things wait'} on you.`
                  : 'Nothing waits on you.'
              }`
            : 'Agents you add here work across the runs, channels and pages in this Space.'
        }
        onOpenSpace={onOpenSpace}
        aside={
          agents.agents.length ? (
            <div className={styles['agents__actions']}>
              {lead ? (
                <Button
                  emphasis="tertiary"
                  size="small"
                  leadingIcon={<Icon glyph={<ForumOutlineIcon />} />}
                  onClick={() => startChat(lead.id)}
                >
                  New chat
                </Button>
              ) : null}
              <Button
                emphasis="primary"
                size="small"
                leadingIcon={<Icon glyph={<PlusIcon />} />}
                onClick={onAddAgent}
              >
                Add an agent
              </Button>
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
              <div className={styles['agents__filters']}>
                <SegmentedControl
                  aria-label="Show"
                  size="small"
                  value={filter}
                  onChange={(key) => setFilter(key as Filter)}
                  options={[
                    { key: 'all', label: 'All' },
                    { key: 'needs', label: `Needs you ${counts.needs}` },
                    { key: 'working', label: `Working ${counts.working}` },
                    { key: 'done', label: 'Done' },
                    { key: 'chats', label: `Chats ${counts.chats}` },
                  ]}
                />
                {agents.agents.length > 1 ? (
                  <Select
                    className={styles['agents__agent-filter']}
                    aria-label="Show work from"
                    size="small"
                    value={agentFilter ?? 'all'}
                    onChange={(value) =>
                      setAgentFilter(value === 'all' ? null : value)
                    }
                    options={[
                      { value: 'all', label: 'All agents' },
                      ...agents.agents.map((agent) => ({
                        value: agent.id,
                        label: agent.name,
                        leadingVisual: (
                          <AgentAvatar agent={agent} size="small" />
                        ),
                        secondaryLabel: roleOf(agent, agents.agents),
                      })),
                    ]}
                  />
                ) : null}
              </div>
              <Scrollbar>
                <div className={styles['agents__rows']}>
                  {rows.length === 0 ? (
                    <p className={styles['agents__none']}>Nothing here.</p>
                  ) : null}
                  {rows.map((row) => {
                    if (row.type === 'work') {
                      const agent = agentOf(row.item.agentId);
                      return (
                        <MenuItem
                          key={row.item.id}
                          className={styles['agents__row']}
                          label={row.item.title}
                          secondaryLabel={`${agent?.name ?? ''} · ${row.item.where.name} · ${row.item.updated}`}
                          leadingVisual={
                            agent ? (
                              <AgentAvatar agent={agent} size="medium" />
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
                            <AgentAvatar agent={agent} size="medium" />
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
      <Scrollbar>
        <div className={styles['agents__pane-body']}>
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
                <AgentAvatar agent={agent} size="small" />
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

          {item.question ? (
            <div
              className={`${styles['agents__callout']} ${styles['agents__callout--warning']}`}
            >
              <span className={styles['agents__callout-label']}>
                {agent?.name ?? 'The agent'} needs you
              </span>
              <p>{item.question.text}</p>
              <div className={styles['agents__callout-actions']}>
                {item.question.options.map((option) => (
                  <Button
                    key={option}
                    emphasis="tertiary"
                    size="small"
                    onClick={() => onAnswer(option)}
                  >
                    {option}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}

          {item.answered ? (
            <p className={styles['agents__note']}>
              {nameOf(item.answered.by, agents)} chose{' '}
              <strong>{item.answered.option}</strong>. {agent?.name} is setting
              it up.
            </p>
          ) : null}

          {item.result ? (
            <div className={styles['agents__callout']}>
              <span className={styles['agents__callout-label']}>
                {item.state === 'done' ? 'Posted' : 'Draft'}
              </span>
              <p>{item.result.text}</p>
              {item.state === 'ready' ? (
                <div className={styles['agents__callout-actions']}>
                  <Button emphasis="primary" size="small" onClick={onApprove}>
                    {item.result.approve}
                  </Button>
                </div>
              ) : item.outcome ? (
                <p className={styles['agents__note']}>{item.outcome}</p>
              ) : null}
            </div>
          ) : item.outcome && item.state === 'done' ? (
            <p className={styles['agents__note']}>{item.outcome}</p>
          ) : null}

          <section aria-label="Steps">
            <h3 className={styles['agents__subhead']}>Steps</h3>
            <ol className={styles['agents__steps']}>
              {item.steps.map((step) => (
                <li
                  key={step.label}
                  className={`${styles['agents__step']} ${
                    step.done ? styles['agents__step--done'] : ''
                  }`}
                >
                  <Icon
                    size="16"
                    glyph={
                      step.done ? <CheckCircleIcon /> : <ClockOutlineIcon />
                    }
                  />
                  <span>{step.label}</span>
                </li>
              ))}
            </ol>
          </section>

          {item.messages?.length ? (
            <section aria-label="Questions about this">
              <h3 className={styles['agents__subhead']}>
                Questions about this
              </h3>
              <Messages messages={item.messages} agents={agents} />
            </section>
          ) : null}
        </div>
      </Scrollbar>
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
      <Scrollbar>
        <div className={styles['agents__pane-body']}>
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
        </div>
      </Scrollbar>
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
