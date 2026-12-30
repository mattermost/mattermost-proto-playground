# Conflux (Docs) — UI spec

Measured in the browser on the live plugin (`0.2.0+5c90e0a`) at a 1280×800
viewport, in the Denim theme. Sizes are CSS pixels. Offsets marked "page" are
measured from the page view's top-left corner, below the channel header.

## Sidebar page tree

| Part         | Value                                                                 |
| ------------ | --------------------------------------------------------------------- |
| Row          | 32 tall                                                               |
| Link padding | left 48 + 16 × depth                                                  |
| Chevron      | 24×24 at x = 26 + 16 × depth; only on pages with children             |
| Emoji        | 16 box (font 14), 4 right margin                                      |
| Label        | 14, sidebar text at 0.72; white when active                           |
| Active row   | sidebar text at 0.08 background, 4 wide bar on the left               |
| Space toggle | chevron in the space row's trailing actions; collapses the whole tree |
| Group footer | "Add Spaces" button under the SPACES group                            |

## Page view

| Part            | Value                                                                                                                                                                                                      |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page bar        | 41 tall, padding 0 12, gap 16; 28 icon buttons, 6 gap                                                                                                                                                      |
| Toolbar         | Text style \| Bold, Underline, Italic, More formatting \| Bullet list, Numbered list, Text alignment, Color \| Checklist, Emoji, Insert \| Link                                                            |
| Toolbar fold    | the plugin's `foldToolbar`: 36 per button, 21 per separator; Link, Checklist, Align, Numbered, Bullet, Italic, Underline fold into + in that order as the slot narrows; Color, Emoji and Insert never fold |
| Updated text    | 12/16 at 0.75                                                                                                                                                                                              |
| Status tag      | small `Tag`: Draft, In review (warning), Approved (success), Changes requested (danger)                                                                                                                    |
| Breadcrumbs     | page y 61; home icon › ancestors › current                                                                                                                                                                 |
| Heading         | page y 93; emoji 28 in a 32 box (y 109); title Metropolis 36/44, 600, letter-spacing −0.72                                                                                                                 |
| Document column | 748 wide, padding 16 24 40; starts at page y 155                                                                                                                                                           |
| h2              | 22/28, margin 28 top, 8 bottom                                                                                                                                                                             |
| ul / ol         | margin 8, padding-left 24, item gap 6, disc / decimal markers                                                                                                                                              |
| Task list       | no markers, gap 8, checkbox + text                                                                                                                                                                         |
| Callout         | compass-ui `SectionNotice`, margin 12                                                                                                                                                                      |
| Code block      | Menlo 12/20, center channel at 0.05 background, 1 border at 0.16, padding 10 12, margin 10                                                                                                                 |
| Inline code     | Menlo 12.25, center channel at 0.08 background, radius 2, padding 1 4                                                                                                                                      |
| Word count      | 12/20, padding 0 24 16 ("123 words · 456 characters")                                                                                                                                                      |
| Minimap         | heading outline on the right; hidden at a viewport ≤ 1180 (about 840 of page width)                                                                                                                        |

## Space home page

When a space has a home page, opening the space shows that page instead of the
top bar. Measured live on a space whose home page is shared "Can view" (1280
viewport); offsets are from the page view's top-left corner.

| Part        | Value                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------ |
| Page bar    | as on any page, y 0, 41 tall; no formatting toolbar when the page isn't editable                       |
| Set status  | a page with no status: `Button` dim, small, compact, `flag-outline` + label + `chevron-down`, 113 × 28 |
| Hero        | the space hero, margin 12 12 0 (x 12, y 53), 208 tall                                                  |
| Document    | 700 column, starting hero bottom + 16, plus the first block's own top margin                           |
| Not shown   | breadcrumbs, the page's icon and title, the word count                                                 |
| Tree, count | the home page is left out and its sub-pages move to the top level                                      |

## Share modal

Measured live on Release process (1600 viewport).

| Part           | Value                                                                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Dialog         | 704 × 251, radius 12, shadow 0 20 32 at 0.12                                                                                             |
| Header         | title `Share “{page}”` Metropolis 22/28 600 at 33,27; More actions 28 at 495; Copy link secondary small 105 × 32 at 531; Close 40 at 643 |
| Add people     | compass-ui `Combobox`, medium, 638 × 48 at 33,85; results show avatar, name, @username                                                   |
| Inviting       | chips in the field, "Can edit ⌄" quaternary to its right, footer Cancel (tertiary) and Share (primary)                                   |
| General access | footer with divider: globe, "Open ⌄" 14/600 at 75,196, "Anyone in" + link "this space" 12/600, "Can edit ⌄" at 571,197                   |
| Options        | Open / Restricted; Can edit, Can comment, Can view; More actions: Apply to sub-pages, Copy parent’s access                               |

## Space home with no home page

Not in a scene: the kit's `ConfluxSpaceHome`, which a space shows before it has a
home page.

| Part             | Value                                                                 |
| ---------------- | --------------------------------------------------------------------- |
| Top bar          | 52 tall                                                               |
| Hero             | margin 12 12 0, inner padding 40 24 32, gap 20                        |
| Intro            | 40 tile + title 36/44 (y 104), purpose below it with an 8 gap (y 156) |
| Metrics          | 1 left border, padding 0 10 (pages, words, members)                   |
| Body             | padding 32 24 80, gap 24                                              |
| Start prompts    | gap 10                                                                |
| Recently updated | margin 20 0; title 16/24, 8 bottom margin; at most 8 rows             |
| Recent row       | 36 tall, padding 8 10, gap 10; 20×20 icon box; time 12/20             |

## Copy

- Sidebar group: "SPACES"; footer "Add Spaces".
- Space home prompts: "Write an overview", "New page", "Quick find", "Share".
- Section title: "Recently updated".
- Status labels: "Draft", "In review", "Approved", "Changes requested".
- Page bar: "Updated just now" (relative time).

## Product rail and header

Measured on the live webapp at 1280×800 with Docs active.

| Element        | Live                                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Rail           | 72px wide                                                                                                                           |
| Rail tile      | 64×62: 4px padding, 36×36 icon box (radius 8), 4px gap, 11/14px label at weight 500; tiles 4px apart                                |
| Rail icons     | 20px `product-channels`, `product-boards`, `file-text-outline`; inactive at 0.75, active white on a 0.16 box                        |
| Team button    | 40×48: 40px team avatar, initials 14px/600 uppercase, a stacked card peeking 4px below                                              |
| Global header  | 44px; product menu (grid + "Mattermost" wordmark), search, help, mentions, saved, settings, account; no back/forward in the browser |
| Header buttons | 28×28 with 18px glyphs at 0.64                                                                                                      |
