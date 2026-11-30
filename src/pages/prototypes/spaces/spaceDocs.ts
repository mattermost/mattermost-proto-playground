/**
 * A page (doc) inside a Space, in the shape the Conflux page view shows it:
 * a status, an author, headings and prose. Content is invented for the story.
 */
export type DocBlock =
  | { type: 'h2' | 'h3' | 'p'; text: string }
  | { type: 'ul' | 'ol'; items: string[] }
  | { type: 'quote'; text: string };

export interface SpaceDoc {
  icon: string;
  status: 'Draft' | 'In review' | 'Approved';
  authorIds: string[];
  blocks: DocBlock[];
  linkedFrom: string[];
}

const STATUS_BY_TITLE: Record<string, SpaceDoc['status']> = {
  contact: 'In review',
  comms: 'Draft',
};

/** A believable page for any title; the Space name anchors the wording. */
export function docFor(title: string, spaceName: string, by: string): SpaceDoc {
  const key = Object.keys(STATUS_BY_TITLE).find((word) =>
    title.toLowerCase().includes(word),
  );
  return {
    icon: '📄',
    status: key ? STATUS_BY_TITLE[key]! : 'Approved',
    authorIds: [by, 'ataylor'],
    linkedFrom: [`${spaceName} overview`, 'Handover notes'],
    blocks: [
      {
        type: 'p',
        text: `This page belongs to ${spaceName}. It stays with the Space, so everyone working here sees the same current version.`,
      },
      { type: 'h2', text: 'Purpose' },
      {
        type: 'p',
        text: `${title} gives the team one place to check before they act. Update it when something changes and say what changed in the page comments.`,
      },
      { type: 'h2', text: 'What to know' },
      {
        type: 'ul',
        items: [
          'Who owns each step, and who covers when they are away.',
          'Which channels and runs in this Space the page feeds.',
          'What counts as done, and who signs it off.',
        ],
      },
      { type: 'h2', text: 'Steps' },
      {
        type: 'ol',
        items: [
          'Confirm the situation matches this page.',
          'Post in the Space channel that you are starting.',
          'Work the steps in order and note anything that differs.',
          'Mark the page reviewed when you finish.',
        ],
      },
      {
        type: 'quote',
        text: 'If this page and what you see disagree, trust what you see, then fix the page.',
      },
      { type: 'h2', text: 'Open questions' },
      {
        type: 'p',
        text: 'Two items wait on review. Add comments inline and the owner will pick them up.',
      },
    ],
  };
}
