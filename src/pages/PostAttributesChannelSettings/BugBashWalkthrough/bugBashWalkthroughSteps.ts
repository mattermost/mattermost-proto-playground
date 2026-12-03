/**
 * Post Attributes bug bash (2026-11-30) — what changed in the
 * post-attributes-channel-settings prototype and why. Source: the bug bash
 * thread in Pod: Data Centric Security and the tickets filed from it.
 */

export type BugBashSection =
  | 'overview'
  | 'review'
  | 'changed'
  | 'unchanged'
  | 'placement';

export const BUG_BASH_SECTION_LABELS: Record<BugBashSection, string> = {
  overview: 'Overview',
  review: 'Design review decisions',
  changed: 'Changed in the prototype',
  unchanged: 'Tracked elsewhere',
  placement: 'Placement options',
};

export interface BugBashTicket {
  key: string;
  url: string;
}

export interface BugBashStep {
  id: string;
  section: BugBashSection;
  title: string;
  tickets: BugBashTicket[];
  /** What the tester ran into, in plain words. */
  reported?: string;
  /** What the prototype does now. */
  changes: string[];
  /** The reasoning behind the change. */
  why?: string;
  /** Things to try in the preview. */
  tryIt: string[];
  /** Open decisions for PM. */
  verify?: string[];
  previewPath: string;
  /** Alternate states of the same preview, shown as toggles above it. */
  variants?: { label: string; previewPath: string }[];
}

const ROUTE = '/prototypes/post-attributes-channel-settings';
/** Standard and compact display of one placement option. */
const displayVariants = (option: string) => [
  { label: 'Standard', previewPath: `${ROUTE}?view=placement&option=${option}&focus=post-attr-placement` },
  { label: 'Compact', previewPath: `${ROUTE}?view=placement&option=${option}&display=compact&focus=post-attr-placement` },
  { label: 'Compact · new line', previewPath: `${ROUTE}?view=placement&option=${option}&display=compact&lead=newline&focus=post-attr-placement` },
];

const MOBILE_ROUTE = '/prototypes/post-attributes-mobile';

const jira = (key: string): BugBashTicket => ({
  key,
  url: `https://mattermost.atlassian.net/browse/${key}`,
});

