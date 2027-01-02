import {
  BOARDS_PROJECT_TASKS,
  type BoardsBoard,
  type BoardsField,
} from '@mattermost/compass-proto';

/**
 * The prototype's board: the live test board ("Project Tasks") plus a
 * Start Date attribute. On live every card has only a Due Date, so each
 * timeline bar covers a single day. Four dated cards here also get a start
 * date, and the Timeline's Dates run from Start Date to Due Date, so their
 * bars span weeks. The other cards keep their one-day or missing bars.
 */
const START_DATE: BoardsField = {
  id: 'start-date',
  name: 'Start Date',
  type: 'date',
};

/** Start dates by card id; each is before the card's due date. */
const START_DATES: Record<string, string> = {
  'plan-the-launch': '2026-12-01',
  'fix-blocking-api-issue': '2026-12-01',
  'finalize-visual-design': '2026-10-19',
  'usability-test-the-prototype': '2026-11-23',
};

const fields = BOARDS_PROJECT_TASKS.fields.flatMap((field) =>
  field.id === 'due-date' ? [START_DATE, field] : [field],
);

export const BOARDS_PROTOTYPE_BOARD: BoardsBoard = {
  ...BOARDS_PROJECT_TASKS,
  fields,
  cards: BOARDS_PROJECT_TASKS.cards.map((card) =>
    START_DATES[card.id]
      ? {
          ...card,
          values: { ...card.values, 'start-date': START_DATES[card.id] },
        }
      : card,
  ),
  views: BOARDS_PROJECT_TASKS.views.map((view) =>
    view.type === 'timeline'
      ? { ...view, dateFieldId: 'start-date', endDateFieldId: 'due-date' }
      : view,
  ),
};
