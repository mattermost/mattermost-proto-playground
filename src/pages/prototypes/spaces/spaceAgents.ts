/**
 * Agents working in a Space (stand-in data). One agent runs the Space: it
 * watches every run, channel and page, surfaces what needs a person, and
 * hands work to the other agents or assigns it to people. The others do one
 * job each. Chats people have with any of them stay with the Space.
 */
import type { UseCaseId } from './environments';
import type { SpacePack } from './spacePacks';

export type AgentState = 'working' | 'needs-input' | 'ready' | 'done';

/** Picks the glyph on the agent's tile. */
export type AgentGlyph = 'lead' | 'report' | 'watch' | 'records' | 'search';

/** Something an agent monitors across the workspace: a channel, or a topic. */
export interface AgentListen {
  kind: 'channel' | 'topic';
  name: string;
  private?: boolean;
}

export interface SpaceAgent {
  id: string;
  name: string;
  /** What it does, in a line. */
  job: string;
  glyph: AgentGlyph;
  /** The agent that runs the Space. */
  lead?: boolean;
  /** The person who added it. */
  addedBy: string;
  /** The agent it takes work from, usually the one that runs the Space. */
  reportsTo?: string;
  /** What it can read. */
  reads?: string;
  /** The channels and topics it is listening to across the workspace. */
  listens?: AgentListen[];
  /** Canned answers for the Ask panel, by kind of question. */
  replies?: { need?: string; summary?: string; who?: string };
}

export interface AgentWorkItem {
  id: string;
  agentId: string;
  title: string;
  state: AgentState;
  /** Where the work happens: a run, channel or page in the Space. */
  where: { kind: 'Run' | 'Channel' | 'Page' | 'Space'; name: string };
  updated: string;
  /** Set when the lead agent handed this to another agent. */
  handedBy?: string;
  /** A person the lead agent assigned to the work. */
  assignedTo?: string;
  steps: { label: string; done: boolean }[];
  /** What the agent needs from a person. */
  question?: { text: string; options: string[] };
  /** What it produced, waiting for review. */
  result?: { text: string; approve: string };
  /** What happened after it finished. */
  outcome?: string;
  /** The answer someone gave to the question. */
  answered?: { option: string; by: string };
  /** Questions people asked the agent about this piece of work. */
  messages?: AgentMessage[];
}

export interface AgentMessage {
  /** A person id or an agent id. */
  by: string;
  at: string;
  text: string;
  /** Sent in this session: plays in like a chat (typing, then the reply). */
  live?: boolean;
}

export interface AgentChat {
  id: string;
  agentId: string;
  title: string;
  /** People in the chat. Chats can have more than one person. */
  people: string[];
  updated: string;
  unread?: boolean;
  messages: AgentMessage[];
}

export interface SpaceAgents {
  agents: SpaceAgent[];
  work: AgentWorkItem[];
  chats: AgentChat[];
}