export const BUG_BASH_STEPS: BugBashStep[] = [
  {
    id: 'overview',
    section: 'overview',
    title: 'Eight findings, five changed here',
    tickets: [],
    changes: [
      'Changed in this prototype: Add attribute alignment (MM-72477), a visible value control for new attributes (MM-72478), formatted messages in the modal (MM-72480), restricted values updating without a refresh (MM-72481), and editing attributes inline with the message (MM-72482).',
      'Tracked elsewhere, no change here: Classification Markings on posts (MM-72479, an admin-console fix), hierarchical attributes on posts (MM-72362, in progress), and the composer + button reading as attachments (moved into one + menu by PR #40133).',
      'Each step names its ticket, what changed, and opens the exact screen state on the right with the changed part highlighted.',
    ],
    why: 'Four of the five changes come from one root cause: the Post attributes modal used its own lighter controls instead of the composer\'s. The modal now uses the composer\'s value chips, so adding, setting and reading a value work the same everywhere.',
    tryIt: [
      'Use the scene switcher at the top of the preview to move between Channel · thread, Edit · modal and the new Edit · inline.',
      'Design review decisions covers what was agreed on Dec 2: smaller chips, grouping, placement by width, chips inside the message box, and editing through the post.',
      'The last section, Placement options, compares other places and styles for attributes on a post, all before the message text, in standard and compact display.',
    ],
    previewPath: `${ROUTE}?view=channel-thread`,
  },
  {
    id: 'review-display',
    section: 'review',
    title: 'Smaller chips, grouped posts, placement by width',
    tickets: [],
    changes: [
      'Attribute chips on posts are 20px tall, using Compass Tag Small sizing. BOT and priority tags (Urgent) are the same height and sit before the attributes.',
      'Consecutive posts by the same author, within 5 minutes and with the same values, show only the message. Any change brings back the author line and values. Thread replies already split the same way once a post has replies.',
      'Where values sit depends on the width of the post list. With at least 560px of post content, values follow the timestamp. Narrower, every post in that list shows them on their own line under the name. The channel and the thread panel each decide for themselves.',
      'Up to 3 values show, then a +N chip. The row collapses into +N as space shrinks and never wraps.',
      'Each value has a tooltip with its attribute name.',
    ],
    why: 'The author line can already hold a BOT tag, a priority tag and a long name, so values after the time only work when the list is wide enough. Deciding per list keeps every post in a view consistent.',
    tryIt: [
      'Resize the window: the channel switches between values after the time and values under the name.',
      'Expand the thread panel with its expand button: values move up next to the time.',
      'Sofia\'s 09:12 and 09:13 posts group. Her 09:15 post changes Caveat, so the full author line returns.',
    ],
    verify: [
      'Mobile chips and tags are 16px, matching today\'s mobile priority tag. Desktop is 20px. Pick one height for both.',
      'Confirm the grouping window matches the app\'s consecutive-post rule (5 minutes here).',
    ],
    previewPath: `${ROUTE}?view=channel-thread`,
  },
  {
    id: 'review-composer',
    section: 'review',
    title: 'Composer chips sit inside the message box',
    tickets: [],
    changes: [
      'Attribute chips sit inside the message box, above the text, where the message priority label goes. The same applies to replies and to editing a post.',
      'Chips have no x button, matching message priority and burn on read. To take a value off, open its chip and choose Remove at the bottom of the picker. Required attributes have no Remove.',
      'Add stays on the chip row as the quick way to add another attribute. With nothing attached and nothing required, the box looks like a normal message box, and attributes come from the + menu.',
      'Several assignees show as one chip: up to two avatars and the first name with a count, such as "Sofia Bauer +1".',
    ],
    tryIt: [
      'Click a chip to change its value, then try Remove on an optional one.',
      'Switch the composer between Filled and No required above the preview.',
    ],
    previewPath: `${ROUTE}?view=channel-thread&composer=filled`,
    variants: [
      { label: 'Filled', previewPath: `${ROUTE}?view=channel-thread&composer=filled` },
      { label: 'Required only', previewPath: `${ROUTE}?view=channel-thread` },
      { label: 'No required', previewPath: `${ROUTE}?view=channel-thread&composer=none` },
    ],
  },
  {
    id: 'review-edit',
    section: 'review',
    title: 'Proposal: edit attributes by editing the post',
    tickets: [],
    changes: [
      'Hover a post\'s values to see them all in the hover card. Its Edit puts the post into edit mode, where the message and its attributes change together.',
      'More actions > Edit reaches the same state.',
      'The Post attributes modal is kept for comparison. Switch Edit attributes to Modal (current) to use it.',
      'The hover card stays because it is the one place to see every value, including the ones behind +N.',
    ],
    why: 'Editing a post already makes its attributes editable. A second surface for the same values splits one task in two.',
    tryIt: [
      'Hover Leonard\'s values, choose Edit in the card, change a value and Save.',
      'Switch between the two options above the preview.',
    ],
    verify: [
      'Later: whether someone other than the author, such as a channel manager, can change attributes on a post. Editing the post covers authors only.',
    ],
    previewPath: `${ROUTE}?view=channel-thread&edit=inline`,
    variants: [
      { label: 'Inline edit (proposed)', previewPath: `${ROUTE}?view=channel-thread&edit=inline` },
      { label: 'Modal (current)', previewPath: `${ROUTE}?view=channel-thread&edit=modal` },
    ],
  },
  {
    id: 'review-assignees',
    section: 'review',
    title: 'Several assignees on one chip',
    tickets: [],
    changes: [
      'Assignees follow the multi-select pattern: one chip with up to two avatars and the first name with a count.',
      'The hover card lists every assignee as their own chip with an avatar.',
    ],
    tryIt: ['Hover Leonard\'s "Aiko Tan +2" chip and open the hover card.'],
    previewPath: `${ROUTE}?view=channel-thread`,
  },
  {
    id: 'review-mobile',
    section: 'review',
    title: 'Mobile: tap a chip to edit that value',
    tickets: [],
    changes: [
      'Tapping a chip opens that attribute\'s own editor. + Add and Attributes in the + menu open the full list.',
      'Chips keep their size and spacing, and each one has a larger invisible tap area, at least 44px tall. Show hit areas outlines them.',
      'The editor\'s Clear is now Remove. Required attributes have no Remove.',
      'Assignee takes several people and shows two avatars with the first name and a count, in the composer and on the post.',
    ],
    tryIt: [
      'Tap Report type to go straight to its editor.',
      'Switch to Show hit areas to see the tap areas.',
    ],
    verify: [
      'When priority, burn on read and several chips wrap to two lines, each line\'s tap area is 34px. Reaching 44px needs either more row spacing or one scrolling line.',
    ],
    previewPath: `${MOBILE_ROUTE}?scene=composer`,
    variants: [
      { label: 'Composer', previewPath: `${MOBILE_ROUTE}?scene=composer` },
      { label: 'Show hit areas', previewPath: `${MOBILE_ROUTE}?scene=composer&hits=show` },
      { label: 'Posted', previewPath: `${MOBILE_ROUTE}?scene=posted` },
    ],
  },
  {
    id: 'add-alignment',
    section: 'changed',
    title: '+ Add attribute lines up with the rows',
    tickets: [jira('MM-72477')],
    reported:
      'In the Post attributes modal, + Add attribute sat a little right of the attribute names, so it looked neither left-aligned nor centered.',
    changes: [
      'The + icon now starts on the same left edge as the attribute names above it (measured: 652px vs 653px; it was 8px off).',
      'The hover fill still extends past the icon, so the target keeps its size.',
    ],
    tryIt: ['Hover + Add attribute and compare its left edge with "Report type".'],
    previewPath: `${ROUTE}?view=attrs-modal&focus=post-attr-add`,
  },
  {
    id: 'value-control',
    section: 'changed',
    title: 'A new attribute asks for its value',
    tickets: [jira('MM-72478')],
    reported:
      'After picking an attribute from + Add attribute, the new row showed no control for its value. The value was a dropdown on the right, invisible until clicked.',
    changes: [
      'Every value in the modal is now the same chip the composer uses, so each row visibly reads as something you can set.',
      'A newly added attribute starts empty, shows "Select a value", and its picker opens right away.',
      'The row no longer takes the first option silently (it used to show SITREP for Report type without the author choosing it).',
      'If the picker is closed without a choice, the optional attribute is dropped, which is what the composer does.',
      'Opened from the modal, the add list is a plain list of attributes not yet on the post, and it opens toward the modal content.',
    ],
    why: 'Picking the attribute is only half the task. Opening the value picker immediately finishes the task in one motion, and an unchosen default can\'t slip onto the record.',
    tryIt: [
      'Pick a value for Effects in the open picker, then open + Add attribute and add Grid or Assignee to see the text and people editors.',
    ],
    verify: [
      'Confirm that an optional attribute left without a value should be dropped on close (matches compose today).',
    ],
    previewPath: `${ROUTE}?view=attrs-modal&add=effects&focus=post-attr-new-row`,
  },
  {
    id: 'markdown',
    section: 'changed',
    title: 'The modal shows the message as it was posted',
    tickets: [jira('MM-72480')],
    reported:
      'The Post attributes modal showed the post\'s message as raw markdown.',
    changes: [
      'Leonard\'s post now uses bold, italic, inline code, a list and a link, so the demo covers the case.',
      'The center channel, the thread panel and the modal all render the message through one renderer, so they always match.',
    ],
    tryIt: [
      'Compare the message in the modal with the same post in the thread panel behind it.',
    ],
    previewPath: `${ROUTE}?view=attrs-modal&focus=post-modal-message`,
  },
  {
    id: 'restricted',
    section: 'changed',
    title: 'A value the viewer can\'t see updates without a refresh',
    tickets: [jira('MM-72481')],
    reported:
      'When an admin changed a masked attribute to a value the user can\'t see, the user kept seeing the old value until they refreshed.',
    changes: [
      'New Admin change switcher on Channel · thread. "Value restricted" loads as a member, and about 1.5 seconds later an admin changes Caveat on Leonard\'s post to a value this member isn\'t read into.',
      'The pill switches in place to a lock and "Restricted" with a short highlight, and the hover summary and thread panel change with it.',
      'The restricted value is read-only for the member.',
    ],
    why: 'Leaving the old value on screen shows someone data they no longer have access to, which is a need-to-know leak at the UI layer. The post has to follow the server\'s masking the moment it changes.',
    tryIt: [
      'Press Replay above the preview and watch the second pill on Leonard\'s post change from NOFORN to Restricted.',
      'Hover the pills to see the summary say Restricted too.',
    ],
    verify: [
      'Confirm the display for a value the viewer can\'t see: a lock with "Restricted" (prototype) or hiding the attribute entirely.',
      'Engineering: the client needs a live event for value changes on posts already rendered, including the masked case.',
    ],
    previewPath: `${ROUTE}?view=channel-thread&role=member&change=restricted&focus=post-attr-pills`,
  },
  {
    id: 'inline-edit',
    section: 'changed',
    title: 'Editing a post edits its attributes too',
    tickets: [jira('MM-72482')],
    reported:
      'Editing a post should let you change its attributes the same way the composer does.',
    changes: [
      'Open the post\'s ... (More actions) menu and choose Edit, or use the Edit · inline scene, which starts in this state.',
      'The edit state keeps today\'s layout: the edit box in place of the message, then Save, Cancel and "ENTER to Save, ESC to Cancel" underneath.',
      'Today the attributes sit above the box as read-only pills. They now become the composer\'s chips, inside the box: click a chip to change its value or choose Remove in its picker, + Add for another.',
      'Required attributes still need a value before Save.',
      'The box hides its send button while editing, so Save is the only primary action.',
      'After Save, unchanged values keep their state and order; only edited values are re-evaluated.',
    ],
    why: 'When someone is already editing the post, sending them to a second surface for its attributes splits one task in two. The design review takes this further: the hover card\'s Edit opens this state too (see Design review decisions).',
    tryIt: [
      'Change Mission phase to Sustainment, remove Engagement tempo, add Effects, then Save and hover the pills on the post.',
      'On Channel · thread, hover Leonard\'s post, open ... and choose Edit to reach the same state from the post.',
    ],
    verify: [
      'PR #40133 currently hides Add attributes while editing. This ticket reverses that; the PR needs to keep the row in the inline edit + menu.',
      'Confirm that editing an older post must fill a required attribute that was added after it was sent.',
    ],
    previewPath: `${ROUTE}?view=edit-inline&focus=post-inline-edit`,
  },
  {
    id: 'classification',
    section: 'unchanged',
    title: 'Classification Markings on posts',
    tickets: [jira('MM-72479')],
    reported:
      'Classification Markings can\'t be applied to posts: the Classification Markings screen has no option for posts, and Attribute Management shows no Add resource for it.',
    changes: [
      'No change in this prototype. Here, classification is already on every post and in the composer at the channel ceiling.',
      'The fix belongs in the System Console screens (Classification Markings and Attribute Management), which this prototype doesn\'t cover.',
    ],
    verify: [
      'Decide where an admin turns classification on for posts: Posts as an Applies to row on the Classification attribute, or a setting on the Classification Markings page. Either way, one place only.',
    ],
    tryIt: ['See Classification on the post and in the composer below.'],
    previewPath: `${ROUTE}?view=channel-thread`,
  },
  {
    id: 'hierarchy-composer',
    section: 'unchanged',
    title: 'Hierarchical attributes and the composer + button',
    tickets: [
      jira('MM-72362'),
      {
        key: 'PR #40133',
        url: 'https://github.com/mattermost/mattermost/pull/40133',
      },
    ],
    reported:
      'Hierarchical attributes aren\'t offered on posts, and the + in the message box looked like it would attach a file.',
    changes: [
      'Hierarchical attributes on posts are in progress in MM-72362; the graph/hierarchy picker is prototyped separately.',
      'PR #40133 replaces the separate buttons with one + menu that lists Attach files, Emoji, Add attributes and more, so attributes have a labeled entry point.',
      'This prototype keeps its current composer until that PR lands, to avoid two versions of the same control.',
    ],
    tryIt: ['Open Compose to see today\'s entry point for comparison.'],
    previewPath: `${ROUTE}?view=compose`,
  },
  {
    id: 'placement-today',
    section: 'placement',
    title: 'Why placement needs another look',
    tickets: [],
    reported:
      'In the bug bash, attribute pills were hard to tell apart from inline code and code blocks. Compact mode has no defined layout for them, and moving them next to the timestamp might not fit in the thread panel.',
    changes: [
      'New Placement scene: one channel and one thread with code blocks, inline code, a quote, a list, a post with seven attributes, and consecutive posts that keep or change their values. Every post carries a colored Classification.',
      'Today shows the current design on that content: grey value chips above the message, two at most, then +N. Hovering the chips shows every attribute with Edit, which opens the Post attributes modal.',
      'Every option keeps the values before the message text. Edits in the modal show immediately, including on grouping.',
      'The message boxes are the same composer as Channel · thread, with its attribute chips. Sending adds the post to the feed or the thread, rendered in the selected option.',
      'Opened on its own (Placement in the prototype\'s scene switcher), switchers set Style, Position, Display, Compact text and Consecutive. Here, the toggles above the preview switch the state.',
    ],
    why: 'Values change from post to post, so they need to be readable at a glance and look like data about the post instead of text in it.',
    tryIt: [
      'Compare Marco\'s inline code with the chips on Sofia\'s posts.',
      'Hover Leonard\'s chips, choose Edit, change a value and close the modal.',
    ],
    previewPath: `${ROUTE}?view=placement&option=today&focus=post-attr-placement`,
    variants: displayVariants('today'),
  },
  {
    id: 'placement-chips-header',
    section: 'placement',
    title: 'F and N · Value chips after the time',
    tickets: [],
    changes: [
      'Today\'s value chips move onto the author line, right after the time. The message starts directly below, with nothing between header and text.',
      'Up to three chips show, fewer if the line is short, then +N.',
      'N is the same chip with reduced spacing: Compass\'s compact step (2px top and bottom, 6px sides, as Medium → Medium Compact) applied to Chip Small. 18px tall instead of 22px, same 10px text. It is not a published Compass size.',
      'With N, the composer\'s chips use the same compact size, so the chips you write with match the chips on posts.',
      'In the thread panel the chips move to their own line under the name and time, because the hover toolbar would cover them on the author line.',
      'Hovering the chips shows the full list with Edit when some are hidden.',
    ],
    tryIt: [
      'Compare Leonard\'s post in the center channel and in the thread panel.',
      'Hover "+N" on Leonard\'s post in the thread panel.',
    ],
    previewPath: `${ROUTE}?view=placement&option=chips-header&focus=post-attr-placement`,
    variants: [
      ...displayVariants('chips-header'),
      { label: 'N · Compact chip', previewPath: `${ROUTE}?view=placement&option=chips-compact-header&focus=post-attr-placement` },
    ],
  },
  {
    id: 'placement-tags',
    section: 'placement',
    title: 'L and M · Value tags (shorter chips)',
    tickets: [],
    changes: [
      'Same values-only look as today, built from Compass Tag X-Small instead of Chip Small: 16px tall instead of 22px, with the same 10px text.',
      'Tag X-Small is the label tag Mattermost already shows beside a username (BOT), so it is a standard size with a precedent on the author line.',
      'Classification uses the same 16px size in its color.',
      'L puts the tags above the message, which adds 20px to a post instead of 26px. M puts them after the time, where they sit inside the 20px author line with no overhang. In the thread panel M moves under the name, as F does.',
      'The composer below keeps its 22px chips, so you can see the posts\' tags next to the chips they were written with.',
      'Up to three tags, then a +N tag, with the full list on hover.',
    ],
    why: 'Shorter tags lower the visual weight of every post, and they fit the author line and the compact first line without stretching either.',
    tryIt: [
      'Compare M (16px tags) with N (18px compact chips) and F (22px chips) under Value chips.',
      'Send a message from the composer: it appears in the feed with tags.',
      'Use Compact above the preview to see them on the compact first line.',
    ],
    previewPath: `${ROUTE}?view=placement&option=tags-header&focus=post-attr-placement`,
    variants: [
      { label: 'M · After time', previewPath: `${ROUTE}?view=placement&option=tags-header&focus=post-attr-placement` },
      { label: 'L · Above', previewPath: `${ROUTE}?view=placement&option=tags-above&focus=post-attr-placement` },
      { label: 'M · Compact', previewPath: `${ROUTE}?view=placement&option=tags-header&display=compact&focus=post-attr-placement` },
    ],
  },
  {
    id: 'placement-labeled',
    section: 'placement',
    title: 'A and B · Labeled values',
    tickets: [],
    changes: [
      'Each value is paired with its name ("Mission phase Execution") in an outlined token with no fill, so it can\'t be read as code. Classification uses the same token, with a dot in its level color before the value.',
      'A puts the tokens above the message. B puts them after the time.',
      'One line only: up to three tokens, fewer if they don\'t fit, then a +N chip. Hovering shows every value with Edit.',
      'In the thread panel there is no room for a name and value beside the author and time, so B moves the tokens to their own line under the header.',
    ],
    tryIt: [
      'Switch between A and B above the preview and compare Leonard\'s post in the channel and in the thread panel.',
      'Hover +N on Leonard\'s post.',
    ],
    previewPath: `${ROUTE}?view=placement&option=a&focus=post-attr-placement`,
    variants: [
      { label: 'A · Above', previewPath: `${ROUTE}?view=placement&option=a&focus=post-attr-placement` },
      { label: 'B · After time', previewPath: `${ROUTE}?view=placement&option=b&focus=post-attr-placement` },
      { label: 'A · Compact', previewPath: `${ROUTE}?view=placement&option=a&display=compact&focus=post-attr-placement` },
    ],
  },
  {
    id: 'placement-text',
    section: 'placement',
    title: 'D · Plain text, above or after the time',
    tickets: [],
    changes: [
      'Values become small text with no boxes: name in secondary text, value in semibold. Classification is a colored dot with its level.',
      'D · Above puts the line above the message. D · After time puts it on the author line, and under the header in the thread panel, as B does.',
      'One line only: up to three values, then +N. Hovering shows every value with Edit.',
      'No box shape means nothing looks like code. There is also no per-value target, so changes go through Edit.',
    ],
    tryIt: ['Switch between the two positions and scan the channel for Caveat values.'],
    previewPath: `${ROUTE}?view=placement&option=d&focus=post-attr-placement`,
    variants: [
      { label: 'D · Above', previewPath: `${ROUTE}?view=placement&option=d&focus=post-attr-placement` },
      { label: 'D · After time', previewPath: `${ROUTE}?view=placement&option=d-header&focus=post-attr-placement` },
      { label: 'D · Compact', previewPath: `${ROUTE}?view=placement&option=d&display=compact&focus=post-attr-placement` },
    ],
  },
  {
    id: 'placement-dividers',
    section: 'placement',
    title: 'I · Change dividers (new idea)',
    tickets: [],
    changes: [
      'Attributes leave the post entirely. A divider row, like the date separator, shows the values whenever the set changes, and every post below it carries those values until the next divider.',
      'The values start where message text starts and stay on one line, then +N.',
      'The message area holds only the message, in every display, so nothing competes with code.',
      'Hovering a divider shows names and values with Edit for the post below it.',
    ],
    why: 'Fits channels where a run of posts shares one context (one mission phase, one caveat). Where authors alternate with different values, dividers appear between most posts.',
    tryIt: ['Look at the thread panel: Aiko\'s and Leonard\'s replies each start a new divider.'],
    previewPath: `${ROUTE}?view=placement&option=dividers&focus=post-attr-placement`,
    variants: displayVariants('dividers'),
  },
  {
    id: 'placement-changes',
    section: 'placement',
    title: 'J · Classification + changes (new idea)',
    tickets: [],
    changes: [
      'After the time, every post shows its Classification. Other values show only when they differ from the post above. "3 same" stands in for the rest, and hovering it shows the full list.',
      'The first post in view shows everything.',
      'This applies the consecutive-post idea per value instead of per post.',
    ],
    why: 'Classification stays on every post because it is the post\'s marking: a reader should never have to scroll up to learn a post\'s level, and a quoted, forwarded or searched post has no post above it. The other values only draw the eye when they change.',
    tryIt: ['Set Consecutive to Every post, then read Sofia\'s three posts top to bottom.'],
    previewPath: `${ROUTE}?view=placement&option=changes&group=every&focus=post-attr-placement`,
    variants: [
      { label: 'Every post', previewPath: `${ROUTE}?view=placement&option=changes&group=every&focus=post-attr-placement` },
      { label: 'Grouped', previewPath: `${ROUTE}?view=placement&option=changes&focus=post-attr-placement` },
      { label: 'Compact', previewPath: `${ROUTE}?view=placement&option=changes&display=compact&group=every&focus=post-attr-placement` },
    ],
  },
  {
    id: 'placement-portion',
    section: 'placement',
    title: 'K · Portion mark (new idea)',
    tickets: [],
    changes: [
      'Classification and caveat combine into a portion mark at the start of the message, (S//NF), the way marked documents label each paragraph. It uses the classification color.',
      'The other values sit after the time as value chips (up to three, then +N), and under the name in the thread panel.',
      'In compact display the mark reads "Name: (S//NF) message" on one line.',
    ],
    why: 'Operators already read portion marks. The marking sits where the reader starts, and the remaining values stay out of the text.',
    tryIt: ['Compare Sofia\'s 09:15 post, (S//REL TO GBR), with the posts above it.'],
    previewPath: `${ROUTE}?view=placement&option=portion&focus=post-attr-placement`,
    variants: displayVariants('portion'),
    verify: [
      'Confirm the caveat abbreviations (NOFORN as NF) and whether the mark should include every dissemination control or only the caveat attribute.',
    ],
  },
  {
    id: 'placement-grouping',
    section: 'placement',
    title: 'Consecutive posts hide repeated attributes',
    tickets: [],
    changes: [
      'Same rule Mattermost uses for the author line, extended to attributes: a post by the same author within 5 minutes, with the same values, shows only its message.',
      'If any value changes, the full author line and the values come back. Sofia\'s 09:15 post shows this: Caveat changed to REL TO GBR.',
      'Works with every option. Edit Leonard\'s values in the modal and his 10:19 post regroups or splits right away.',
    ],
    tryIt: [
      'Toggle Grouped and Every post above the preview and watch Sofia\'s and Leonard\'s second posts.',
    ],
    verify: [
      'Confirm the grouping window matches the app\'s current consecutive-post rule (the prototype uses 5 minutes).',
      'A grouped post still carries its attributes. Confirm screen readers announce them and that search and filters still match it.',
    ],
    previewPath: `${ROUTE}?view=placement&option=today&group=grouped`,
    variants: [
      { label: 'Grouped', previewPath: `${ROUTE}?view=placement&option=today&group=grouped` },
      { label: 'Every post', previewPath: `${ROUTE}?view=placement&option=today&group=every` },
    ],
  },
  {
    id: 'placement-compact',
    section: 'placement',
    title: 'Compact display: same line or new line',
    tickets: [],
    changes: [
      'Same line: "Name: [values] message" on one line. Up to three values, then +N, and the text wraps under the name.',
      'New line: name and values fill the first line and the message starts below them, the way today\'s design lands in compact.',
      'Grouped posts in compact show only the message, with the time on hover.',
    ],
    tryIt: ['Switch between Same line and New line above the preview.'],
    previewPath: `${ROUTE}?view=placement&option=today&display=compact`,
    variants: [
      { label: 'Same line', previewPath: `${ROUTE}?view=placement&option=today&display=compact` },
      { label: 'New line', previewPath: `${ROUTE}?view=placement&option=today&display=compact&lead=newline` },
      { label: 'F · Same line', previewPath: `${ROUTE}?view=placement&option=chips-header&display=compact` },
    ],
  },
];
