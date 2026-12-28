# Oxide kit

Follow this when building or changing an Oxide prototype, or anything under `src/oxide/`. Read [README.md](README.md) for the component list and the model.

## What the kit is

`src/oxide/` is the one place in the playground that holds design-system-like components outside Compass. It recreates the Oxide mobile client's chrome (Android Compose shell and iOS SwiftUI shell). Oxide chrome is used nowhere else, so it stays here, not in `@mattermost/compass-ui` or `@mattermost/compass-proto`. Do not move Oxide components into compass-design, and do not add non-Oxide components here.

## Building an Oxide prototype

- Wrap the prototype in `OxidePrototype`. It owns the phone frame, the overlay root, the provider and the Platform and Network switchers. Pass `scenes` / `scene` / `onSceneChange` for a scene switcher; do not call `setCenterSlot` yourself.
- Import from `@/oxide` only. Build scenes from kit components first, then Compass (`Button`, `MenuItem`, `UserAvatar`, `MessageSeparator`, …), then primitives.
- Do not branch on platform in scenes. If Android and iOS differ, the difference belongs in a kit component (read `useOxide().platform`, add a `--android` / `--ios` modifier).
- Hooks that read the network (`useOxide`, `useOxideOutbox`) must run inside `OxidePrototype`: put app state in a child component (see the sample's `scenes/app/AppScene.tsx`).
- Call `useOxideOutbox` once and pass its result down, so the channel, thread and tabs share posts.
- Sheets, dialogs and drawers (`OxideSheet`, `OxideAlertDialog`, `ServersDrawer`, …) portal into the phone. Render them anywhere inside `OxidePrototype`. A menu uses `OxideOverflowMenu` (Compass `PortalMenu` + `MenuItem`).
- Copy comes from the Oxide shells. The UI spec at [`../pages/prototypes/oxide/docs/oxide-spec.md`](../pages/prototypes/oxide/docs/oxide-spec.md) lists labels, empty states and dialog text; use it rather than inventing copy.
- Use the fixtures (`OXIDE_CHANNELS`, `OXIDE_POSTS`, …) or extend them. Keep the world consistent: one current user (`OXIDE_ME`), real names, the existing channels.

## Changing the kit

- One folder per component: `Name/Name.tsx`, `Name/Name.module.scss`, `Name/index.ts`; export it from `index.ts` in the right section and list it in [README.md](README.md).
- Every component and prop gets JSDoc that says what it is in Oxide terms (name the Compose / SwiftUI source when useful). Designers read these in the editor.
- Props: lowercase kebab-case variant values, `on*` callbacks, no platform prop (the provider supplies it).
- Colours: theme variables and the `--oxide-*` aliases in `OxideProvider/OxideProvider.module.scss`. Add an alias there rather than repeating colour math in a component. Raw values only for device chrome and Material sizes with no token (comment them).
- Check every change on Android and iOS, Online / Congested / Offline, and a light (Denim, Quartz) and a dark (Onyx) theme.
- The playground styling rules apply in full: one BEM block per module, opacity floors, tokens for motion, `Scrollbar` for scroll regions, grid 0fr→1fr for collapse.