const BLUE_HARBOR: SpaceAgents = {
  agents: [
    {
      id: 'ops-agent',
      name: 'Ops agent',
      job: 'Watches every mission, incident and channel in BLUE HARBOR. Surfaces what needs a person and hands work to the other agents.',
      glyph: 'lead',
      lead: true,
      addedBy: 'jthomas',
      listens: [
        { kind: 'channel', name: 'ops-blue-harbor' },
        { kind: 'channel', name: 'msn-104-isr', private: true },
        { kind: 'topic', name: 'in-flight emergency' },
      ],
    },
    {
      id: 'sitrep-agent',
      reportsTo: 'ops-agent',
      name: 'SITREP agent',
      job: 'Drafts the SITREP every 6 hours from the missions and channels you can open.',
      glyph: 'report',
      addedBy: 'jthomas',
      listens: [
        { kind: 'channel', name: 'msn-102-cas' },
        { kind: 'topic', name: 'SITREP' },
      ],
    },
    {
      id: 'maint-agent',
      reportsTo: 'ops-agent',
      name: 'Maintenance agent',
      job: 'Pulls aircraft history and parts status from the maintenance board.',
      glyph: 'records',
      addedBy: 'admin',
      listens: [{ kind: 'topic', name: 'maintenance hold' }],
    },
    {
      id: 'fuel-agent',
      name: 'Fuel watch',
      job: 'Watches tanker fuel on track Alpha and warns below 20%.',
      glyph: 'watch',
      addedBy: 'ataylor',
      listens: [
        { kind: 'channel', name: 'msn-101-tanker' },
        { kind: 'topic', name: 'fuel below 20%' },
      ],
    },
  ],
  work: [
    {
      id: 'isr-gap',
      agentId: 'ops-agent',
      title: 'Cover the ISR gap while MSN-104 is down',
      state: 'needs-input',
      where: { kind: 'Run', name: 'MSN-104 ISR Orbit' },
      updated: '4 min ago',
      steps: [
        { label: 'Saw the in-flight emergency on MSN-104', done: true },
        { label: 'Checked which missions can reach the orbit', done: true },
        { label: 'Ask the lead which option to take', done: false },
        { label: 'Update the mission and tell the crews', done: false },
      ],
      question: {
        text: 'MSN-104 is off station for the in-flight emergency. MSN-102 can stretch its orbit by 40 minutes, or Planning can bring MSN-105 forward. Which should I set up?',
        options: ['Stretch MSN-102', 'Bring MSN-105 forward'],
      },
    },
    {
      id: 'sitrep-1800',
      agentId: 'sitrep-agent',
      title: 'SITREP 1800Z',
      state: 'ready',
      where: { kind: 'Page', name: 'SITREP 1800Z' },
      updated: '12 min ago',
      handedBy: 'ops-agent',
      steps: [
        { label: 'Read 4 missions, 3 incidents and 2 channels', done: true },
        { label: 'Drafted the SITREP', done: true },
        { label: 'A person reviews it', done: false },
      ],
      result: {
        text: 'Four missions on plan except MSN-104 (in-flight emergency, Maintenance has the jet). Divert at Kadena is 3 of 6. CSAR Standby has no crew brief yet.',
        approve: 'Approve and post',
      },
      outcome: 'Saved to Pages and posted a summary in ops-blue-harbor.',
    },
    {
      id: 'msn-104-history',
      agentId: 'maint-agent',
      title: 'Maintenance history for the MSN-104 jet',
      state: 'working',
      where: { kind: 'Channel', name: 'msn-104-isr' },
      updated: '2 min ago',
      handedBy: 'ops-agent',
      steps: [
        { label: 'Found the tail number in the ATO', done: true },
        { label: 'Reading the last 30 days of write-ups', done: false },
        { label: 'Post what it finds in msn-104-isr', done: false },
      ],
    },
    {
      id: 'csar-owner',
      agentId: 'ops-agent',
      title: 'Assigned the CSAR crew brief to Austin Arthur',
      state: 'done',
      where: { kind: 'Run', name: 'CSAR' },
      updated: '35 min ago',
      assignedTo: 'aarthur',
      steps: [
        { label: 'Found a task with no owner in CSAR', done: true },
        { label: 'Assigned it to the MSN-103 lead', done: true },
      ],
      outcome:
        'The CSAR task “Brief the CSAR crew” had no owner. Austin Arthur leads MSN-103, so it went to him.',
    },
    {
      id: 'fuel-alpha',
      agentId: 'fuel-agent',
      title: 'Tanker fuel on track Alpha',
      state: 'working',
      where: { kind: 'Run', name: 'MSN-101 Tanker Track Alpha' },
      updated: 'just now',
      steps: [
        { label: 'Reading fuel state every 10 minutes', done: true },
        { label: 'Warn below 20%', done: false },
      ],
    },
  ],
  chats: [
    {
      id: 'chat-isr',
      agentId: 'ops-agent',
      title: 'Can MSN-102 cover the ISR gap?',
      people: ['ataylor', 'jthomas'],
      updated: '8 min ago',
      unread: true,
      messages: [
        {
          by: 'jthomas',
          at: '1:42 PM',
          text: 'If MSN-104 stays down, can MSN-102 cover the orbit?',
        },
        {
          by: 'ops-agent',
          at: '1:42 PM',
          text: 'For 40 minutes. After that it needs the tanker, and track Alpha is already supporting the divert. I asked you both on the board which option to take.',
        },
        {
          by: 'ataylor',
          at: '1:44 PM',
          text: 'Hold that until Maintenance gives us a time.',
        },
      ],
    },
    {
      id: 'chat-overnight',
      agentId: 'ops-agent',
      title: 'What changed overnight?',
      people: ['ataylor'],
      updated: '6:05 AM',
      messages: [
        { by: 'ataylor', at: '6:04 AM', text: 'What changed overnight?' },
        {
          by: 'ops-agent',
          at: '6:05 AM',
          text: 'The ATO moved to v3. MSN-103 went from not started to planning. Two new posts in ops-blue-harbor need an answer from you.',
        },
      ],
    },
    {
      id: 'chat-format',
      agentId: 'sitrep-agent',
      title: 'SITREP format for coalition partners',
      people: ['rhull', 'ataylor'],
      updated: 'Yesterday',
      messages: [
        {
          by: 'rhull',
          at: '4:30 PM',
          text: 'Partners need the SITREP without mission numbers. Can you do a second version?',
        },
        {
          by: 'sitrep-agent',
          at: '4:30 PM',
          text: 'Yes. From the next one I’ll draft a partner version with missions named by role, and leave restricted runs out.',
        },
      ],
    },
  ],
};

