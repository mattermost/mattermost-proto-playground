# Conflux (Docs) — docs

Conflux (`com.mattermost.conflux`) is a Mattermost plugin that turns channels
into documentation spaces. A space is a channel. Its pages form a nested tree
that renders under the space's row in the channel sidebar, and the open page
replaces the channel's centre pane. This prototype recreates the space home and
the page view as static pages, with no editor. It is built from the Conflux kit
in `@mattermost/compass-proto` (`packages/compass-proto/src/conflux/` in
compass-design), and its shell uses `ProductShell` and `ProductRail`.

| Item                       | Link                                                                                                               | Type        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------- |
| Prompt                     | [`conflux-prompt.md`](conflux-prompt.md)                                                                           | requirement |
| UI spec (measured on live) | [`conflux-spec.md`](conflux-spec.md)                                                                               | requirement |
| Plugin README              | [`README.md`](https://github.com/mattermost/mattermost-plugin-conflux/blob/main/README.md)                         | background  |
| Plugin architecture        | [`docs/architecture.md`](https://github.com/mattermost/mattermost-plugin-conflux/blob/main/docs/architecture.md)   | background  |
| Plugin webapp source       | [`webapp/src/components`](https://github.com/mattermost/mattermost-plugin-conflux/tree/main/webapp/src/components) | background  |

Built against the plugin at commit `5c90e0a` (branch
`asaad/share-add-people-chips`, version `0.2.0+5c90e0a`), running on a local
Mattermost server. The live plugin wins over this prototype. When they differ,
fix the kit in compass-design.

## How the prototype maps Conflux

| Conflux                                                     | Here                                                                         |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Products switcher on the left                               | `ProductShell` + `ProductRail` (Channels, Boards, Docs)                      |
| Space channel row with a book icon and a chevron            | `ChannelsSidebar` row: `customLeadingVisual` + `ConfluxSpaceToggle`          |
| Page tree under the space (children slot)                   | `ConfluxPageTree` in the row's `children`                                    |
| "Add Spaces" at the end of the group                        | `ChannelsSidebarAddButton` in the group `footer`                             |
| Space home (hero, metrics, prompts, Recently updated)       | `ConfluxSpaceHome`                                                           |
| Space home page ("Set as space home")                       | `ConfluxPageView` with `space` and `home`; the tree uses `confluxSpacePages` |
| Page view (page bar, breadcrumbs, title, document, minimap) | `ConfluxPageView`                                                            |
| Page share modal (`PageShareModal`)                         | `ConfluxShareModal` with `CONFLUX_PEOPLE`, in `ProductShell`'s `overlay`     |
| ProseMirror document                                        | `ConfluxDocument`, rendering static blocks from the kit fixtures             |
| Space pages                                                 | `CONFLUX_PAGES` (Product Handbook: 11 pages, two levels deep)                |

## Scenes

| Scene        | What to try                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Space home   | The space with a home page (Welcome), as live spaces have: page bar with Set status, the space hero, then the page. Shared "Can view", so no toolbar. Welcome leaves the tree and the count |
| No home page | A space with no home page: the top bar (Quick find, New page, Share), hero, prompts and Recently updated                                                                                    |
| Page         | Onboarding, which has no status (Set status). Open a page in the tree; its ancestors expand                                                                                                 |
| Subpage      | Release process (In review) under Engineering: breadcrumbs back to Engineering and the space home                                                                                           |
| Share        | Release process with its share modal: search people, pick some (chips), set their role, Share; Open / Restricted; Can edit                                                                  |

Channels and Boards in the product rail show an empty state. The formatting toolbar folds
its buttons into + as the page bar narrows, as the plugin does: widen or narrow the window to see it.

## Not covered

Editing (the collaborative editor; the toolbar buttons and the slash and insert menus do
nothing), comments and inline comments, version history, templates, the space share
modal, "Who has access" and attribute-based page restrictions,
drag-and-drop in the tree, and the page and status menus. Their buttons are
present but do nothing.
