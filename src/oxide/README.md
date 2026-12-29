# Oxide kit

Building blocks for prototypes of **Mattermost Oxide**, the Android and iOS
client built for contested and degraded networks (DDIL). Every component reads
the platform (Android or iOS), the network posture and the playground theme
from one provider, so a prototype built from the kit flips between both shells
and every network state from the top nav.

The kit is playground-only. It is not part of `@mattermost/compass-ui` or
`@mattermost/compass-proto`: Oxide's mobile chrome is not used anywhere else.
It is built on Compass tokens, icons and components wherever they fit.

The **Oxide sample** prototype (`src/pages/prototypes/oxide/`) uses every part
of the kit. Read it, or copy it, to start.

## Start a prototype

```tsx
import {
  OXIDE_POSTS,
  OxidePrototype,
  OxideScreen,
  ConversationHeader,
  PostList,
  ComposeBar,
  channelPosts,
  useOxideOutbox,
} from '@/oxide';

export default function MyOxideIdea() {
  return (
    <OxidePrototype>
      <Channel />
    </OxidePrototype>
  );
}

// Hooks that read the network (useOxide, useOxideOutbox) must run inside
// OxidePrototype, so screens live in a child component.
function Channel() {
  const outbox = useOxideOutbox(OXIDE_POSTS);
  return (
    <OxideScreen
      header={
        <ConversationHeader title="Incident Response" onBack={() => {}} />
      }
      footer={
        <ComposeBar
          placeholder="Write to Incident Response"
          onSend={(t) => outbox.send('incident-response', t)}
        />
      }
    >
      <PostList
        posts={channelPosts(outbox.posts, 'incident-response')}
        allPosts={outbox.posts}
      />
    </OxideScreen>
  );
}
```

