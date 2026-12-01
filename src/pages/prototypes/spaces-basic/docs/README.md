# Spaces (basic): inputs

The "level 1" Space: a container in the sidebar that groups channels, page trees, boards and playbook runs, with a plain overview page. The full Spaces prototype at `/prototypes/spaces` (metrics, dashboards, agents, phases) stays as the later, smarter version.

| Item                                                                                                                                                                       | Label       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| [spaces-basic-prompt.md](spaces-basic-prompt.md): the ask and the answers that scoped this prototype                                                                       | requirement |
| [Spaces/Projects/Operations conversation, Nov 30 2026 (Gemini notes and transcript)](https://docs.google.com/document/d/1IotkTZ0frvXx41T0AOivKGhKQFSYVm_DUV-JOH_Eous/edit) | requirement |
| [Full Spaces prototype docs](../../spaces/docs/README.md)                                                                                                                  | background  |

## Decisions from the Nov 30 conversation

- Start with a basic Space: an organizing container, with no status roll-up or metrics. Strip the overview to the minimum.
- A Space holds channels, page trees (what Docs calls a space today), boards and playbook runs. Each item has at most one parent.
- Every item keeps its own access. The overview has its own member list. Someone who can open only one item still sees the Space in their sidebar, but can't open the overview.
- The person who creates a Space curates it and invites people. Inviting warns which items the person would gain access to.
- Lifecycle belongs in the design from the start, as a simple status (planning, active, closed) plus archive.
- Files storage (the MetLife request) is out of scope until its requirements are known.

## What the prototype shows

- **Viewing as** (top bar) switches between three people:
  - Alex Taylor owns Credential spray response.
  - Mary Cruz is a member who can't open two private channels, so her overview is sanitized and says how many items are hidden.
  - Adam McCall is only in spray-response, so the Space shows with a lock and the overview stays closed.
- **Add to Space** offers only what you can open, and blocks items already in another Space.
- **Invite** shows what the invitee can't open yet. The owner chooses to give access to everything, or to keep those items hidden from that person.
- **Overview** doesn't repeat the channels, pages and boards the sidebar already lists. It shows:
  - **Needs your attention**: blockers, mentions and things waiting on you, with an AI summary on top. Each row opens its item. Hovering or focusing a row shows an AI icon (tooltip: Ask AI) that opens the agent chat about that row, with questions that fit it.
  - **Playbook runs**, each with its own status.
  - **Members**: who can open the overview. Spaces have no member roles, so only the owner is labeled.
  - **Recent activity**.
- **Widgets.** The overview is a dashboard the owner arranges. Clicking the Space's name opens the Space menu (Edit dashboard, Add to Space, Invite people, Edit statuses, Copy link, Archive Space). **Edit dashboard** shows each widget in a bordered box with a drag handle and a ⋯ menu (move, remove), lets sections switch between one and two columns, and adds widgets from a tray. Outside edit mode there are no widget cards: space separates the sections, and hairlines separate the two columns and widgets stacked in a column. Edit mode shows each widget in a card with its ⋯ menu. Widgets:
  - **Bookmarks**: links, files, other Spaces, and boards, pages, channels or runs, as cards in three sizes: small (icon and title), medium (adds a line about it) and large (a small preview of the thing, then the title). Owners use the widget's **Edit** button to open one editor where they pick the card style and add, reorder or remove bookmarks. Owners add them anytime; edit mode removes them. Bookmarks to things you can't open are hidden. A Space can have more than one bookmarks widget.
  - **Board preview**: a linked board shown in full, every column and card. Owners pick the board, and can switch it from the ⋯ menu in edit mode.
  - **Needs your attention**, **Playbook runs**, **Members**.
  - **Recent activity**: the latest 4, with View all for the rest. Each entry quotes what it points to in a card, like the mobile Activity feed: the message with its replies, the run task, the page or the board card.
- **Agents** come from the full prototype: a floating round button at the bottom right of the Space opens the lead agent's chat in a compact popover (340 × 440, shrinking to fit), from the overview, the Agents page or anything in the Space. There's also an **Agents** row under each Space that opens the Agents page. Here the Agents page is one list in sections (Needs you, Working, Chats, Done) with no filter tabs or agent picker, unlike the full prototype. Agent work that needs an answer or a review also shows in Needs your attention. Only people who can open a Space's overview see its agents.
- **Status** is a colored pill. The owner picks a status from its menu, or chooses **Edit statuses** to rename, recolor, add or remove statuses and mark which ones count as finished. Each Space keeps its own list: the insider risk case uses Intake, Investigating, Legal review and Resolved.
- **Archive** is offered once the status is a finished one. Archived Spaces move to their own sidebar group, and **Restore** brings them back.
- **New Space** creates an empty Space that only you can open.
