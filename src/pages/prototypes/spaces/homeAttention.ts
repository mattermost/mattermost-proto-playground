import type { UseCaseId } from './environments';

export type AttentionKind = 'mention' | 'assigned' | 'off-track' | 'agent';

/** Where choosing the item goes. */
export type AttentionTarget =
  { type: 'channel'; name: string } | { type: 'space' } | { type: 'assigned' };

export interface HomeAttentionItem {
  id: string;
  kind: AttentionKind;
  title: string;
  detail: string;
  /** Where it came from and when: "#ops-blue-harbor · 4 min ago". */
  source: string;
  action: string;
  target: AttentionTarget;
}

/**
 * The highest-priority things across the workspace for the person viewing
 * Home: urgent mentions, new work assigned to them, an operation that is off
 * track. Illustrative, in priority order.
 */
const ATTENTION: Record<UseCaseId, HomeAttentionItem[]> = {
  a: [
    {
      id: 'att1',
      kind: 'off-track',
      title: 'Operation BLUE HARBOR is off track',
      detail:
        'MSN-104 ISR Orbit has an in-flight emergency and the aircraft is with Maintenance.',
      source: 'Operation BLUE HARBOR · 41 min blocked',
      action: 'Open Space',
      target: { type: 'space' },
    },
    {
      id: 'att2',
      kind: 'mention',
      title: 'Casey Patel mentioned you: “Need a call on MSN-102 vs MSN-105”',
      detail:
        '“@alex we have 20 minutes before the orbit gap opens. Which one?”',
      source: '#msn-104-isr · 6 min ago',
      action: 'Reply',
      target: { type: 'channel', name: 'msn-104-isr' },
    },
    {
      id: 'att3',
      kind: 'assigned',
      title: 'New task assigned to you: Review the SITREP 1800Z draft',
      detail: 'Jackson Thomas assigned it. Due today at 18:00.',
      source: 'Operation BLUE HARBOR · 12 min ago',
      action: 'View',
      target: { type: 'assigned' },
    },
  ],
  b: [
    {
      id: 'att1',
      kind: 'mention',
      title: 'Exercise control mentioned you: “Day 2 injects need sign-off”',
      detail: '“@alex the 15:00 inject package is waiting on you.”',
      source: '#exercise-control · 9 min ago',
      action: 'Reply',
      target: { type: 'channel', name: 'exercise-control' },
    },
    {
      id: 'att2',
      kind: 'assigned',
      title: 'New task assigned to you: Brief the partner liaison',
      detail: 'Assigned by the exercise lead. Due tomorrow.',
      source: 'Exercise CRIMSON ONE · 25 min ago',
      action: 'View',
      target: { type: 'assigned' },
    },
  ],
  c: [
    {
      id: 'att1',
      kind: 'off-track',
      title: 'Ransomware case INC-1120 is off track',
      detail:
        'Containment is behind and the CISO briefing is due in 90 minutes.',
      source: 'Ransomware case INC-1120',
      action: 'Open Space',
      target: { type: 'space' },
    },
    {
      id: 'att2',
      kind: 'assigned',
      title: 'New task assigned to you: Brief the CISO at 16:00',
      detail: 'Due in 90 minutes.',
      source: 'Ransomware case INC-1120 · 3 min ago',
      action: 'View',
      target: { type: 'assigned' },
    },
  ],
  d: [
    {
      id: 'att1',
      kind: 'agent',
      title: 'The contact tree is stale',
      detail:
        'The Library agent found it past its review date and asks who should own it.',
      source: 'DR Library and Failover Event · 1 hr ago',
      action: 'Open Space',
      target: { type: 'space' },
    },
  ],
  e: [
    {
      id: 'att1',
      kind: 'mention',
      title: 'Priya mentioned you: “Two criticals landed overnight”',
      detail: '“@alex can you triage before standup?”',
      source: '#dependency-sprint · 20 min ago',
      action: 'Reply',
      target: { type: 'space' },
    },
  ],
};

export function homeAttentionFor(useCase: UseCaseId): HomeAttentionItem[] {
  return ATTENTION[useCase];
}