Then register it in `src/manifests/prototypes.ts` like any other prototype.
Multi-scene Oxide prototypes pass `scenes`, `scene` and `onSceneChange` to
`OxidePrototype`, which puts the scene switcher next to the Platform and
Network switchers. Follow the usual prototype layout (`scenes/`, `docs/`) from
[the prototypes guide](../pages/prototypes/AGENTS.md#folder-structure).

Import everything from `@/oxide`.

## The model

| Concept       | Where it comes from                                                                                               |
| ------------- | ----------------------------------------------------------------------------------------------------------------- |
| Platform      | `OxidePrototype` (Platform switcher). Read it with `useOxide().platform`.                                         |
| Network       | Network switcher: Online, Congested, Offline. `useOxide().posture`.                                               |
| Network mode  | `NetworkModeSheet`: Auto, Full, Conservative, Minimal. Manual modes pin the feature gates.                        |
| Feature gates | `useOxide().gates`: `autoLoadImages`, `searchEnabled`, `linkPreviews`, `emitTyping`. Off unless the link is good. |
| Theme         | The playground theme switcher. Oxide draws the server theme, which maps 1:1 to Compass theme variables.           |
| Outbox        | `useOxideOutbox`: my posts go Queued → Sending → Sent one at a time, wait while offline, and fail on `#fail`.     |

Components already respond to these: `GatedImage` waits for a tap on a slow
link, `ComposeBar` hides typing, `ConnectionBanner` and `ConnectionDot` show the
posture, and `PostRow` draws the delivery state.

## Components

All components have typed props with JSDoc; hover them in the editor.

**Setup**

- `OxidePrototype`: the phone stage, provider and top-nav switchers. Wrap every Oxide prototype in it. The phone fits the page by default; the Fit / 100% control in the stage corner draws it at full size.
- `OxidePhone`, `AndroidFrame`: the device frames (`OxidePrototype` picks one).

**Onboarding** (brand surface)

- `OnboardingSurface`, `OnboardingScreen`: the denim brand background and a step layout with forward and back motion.
- `OnboardingField`, `OnboardingButton`, `OnboardingRow`: on-dark fields, buttons and list rows.
- `MattermostLockup`, `BrandLoader`, `WelcomeStory`: logo, connecting loader and the welcome carousel.

**App shell**

- `OxideTabScaffold` + `OxideTabBar`: the five Home tabs. Android docks a Material bar; iOS floats a glass capsule and a search circle.
- `OxideScreen`: one screen: header, optional subheader, scrolling body, optional footer.
- `OxideTopBar`: centred title bar for Search, Activity, Saved and You.
- `OxideIconButton`: header and toolbar icon button (bare on Android, glass well on iOS).
- `OxideOverflowMenu`: the `…` button with its menu.
- `ConnectionDot`: the posture dot in headers; tap opens network status.
- `OxideEmptyState`: icon circle, title and subtitle for empty lists.

**Home**

- `ChannelListHeader`, `FindChannelsRow`, `ShortcutTiles`, `SidebarCategory`, `ChannelRow`: the channel list.

**Tabs**

- `SearchHeader`: the denim search header and field.
- `OxideFilterChips`: the filter chip row (Activity, search scopes).
- `FeedRow`: a row in Activity, Saved and search results.
- `YouIdentity`, `YouSection`, `YouRow`: the You tab.

**Channel and thread**

- `ConversationHeader`: channel and thread header with back, title and actions.
- `ThreadFollowChip`: Follow / Following.
- `PostList`: a timeline from fixture posts, with date and new-message separators, grouping and thread footers.
- `PostRow`: one post, with delivery state, priority, reactions, image and thread footer.
- `GatedImage`: an image that follows the `autoLoadImages` gate.
- `ComposeBar`: the composer (docked on Android, floating on iOS).

**Calls**

- `useOxideCall`: the simulated call. Join or start, timer, rotating speaker, mute, raise hand, reactions, speaker; Offline shows Reconnecting…. Call it once and pass it down.
- `JoinCallBanner`: the green "Join call" strip under the channel header while a call I'm not in is running.
- `CurrentCallBar`: the call I'm in, docked under the channel header: who is talking, Mute, Leave; tap opens the call screen.
- `CallScreen`: the full call screen (participant grid, controls, React row, People sheet). It portals into the phone.
- `CallParticipant`: one person on the call screen, with speaking halos, mute badge, reaction or raised hand.

**Overlays** (they portal into the phone; render them anywhere inside `OxidePrototype`)

- `OxideSheet` + `OxideSheetAction`: a bottom sheet and its rows (a glyph or a person's `avatar` leads).
- `OxideAlertDialog`: confirm dialog (Material dialog on Android, alert on iOS).
- `ServersDrawer`, `TeamSwitcherSheet`: servers and teams.

**Network**

- `NetworkModeSheet`, `NetworkStatusSheet`: mode picker and link status (also the About sheet).
- `ConnectionBanner`: Offline, queued, slow network and "Sent — all caught up".
- `useOxideOutbox`: the simulated outbox. Call it once and pass it down so every screen sees the same posts.

**Utilities**

- `useOxide()`: platform, posture, gates and mode.
- `mentionText(body)`: draws `@username` as a mention in `FeedRow` and `PostRow`.

## Fixtures

`fixtures/oxideFixtures.ts` holds one consistent world: servers, teams, people,
channels, categories and posts (with a thread, an image, reactions, a failed
send and a saved post). Helpers: `oxideUser`, `oxideChannel`, `channelPosts`,
`threadReplies`, `threadParticipants`. Use them, or pass your own data: no
component reads the fixtures directly except `PostList`, which looks up authors
and replies.

## Styling

- Use Compass tokens (`--spacing-*`, `--font-size-*`, `--radius-*`, `--duration-*`) and the theme variables (`--sidebar-bg`, `--center-channel-bg`, `--button-bg`, …).
- `OxideProvider` adds `--oxide-*` aliases for Oxide colour roles: `--oxide-primary`, `--oxide-error`, `--oxide-chip-bg`, `--oxide-surface-elevated`, `--oxide-divider`, `--oxide-on-surface-muted`, the `--oxide-on-dark-*` brand set and the iOS glass fills. Prefer these over new colour math.
- Platform differences go in the component: read `useOxide().platform` and add a `--android` / `--ios` modifier. Scenes should not branch on platform.
- The playground styling rules apply: one BEM block per module, opacity floors, `Scrollbar` for scroll regions.

## Source

Built from the Oxide Android (Compose) and iOS (SwiftUI) shells. The prototype
docs list the sources and a UI spec extracted from them:
[`src/pages/prototypes/oxide/docs/`](../pages/prototypes/oxide/docs/README.md).
