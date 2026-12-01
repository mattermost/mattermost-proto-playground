/**
 * Agents for the basic Spaces prototype. Same shape as the full prototype's
 * agents, so its Ask panel and Agents page work unchanged. Stand-in data.
 */
import type { SpaceAgents } from '../spaces/spaceAgents';
import type { AttentionKind } from './spacesBasicData';

export const ASK_SUGGESTIONS = [
  'What needs me right now?',
  'What changed since this morning?',
  'Who owns what?',
];

/** Starter questions for a row, by kind. */
export const ASK_ABOUT_SUGGESTIONS: Record<AttentionKind, string[]> = {
  blocking: [
    'Why is this blocked?',
    'Who can unblock it?',
    'What should I do first?',
  ],
  mention: [
    'Summarize the thread',
    'What should I reply?',
    'What do I need to know?',
  ],
  waiting: [
    'What do I need to do?',
    'Summarize it for me',
    'Is anything else waiting on this?',
  ],
};

const EMPTY: SpaceAgents = { agents: [], work: [], chats: [] };

export const INITIAL_AGENTS: Record<string, SpaceAgents> = {
  spray: {
    agents: [
      {
        id: 'response-agent',
        name: 'Response agent',
        job: 'Watches every channel, page, board and run in Credential spray response. Surfaces what’s blocking and hands work to the other agents.',
        glyph: 'lead',
        lead: true,
        addedBy: 'ataylor',
        replies: {
          need: 'Two things block this Space: the letter to affected users is waiting on legal, and account resets are a day late. Koen also needs your approval to block a range in spray-ir-leads.',
          summary:
            'Since this morning: Koen found 3 new source IPs, Mary finished blocking spraying IPs at the edge, and 14 accounts still need a reset. Legal hasn’t signed off on the letter yet.',
          who: 'Jackson Thomas runs containment. Mary Cruz owns account resets. You own notifying affected users. Koen Chegg tracks the source IPs.',
        },
      },
      {
        id: 'accounts-agent',
        reportsTo: 'response-agent',
        name: 'Accounts agent',
        job: 'Tracks which accounts still need a reset and nudges their owners.',
        glyph: 'watch',
        addedBy: 'jthomas',
      },
      {
        id: 'brief-agent',
        reportsTo: 'response-agent',
        name: 'Briefing agent',
        job: 'Drafts the daily brief for leadership from what you can open.',
        glyph: 'report',
        addedBy: 'ataylor',
      },
    ],
    work: [
      {
        id: 'exec-resets',
        agentId: 'accounts-agent',
        title: 'Reset the 6 executive accounts',
        state: 'needs-input',
        where: { kind: 'Run', name: 'Reset compromised accounts' },
        updated: '10 min ago',
        handedBy: 'response-agent',
        steps: [
          { label: 'Found 14 accounts that still need a reset', done: true },
          { label: 'Reset the 8 staff accounts', done: true },
          { label: 'Ask when to reset the executive accounts', done: false },
          { label: 'Reset them and tell their assistants', done: false },
        ],
        question: {
          text: '6 of the remaining accounts belong to executives, and 2 are traveling. Reset them now, or wait until 5 PM when their assistants are on hand?',
          options: ['Reset now', 'Wait until 5 PM'],
        },
      },
      {
        id: 'daily-brief',
        agentId: 'brief-agent',
        title: 'Daily brief for Alex Reid',
        state: 'ready',
        where: { kind: 'Space', name: 'Credential spray response' },
        updated: '25 min ago',
        handedBy: 'response-agent',
        steps: [
          { label: 'Read 3 channels, 1 board and 3 runs', done: true },
          { label: 'Drafted the brief', done: true },
          { label: 'A person reviews it', done: false },
        ],
        result: {
          text: 'Edge blocking is done and no new successful logins since 6 AM. 14 accounts still need a reset (6 executives). The letter to affected users is waiting on legal.',
          approve: 'Send to Alex Reid',
        },
        outcome: 'Sent to Alex Reid and saved to Investigation notes.',
      },
      {
        id: 'ip-match',
        agentId: 'response-agent',
        title: 'Match the new source IPs against threat intel',
        state: 'working',
        where: { kind: 'Channel', name: 'spray-ir-leads' },
        updated: '3 min ago',
        steps: [
          { label: 'Collected 3 new IPs from spray-ir-leads', done: true },
          { label: 'Checking them against known campaigns', done: false },
          { label: 'Post what it finds in spray-ir-leads', done: false },
        ],
      },
      {
        id: 'timeline-day1',
        agentId: 'response-agent',
        title: 'Wrote up the day 1 timeline',
        state: 'done',
        where: { kind: 'Page', name: 'Investigation notes' },
        updated: 'Yesterday',
        steps: [
          { label: 'Read the first 24 hours of spray-response', done: true },
          { label: 'Wrote the Day 1 page', done: true },
        ],
        outcome: 'Saved as Timeline › Day 1 in Investigation notes.',
      },
    ],
    chats: [
      {
        id: 'spray-overnight',
        agentId: 'response-agent',
        title: 'What happened overnight?',
        people: ['ataylor', 'jthomas'],
        updated: '7:40 AM',
        messages: [
          { by: 'jthomas', at: '7:38 AM', text: 'What happened overnight?' },
          {
            by: 'response-agent',
            at: '7:38 AM',
            text: 'Two spray bursts between 2 and 4 AM, both blocked at the edge. No successful logins. Koen is checking 3 new source IPs.',
          },
        ],
      },
    ],
  },
  'case-0417': {
    agents: [
      {
        id: 'case-agent',
        name: 'Case agent',
        job: 'Keeps the evidence log in order and flags what legal still needs.',
        glyph: 'records',
        lead: true,
        addedBy: 'jthomas',
        replies: {
          need: 'The evidence log needs your review before it goes to legal. Entry 12 has no source yet.',
          summary:
            'Since this morning: two interviews were added and HR shared the access review. Nothing has gone to legal yet.',
          who: 'Jackson Thomas runs the case. HR and legal each keep their own channel.',
        },
      },
    ],
    work: [
      {
        id: 'evidence-source',
        agentId: 'case-agent',
        title: 'Find a source for evidence log entry 12',
        state: 'needs-input',
        where: { kind: 'Page', name: 'Case file' },
        updated: '1h ago',
        steps: [
          { label: 'Checked every entry for a source', done: true },
          { label: 'Ask who logged entry 12', done: false },
        ],
        question: {
          text: 'Entry 12 (badge access on Nov 20) has no source. Should I ask HR or the SOC for it?',
          options: ['Ask HR', 'Ask the SOC'],
        },
      },
    ],
    chats: [],
  },
  runbooks: {
    agents: [
      {
        id: 'library-agent',
        name: 'Library agent',
        job: 'Flags runbooks past their review date and suggests who should review them.',
        glyph: 'lead',
        lead: true,
        addedBy: 'hanas',
        replies: {
          need: '4 runbooks are past their review date. I drafted who should review each one.',
          summary:
            'This week: Harper updated MFA fatigue, and two questions in soc-runbooks were answered.',
          who: 'Huzaifa Anas owns this Space. Harper Stevens owns the identity runbooks.',
        },
      },
    ],
    work: [
      {
        id: 'review-due',
        agentId: 'library-agent',
        title: '4 runbooks are past their review date',
        state: 'ready',
        where: { kind: 'Page', name: 'Detection runbooks' },
        updated: 'Mon',
        steps: [
          { label: 'Checked review dates on 24 pages', done: true },
          { label: 'Suggested a reviewer for each', done: true },
          { label: 'A person sends the requests', done: false },
        ],
        result: {
          text: 'Password spray, MFA fatigue, Token replay and After hours are past due. Suggested reviewers: Harper Stevens for the first three, Huzaifa Anas for After hours.',
          approve: 'Send review requests',
        },
        outcome: 'Sent 4 review requests.',
      },
    ],
    chats: [],
  },
};

export const agentsFor = (
  store: Record<string, SpaceAgents>,
  spaceId: string,
): SpaceAgents => store[spaceId] ?? EMPTY;
