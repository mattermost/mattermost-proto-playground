# Mattermost Oxide — docs

Oxide is the alpha Mattermost mobile client for contested and degraded networks:
a Rust core (`oxide-core`) owns all state, and thin Android (Compose) and iOS
(SwiftUI) shells render it. This prototype recreates both shells in React,
using only the shared Oxide kit in `@mattermost/compass-proto` (`packages/compass-proto/src/oxide/` in compass-design).

| Item                    | Link                                                                                                                                                                         | Type        |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Prompt                  | [`oxide-prompt.md`](oxide-prompt.md)                                                                                                                                         | requirement |
| UI spec (from code)     | [`oxide-spec.md`](oxide-spec.md)                                                                                                                                             | background  |
| Design system (MASTER)  | [`design-system/oxide/MASTER.md`](https://github.com/mattermost/mattermost-mobile-oxide/blob/main/design-system/oxide/MASTER.md)                                             | requirement |
| Onboarding page spec    | [`design-system/oxide/pages/onboarding.md`](https://github.com/mattermost/mattermost-mobile-oxide/blob/main/design-system/oxide/pages/onboarding.md)                         | requirement |
| Classic mobile chrome   | [`oxide-classic-mobile-chrome` skill](https://github.com/mattermost/mattermost-mobile-oxide/blob/main/.cursor/skills/oxide-classic-mobile-chrome/SKILL.md)                   | requirement |
| Brand tokens            | [`oxide-mobile-brand` skill](https://github.com/mattermost/mattermost-mobile-oxide/blob/main/.cursor/skills/oxide-mobile-brand/SKILL.md)                                     | requirement |
| Adaptive network rules  | [`.cursor/rules/adaptive-network.mdc`](https://github.com/mattermost/mattermost-mobile-oxide/blob/main/.cursor/rules/adaptive-network.mdc)                                   | requirement |
| Android shell source    | [`android/app/src/main/kotlin/com/mattermost/oxide/ui`](https://github.com/mattermost/mattermost-mobile-oxide/tree/main/android/app/src/main/kotlin/com/mattermost/oxide/ui) | background  |
| iOS shell source        | [`ios/Oxide/UI`](https://github.com/mattermost/mattermost-mobile-oxide/tree/main/ios/Oxide/UI)                                                                               | background  |
| README and architecture | [`README.md`](https://github.com/mattermost/mattermost-mobile-oxide/blob/main/README.md)                                                                                     | background  |
| Parity status           | [`docs/parity-progress.md`](https://github.com/mattermost/mattermost-mobile-oxide/blob/main/docs/parity-progress.md)                                                         | background  |

Built against `mattermost-mobile-oxide` at commit `8457f91` (27 Dec 2026). The
specs above win over the README screenshots, which predate the current
onboarding and sidebar chrome.

## How the prototype maps Oxide

| Oxide                                 | Here                                                                                       |
| ------------------------------------- | ------------------------------------------------------------------------------------------ |
| Server theme (`OxideColors`)          | Playground theme switcher (Denim, Sapphire, Quartz, Indigo, Onyx) — same server theme keys |
| Brand tokens (`BrandTokens`)          | `--oxide-*` aliases on the prototype root, each pointing at a Compass colour token         |
| Compass icon font (`CompassIcon`)     | `Icon` + `@mattermost/compass-icons`                                                       |
| Android Compose shell / iOS SwiftUI   | **Platform** switcher: docked Material chrome vs iOS 26 glass chrome                       |
| Core `NetworkPosture` + feature gates | **Network** switcher: Online / Congested / Offline banners, gated images and search        |
| Core outbox                           | `useOxideOutbox`: Queued → Sending → Sent, held offline; `#fail` in a message fails it     |

Token stand-ins (no exact Compass colour): Sky `#C5D2EC` → `--color-blue-100`;
on-dark error `#FFA3A3` → `--color-red-100`.

## Scenes

| Scene      | What to try                                                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Onboarding | Notice, welcome story, server URL (`offline` or `example.org` in the URL show errors), login (`wrong` password), team          |
| Home       | Team switcher, servers drawer, `…` menu (Network mode, About), unread filter, long-press a channel                             |
| Channel    | Send while Offline, switch back to Online, send `#fail`, long-press a post, open the thread                                    |
| Thread     | Follow chip, reply                                                                                                             |
| Call       | Joins the Logistics call: mute, React (raise hand, reactions), People, Speaker, Minimize to the bar, Leave; Offline reconnects |
| Search     | Search options, `in:` / `from:`, Messages / Files; Congested gates search                                                      |
| Activity   | Filter chips, unread toggle, mark all read                                                                                     |
| Saved      | Save a post from its actions sheet                                                                                             |
| You        | Status sheet, Switch server, Log out (confirm returns to onboarding)                                                           |

## Not covered

Boards and the Apps Framework are Oxide non-goals. Calls covers joining, the call screen and the current call bar, but not host controls, recording, captions, audio routes or incoming-call banners. Agents chat,
Playbooks runs and Settings sub-pages appear only as entry points.
