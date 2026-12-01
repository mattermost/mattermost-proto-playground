/**
 * Widgets on a basic Space's overview: where each one sits, and the data
 * the configurable ones keep (bookmarks, the board a preview shows).
 * Stand-in data.
 */
import type { DashboardSection } from '../spaces/spaceTemplates';
import type { StatusColor } from './spacesBasicData';

/** Widgets a Space has at most one of. */
export const SINGLE_WIDGETS = [
  'attention',
  'runs',
  'members',
  'activity',
] as const;

export type BookmarkKind = 'link' | 'file' | 'space' | 'item';

export interface Bookmark {
  id: string;
  kind: BookmarkKind;
  title: string;
  /** Links only. */
  url?: string;
  /** A Space id or an item id. Hidden from people who can't open it. */
  targetId?: string;
  /** Shown on medium cards. Falls back to what the bookmark points to. */
  description?: string;
}

/** How a bookmarks widget shows its bookmarks. */
export type BookmarkSize = 'small' | 'medium' | 'large';

export interface BoardCard {
  id: string;
  title: string;
  assignee?: string;
  due?: string;
  label?: { text: string; color: StatusColor };
}

export interface BoardColumn {
  name: string;
  cards: BoardCard[];
}

/** The overview of one Space: its layout and its widgets' settings. */
export interface SpaceLayout {
  sections: DashboardSection[];
  /** Bookmarks, per bookmarks widget. */
  bookmarks: Record<string, Bookmark[]>;
  /** Card size, per bookmarks widget. Medium when unset. */
  bookmarkSizes: Record<string, BookmarkSize>;
  /** The board each board preview shows, per widget. null until linked. */
  boards: Record<string, string | null>;
}

/** Cards on each board, by the board's item id. */
export const BOARD_CARDS: Record<string, BoardColumn[]> = {
  'spray-board': [
    {
      name: 'To do',
      cards: [
        {
          id: 'c1',
          title: 'Turn on smart lockout for all tenants',
          assignee: 'hanas',
          due: 'Dec 3',
        },
        {
          id: 'c2',
          title: 'Review conditional access exceptions',
          assignee: 'kchegg',
          label: { text: 'Needs review', color: 'warning' },
        },
        {
          id: 'c3',
          title: 'Add spray detection to the weekly report',
          assignee: 'wdaniel',
        },
      ],
    },
    {
      name: 'In progress',
      cards: [
        {
          id: 'c4',
          title: 'Disable IMAP basic auth',
          assignee: 'mcruz',
          due: 'Today',
          label: { text: 'Due today', color: 'danger' },
        },
        {
          id: 'c5',
          title: 'Block legacy auth in conditional access',
          assignee: 'hanas',
          due: 'Dec 2',
        },
        {
          id: 'c6',
          title: 'Rotate service account passwords',
          assignee: 'wdaniel',
        },
        {
          id: 'c7',
          title: 'Tune the spray alert threshold',
          assignee: 'hstevens',
          label: { text: 'Detection', color: 'info' },
        },
      ],
    },
    {
      name: 'Done',
      cards: [
        {
          id: 'c8',
          title: 'Block spraying IPs at the edge',
          assignee: 'mcruz',
        },
        { id: 'c9', title: 'Turn on MFA for VPN', assignee: 'jthomas' },
        { id: 'c10', title: 'Export sign-in logs', assignee: 'kchegg' },
        { id: 'c11', title: 'Notify the help desk', assignee: 'ataylor' },
        { id: 'c12', title: 'Open the incident', assignee: 'jthomas' },
      ],
    },
  ],
  'identity-hardening': [
    {
      name: 'To do',
      cards: [
        { id: 'i1', title: 'Passwordless pilot for IT', assignee: 'hanas' },
        { id: 'i2', title: 'Remove stale admin roles', assignee: 'ataylor' },
      ],
    },
    {
      name: 'In progress',
      cards: [
        {
          id: 'i3',
          title: 'Phishing-resistant MFA for admins',
          assignee: 'hstevens',
          due: 'Dec 10',
        },
      ],
    },
    {
      name: 'Done',
      cards: [
        { id: 'i4', title: 'Inventory service accounts', assignee: 'jthomas' },
      ],
    },
  ],
};

const STANDARD: DashboardSection[] = [
  { id: 'top', layout: '1', columns: [['bookmarks']] },
  {
    id: 'main',
    layout: '2',
    split: 0.62,
    columns: [
      ['attention', 'runs'],
      ['members', 'activity'],
    ],
  },
];

export const INITIAL_LAYOUTS: Record<string, SpaceLayout> = {
  spray: {
    sections: [
      ...STANDARD,
      { id: 'board', layout: '1', columns: [['board-spray']] },
    ],
    bookmarks: {
      bookmarks: [
        {
          id: 'b1',
          kind: 'item',
          title: 'Remediation tasks',
          targetId: 'spray-board',
        },
        {
          id: 'b2',
          kind: 'item',
          title: 'Investigation notes',
          targetId: 'spray-notes',
        },
        {
          id: 'b3',
          kind: 'file',
          title: 'Spray source IPs.xlsx',
          description: 'Koen Chegg · Updated 8:40 AM',
        },
        {
          id: 'b4',
          kind: 'file',
          title: 'User notification draft.docx',
          description: 'Alex Taylor · Waiting on legal',
        },
        {
          id: 'b5',
          kind: 'link',
          title: 'Vendor advisory',
          url: 'https://learn.microsoft.com/en-us/entra/identity/authentication/howto-password-smart-lockout',
        },
        {
          id: 'b6',
          kind: 'space',
          title: 'SOC runbooks',
          targetId: 'runbooks',
        },
      ],
    },
    boards: { 'board-spray': 'spray-board' },
    bookmarkSizes: { bookmarks: 'medium' },
  },
  'case-0417': {
    sections: STANDARD,
    bookmarks: {
      bookmarks: [
        { id: 'b1', kind: 'item', title: 'Case file', targetId: 'case-file' },
        {
          id: 'b2',
          kind: 'file',
          title: 'Access review.pdf',
          description: 'HR · Shared Nov 29',
        },
      ],
    },
    boards: {},
    bookmarkSizes: { bookmarks: 'small' },
  },
  runbooks: {
    sections: STANDARD,
    bookmarks: {
      bookmarks: [
        {
          id: 'b1',
          kind: 'link',
          title: 'MITRE ATT&CK',
          url: 'https://attack.mitre.org/',
        },
        {
          id: 'b2',
          kind: 'file',
          title: 'Escalation matrix.pdf',
          description: 'Who to call, by severity',
        },
        {
          id: 'b3',
          kind: 'item',
          title: 'Detection runbooks',
          targetId: 'runbooks-detection',
        },
      ],
    },
    boards: {},
    bookmarkSizes: { bookmarks: 'large' },
  },
};

/** What a new Space, or one without a saved layout, starts with. */
export const newLayout = (): SpaceLayout => ({
  sections: STANDARD,
  bookmarks: { bookmarks: [] },
  boards: {},
  bookmarkSizes: { bookmarks: 'medium' },
});

export const layoutFor = (
  store: Record<string, SpaceLayout>,
  spaceId: string,
): SpaceLayout => store[spaceId] ?? newLayout();
