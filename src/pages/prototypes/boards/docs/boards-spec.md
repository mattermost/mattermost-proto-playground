# Boards — UI spec (measured on live)

Measured in the browser against the Boards plugin (`0.4.0`) on a local
Mattermost server, light theme, 1280×800 viewport. Positions are relative to
the view tab row. The playground frames the shell, so its centre column is
narrower than live; column, card and grid widths scale with it and are not
listed. Text opacity is the alpha of the text colour.

The opacities below are live's. Where live's text sits under 75% (0.64,
0.72), the kit raises it to 0.75, the Compass text floor; Boards is expected
to follow.

## Shell

| Element        | Live                                                                                                                                                                                                                                                                                                            |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product rail   | Channels, Boards (active), Docs; 20px glyphs                                                                                                                                                                                                                                                                    |
| Sidebar filter | Placeholder "Find board"                                                                                                                                                                                                                                                                                        |
| Sidebar group  | BOARDS, one row per board, "Add Boards" footer                                                                                                                                                                                                                                                                  |
| Channel header | Board name with chevron, member count, files, popout, info; no call. No header text or "Add a channel header". Its 1px bottom border is transparent (a normal channel's is `rgba(63,67,80,0.12)`). Favorite 24px button at x14, name text at x46, chevron 16px, members 35×24 with the count at 64%, files 24px |

## Board chrome

| Element                   | Live                                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| View tabs                 | Icon + title, active tab underlined, `+` at the end                                                                            |
| Manage attributes, expand | Right-aligned row under the tabs, text 12px/600 at 0.72; the row is 32px tall (the expand button's height) even without expand |
| Toolbar buttons           | 12px/600 at 0.72; value chips 11px/600, blue tint, radius 8                                                                    |
| Search cards              | Right of the toolbar                                                                                                           |

## Kanban

| Element      | Live                                |
| ------------ | ----------------------------------- |
| Column title | 14px/600                            |
| Column count | Line height 17.14px                 |
| Card         | 256×70, radius 6, padding 10px 12px |
| "+ New" row  | Height 31, line height 18.57px      |

## Table

| Element     | Live                             |
| ----------- | -------------------------------- |
| Header cell | 17px tall, line height 17.14px   |
| Rows        | 41px apart; title cell 30px tall |

## Calendar

| Element        | Live                                                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Month title    | 16px/600, line height 17.6px                                                                                            |
| Navigation     | ‹ Today › then Month / Week (13px; active 600)                                                                          |
| Weekday header | Uppercase 12px/600 at 0.72, 30px tall, padding 6px 8px                                                                  |
| Weeks          | Equal heights that fill the view (min grid height 280px)                                                                |
| Day number     | 24×24 box; days outside the month at 0.48; today in a blue circle                                                       |
| Event          | 24px tall, padding 0 8px, radius 6, title 13px/600                                                                      |
| No-date banner | "N cards have no Due Date value and aren't shown on the calendar." 13px on an 18.57px line, padding 8px 20px, 35px tall |

## Gallery

| Element | Live                                                                 |
| ------- | -------------------------------------------------------------------- |
| Card    | Radius 6, padding 12px 14px, ⋯ menu top right, 3 columns, 176px tall |
| Title   | 14px/600; excerpt 13px at 0.72, up to 4 lines                        |
| Footer  | Status and Priority chips                                            |

## Timeline

| Element   | Live                                                            |
| --------- | --------------------------------------------------------------- |
| Toolbar   | Dates, Color by (Status), Filter, Sort                          |
| Scale     | ‹ Today › then Week / Month / Quarter; opens scrolled to today  |
| Header    | Quarter row and month row, 11px/600 (months at 0.64, uppercase) |
| Name list | Card titles 12px/600 in a fixed left column                     |
| Bar       | Single-date card: 20×24, radius 4, status colour                |

## Card modal

| Element          | Live                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------- |
| Modal            | 1100px wide, radius 12, centred                                                          |
| Header           | Breadcrumb (board icon + board name, 12px at 0.64); ⋯, dock to side panel, ×             |
| Title            | 22px/600, line height 30                                                                 |
| Description      | DESCRIPTION label 12px/600 at 0.72, Attach; body 14px                                    |
| Reactions        | Add-reaction button under the description                                                |
| Activity         | Comments / History tabs, then the full message composer with its formatting bar and Help |
| Attributes panel | About 386px wide; ATTRIBUTES and Manage                                                  |
| Attribute rows   | Label 12px/600 at 0.75 with its type icon; value 131px from the label; 36px apart        |
| Values at rest   | Plain text (hours, dates); chips for selects; avatar + @username for users               |

## Add attribute

| Element   | Live                                                                                                                                                           |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Popover   | 280×370, opens upward from "+ Add attribute" when there's no room below                                                                                        |
| Type step | "Type" label, "Search for a type", then Text, Link, Select, Multi-select, Date, Person, People, Number, Checkbox                                               |
| Name step | Picking a type creates the attribute named after it ("Text", then "Text 2"); the name is selected; Enter or a click outside keeps it, Escape keeps the default |

## Card in the right-hand sidebar

| Element      | Live (relative to the sidebar)                                                                                                           |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Sidebar      | 400px wide, under the global header; 1px left border                                                                                     |
| Header       | "Card" 16px/600; the board name as a 12px button; Follow, Expand, Close (32×32)                                                          |
| Body         | ⋯ Card actions, title 22px/600, ATTRIBUTES (labels 12px/600, rows 36px apart), Add attribute, DESCRIPTION, reactions, Comments / History |
| Reply box    | Pinned at the bottom: compact composer (+, Bold, emoji, ⋯, Send) and Help                                                                |
| Card actions | Open in modal, Copy link, Duplicate, Open thread, Delete card                                                                            |

## Full screen (not in the prototype)

Live adds `boards-board-full-screen` to the page: the global header and the
channel sidebar hide, the product rail stays, and the button becomes "Exit full
screen" (32×32, filled with the button colour).