const SOP_LIBRARY: SpaceAgents = {
  agents: [
    {
      id: 'library-agent',
      name: 'Library agent',
      job: 'Flags procedures past their review date and suggests who should review them.',
      glyph: 'lead',
      lead: true,
      addedBy: 'aarthur',
      listens: [{ kind: 'topic', name: 'procedures past review' }],
    },
  ],
  work: [
    {
      id: 'stale-sops',
      agentId: 'library-agent',
      title: 'Two procedures are past review',
      state: 'needs-input',
      where: { kind: 'Space', name: 'Air Ops SOP library' },
      updated: '1 hr ago',
      steps: [
        { label: 'Checked review dates on every page', done: true },
        { label: 'Ask who should review them', done: false },
      ],
      question: {
        text: '“Hot pit refuel” and “Divert airfield checklist” are past their 90-day review. Assign both to Jackson Thomas?',
        options: ['Assign to Jackson', 'Remind me next week'],
      },
    },
  ],
  chats: [],
};

const GLYPH_BY_TITLE: Record<string, AgentGlyph> = {
  SITREP: 'report',
  'Exercise SITREP': 'report',
  'Case summary': 'records',
  'Next procedure': 'search',
  'Sprint status': 'report',
};

/**
 * Other packs get a lead agent and the pack's own agent, with work drawn from
 * what already needs attention in the Space.
 */
function fromPack(pack: SpacePack): SpaceAgents {
  const leadId = 'lead-agent';
  const helperId = 'helper-agent';
  const firstRun = pack.runs[0];
  const attention = pack.attention[0];
  const channel = pack.channels[0]?.name ?? pack.primaryChannel;
  return {
    agents: [
      {
        id: leadId,
        name: `${pack.type} agent`,
        job: `Watches every run, channel and page in ${pack.shortName}. Surfaces what needs a person and hands work to the other agents.`,
        glyph: 'lead',
        lead: true,
        addedBy: pack.leadId,
        listens: [
          ...pack.channels.slice(0, 2).map((item) => ({
            kind: 'channel' as const,
            name: item.name,
            private: item.type === 'private',
          })),
          { kind: 'topic' as const, name: 'blocked work' },
        ],
      },
      {
        id: helperId,
        name: `${pack.agentTitle} agent`,
        reportsTo: leadId,
        job: `${pack.agentMeta}.`,
        glyph: GLYPH_BY_TITLE[pack.agentTitle] ?? 'report',
        addedBy: pack.leadId,
        listens: [{ kind: 'topic' as const, name: pack.agentTitle }],
      },
    ],
    work: [
      ...(attention
        ? [
            {
              id: `${attention.id}-agent`,
              agentId: leadId,
              title: `Find an owner for: ${attention.title}`,
              state: 'needs-input' as const,
              where: { kind: 'Space' as const, name: pack.shortName },
              updated: '6 min ago',
              steps: [
                { label: 'Saw it was stuck', done: true },
                { label: 'Ask who should take it', done: false },
              ],
              question: {
                text: `${attention.detail} Should I ask the run owner, or bring it to the ${pack.type.toLowerCase()} lead?`,
                options: ['Ask the run owner', 'Bring it to the lead'],
              },
            },
          ]
        : []),
      {
        id: 'helper-draft',
        agentId: helperId,
        title: pack.agentTitle,
        state: 'working',
        where: { kind: 'Channel', name: channel },
        updated: '3 min ago',
        handedBy: leadId,
        steps: [
          { label: 'Reading the channels you can open', done: true },
          { label: `Draft ${pack.agentTitle.toLowerCase()}`, done: false },
        ],
      },
      ...(firstRun
        ? [
            {
              id: 'run-watch',
              agentId: leadId,
              title: `Watching ${firstRun.title}`,
              state: 'working' as const,
              where: { kind: 'Run' as const, name: firstRun.title },
              updated: 'just now',
              steps: [
                { label: 'Reading task updates', done: true },
                { label: 'Flag anything that slips', done: false },
              ],
            },
          ]
        : []),
    ],
    chats: [],
  };
}

/**
 * The agent's latest message on a piece of work: the question it is waiting
 * on, or else the last step it finished (or the first it will take).
 */
