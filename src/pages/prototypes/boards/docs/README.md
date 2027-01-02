# Boards — docs

Boards (`com.mattermost.boardsv2`) is a Mattermost plugin that turns a channel
into a board. The board's views (Kanban, Table, Calendar, Gallery, Timeline)
appear as tabs under the channel header and replace the message list. Cards
open in a modal with a description, comments and an attributes panel. This
prototype recreates the five views and the card modal from static fixtures. It
is built from the Boards kit in `@mattermost/compass-proto`
(`packages/compass-proto/src/boards/` in compass-design), and its shell uses
`ProductShell` and `ProductRail`.

| Item                       | Link                                                                                                                                         | Type        |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Prompt                     | [`boards-prompt.md`](boards-prompt.md)                                                                                                       | requirement |
| UI spec (measured on live) | [`boards-spec.md`](boards-spec.md)                                                                                                           | requirement |
| Prototype screenshots      | [`shots/`](shots/) (each scene in light, Kanban in dark)                                                                                     | background  |
| Plugin repository          | [`mattermost-plugin-boards-v2`](https://github.com/mattermost/mattermost-plugin-boards-v2)                                                   | background  |
| Plugin board views         | [`webapp/src/components/board_view`](https://github.com/mattermost/mattermost-plugin-boards-v2/tree/master/webapp/src/components/board_view) | background  |

Built against the plugin at version `0.4.0` (`master` at `14e67df`), running on
a local Mattermost server. The live plugin wins over this prototype. When they
differ, fix the kit in compass-design.

## How the prototype maps Boards

| Boards                                                  | Here                                                                               |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Products switcher on the left                           | `ProductShell` + `ProductRail` (Channels, Boards, Docs)                            |
| Board channel row under BOARDS, "Add Boards" at the end | `ChannelsSidebar` group with a `customLeadingVisual` row and footer                |
| View tabs, toolbar, banner and the active view          | `BoardsBoardView` with `BOARDS_PROJECT_TASKS`                                      |
| Kanban / Table / Calendar / Gallery / Timeline          | `BoardsKanban`, `BoardsTable`, `BoardsCalendar`, `BoardsGallery`, `BoardsTimeline` |
| Card modal                                              | `BoardsCardModal`, opened by `BoardsBoardView` (`openCardId`)                      |
| Card in the right-hand sidebar ("Open in sidebar")      | `BoardsCardSidebar` in `ProductShell`'s `trailing` slot                            |
| Add attribute (type menu, then the name)                | `BoardsAddAttribute`; `useBoardsAttributes` shares added attributes                |
| Board data                                              | `BOARDS_FIELDS`, `BOARDS_CARDS`, `BOARDS_VIEWS`; "today" is `BOARDS_TODAY`         |

## Scenes

| Scene           | View                         | What to try                                                    |
| --------------- | ---------------------------- | -------------------------------------------------------------- |
| Kanban          | Progress Tracker             | Columns by Status; open a card; switch to Project Priorities   |
| Table           | Task Overview                | One row per card with every attribute                          |
| Calendar        | Task Calendar                | Month and Week, Today and the arrows; the "no Due Date" banner |
| Gallery         | Gallery                      | Cards with excerpts and Status / Priority chips                |
| Timeline        | Timeline                     | Week, Month and Quarter scales; opens scrolled to today        |
| Card            | Usability test the prototype | The card modal over the Kanban view; Add attribute             |
| Card in sidebar | Usability test the prototype | The same card in the right-hand sidebar; ⋯ → Open in modal     |

Any view tab works from any scene; clicking a card opens the modal. Docs in
the product rail opens the Conflux (Docs) prototype (`/prototypes/conflux`);
Channels shows an empty state.

Attributes added with Add attribute show in both the modal and the sidebar
until the page reloads. Full screen is left out: the plugin's full screen hides
the global header and the channel sidebar, which in the playground would cover
the prototype's own top bar.

The prototype's board (`boardsData.ts`) adds a Start Date attribute that the
live test board lacks. On live every card has only a Due Date, so each timeline
bar is one day, drawn at the 20px minimum. Here four cards also have a start
date and the Timeline's Dates run from Start Date to Due Date, so their bars
span weeks.

## Not covered

Saving anything: editing attributes, drag and drop between columns or dates,
creating cards and views, saving added attributes, filters and sorting beyond the fixtures,
comments, history, attachments, following a card, and the board, view and card
menus (apart from Open in modal). Their
controls are present but do not persist.
