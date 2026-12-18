# Mobile Video Calls Prototype — UX Specification

**Status:** Phase 3 complete (active stage, sheets, widget, cross-app PiP)
**Prototype route:** `/prototypes/mobile-video-calls`
**Branch:** `cursor/mobile-video-calls-phase1-699f` → PR #142

---

## 1. Overview and Scope

This prototype demonstrates the full mobile video-call lifecycle on iPhone (portrait, 393×852) and iPad (landscape, 1024×768), carrying forward all Desktop `video-calls` functionality: three conversation types (DM, GM, Channel), all call phases, Video / Audio / Phone modes, up to 10 participants, recording, host controls, reactions, chat, participants list, call info, call settings, and the persistent widget and cross-app PiP surfaces introduced in Confluence Phase 2 and Phase 3.

**Figma references:**

- [Video-Calling node 1270-54723](https://www.figma.com/design/WcvNikeYFxnW15IaZU9JM0/Video-Calling?node-id=1270-54723) — mobile call screens
- [Calls — DM UX Improvements node 1-7](https://www.figma.com/design/CFPZGKAYUxPkDCieLqluGW/Calls---DM-UX-Improvements?node-id=1-7) — DM call flows
- [Calls — DM UX Improvements node 3455-23173](https://www.figma.com/design/CFPZGKAYUxPkDCieLqluGW/Calls---DM-UX-Improvements?node-id=3455-23173) — mobile CallCard post variants
- [Video-Calling node 4078-23686](https://www.figma.com/design/WcvNikeYFxnW15IaZU9JM0/Video-Calling?node-id=4078-23686) — channel ongoing-call banner

**Confluence references:**

- [Phase 1: Mobile Call Answer Intent](https://mattermost.atlassian.net/wiki/spaces/DES/pages/4828626953)
- [Phase 2: Mobile Persistent Call Widget](https://mattermost.atlassian.net/wiki/spaces/DES/pages/4850253826)
- [Phase 3: Cross-app PiP (strawman)](https://mattermost.atlassian.net/wiki/spaces/DES/pages/4845731841)
- [Calls UX Improvements for DM Calls](https://mattermost.atlassian.net/wiki/spaces/DES/pages/4653645825)

---

## 2. Prototype Controls (PrototypeTopNav)

| Slot   | Controls                                                                                                                                                                                                          |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start  | **FormFactorControl** — Phone / Tablet toggle                                                                                                                                                                     |
| Center | **Conversation** (DM / GM / Channel) · **Phase** (No call / Ongoing / Pre-join / Calling / Incoming / Joining / In call) · **Surface** (Full / Widget / PiP) · **ParticipantCountControl** (2–10; disabled on DM) |

Surface availability rules:

- `full-screen` — available for all phases
- `minimized` (Widget) — only when `phase === 'active'`
- `cross-app-pip` (PiP) — only when `phase === 'active'`

---

## 3. Form Factors and Navigation

### Phone (393×852, portrait)

- Home screen is `HomeTabScene` — `MobileHome` with `MobileTeamSidebar`, `MobileChannelsSidebar`, `MobileTabBar`.
- Tapping a channel or DM pushes `ConversationScene` from the right (slide transition).
- Call overlay layers above the full app stack (`z-index: 2`) with a dark full-bleed surface.

### Tablet (1024×768, landscape)

- Split-view: left sidebar column (team + channels) + right `ConversationScene` are always visible simultaneously.
- Call overlay similarly layers over the full split-view.
- Video stage uses desktop `VideoStage` with `useStageLayout` for multi-row grids.

### DeviceFrame scaling

A `ResizeObserver`-driven scale wrapper computes `scale = Math.min(1, availW / outerW, availH / outerH)` so both device frames fit without clipping or scroll at typical desktop viewport widths (1280 px, 1440 px).

---

## 4. Entry Points and Conversation Surfaces

### Sidebar call-active indicator (`HomeTabScene`)

When `phase === 'active'` or `phase === 'ongoing'`, the channel row in `MobileChannelsSidebar` shows a phone-icon pill. The row where the **current user** is in a call renders the pill with a green background (via `[data-call-pill='true']`); other channels with unrelated ongoing calls keep the neutral icon.

### Header call button (`ConversationScene`)

An `IconButton` is injected into the `MobileNavigationBar` right area via a `:global` CSS override widening the right zone. It opens `StartCallSheet`. When server features have no video and no phone, a DM tap starts the call directly.

### StartCallSheet

Opens as a `MobileBottomSheet` with `MobileMenuItem` rows:

- **Mattermost call:** Start video call, Start audio call
- Copy call link (DM+phone only: divider below; otherwise: no divider)
- Phone call (DM + phone feature only)
- Call settings (opens `MobileCallSettingsModal`)

### Ongoing call banner (`MobileChannelCallBanner`)

Shown when `phase === 'ongoing' && callContext !== 'dm'`. Matches Figma `4078:23686`:

- Background: `--color-success-600` (#339970), `border-radius: 8px`, Elevation 2 shadow
- Left: `phone-in-talk` icon (16 px) · **"Join call"** (semibold 14 px) · elapsed time (regular, 80% opacity)
- Right: `UserAvatarGroup` (up to 3 avatars, size=24) · dismiss `IconButton` (rgba(255,255,255,0.56))
- Tap area covers the left+text as a `<button>` calling `actions.startCall()`

### CallCard post variants (`ConversationScene`)

Seven DM mobile variants matched to Figma `3455-23173`:

| State            | `meta`        | Buttons |
| ---------------- | ------------- | ------- |
| Calling          | "just now"    | —       |
| Incoming         | —             | Join    |
| Joined           | "just now"    | —       |
| Canceled         | "Canceled"    | —       |
| No answer        | "No answer"   | —       |
| Missed           | "Missed call" | —       |
| Ended + duration | "X minutes"   | —       |

---

## 5. Pre-join, Ringing, and Incoming

### Pre-join skip logic

When `skipPreJoin === true` **or** `callContext === 'dm'`, `startCall()` moves directly to `calling` without a pre-join lobby (Google Meet mobile pattern).

### PreJoinScene (full-screen dark)

- **Phone:** vertical stack — back/cancel · title · camera preview · mic/camera/audio-route controls · green "Start call" / "Join call"
- **Tablet:** two-column — preview left, device selectors + CTA right

### CallingScene (outgoing DM)

Full-screen dark ringing: callee avatar with `CallingPulse`, "Calling" header, outbound ring sound (loop). Auto-answers after 6 s (demo default) or times out at 30 s with `state.outboundOutcome === 'no-answer'`.

### IncomingCallScene

Full-screen dark ringing takeover: caller avatar, call-type badge, "Incoming video call" / "Incoming audio call", red Decline + green Accept. 30 s timeout → missed call `CallCard`.

### JoiningScene

Atomic answer-intent destination: retains incoming call layout ("Joining call…", Cancel) while underlying navigation completes, then auto-transitions to `ActiveCallScene`.

---

## 6. Active Call Stage and Layouts

### HUD auto-hide

Tap anywhere on the stage to reset a 4-second hide timer. Header and controls bar fade out with `opacity: 0` and a subtle translate on the hide transition.

### 1:1 Video Call (DM, Video mode)

- Remote video fills full viewport
- `MobileSelfViewPip` (wraps desktop `SelfViewPip`, `size="compact"`, 112 px wide) in draggable corner
- Tap stage → HUD; "People" button hidden in 1:1 DM per `4653645825`

### Group Video — Grid (3–10 participants, phone)

| Count | Layout                                                               |
| ----- | -------------------------------------------------------------------- |
| 2     | `1×2` (2 rows of 1)                                                  |
| 3–4   | `2×2`                                                                |
| 5–6   | `2×3`                                                                |
| 7–10  | Paged `2×3` with `PaginationDots` (1-indexed, `dotStyle="inverted"`) |

Tablet: multi-row grid delegating to desktop `VideoStage` with `useStageLayout`.

### Group Video — Speaker view

- **Phone:** large featured tile top + horizontal scrollable filmstrip strip (100 px) above controls
- **Tablet:** featured tile + side strip (desktop `VideoStage` handles)
- Toggle between Grid/Speaker via the `DotsHorizontal` button in `MobileCallHeader`

### Audio mode (`MobileAudioRoom`)

- Wraps desktop `AudioRoom` on a dark `#1e1e1e` background
- No camera button, view toggle, or self-view PiP in controls bar

### Screen share (`ScreenShareViewScene`)

- Full-bleed shared-screen placeholder with Fit / Fill toggle (ArrowExpand / ArrowCollapse)
- Presenter label in header ("You are sharing" / "[Name] is sharing")
- Collapsible filmstrip of up to 4 participant thumbnails at bottom
- Controls bar at bottom; collapse/expand filmstrip chevron

---

## 7. MobileCallHeader

Meet-style dark top bar (56 px min-height):

- **Left:** ChevronDown (minimize to widget) · title + elapsed timer · `RecordingIndicator` (when recording)
- **Right:** SwapHorizontal (flip camera; video+cameraOn only) · `AudioRouteIcon` (opens `DevicePickerSheet`) · DotsHorizontal (view toggle; video only)

---

## 8. MobileCallControlsBar

5-button thumb-reachable bottom dock (≥ 44 px touch targets), spaced evenly in a pill container:

- **Mic** — toggle on/off; MicrophoneOff icon when muted
- **Camera** — toggle on/off; hidden in audio/phone mode
- **Reactions / Hand** — opens `ReactionsSheet`
- **More** — opens `CallMoreSheet`
- **Leave** — red background; opens `LeaveHostSheet` for host in group calls; direct leave otherwise

---

## 9. In-call Bottom Sheets

All sheets are `MobileBottomSheet` on phone. One sheet open at a time (`state.activeSheet`).

| Sheet                     | Opens from                 | Contents                                                                                                                     |
| ------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `ParticipantsSheet`       | (future nav, now via More) | Raised hands first; `UserAvatar`; `HandRight` or `MicOff` trailing; tap → `TileActionSheet`                                  |
| `CallChatSheet`           | More → "Call chat"         | `MobileMessage` list + `MobileMessageInput`; uses `callChat.ts`                                                              |
| `ReactionsSheet`          | Reactions/Hand button      | Emoji quick row (8 emojis) + Raise/Lower hand button                                                                         |
| `DevicePickerSheet`       | AudioRoute button          | Audio routes (Speaker/Earpiece/Bluetooth/Headset); Camera devices when video+cameraOn                                        |
| `CallMoreSheet`           | More button                | Raise hand, Record, Call chat, Share screen (disabled), Call info, Call settings; `CallInfoPanel` `fullWidth` for channel/GM |
| `TileActionSheet`         | Tap a tile                 | Pin/Unpin · Mute · Make host · Remove (destructive)                                                                          |
| `LeaveHostSheet`          | Leave button (host)        | End for everyone (destructive + subtitle) · Leave                                                                            |
| `IncomingWhileInCallCard` | Simulated incoming         | Centered overlay: 64 px avatar, "[Name] is calling", body text, Decline + End & accept                                       |

### TileActionSheet

Tap a video tile opens `TileActionSheet`. On phone, `MobileVideoTile` wraps the desktop `VideoTile` in a `role="button"` container div; tap calls `onTap(id)` → `actions.setTileActionTarget(id)` → `setActiveSheet('tile-actions')`.

### CallMoreSheet — CallInfoPanel

For channel and GM calls, `CallMoreSheet` renders `<CallInfoPanel fullWidth ... />` below the menu items, showing dial-in number, PIN, internal link, external link, and external participants toggle.

---

## 10. MobileCallSettingsModal

Opens via `MobileModalStage` (iOS-style scale-and-slide presentation):

- **Audio:** Sounds switch
- **Video:** Camera on when joining switch
- **General:** Skip pre-join switch + subtitle

---

## 11. IncomingWhileInCallCard

Triggered by `state.incomingWhileInCall === true` (simulate via prototype settings). Renders as a centered white card with rounded corners and elevation shadow over the full call view:

- 64 px caller avatar
- "[Name] is calling"
- "You're currently in a call. Do you want to end your current call and accept?"
- Two full-width buttons: `emphasis="tertiary" destructive` Decline + `emphasis="primary"` End & accept

---

## 12. Persistent In-app Widget (`MobileCallWidget`)

Available when `surface === 'minimized'` and `phase === 'active'`. Rendered inside `DeviceFrame` above the app layer.

**6 states (DM/GM/Channel × Calling/Active talking/No one talking):**

- **Audio/Phone mode:** horizontal bar (~220 px wide) with remote participant avatar, name, timer, Mic toggle, Leave
- **Video mode:** 9:16 video tile (120 px wide) with timer overlay, Mic toggle, Camera toggle, Leave

**Interactions:**

- **Drag** via `onPointerDown`/`onPointerUp` — computes final quadrant and snaps to nearest corner
- **Swipe off** (δx or δy > 60 px) → widget dismissed, translucent pull-tab appears at screen edge; tap pull-tab to restore
- **Tap expand** (zero-delta tap) → `actions.setSurface('full-screen')` to return to full-screen call
- Default corner: `bottom-right`

---

## 13. Cross-app PiP (`MobileCrossAppPip`)

Available when `surface === 'cross-app-pip'` and `phase === 'active'`. Covers the full `DeviceFrame` with a mock OS home screen backdrop (dark gradient, app icons, status bar, home indicator).

**iOS simulation:**

- PiP window (top-right, 120 px wide) with video or audio content
- No interactive buttons in the PiP window itself (matching `AVPictureInPictureVideoCallViewController`)
- "Touch to return to Mattermost" banner at the top (taps `actions.setSurface('full-screen')`)

**Android simulation:**

- PiP window with Mic toggle, Leave, and Expand (return) controls visible
- Tap any control to act

Both platforms show the timer badge and leave / mic controls in the PiP controls row.

---

## 14. Sound Transitions

Sounds are managed via `callSounds.ts` and controlled by `state.soundOn`:

| Phase transition               | Sound                          |
| ------------------------------ | ------------------------------ |
| → `calling`                    | `ring-outgoing` (loop)         |
| → `incoming`                   | `ring-incoming` (loop)         |
| → `joining`                    | stop all                       |
| → `active`                     | stop + play `join-self` (once) |
| `active` → `idle` or `ongoing` | play `leave`                   |
| Any other exit                 | stop all                       |

---

## 15. State Model (`useMobileVideoCallState.ts`)

Mobile-specific state added on top of the desktop model:

| Field                 | Type                                              | Default         | Purpose                                 |
| --------------------- | ------------------------------------------------- | --------------- | --------------------------------------- |
| `formFactor`          | `'phone' \| 'tablet'`                             | `'phone'`       | Controls layout switching               |
| `surface`             | `'full-screen' \| 'minimized' \| 'cross-app-pip'` | `'full-screen'` | Active render surface                   |
| `navScreen`           | `'home' \| 'channel'`                             | `'home'`        | Phone push/pop nav stack                |
| `activeSheet`         | `MobileSheet \| null`                             | `null`          | Currently open bottom sheet             |
| `tileActionTargetId`  | `string \| null`                                  | `null`          | Participant targeted by TileActionSheet |
| `settingsOpen`        | `boolean`                                         | `false`         | Settings modal visibility               |
| `cameraFacing`        | `'front' \| 'back'`                               | `'front'`       | Active camera                           |
| `audioRoute`          | `AudioRoute`                                      | `'speaker'`     | Active audio output route               |
| `gridPage`            | `number`                                          | `1`             | PaginationDots current page (1-indexed) |
| `incomingWhileInCall` | `boolean`                                         | `false`         | Simulates second incoming call          |
| `soundOn`             | `boolean`                                         | `true`          | Master sound toggle                     |
| `skipPreJoin`         | `boolean`                                         | `false`         | Skip lobby on call start                |

---

## 16. Compass Token Usage

All spacing uses `--spacing-*` tokens. All colors use Compass role tokens (`--center-channel-bg`, `--button-bg`, etc.) except:

- Call stage background: `#1a1a1a` (dark call canvas; no semantic token for call surface color)
- `--color-success-600` (#339970) for the banner background (Compass palette token)

Typography uses `--font-size-100` / `--line-height-100` (Body 100) for the banner and sheets, `--font-size-75` / `--line-height-75` (Body 75) for section headings.

---

## 17. Component Inventory

### From `@mattermost/compass-ui`

`Icon`, `IconButton`, `Button` (with `destructive` for danger actions), `UserAvatar`, `UserAvatarGroup` (banner, participants), `Switch` (settings), `PaginationDots` (`dotStyle="inverted"`, 1-indexed), `Scrollbar` (`alwaysVisible`), `MessageSeparator`

### From `@mattermost/compass-proto`

`MobileHome`, `MobileTeamSidebar`, `MobileChannelsSidebar`, `MobileTabBar`, `MobileNavigationBar`, `MobileMessage`, `MobileMessageInput`, `MobileMenuItem`, `MobileModal`, `MobileBottomSheet`, `CallCard`, `CallNotice`, `CallInfoPanel`, `RecordingIndicator`

### Desktop `video-calls` reuse

`VideoStage`, `VideoTile`, `SelfViewPip`, `AudioRoom`, `ReactionBurst`, `CallNotice` (component), `useStageLayout`, `useCallTimer`, `callSounds`, `callChat`

---

## 18. Open Questions and Follow-ups

1. **`MobileNavigationBar` call action slot** — currently injected via `:global` CSS override widening the right area. A `trailingActions` or `callAction` prop in `compass-proto` would be the clean solution. Filed for compass-design follow-up.

2. **`callActive` on `MobileChannelsSidebar`** — The model type does not include `callActive`; passed via `as any` cast in `HomeTabScene`. Filed for compass-design follow-up to add `callActive?: boolean` to `ChannelsSidebarItemModel`.

3. **Tablet right-hand pane** — `ParticipantsSheet` and `CallChatSheet` currently open as full-width `MobileBottomSheet` on tablet too. The plan spec calls for a `320px` right-hand slide-over pane that resizes the stage; deferred to a future iteration.

4. **`MobilePrototypeSettings` popover** — planned settings cog popover for `remoteVideo`, `myConnection`, `incomingWhileInCall`, PiP platform toggle, etc. Deferred to a future phase; for now settings live in `MobileCallSettingsModal`.

5. **Landscape phone rotation** — not in scope for this prototype iteration.

6. **Audio/Phone mode CallingScene self-view** — `SelfViewPip` is omitted in audio/phone mode as designed; Phone mode shows only the callee avatar + pulse.

7. **CallKit / ConnectionService native lock-screen UI** — out of scope; the prototype runs in a web browser.
