# Prototypes

Follow this when working under `src/pages/prototypes/`.

For scaffolding a new multi-scene prototype end-to-end, use [.agents/skills/scaffold-prototype/SKILL.md](../../../.agents/skills/scaffold-prototype/SKILL.md). Scene UI follows [compass-build](https://github.com/mattermost/compass-design/blob/main/skills/compass-toolkit/skills/compass-build/SKILL.md) (prototype context). Audit it with [compass-review](https://github.com/mattermost/compass-design/blob/main/skills/compass-toolkit/skills/compass-review/SKILL.md) before calling the work done.

For a **guided walkthrough viewing mode** on an existing prototype (content file, focus anchors, mode chrome), use [.agents/skills/guided-walkthrough/SKILL.md](../../../.agents/skills/guided-walkthrough/SKILL.md). Runtime lives under `src/walkthrough/`.

## Imports

Use `@mattermost/compass-ui` **subpath** imports only — never the root barrel:

```tsx
import { Button } from '@mattermost/compass-ui/components/button';
import { useExitAnimation } from '@/hooks/useExitAnimation';
```

PascalCase folders map to kebab-case segments (`ChannelSidebarItem` → `components/channel-sidebar-item`). Style sub-exports (`btnStyles`, `messageStyles`) come from the owning component subpath. Split multi-component imports into separate subpath lines.

`@mattermost/compass-proto` has **no subpath exports** — import named exports from the package root. Glyphs come from `@mattermost/compass-icons/components/<kebab>` and wrap in `Icon`.

Playground chrome (`PrototypeTopNav`, `SceneSwitcher`) lives in this repo, not either Compass package.

### Common `@mattermost/compass-ui` components

| Use for                                              | Export                        | Import                                                                |
| ---------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------- |
| System Console settings section                      | `AdminPanel`                  | `@mattermost/compass-ui/components/admin-panel`                       |
| Section action rail (pass via `AdminPanel` `footer`) | `AdminPanelFooter`            | `@mattermost/compass-ui/components/admin-panel-footer`                |
| System Console page title                            | `AdminConsoleHeader`          | `@mattermost/compass-ui/components/admin-console-header`              |
| System Console page Save / Cancel bar                | `AdminConsoleFooter`          | `@mattermost/compass-ui/components/admin-console-footer`              |
| Dialog / modal (desktop)                             | `Modal`                       | `@mattermost/compass-ui/components/modal`                             |
| Menu row                                             | `MenuItem`                    | `@mattermost/compass-ui/components/menu-item`                         |
| Search field                                         | `SearchInput`                 | `@mattermost/compass-ui/components/search-input`                      |
| Text field                                           | `TextInput`                   | `@mattermost/compass-ui/components/text-input`                        |
| User avatar                                          | `UserAvatar`                  | `@mattermost/compass-ui/components/user-avatar`                       |
| Channel / DM sidebar row (type glyph built in)       | `ChannelSidebarItem`          | `@mattermost/compass-ui/components/channel-sidebar-item`              |
| Icon wrapper                                         | `Icon`                        | `@mattermost/compass-ui/components/icon`                              |
| Mention count                                        | `MentionBadge`                | `@mattermost/compass-ui/components/mention-badge`                     |
| Unread indicator                                     | `UnreadBadge`                 | `@mattermost/compass-ui/components/unread-badge`                      |
| Presence (online / away / do-not-disturb)            | `StatusBadge`                 | `@mattermost/compass-ui/components/status-badge`                      |
| Button                                               | `Button`                      | `@mattermost/compass-ui/components/button`                            |
| Icon-only button                                     | `IconButton`                  | `@mattermost/compass-ui/components/icon-button`                       |
| Empty view                                           | `EmptyState`                  | `@mattermost/compass-ui/components/empty-state`                       |
| Tooltip (visual chrome only)                         | `Tooltip`                     | `@mattermost/compass-ui/components/tooltip`                           |
| Walkthrough / product tour card                      | `TourPoint`                   | `@mattermost/compass-ui/components/tour-point`                        |
| Chat message                                         | `Message`                     | `@mattermost/compass-proto`                                           |
| Composer                                             | `MessageInput`                | `@mattermost/compass-proto`                                           |
| Channel header                                       | `ChannelHeader`               | `@mattermost/compass-proto`                                           |
| Divider                                              | `Divider`                     | `@mattermost/compass-ui/components/divider`                           |
| Scroll container                                     | `Scrollbar`                   | `@mattermost/compass-ui/components/scrollbar`                         |
| Chip                                                 | `Chip`                        | `@mattermost/compass-ui/components/chip`                              |
| Metadata label (BOT, Guest)                          | `Tag`                         | `@mattermost/compass-ui/components/tag`                               |
| Typeahead / multi-select                             | `Combobox`                    | `@mattermost/compass-ui/components/combobox`                          |
| Closed single-select                                 | `Select`                      | `@mattermost/compass-ui/components/select`                            |
| Heading / filter trigger                             | `Dropdown`                    | `@mattermost/compass-ui/components/dropdown`                          |
| Multi-line text                                      | `TextArea`                    | `@mattermost/compass-ui/components/text-area`                         |
| Check / radio / switch                               | `Checkbox`, `Radio`, `Switch` | `@mattermost/compass-ui/components/checkbox` (also `radio`, `switch`) |
| Tabs                                                 | `Tabs`                        | `@mattermost/compass-ui/components/tabs`                              |
| Transient confirmation                               | `Toast`                       | `@mattermost/compass-ui/components/toast`                             |
| Menu surface                                         | `PopoverMenu`                 | `@mattermost/compass-ui/components/popover-menu`                      |
| Date / unread rule in a message list                 | `MessageSeparator`            | `@mattermost/compass-ui/components/message-separator`                 |

There is no `Dialog` — use `Modal`. Host owns open/close, portal, and backdrop; `Modal` owns dialog focus and Escape.

`AdminPanel` is the bordered sheet for a single System Console settings section (header and/or body; footer optional via `AdminPanelFooter`). Prefer `title` / expand / switch props on `AdminPanel` over mounting `AdminPanelHeader` yourself. Header-only and body-only panels are valid; footer-only is not. Pair with proto `AdminConsoleSidebar` plus `AdminConsoleHeader` / `AdminConsoleFooter` for full console page chrome.

There is no `ChannelIcon`. Standalone channel glyph:

```tsx
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import LockIcon from '@mattermost/compass-icons/components/lock';
import { Icon } from '@mattermost/compass-ui/components/icon';

<Icon glyph={<GlobeIcon />} size="16" />;
```

Sidebar rows use `ChannelSidebarItem` with `leadingVisual` (`'public'` \| `'private'` \| `'direct-message'` \| …).

### Common `@mattermost/compass-proto` components

| Use for                          | Export                                                        | Import                      |
| -------------------------------- | ------------------------------------------------------------- | --------------------------- |
| Desktop channel layout           | `ChannelShell`                                                | `@mattermost/compass-proto` |
| Team sidebar                     | `TeamSidebar`                                                 | `@mattermost/compass-proto` |
| Desktop sidebar                  | `ChannelsSidebar`                                             | `@mattermost/compass-proto` |
| Global header                    | `GlobalHeader`                                                | `@mattermost/compass-proto` |
| Admin console sidebar            | `AdminConsoleSidebar`                                         | `@mattermost/compass-proto` |
| Hardcoded menu recipes           | `PlusMenu`, `HelpMenu`, `ChannelMenu`, `TeamMenu`, …          | `@mattermost/compass-proto` |
| Default sidebar fixture          | `buildDefaultChannelsSidebarModel`                            | `@mattermost/compass-proto` |
| Mobile home                      | `MobileHome`                                                  | `@mattermost/compass-proto` |
| Mobile device frame              | `DeviceFrame`                                                 | `@mattermost/compass-proto` |
| Mobile tab bar                   | `MobileTabBar`                                                | `@mattermost/compass-proto` |
| Mobile modal                     | `MobileModal`                                                 | `@mattermost/compass-proto` |
| Mobile modal presenter           | `MobileModalStage`                                            | `@mattermost/compass-proto` |
| Mobile message                   | `MobileMessage`                                               | `@mattermost/compass-proto` |
| Mobile search                    | `MobileSearch`                                                | `@mattermost/compass-proto` |
| Mobile composer / nav / menu row | `MobileMessageInput`, `MobileNavigationBar`, `MobileMenuItem` | `@mattermost/compass-proto` |
| Call widget / popout             | `CallWidget`, `CallPopout`                                    | `@mattermost/compass-proto` |

```tsx
import { ChannelShell, MobileModal } from '@mattermost/compass-proto';
```

### Discovering other exports

The tables above are not exhaustive. Confirm an export against the installed package before using it (no Storybook required). `index.d.ts` uses PascalCase source paths; the compass-ui **import subpath** is kebab-case.

```sh
# Does this export exist?
grep -r "export" node_modules/@mattermost/compass-ui/dist/index.d.ts | grep -i "MenuItem"

# List published component folders (kebab-case = subpath)
ls node_modules/@mattermost/compass-ui/dist/components/

# Named exports for a specific subpath
grep "export" node_modules/@mattermost/compass-ui/dist/components/menu-item/index.d.ts

# Proto (root barrel only)
grep -i "MobileModal" node_modules/@mattermost/compass-proto/dist/index.d.ts
```

### Before using a component

1. Confirm it exists (cheat sheet or grep above).
2. Read installed types for purpose and props — JSDoc on the `.d.ts` is the in-repo source of truth:
   `node_modules/@mattermost/compass-ui/dist/components/<kebab>/<Name>.d.ts`
   Proto: `node_modules/@mattermost/compass-proto/dist/index.d.ts` then the matching file under `dist/components/`.
3. If the sibling clone exists, read the guideline (do not copy it into this repo):
   - `../compass-design/src/guidelines/components/<slug>/<slug>.guideline.mdx`
   - `../compass-design/src/guidelines/patterns/<slug>/<slug>.guideline.mdx`
   - Docs: `https://mattermost.github.io/compass-design/`

Orchestration hooks in this repo live in `src/hooks/` (`useExitAnimation`, `useOutsideClose`). Prefer those over importing the same hooks from `@mattermost/compass-ui/hooks/*`.

### Choose this, not that

| Need                                                 | Use                                                                                           | Not                                                       |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Find / filter                                        | `SearchInput`                                                                                 | `TextInput` or `Combobox`                                 |
| Type a value                                         | `TextInput`                                                                                   | `SearchInput`                                             |
| Multi-line text                                      | `TextArea`                                                                                    | `TextInput`                                               |
| On / off                                             | `Switch`                                                                                      | `Checkbox`                                                |
| Few exclusive options                                | `Radio`                                                                                       | `Select` or stacked `Checkbox`                            |
| Typeahead, long list, or multi-select (chips)        | `Combobox`                                                                                    | `Select`, `SearchInput`, or a custom picker               |
| One value from a short closed list                   | `Select`                                                                                      | `Combobox` or `Dropdown`                                  |
| Heading / filter trigger (not a form value)          | `Dropdown`                                                                                    | `Select` / `Combobox`                                     |
| Selectable / removable token                         | `Chip`                                                                                        | `Tag`                                                     |
| Metadata label (BOT, Guest)                          | `Tag`                                                                                         | `Chip`                                                    |
| Mention count / unread / presence                    | `MentionBadge` / `UnreadBadge` / `StatusBadge`                                                | a custom pill                                             |
| Desktop dialog                                       | `Modal` + host portal / backdrop                                                              | a restyled `div`, or `MobileModal`                        |
| Mobile sheet                                         | `MobileModal` + `MobileModalStage`                                                            | desktop `Modal`                                           |
| Desktop vs mobile message / menu / search            | `Message` / `MenuItem` / `SearchInput` vs `MobileMessage` / `MobileMenuItem` / `MobileSearch` | `platform="mobile"` on the desktop component              |
| Channel type glyph                                   | `Icon` + `GlobeIcon` / `LockIcon`, or `ChannelSidebarItem` `leadingVisual`                    | a `ChannelIcon`                                           |
| Full desktop channel column                          | `ChannelShell`, `ChannelHeader`, `Message`, `MessageInput` (all proto)                        | rebuilding the chrome                                     |
| Sidebar chrome only                                  | `ChannelsSidebar`                                                                             | `ChannelShell`                                            |
| Sidebar demo tree                                    | `buildDefaultChannelsSidebarModel`                                                            | a hand-rolled tree when the fixture fits                  |
| Scroll region                                        | `Scrollbar`                                                                                   | raw `overflow`                                            |
| Date or unread rule in a message list                | `MessageSeparator`                                                                            | `Divider`                                                 |
| Transient confirmation                               | `Toast`                                                                                       | `Modal` or `SectionNotice`                                |
| Tab strip (mutually exclusive view switcher)         | `Tabs`                                                                                        | custom `button[role="tab"]` / `div[role="tablist"]`       |
| Empty / zero-data view                               | `EmptyState`                                                                                  | custom `div` with inline text or icon                     |
| System Console settings section                      | `AdminPanel`                                                                                  | a custom bordered card, `Modal`, or `SectionNotice`       |
| Sectional actions inside a panel                     | `AdminPanel` `footer` + `AdminPanelFooter`                                                    | page-level `AdminConsoleFooter`, or a freeform button row |
| System Console page Save / Cancel                    | `AdminConsoleFooter`                                                                          | `AdminPanelFooter` or ad-hoc footer buttons               |
| Menu surface                                         | `PopoverMenu` + `MenuItem`                                                                    | unstyled `ul` / `div` rows when a menu is what you mean   |
| Result rows in modal pickers and find/search dialogs | `MenuItem` (standalone — no `PopoverMenu` needed)                                             | custom `button` / `li` rows                               |

**Channels sidebar fixtures:** At most one row may be `active`. A favorited channel or DM appears **only** under Favorites — never also in its home category (Channels, DMs, etc.). Prefer `activeChannelName` on `ChannelsSidebar` (or a single `active` flag in a custom model) over setting `active` on multiple rows that share a name.

**Desktop channel shells:** Compose full desktop channel scenes with `ChannelShell` (`@mattermost/compass-proto`) rather than hand-rolling `.shell` / `.shell__center` CSS. Do not import `layoutStyles['channel-shell__*']` outside `ChannelShell` — those classes assume `ChannelShell`'s container positioning and clipping (`position: relative`, `overflow: hidden`). If a scene needs a slot `ChannelShell` lacks, extend `ChannelShell` in `compass-design`.

### Overlay wiring

`Tooltip`, `PopoverMenu`, and `ProfilePopover` are **visual chrome only**. The host owns:

- Open / close state
- `createPortal` to `document.body` (or a dedicated overlay root). For a `Modal` or a menu inside a prototype shell, use the shell's overlay root instead; see **Modals and menus inside a prototype shell** below
- Position and stacking
- Focus, Escape, and outside click (`useOutsideClose`)
- Exit animation (`useExitAnimation`) so the surface unmounts after the close motion

`Modal` is different: it owns dialog-level focus and keyboard behavior (initial focus, Tab trap, Escape via `onClose` / `closeOnEscape`, focus restore on unmount). The host still owns portal, overlay/backdrop, scroll lock, stacking, and open state. Prefer `open` + `onExited` for the built-in enter/exit transition, or mount/unmount with `useExitAnimation` if the host drives motion. Do not wrap `Modal` in extra dialog chrome or reimplement a focus trap.

#### Modals and menus inside a prototype shell

Never portal a prototype's modal or menu to `document.body`: the scrim would cover the whole browser window, including `PrototypeTopNav`, instead of staying clipped to the app. `ChannelShell` (its root) and `DeviceFrame` (its screen) are the visible, clipped frame and provide it as the **overlay root**. Anything rendered inside them can read it with `useOverlayRoot()`.

- **Modals:** render them inside the shell (`ChannelShell`'s `overlay` slot, or as children of `DeviceFrame`). `UserSettingsModal` and `SearchModal` then stage in the frame on their own: `absolute`, no page scroll lock. For a bare `ModalOverlay`, spread `useOverlayStage()` onto it, or pass `useOverlayRoot()` as `container` with `lockScroll={false}` and `position: absolute` in `style`. Do not hold your own `shellEl` state.
- **Menus opened from a modal or popover:** use `PortalMenu` from `@mattermost/compass-proto`. It portals into the frame, anchors to its trigger, flips and clamps to the frame's edges, and closes on Escape without closing the surrounding `Modal`. Do not render the menu inline (the modal body clips it) and do not portal it to `document.body` (it escapes the frame).
- **Stacking:** pass `zIndex` explicitly if the shell has its own layers (walkthrough, floating windows) rather than relying on `--z-modal`.
- **Custom shells** that are not `ChannelShell` or `DeviceFrame`: wrap the frame in `OverlayRootProvider`. The frame must be the visible app, not a wider page wrapper: `position: relative`, `overflow: hidden`, the same corner radius, sized to what you see.

Verify in the browser before finishing: open the modal, then compare the bounding rects of the scrim and the visible shell frame. They must match (the scrim may sit inside the frame's border). If the scrim is larger than the visible app, the root is the wrong element. Do not mark this done from reading the code. Open a menu from inside the modal and check that it can extend past the modal edge and still stays within the shell.

Working example: `working-hours/scenes/DesktopScene.tsx` with `working-hours/components/SettingsModal.tsx`. Mobile uses `MobileModalStage` instead; see below.

**Exceptions:** `Combobox`, `Select`, and `DateRangePicker` own their menus. Mobile sheets use `MobileModal` + `MobileModalStage` (from `@mattermost/compass-proto`; see **Mobile Channel → Modal** below).

### RHS panels

For a secondary panel (thread, etc.) that slides in over the primary, see the [RHS overlay pattern](../../../docs/RHS-OVERLAY-PATTERN.md). That doc also defines the standard enter/exit motion for right-hand panels.

### Prototype-only UI

**Before writing any custom element, ask: does a Compass component cover this structure?**
If yes, use it — even when the color or display mode differs from the default. Apply a `className` override and target internals with `:global([class*='component__element'])` selectors. That is cheaper than custom markup and keeps the prototype on real components. This is looser than `compass-build`, and it wins for prototype scene UI. When the override fills a gap that belongs in Compass, open a follow-up issue in the compass-design repo.

The threshold for "close enough to use Compass" is low. A `Chip` that needs a blue tint, a `Button` that needs `align-self: flex-start`, a `Checkbox` with an extra margin — all still use the Compass component with a className override. Only reach for custom HTML when Compass has nothing structurally close.

Decision order:

1. **Name matches a Compass export → use it.** Do not restyle a structural cousin.
2. **Compass component + className override → use it.** Minor visual differences (color, display, margin) do not justify a custom element.
3. **No Compass match → build from primitives.** Flow-specific composition (a Find Channels dialog, a call PIP, a card layout) → `src/pages/prototypes/<slug>/components/`, built from primitives, tokens, and BEM. Be explicit about why Compass has nothing that fits.
4. **Reusable design-system control → implement in compass-design**, not under playground `src/components/` or a prototype folder.

Invented UI must:

- Use Compass CSS variables (`--spacing-*`, `--font-size-*`, `--radius-*`, `--elevation-*`, `--center-channel-color`, `--duration-*`, `--ease-*`)
- Use one BEM block per CSS module (see the styling rule)
- Wrap glyphs in `Icon` + `@mattermost/compass-icons/components/<kebab>`
- Use lowercase kebab-case if you expose variant props
- Meet text ≥ **0.72** / icon ≥ **0.56** opacity floors
- Not invent Button, input, badge, or modal chrome that Compass already ships

### Oxide prototypes

Prototypes of the Oxide mobile client (Android and iOS) are built from the Oxide kit in `@mattermost/compass-proto`, not from the Compass `Mobile*` components. The kit's source, rules and component list are in compass-design (`packages/compass-proto/src/oxide/`, its `README.md`, and the Oxide kit section of `packages/compass-proto/AGENTS.md`). The **Oxide sample** (`oxide/`) is the reference.

- Wrap the prototype in `OxidePrototype` from `@/components/layout/OxidePrototype`. It replaces `DeviceFrame` and the scene switcher wiring: it owns the phone stage, the provider, the theme mapping, and the Platform and Network switchers, and registers the avatars and sample photo with the kit. Pass `scenes` / `scene` / `onSceneChange` for a scene switcher; do not call `setCenterSlot` yourself.
- Import kit components from `@mattermost/compass-proto`. Build scenes from kit components first, then Compass, then primitives.
- Do not branch on platform in scenes. If Android and iOS differ, the difference belongs in a kit component, so fix it in compass-design.
- Hooks that read the network (`useOxide`, `useOxideOutbox`) must run inside `OxidePrototype`: put app state in a child component (see the sample's `scenes/app/AppScene.tsx`). Call `useOxideOutbox` once and pass its result down.
- Copy comes from the Oxide shells; the sample's `docs/oxide-spec.md` lists labels, empty states and dialog text.
- A kit change is a compass-design PR. The playground links compass-proto from the sibling checkout, so no release is needed: build it (`npm run build` in `packages/compass-proto`) and the playground picks it up.

## Scene navigation (default)

URLs in `src/manifests/prototypes.ts` use **`PrototypeTopNav`** (back, title, center slot, theme) — not full Compass `TopNav`.

For multi-scene prototypes, put scene/entry controls in the **center slot**:

1. `usePrototypeChrome()` → `setCenterSlot(<SceneSwitcher …/>)` in a `useEffect`.
2. Cleanup: `() => setCenterSlot(null)`.
3. Re-run when `activeScene` (or equivalent) changes.
4. Prefer `SceneSwitcher`; clear `ariaLabel`; omit `label` unless needed.
5. **Do not** `position: fixed` the scene control to the viewport — it won’t align with the prototype header.

## Mobile Home → Channel navigation

When a mobile prototype navigates from homescreen to channel (and back):

1. Keep both scenes mounted in a stacked `DeviceFrame` shell (`overflow: hidden`).
2. Use a **push** transition: channel slides in from the right (`translateX(100%)` → `0`); home may shift left (`translateX(-30%)`) while covered.
3. Timing: `var(--duration-moderate)` (300ms) with `var(--ease-transition)` (ease-in-out).
4. Pop reverses the same transform; gate pointer events / `aria-hidden` on the offscreen layer.

Tab bar destinations (Search, Mentions, Saved, Profile) use reusable Compass
layouts (`MobileSearch`, `MobileMentions`, `MobileSavedMessages`,
`MobileProfile`, plus `MobileHome` for the home tab). Swap the body above a
shared `MobileTabBar`; do not push them as channel layers. SceneSwitcher may
list those tabs as entry points that set the active tab.

## Mobile Channel → Modal

Prefer shared presenter `MobileModalStage` (`@mattermost/compass-proto`):

```tsx
<MobileModalStage
  open={open}
  modal={
    <MobileModal title="…" onCloseClick={close}>
      …
    </MobileModal>
  }
>
  {/* previous view */}
</MobileModalStage>
```

It owns:

1. Black letterbox behind a scaled previous-view peek (`translateY(status-bar-height)` + `scale(0.92)` + `opacity: 0.9`).
2. `MobileModal` slide-up (`translateY(100%)` → `0`).
3. Timing via `var(--duration-moderate)` / `var(--ease-transition)` and `useExitAnimation` so close reverses before unmount.

Pass `animate={false}` to skip motion (for example a static screenshot scene). Do not reimplement this motion inside prototype folders.

When a prototype can open the modal from more than one scene, lift `MobileModalStage` to the orchestrator, wrap the stacked scenes as `children`, and remember a `modalPeek` (`'home' | 'channel'`, etc.) so the behind layer matches the opener and close returns there.

## Folder structure

Multi-scene prototypes under `src/pages/prototypes/<slug>/`:

```text
<Slug>.tsx            # Orchestrator: scene state, chrome, switch
<slug>Data.ts         # Fixtures (optional)
<slug>Scenes.ts       # Scene ids + labels (optional)
<Slug>.module.scss    # Shared styles
components/           # Prototype-only shared UI (not design-system)
scenes/               # One file per scene-switcher entry
docs/                 # Input references: requirements, PRFAQ/PRD, UX spec, shots, README index
```

- Orchestrator stays thin; persistent cross-scene state lives there.
- Use **`scenes/`**, not `views/`.
- Compass UI / proto pieces come from those packages — do not reimplement them under prototype `components/`. Playground `src/components/` is catalog chrome only.
- Single-scene / tiny prototypes may stay flat until a second scene or the file grows past roughly one screen of JSX.

## Prototype docs

Every prototype has a `docs/` folder at `src/pages/prototypes/<slug>/docs/`. It holds the inputs the prototype is built from, so agents in later sessions can read them instead of asking again.

- The user prompt, saved as `<slug>-prompt.md`, is a requirement source.
- Requirements, PRFAQ / PRD links or excerpts, and other input references.
- UX spec source markdown as `<slug>-spec.md`.
- Screenshots under `docs/shots/`, referenced with **relative** image paths.
- `docs/README.md` — an index of Confluence, Figma, Jira, and PR links. Label every item **requirement** or **background**. An engineering brief is background: never quote it as design requirements.

Rules:

- **Read `docs/` first** when starting work on a prototype.
- When the user provides a prompt or another input (spec, PRFAQ, Figma or Confluence link, screenshots), **add it to `docs/`** and list it in `docs/README.md`.
- No absolute local paths. Link rather than paste anything confidential.