export function latestMessage(item: AgentWorkItem): string {
  if (item.state === 'needs-input' && item.question) return item.question.text;
  const done = [...item.steps].reverse().find((step) => step.done);
  return (done ?? item.steps[0])?.label ?? item.title;
}

/** Everything the agents listen to, once each, with who listens. */
export function listeningTo(agents: SpaceAgent[]) {
  const seen = new Map<string, AgentListen & { by: string[] }>();
  for (const agent of agents) {
    for (const item of agent.listens ?? []) {
      const key = `${item.kind}:${item.name}`;
      const found = seen.get(key);
      if (found) found.by.push(agent.name);
      else seen.set(key, { ...item, by: [agent.name] });
    }
  }
  return [...seen.values()];
}

/** The agents for a fixture Space (by use case) or a created Space (by id). */
export function initialAgents(
  key: { useCase: UseCaseId; pack: SpacePack } | { spaceId: string },
): SpaceAgents {
  if ('spaceId' in key) {
    return key.spaceId === 'air-ops-sop'
      ? SOP_LIBRARY
      : { agents: [], work: [], chats: [] };
  }
  return key.useCase === 'a' ? BLUE_HARBOR : fromPack(key.pack);
}

/** "2:14 PM", for messages sent now. */
export function nowLabel() {
  return new Date().toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** How many items wait on a person. */
export function waitingOnYou(agents: SpaceAgents) {
  return agents.work.filter(
    (item) => item.state === 'needs-input' || item.state === 'ready',
  ).length;
}

export const STATE_LABEL: Record<AgentState, string> = {
  working: 'Working',
  'needs-input': 'Needs you',
  ready: 'Ready for review',
  done: 'Done',
};

export const STATE_TAG = {
  working: 'info',
  'needs-input': 'warning',
  ready: 'success',
  done: 'default',
} as const;

/** A canned reply, so chats feel alive in the prototype. */
export function agentReply(agent: SpaceAgent, question: string): string {
  const q = question.toLowerCase();
  const { replies } = agent;
  if (replies?.need && /need|attention|waiting|block|me\b/.test(q))
    return replies.need;
  if (replies?.summary && /summar|hours|changed|overnight|status/.test(q))
    return replies.summary;
  if (replies?.who && /who|owns|owner/.test(q)) return replies.who;
  const blueHarbor = agent.id === 'ops-agent';
  if (/need|attention|waiting|me\b/.test(q)) {
    if (!agent.lead) return 'Nothing waits on you from me right now.';
    return blueHarbor
      ? 'One call waits on you: how to cover the ISR gap while MSN-104 is down. The 1800Z SITREP is also ready for review.'
      : 'One item waits on you on the Agents page. Everything else is moving.';
  }
  if (/summar|hours|changed|overnight|status/.test(q)) {
    return blueHarbor
      ? 'In the last 6 hours: MSN-104 declared an in-flight emergency, the divert moved to 3 of 6, and CSAR got an owner. Everything else is on plan.'
      : 'In the last 6 hours nothing slipped. One item is stuck and waits on a person.';
  }
  if (/who/.test(q) && blueHarbor) {
    return 'Harper Stevens leads MSN-104. Casey Patel has the jet in Maintenance.';
  }
  return 'I’ll look across everything in this Space I can read and come back here. I only read what you can open.';
}

/** Answer an agent's question. It carries on with the work. */
export function answerWork(
  agents: SpaceAgents,
  workId: string,
  option: string,
  by: string,
): SpaceAgents {
  return {
    ...agents,
    work: agents.work.map((item) => {
      if (item.id !== workId) return item;
      let marked = false;
      return {
        ...item,
        state: 'working',
        updated: 'just now',
        answered: { option, by },
        question: undefined,
        steps: item.steps.map((step) => {
          if (marked || step.done) return step;
          marked = true;
          return { ...step, done: true };
        }),
      };
    }),
  };
}

/** Approve what an agent produced. */
export function approveWork(agents: SpaceAgents, workId: string): SpaceAgents {
  return {
    ...agents,
    work: agents.work.map((item) =>
      item.id === workId
        ? {
            ...item,
            state: 'done',
            updated: 'just now',
            steps: item.steps.map((step) => ({ ...step, done: true })),
          }
        : item,
    ),
  };
}

export interface NewAgent {
  job: string;
  name: string;
  reads: string;
  reportsTo?: string;
}

/** Add an agent. It starts on its job right away. */
export function addAgent(
  agents: SpaceAgents,
  input: NewAgent,
  by: string,
): { next: SpaceAgents; workId: string } {
  const id = `agent-${agents.agents.length + 1}-${Date.now()}`;
  const workId = `${id}-work`;
  const job = input.job.trim();
  const agent: SpaceAgent = {
    id,
    name: input.name.trim() || defaultAgentName(job),
    job,
    glyph: /draft|report|summar|sitrep|write/i.test(job)
      ? 'report'
      : /watch|warn|alert|monitor|track/i.test(job)
        ? 'watch'
        : /find|search|look/i.test(job)
          ? 'search'
          : 'records',
    addedBy: by,
    reportsTo: input.reportsTo,
    reads: input.reads,
  };
  const work: AgentWorkItem = {
    id: workId,
    agentId: id,
    title: job.length > 72 ? `${job.slice(0, 70).trimEnd()}…` : job,
    state: 'working',
    where: { kind: 'Space', name: scopeLabel(input.reads) },
    updated: 'just now',
    handedBy: input.reportsTo,
    steps: [
      { label: `Reading ${input.reads.toLowerCase()}`, done: true },
      { label: 'Start on the job', done: false },
      { label: 'Report back here', done: false },
    ],
  };
  return {
    next: {
      ...agents,
      agents: [...agents.agents, agent],
      work: [work, ...agents.work],
    },
    workId,
  };
}

/** A name from the job, e.g. "Draft the SITREP every 6 hours" → "SITREP agent". */
export function defaultAgentName(job: string) {
  const names: [RegExp, string][] = [
    [/sitrep/i, 'SITREP agent'],
    [/summar/i, 'Summary agent'],
    [/warn|watch|alert|monitor|behind/i, 'Watch agent'],
    [/owner|assign|triage/i, 'Triage agent'],
    [/draft|report|write/i, 'Report agent'],
    [/find|search|look up/i, 'Research agent'],
  ];
  return names.find(([pattern]) => pattern.test(job))?.[1] ?? 'New agent';
}

/** "Everything in this Space you can open" → "Whole Space". */
function scopeLabel(reads: string) {
  if (reads.startsWith('Everything')) return 'Whole Space';
  const rest = reads.replace(/^Only the /, '');
  return `${rest.charAt(0).toUpperCase()}${rest.slice(1)}`;
}

/** Send a message in a chat, or start one. The agent answers. */
export function sendChat(
  agents: SpaceAgents,
  target: { chatId: string } | { agentId: string },
  text: string,
  by: string,
  at: string,
  /** The agent's answer, when the caller already knows it. */
  replyText?: string,
): { next: SpaceAgents; chatId: string } {
  const existing =
    'chatId' in target
      ? agents.chats.find((chat) => chat.id === target.chatId)
      : undefined;
  const agentId =
    existing?.agentId ?? ('agentId' in target ? target.agentId : '');
  const agent = agents.agents.find((item) => item.id === agentId);
  const reply: AgentMessage[] = agent
    ? [
        {
          by: agent.id,
          at,
          text: replyText ?? agentReply(agent, text),
          live: true,
        },
      ]
    : [];
  const sent: AgentMessage = { by, at, text, live: true };
  if (existing) {
    const chat: AgentChat = {
      ...existing,
      updated: 'just now',
      unread: false,
      people: existing.people.includes(by)
        ? existing.people
        : [...existing.people, by],
      messages: [...existing.messages, sent, ...reply],
    };
    return {
      next: {
        ...agents,
        chats: [chat, ...agents.chats.filter((item) => item.id !== chat.id)],
      },
      chatId: chat.id,
    };
  }
  const chat: AgentChat = {
    id: `chat-${Date.now()}`,
    agentId,
    title: text.length > 60 ? `${text.slice(0, 58).trimEnd()}…` : text,
    people: [by],
    updated: 'just now',
    messages: [sent, ...reply],
  };
  return {
    next: { ...agents, chats: [chat, ...agents.chats] },
    chatId: chat.id,
  };
}

/** Ask an agent about one piece of its work. */
export function askAboutWork(
  agents: SpaceAgents,
  workId: string,
  text: string,
  by: string,
  at: string,
): SpaceAgents {
  return {
    ...agents,
    work: agents.work.map((item) => {
      if (item.id !== workId) return item;
      const agent = agents.agents.find((a) => a.id === item.agentId);
      return {
        ...item,
        messages: [
          ...(item.messages ?? []),
          { by, at, text, live: true },
          ...(agent
            ? [
                {
                  by: agent.id,
                  at,
                  text: agentReply(agent, text),
                  live: true,
                },
              ]
            : []),
        ],
      };
    }),
  };
}
