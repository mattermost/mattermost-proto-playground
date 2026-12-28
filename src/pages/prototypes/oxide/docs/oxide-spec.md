<!-- Extracted from the mattermost-mobile-oxide Android and iOS shells at commit 8457f91 for the web kit. Background: the shells win where they disagree with this file. -->

# Oxide UI spec (from code) — for web kit

Source root: Android `android/app/src/main/kotlin/com/mattermost/oxide/ui/` (paths below relative to it); iOS `ios/Oxide/UI/`.
Dimension constant names (`HeaderIconSize`, `SidebarRowInset`, …) are from `theme/Brand.kt`; colour names are `OxideColors` fields (`LocalOxide.current`, abbreviated `c.`).

**Glyph naming rule:** `CompassGlyph` enum (components/CompassIcon.kt) is the compass-icons name in PascalCase → kebab-case (e.g. `SendOutline` → `send-outline`, `HomeVariantOutline` → `home-variant-outline`). Notable names: `server-variant`, `product-playbooks`, `mark-as-unread`, `globe`, `creation-outline`, `forum-outline`, `file-pdf-outline-large`, `clock-send-outline`, `format-letter-case`, `reply-outline`, `emoticon-plus-outline`, `arrow-right-bold-outline`, `hand-right-outline-off`, `phone-in-talk`, `record-square-outline`, `closed-caption-outline`, `monitor-account`, `file-audio-outline`. A few places use Material icons instead (noted as "M3:").
Bottom tabs glyphs (HomeTab.compassGlyph): Home `home-variant-outline`, Search `magnify`, Activity `bell-outline`, Saved `bookmark-outline`, You `account-outline`.

---

## 1. Home / channel list (channels/)

Whole pane is wrapped in `SidebarMaterialTheme` — background `c.sidebar`, text `c.sidebarText`.

### 1.1 Header — `ChannelListChromeHeader.kt`

Row, bg `c.sidebar`, min height `HeaderIconSize` (44), padding h `HeaderIconInset` (16), v 4. Sits under status bar (no top app bar).

| Part                                           | Detail                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Servers button (only when team rail hidden)    | `OxideSidebarIconButton` glyph `server-variant`, a11y "Servers" → opens Servers drawer (§8). 4dp gap after.                                                                                                                                                                                                                                                                                                                 |
| Title line                                     | Team display name (fallback server name, fallback "Channels"). `typography.headlineMedium`, `c.sidebarText`, 1 line ellipsis. Then 6dp gap + `chevron-down` 20dp tint `c.sidebarText @72%`. Then other-team signal: if another team has mentions → compact `MentionBadge(sum)`; else if any other team unread → `UnreadDot` (8dp circle `c.sidebarActiveBorder`); else nothing. Whole line taps → Team switcher sheet (§9). |
| Subtitle line (only when team active + server) | Server display name, `typography.labelMedium`, `c.sidebarText @62%`, 1 line. Tapping also opens team sheet. Connection dot sits at the END of this line (line-slot, 48w) when there's a subtitle; otherwise after the title column.                                                                                                                                                                                         |
| Connection dot                                 | `ConnectionDot` 10dp circle, hidden when Good (see §3).                                                                                                                                                                                                                                                                                                                                                                     |
| `+` button                                     | 44×44 box, glyph `plus` `HeaderIconGlyph` (22) `c.sidebarText`; a11y "Browse, create, or message" (iOS: "Browse channels or start a DM") → "+" actions sheet.                                                                                                                                                                                                                                                               |
| `…` button                                     | 44×44, glyph `dots-horizontal` 22 `c.sidebarText`; a11y "More" → dropdown menu. Gap between `+` and `…` = `ChromeIconGap` (6).                                                                                                                                                                                                                                                                                              |

**`…` overflow menu items (in order)** — `OverflowMenuItems.kt` (iOS identical):

1. `Servers` → Servers drawer
2. `Hide team sidebar` / `Show team sidebar` — only when server has >1 team
3. `Network mode` → Network mode picker sheet (§3)
4. `About Mattermost` → About dialog (network status)
5. `Send feedback` — only when feedback is available

**`+` actions sheet** — `ChannelListActionsSheetContent.kt` (bg `c.sidebar`, pad top 4 bottom 16). Rows via `ActionRow`: min h 56, pad h 24, 16dp gap, glyph 24dp `c.sidebarText @72%`, label `bodyLarge` `c.sidebarText`. Each row shown only if permitted:

| Label                 | Glyph             | Opens                  |
| --------------------- | ----------------- | ---------------------- |
| Browse channels       | `globe`           | Browse channels screen |
| Create new channel    | `plus`            | Create channel form    |
| Open a direct message | `account-outline` | People browse (DM)     |

### 1.2 Banners under the header (ChannelListPane.kt)

- Incoming call banners (`IncomingCallBanners`) directly under header.
- Ephemeral server: `InfoBanner("Ephemeral session — nothing stored on device")`.
- Notifications permission off: `InfoBanner(text="Notifications are off", alert, glyph=bell-off-outline (Marigold tint), action="Open settings" + chevron-right 16)`, min h 48.
- Load error with cached channels: InfoBanner(loadError text), tap = retry.
- `InfoBanner` anatomy: full width, pad h 16 (alert: `SidebarRowInset` 20), v 10; optional 3×16 rail (radius 1.5) + 10 gap; optional 16dp glyph + 8 gap; text `bodySmall` Medium; optional trailing action `labelMedium` SemiBold + `chevron-right` 16. Colours: default fg `c.away`, bg `c.sidebarHeaderBg @65%`; network(Fair) fg `BrandTokens.Denim`, bg Marigold@18%, rail Marigold; accent=error → fg error, bg error@12%, rail error; alert → fg `c.sidebarText`.

### 1.3 Find row — `OxideSidebarFindChannelsButton.kt` + `UnreadFilterButton.kt`

Row pad h `SidebarRowInset` (20), top 8 (`SidebarSearchTopPadding`), bottom 12; gap 4 (`SidebarSearchControlGap`).

- **Unread filter** (leading): 40dp circle (`ChromeControlSize`). Off: bg `c.sidebarText @12%`, glyph `filter-variant` 20 tint `c.sidebarText @72%`. On: bg solid `c.sidebarText`, glyph tint `c.sidebar @85%`. a11y "Show unread channels only" / "Show all channels".
- **Find pill** (fills rest): h 40, fully rounded (r 20), bg `c.sidebarText @12%`, pad h 12; `magnify` 18dp `c.sidebarTextMuted`, 8 gap, placeholder **"Find people or channels…"** `bodyMedium` `c.sidebarTextMuted`. It's a button → Find channels sheet (§9).

### 1.4 Shortcut tiles row — `SidebarShortcutRows.kt`, `SidebarShortcutTile.kt`, `SidebarShortcuts.kt`

Inside the pull-to-refresh list (first item). Row pad h 20, bottom 10 (`SidebarTilesBottomPadding`), gap 10 (`SidebarTileGap`). Tiles share width if they fit, else horizontal scroll (next tile peeks). Always ends with the square **Customize** tile.

| Id          | Label       | Glyph               | Opens                                                 | Badges                                                                                                                                                                                     |
| ----------- | ----------- | ------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| threads     | Threads     | `forum-outline`     | Threads list                                          | top-end: `FailedSendMark` 16 (`alert-circle-outline`, `c.error`) and/or compact MentionBadge(mentions). Emphasized when unread or mentions.                                                |
| drafts      | Drafts      | `send-outline`      | Drafts screen (§11)                                   | top-end pill count (`99+` cap) `labelSmall` SemiBold `c.sidebarUnreadText` on `c.sidebarText @12%`, pad 6/2, fully round; plus scheduled: `clock-send-outline` 12 + count `c.sidebarText`. |
| agents      | Agents      | `creation-outline`  | Agents (§11) — only if server has Agents              |
| playbooks   | Playbooks   | `product-playbooks` | Playbooks (§11) — only if server has Playbooks        |
| (customize) | — icon only | `cog-outline`       | Customize shortcuts sheet; a11y "Customize shortcuts" |

Tile: min h 58 (`SidebarTileHeight`), radius 12, bg `c.sidebarText @8%`, content centred column, gap 3: glyph 20 + label `bodySmall` SemiBold 1 line. Label pad h 14. Tint `c.sidebarText` when emphasized (unread/mentions/drafts>0/scheduled>0) else `@64%` (`SidebarInactiveOpacity`). Badge inset 4. Min tile width = Threads label width+28 (or 58). Customize tile 58×58, glyph at 64%.
Default order: Threads, Drafts, Agents, Playbooks (user-reorderable).

**Customize shortcuts sheet** (bg `c.sidebar`, no title bar): intro "Drag to reorder. Turn off the ones you don't use." `bodyMedium` `c.sidebarTextMuted` pad 20/16/8. Rows h 56, pad start 4 end 16, gap 12: 48dp drag handle (`menu` 22 `c.sidebarTextMuted`), shortcut glyph 24 (`@64%`, off `@32%`), label `bodyLarge` `c.sidebarText`, M3 Switch (checked track `c.sidebarActiveBorder`). Dragging row bg `c.sidebarText @6%`.

### 1.5 Category sections — `CategorySection.kt`, `CollapsibleCategoryHeader.kt`

Section order (`groupChannels`): **Unreads** (only if "group unreads" pref on OR unread filter on; mentions-first, then unread, muted last) → **Favorites** → server categories in order. Fallback category names when a channel has none: **"Channels"** and **"Direct Messages"**.

- 8dp gap (`SidebarCategoryTopGap`) above each header; header is sticky.
- Header: bg `c.sidebar`, min h 32, pad h 20, v 8, gap 6: chevron (`chevron-down` expanded / `chevron-right` collapsed) 18dp `c.sidebarText`; title UPPERCASE, body font 12sp SemiBold, lh 16, letterSpacing 0.24, `c.sidebarText`; then the channel count (same style) if >0.
- Tap toggles collapse (collapsed category still shows unread rows + the open channel). Long-press (Favorites / server categories only) → "Sort {Category}" sheet.
- Sort sheet (bg `c.surface`): title "Sort {category name}" `titleMedium` SemiBold `c.onSurface`; options **Alphabetically / Recent activity / Manually**, current one suffixed " ✓".
- Direct Messages section shows first 20 (`DM_SIDEBAR_LIMIT`) then a **"Show more"** text row (SemiBold, `colorScheme.secondary`, pad h lg v md).

### 1.6 Channel row — `ChannelRow.kt`, `OxideSidebarItemRow.kt`, `ChannelListPrefix.kt`

Row min h 40 (`ChannelRowMinHeight`), pad h 20, v 1; selected (tablet) bg `c.sidebarActiveBg`. Leading slot 24 (`SidebarIconSlot`), gap 10, title `bodyLarge` 1-line ellipsis (soft-truncated at 36 chars), trailing marks.

**Title tone** (`SidebarChannelTone.kt`): colour `c.sidebarText` × alpha: muted 0.32 (`SidebarMutedOpacity`) > emphasized (unread or mentions) 1.0 > read 0.64. Weight SemiBold only if unread && !muted. Same alpha on the leading glyph. DM avatars always fully opaque.

**Leading by kind:**

| kind                           | Leading                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------ |
| O public                       | `globe` 24                                                                           |
| P private                      | `lock-outline` 24                                                                    |
| D direct                       | user avatar 24 with presence dot (initials fallback)                                 |
| G group                        | 24 rounded(4) box bg tint@16% with other-member count (SemiBold, size×0.42sp, min 9) |
| archived / deactivated DM      | `archive-outline` 24                                                                 |
| Self-DM title: "{name} (you)". |

**Trailing marks (in order, each end-pad 6):**

- Active call: `phone-in-talk` 16 `c.sidebarText`
- Prefetch pinned: `pin-outline` 14 `c.sidebarTextMuted`
- Muted: `bell-off-outline` 14 `c.sidebarTextMuted`
- Failed send: `FailedSendMark` = `alert-circle-outline` 20 `c.error` (a11y "a message was not sent")
- Indicator slot (min w 24, centred): mentions>0 → compact `MentionBadge` (h 22, min w 22, pad h 5, 11sp Bold, lh 13, bg `c.mentionBg`, text `c.mentionText`; **urgent** → bg `c.error`, text white; >99 → "99+"). Else unread non-DM/GM → 7dp dot `colorScheme.secondary`. DM/GM never show the dot (only count badge).
- No draft mark on channel rows in Oxide (drafts are counted on the Drafts tile).

**Long-press row actions sheet** (`ChannelRowActions.kt`, pad h 20 v 8, bottom 24): header = channel display name `titleMedium` SemiBold; then TextButtons, start-aligned:

1. `Favorite` / `Unfavorite`
2. `Mute` / `Unmute`
3. `Mark as unread` (read channel) / `Mark as read` (unread channel)
4. `Prefetch on slow links` / `Stop prefetching` + detail `bodySmall` `onSurfaceVariant`: "Downloads recent posts while the connection is slow. Two channels at a time."
5. `Copy link`

Tap row → Channel screen (§2).

### 1.7 States

- Loading / switching: `ShimmerLoadingState` (5 shimmer rows) with caption "Loading channels…" or "Switching team…".
- Error, no cached channels: shortcut row + `ErrorState`: M3 ErrorOutline 40dp `c.error`, message, TextButton "Retry"; pad 40.
- Empty (`BrandedEmptyState`, onSidebar, M3 Inbox icon in 88dp circle):
  | Case                                                                            | Title              | Subtitle                                              | Action      |
  | ------------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------- | ----------- |
  | no team                                                                         | No team yet        | Join a team to see channels, or open the team picker. | Choose team |
  | unread filter                                                                   | No unread channels | You're caught up.                                     | —           |
  | ephemeral                                                                       | No channels yet    | Pull to refresh when you're online.                   | Browse      |
  | default                                                                         | No channels yet    | Browse public channels or start a direct message.     | Browse      |
  | Title `titleLarge` `c.sidebarText`; subtitle `bodyMedium` `c.sidebarTextMuted`. |
- Pull-to-refresh on the list.

### 1.8 Team rail (multi-team, `OxideTeamNavigationRail.kt`)

72dp (`TeamRailWidth`) column left of the list, bg `c.teamRail`; top Servers button (`server-variant`, `c.sidebarText @90%`), team icons (radius 8), bottom "Browse teams" (`plus`) when user can join teams. When rail shows, the header has no Servers button.

### iOS diffs (Channels/)

Same copy and items; `+` a11y label "Browse channels or start a DM"; overflow is a SwiftUI `Menu` (same 5 items).

---

## 2. Channel screen (channel/header, timeline, post, compose)

Scaffold bg `c.surface` (one canvas for intro + timeline). Top→bottom:

1. **ConversationHeader** (bg `c.sidebarHeaderBg`, under status bar, pad h 16)
2. Classification banner (if channel has one) — inside header
3. **Catch-up strip** (conditional, inside header)
4. **Bookmarks strip** (channel only, hidden when empty)
5. **Connection banner** (§3) — only when no classification banner; in flow, not overlay
6. Call banners (join banner / current call bar, §12)
7. Timeline (reverse list) — or loading/empty/error
8. **ComposeDock** (bottom bar)

### 2.1 Header — `header/ChannelHeaderContent.kt`, `BackWithBadge.kt`, `HeaderIconAction.kt`, `ChannelMoreMenu.kt`

Row pad v `BrandSpacing.xs`.

| Part                                                        | Detail                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Back                                                        | 44×44, `arrow-left` 24 (`HeaderBackGlyph`). Tint `c.sidebarHeaderText`; when other channels have unreads tint switches to `c.sidebarUnreadText` (no number drawn; a11y "Back, N unread in other channels").                                                                                                                                                |
| Title block                                                 | start pad 10 (`HeaderBackTitleGap`), end 6, min h 44; whole block taps → Channel info sheet (a11y "Channel info" / "Channel info, auto-translation on").                                                                                                                                                                                                   |
| Title                                                       | Channel display name (fallback "Channel"; self-DM "{name} (you)"), style `BrandHeading300`, `c.sidebarHeaderText`, 1 line. Optional `translate` 16 `c.sidebarHeaderTextMuted` 6dp after when auto-translation on.                                                                                                                                          |
| Subtitle                                                    | `"{N} members · {Private                                                                                                                                                                                                                                                                                                                                   | Public | Direct}"`("1 member"), style`BrandChannelHeaderSubtitle`, `c.sidebarHeaderTextMuted`. Replaced by attribute chips row when channel has attributes. |
| Actions (gap 6, each 44×44, glyph 22 `c.sidebarHeaderText`) | (a) `product-playbooks` "Playbook run" if channel has linked run(s) → run detail / run picker sheet; (b) Call button (all channel kinds, not threads): Start → `phone` "Start call"/"Starting…"; Join/Return → `phone-in-talk` "Join call"/"Joining…"/"Return to call"; Leave → `phone-hangup` "Leave call"; (c) `dots-horizontal` "More channel actions". |

**Channel `…` menu** (DropdownMenu, bg `c.surface`, text `c.onSurface`, leading glyph 20):

1. `magnify` **Search this channel** → Search tab prefilled `in:{channel-handle} `
2. `creation-outline` **Summarize** — only when Agents available → Summarize sheet

**Classification banner** (`ClassificationBanner.kt`): full-width strip, bg/fg = server hex colours (e.g. "NATO RESTRICTED" `#1b5e20`/white; `#8b0000`; `#ffbc1f`/black), text `labelLarge` 14sp, pad h 16 v 6, single line (tap "Show full banner").

**Catch-up strip** (`CatchUpStrip.kt`) — shown when scrolled away from latest and the NEW MESSAGES line is off-screen: min h 48, bg `c.newMessage`, all text black (`BrandTokens.Black`), press scrim black@14%.

- Left (fills): **"{N} UNREAD"** (or "UNREAD MESSAGES") `labelLarge` Bold → jumps to first unread.
- If Agents: 1×20 divider black@28% + **"Ask AI"** `labelLarge` Bold → catch-up AI sheet.
- Trailing 48dp M3 Close icon black@85% "Dismiss unread".
- Animated in: fade 180 + expand 200 ms.

### 2.2 Timeline states — `timeline/ChannelMessagePane.kt`

- Not loaded: shimmer (4 rows, no caption). Posts settling: shimmer 6 rows + "Loading messages…".
- Load failed: `ErrorState` "Couldn't load this channel" + "Retry".
- Empty & join intro: centred **JoinChannelHeader** (below). Else `BrandedEmptyState` (M3 ChatBubbleOutline) title **"No messages yet"**, subtitle **"Say hello — be the first to post in {channel}."**
- Catch-up in flight: row "Updating messages…" `labelMedium` with 14dp spinner (pad h14 v8).
- **JoinChannelHeader** ("post 0" intro, `header/JoinChannelHeader.kt`): centred column, pad lg, gap sm: 72dp circle `BrandTokens.Sky@35%` with M3 Groups 34 `Denim@75%` + 26dp Denim badge bottom-end holding kind icon 13 white (Lock / Tag); **"Welcome to {name}"** `titleLarge` SemiBold `c.onSurface`; chip (`c.chipBg`, radius md, pad 12/6) "{Public channel|Private channel|Direct message} · N members" `labelMedium` `c.onSurfaceMuted`; body `bodyMedium` `c.onSurfaceMuted`: private "Only invited members can see messages here. Say hello or open channel info to get started." / other "Add teammates or start the conversation below — this channel is ready for your team."; filled Denim button (white, radius md, pad 20/10) M3 PersonAdd 18 + **"Add members"**; row of text actions **"Set header"** (Edit) and **"Info"** (Info).

### 2.3 Timeline items (`timeline/TimelineRow.kt`, `ChannelTimeline.kt`)

Order (oldest→newest): DateDivider at each new day → NewMessages line before first unread non-own post → posts → Gap rows.

- **Date separator** (`DateDivider.kt`): pad v 8 h 16; 1dp hairlines `c.divider @40%` both sides; label pad h 12 `labelMedium` SemiBold `c.onSurfaceMuted`. Copy: "Today", "Yesterday", "MMM d" (same year), "MMM d, yyyy", "Earlier" (no date).
- **Floating date pill** while scrolling: top 8, `c.chipBg` pill, pad 12/6, `labelMedium` SemiBold `c.onSurface`; fade in 150 / out 200.
- **New messages line** (`NewMessagesDivider.kt`): pad v 6 h 16; 1dp rules `c.newMessage` either side of centred label **"NEW MESSAGES"** `labelSmall` `c.newMessage` (pad h 10). Optional **Ask AI** chip after label (Agents): min h 32, radius 4, bg `c.newMessage @8%`, pad 10/4, `creation-outline` 15 + "Ask AI" `labelSmall`, both `c.newMessage`, gap 6.
- **Gap row** (`GapRow.kt`): min h 48, 1dp rules `c.onSurface@12%`, centre text **"Load messages"** `labelLarge` `c.link`; while filling a 16dp spinner `c.link`.
- **Jump to latest** FAB: bg `c.surface`, 1dp `c.divider` border, M3 KeyboardArrowDown `c.onSurfaceMuted`, a11y "Jump to latest".
- **Pinned/saved resting tint**: whole row bg `c.mentionHighlight @20%`; permalink target flashes full `c.mentionHighlight` (800ms fade).

### 2.4 Post row — `post/PostRow.kt`

Row pad h 16; top 8 when header shown, 1 when grouped; bottom 1.

- **Avatar** 36dp circle (initials fallback bg `c.avatarColor(name)`), gutter 10. Grouped (no header) → 46dp spacer keeps body aligned. Tap avatar/name → profile sheet.
- **Pre-header** (`PostPreHeader.kt`, above post when pinned/saved): pad h 16 top 8, gap 10; icons in 36-wide right-aligned slot: `pin` 14 and/or `bookmark` 14, `c.link`; text "Pinned" / "Saved" / "Pinned and Saved" 13sp/15 `c.link`.
- **Name row** (baseline aligned): display name (fallback username) `bodyLarge` 16sp/24 SemiBold `c.onSurface` → custom-status emoji 13sp (4 gap) → **BOT** tag (bots & webhooks; `labelSmall` `c.primary` on `c.chipBg` pill, pad 6/2) → "Only visible to you" (ephemeral, `labelSmall` `c.onSurfaceFaint`) → 8 gap → time `bodySmall` `c.onSurfaceFaint` (12h "h:mm a" or 24h) → delivery mark (below) → translate mark → **priority pill** (compact: h 18, pad h 5, 12dp glyph + 10sp uppercase SemiBold white; IMPORTANT bg `c.primary` glyph `alert-circle-outline`; URGENT bg `c.error` glyph `alert-outline`).
- **Consecutive collapsing** (core `view/posts.rs`): a post hides avatar+header when same author as previous, both plain (not system/action/deleted/webhook), within **5 minutes**, not bot/AI-generated, same send-state run, not first of the day, not right after a gap, not right after a thread root in a thread view. "compact" display mode always shows header, never avatar.
- **Body**: markdown `bodyLarge` `c.onSurface` (PostBodySize 16). `/me` action posts at 75% opacity. "(edited)" trailing `labelSmall` `c.onSurfaceFaint`. Long posts collapse with Show more toggle. Files: top 12 (0 if no text); images carousel / file chips gap 12.
- **Acknowledge button** (requested ack): top 6, h 32, radius 6, pad h 10, gap 4: `check-circle-outline` 20 + count `bodyMedium`; acked → fg `c.success`, bg `c.success@14%`; else fg `c.onSurfaceMuted`, bg `c.onSurface@6%`. Also swipe-right ≥56dp to ack.
- **Deleted**: "(message deleted)".

**Delivery status (own posts in outbox)** — `post/DeliveryIcon.kt`, `FailedSendButton.kt`, `FailedSendSheet.kt`:

| State                                                                                                                                                                                                                                   | Header mark (after time, 6 gap)                                                     | Caption                                                     | Extra                                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Queued                                                                                                                                                                                                                                  | `clock-outline` 14 `c.onSurfaceFaint`                                               | "Sending" only if slow (≥5s)                                | —                                                                                                                                                                                                                                         |
| Sending                                                                                                                                                                                                                                 | `clock-outline` 14 `c.primary`; one-shot pulse scale 1.22 (140ms) on Queued→Sending | "Sending" `bodySmall` `c.onSurfaceFaint` only if slow (≥5s) | —                                                                                                                                                                                                                                         |
| Sent                                                                                                                                                                                                                                    | `check` 14 `c.onSurfaceFaint`                                                       | none                                                        | (a11y "Sent")                                                                                                                                                                                                                             |
| Failed                                                                                                                                                                                                                                  | text **"Not sent"** `bodySmall` SemiBold `c.error` (replaces icon)                  | —                                                           | Trailing 48×48 button at row end, `alert-circle-outline` 22 `c.error` (a11y "Message not sent") → **Failed-send sheet** (bg `c.surface`, no title): `refresh` **"Try again"**; `trash-can-outline` **"Delete"** (destructive, `c.error`). |
| No mark once the server copy replaces the pending post. Long-press on failed post → menu with only `trash-can-outline` **"Cancel send"** (+copy text). Channel list / threads tile show `alert-circle-outline` mark when a send failed. |

### 2.5 Reactions row — `ReactionChip.kt`, `AddReactionChip.kt`

FlowRow top 4, gap 8×8. Chip h 32, radius 4, pad h 8: emoji 18sp (custom 20dp image) + 4 + count 14sp SemiBold. Mine: bg `c.primary@8%` + 1dp `c.primary` border, count `c.primary`. Others: bg `c.onSurface@8%`, count `c.onSurfaceMuted`. Tap toggles; long-press → "Who reacted" reactors sheet. Trailing add chip 36×32 radius 4 bg `c.onSurface@8%` `emoticon-plus-outline` 20 `c.onSurfaceMuted` → emoji picker.

### 2.6 Thread reply footer — `ThreadFooterRow.kt`, `components/ThreadReplySummary.kt`, `StackedMiniAvatars.kt`

Root posts with replies (or followed), not inside the thread view. Top 4, min h 32, tap → Thread.

- Unread: 8dp dot `c.mentionBg` + 8 gap.
- Stacked avatars 24dp, step 18, 2dp `c.surface` ring; "+N" overflow disc bg `c.onSurface@8%` `bodySmall` `c.onSurfaceMuted`.
- 8 gap, `reply-outline` 14 + 6 + "{N} reply/replies" `bodySmall` (unread → "N new replies", tint `c.primary`; else `c.onSurfaceMuted`).
- 8 · 1×12 divider `c.onSurface@16%` · 8 · **"Follow"/"Following"** `bodySmall` `c.onSurfaceMuted` (toggles).

### 2.7 Compose dock — `compose/ComposeDock.kt`, `ComposeBar.kt`, `ComposeToolbar.kt`

Above the bar (in order): agent stream "Generating…" + "Stop"; typing line "**{name} is typing…**" (`labelMedium` `c.onSurfaceMuted`, pad 16/4; unknown → "Someone"); scheduled indicator (bg `c.surfaceElevated`, pad 16/10, `clock-send-outline` 18 `c.onSurface@60%` + "**{N} scheduled message(s) in channel|thread.** " `bodyMedium` SemiBold `c.onSurface@75%` + link "**See all.**" `c.link` → Scheduled posts).
Replacement states (no composer, `bodyMedium` `c.onSurfaceMuted`, pad 16):

- Deactivated DM: "You are viewing an archived channel with a deactivated user."
- Archived: "This channel is archived. You can browse history or unarchive it from channel info." (or "This channel is archived.")
- No permission: "You do not have permission to post in this channel."

**Compose bar (Android)**: docked solid bar, bg `c.surfaceElevated`, 1dp top `c.divider`. Stack:

1. Inline error (`c.error` `bodySmall`, tap dismisses) / dictation status banner.
2. Edit mode header: **"Editing message"** `titleSmall` SemiBold + TextButton **"Cancel"**; placeholder becomes "Edit message"; send a11y "Save".
3. Staged attachment chips.
4. Priority badges (pills, start inset 12, top 10) + ack badge.
5. Text field: pad h 12 (`ComposeFieldInset`) v 10, `bodyLarge` `c.onSurface`, cursor `c.primary`, up to 5 lines. **Placeholder**: thread "Reply…"; channel "Write to {channel name}"; fallback "Write a message…"; colour `c.onSurfaceFaint`.
6. Toolbar row (pad h 6, bottom 6), each 48×48 hit, glyph 24, tint `toolbarTint` = `c.onSurface` @78% (dark 84%):
   | Item                                                                                                                                                                                                                                                                                                     | Glyph                                                                         | a11y                                                                        | Action                           |
   | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------- |
   | Attach                                                                                                                                                                                                                                                                                                   | `plus` 20 in 36dp circle `c.chipBg`                                           | Attach                                                                      | Attach sheet                     |
   | Rewrite                                                                                                                                                                                                                                                                                                  | `creation-outline`                                                            | Rewrite                                                                     | AI rewrite sheet                 |
   | Mention                                                                                                                                                                                                                                                                                                  | `at`                                                                          | Mention                                                                     | inserts "@"                      |
   | Formatting                                                                                                                                                                                                                                                                                               | `format-letter-case` (tint `c.primary` when open)                             | Show formatting                                                             | swaps toolbar for formatting bar |
   | Emoji                                                                                                                                                                                                                                                                                                    | `emoticon-outline`                                                            | Emoji                                                                       | emoji picker sheet               |
   | Dictation (if available)                                                                                                                                                                                                                                                                                 | `microphone-outline` / `microphone` while listening                           | —                                                                           | dictation                        |
   | **Send** (trailing)                                                                                                                                                                                                                                                                                      | `send` 18 `c.onPrimary` in 36dp circle `c.primary` (disabled `c.primary@35%`) | Send / "Send, disabled"                                                     | —                                |
   | **Formatting bar** (replaces tools): leading 36dp circle `c.primary` with `close` `c.onPrimary` ("Hide formatting"); scrolling 40-wide buttons with 1×20 `c.divider` group separators: `format-bold` Bold, `format-italic` Italic, `format-strikethrough-variant` Strikethrough, `format-header` Heading | `link-variant` Link, `code-tags` Code, `format-quote-open` Quote              | `format-list-bulleted` Bulleted list, `format-list-numbered` Numbered list. |

**Attach sheet** (`components/ComposeAttachSheet.kt`, bottom sheet bg `c.surface`, bottom pad 28). Rows min h 48, pad 20/16, glyph 24 + 16 gap + `bodyLarge` `c.onSurface` (disabled `c.onSurfaceMuted`):

1. `image-outline` **Photo library**
2. `file-generic-outline` **Files**
3. `camera-outline` **Camera**
4. `file-audio-outline` **Voice message** (if voice enabled)
5. `alert-circle-outline` **Message priority** (if enabled) → Priority sheet: title "Message priority" + "BETA" tag; options **Standard** (`message-text-outline`, `c.onSurfaceMuted`), **Important** (`alert-circle-outline`, `c.primary`), **Urgent** (`alert-outline`, `c.error`); toggle **"Request acknowledgement"** / "An acknowledgement button will appear with your message."; buttons **Cancel** / **Apply**.
6. `clock-outline` **Schedule message** (if allowed)

**iOS compose diff** (`Channel/Compose/ComposeBar.swift`, `Components/OxideComposeChrome.swift`): floating rounded panel (radius 24), frost fill `surfaceElevated` @78% (dark 70%) + glass + shadow black@14% r18 y8, inset from screen edges, 8 bottom. **Collapsed state** (unfocused, empty, no attachments/priority/format): a single-line **capsule**: [attach + button] [field 1 line] [send], 4pt padding; toolbar hidden. Expands on focus to field (up to 6 lines) + toolbar. Pre-iOS 26: docked like Android with 0.5 hairline.

### 2.8 Message long-press actions sheet — `post/PostActionsMenu.kt`

Bottom sheet bg `c.surface`, scrollable, bottom pad 16. Sent ("live") post:

1. **Quick reactions** bar (if can react): pad 16/4, five 48dp emoji cells (recent; defaults `+1`, `heart`, `smile`, `tada`, `white_check_mark`) + 48dp `emoticon-plus-outline` 24 "More emoji".
2. **Tile row** (pad 16/12, gap 8, equal width; tile radius 12, bg `c.chipBg`, pad v 14, glyph 24 + `labelLarge` SemiBold, gap 6): `reply-outline` **Reply** (opens thread) · `arrow-right-bold-outline` **Forward** · `bookmark-outline` **Save** / `bookmark` **Saved**.
3. Rows (`SheetActionRow`: min h 52, pad h 20, glyph 24 `c.onSurfaceMuted`, 16 gap, label `bodyLarge` `c.onSurface`; destructive: both `c.error`; optional trailing `chevron-right` 20):
   - `mark-as-unread` **Mark unread** (non-system)
   - `message-plus-outline` **Follow thread** / `message-minus-outline` **Unfollow thread** (root posts)
   - `clock-outline` **Remind me** › → submenu: back row `chevron-left` "Remind me" (`titleSmall` SemiBold), divider, `clock-outline` "In 30 minutes", "In 1 hour", "In 2 hours", "Tomorrow at {time}" (or "Monday at {time}"), `calendar-outline` "Custom…"
   - `check-circle-outline` **Acknowledge** / **Unacknowledge** (if ack requested)
   - `pin-outline` **Pin to channel** / `pin` **Unpin from channel** (if permitted)
   - `translate` **Show Translation** (translated posts)
   - divider · `link-variant` **Copy link** · `content-copy` **Copy text** · `format-letter-case` **Select text** (copy actions hidden when MDM blocks copy)
   - divider · header **"AI actions"** (`labelLarge` SemiBold `c.onSurfaceMuted`) + agent picker; `creation-outline` **Summarize thread**, `check-circle-outline` **Find action items**, `message-text-outline` **Find open questions**
   - divider · `pencil-outline` **Edit** · `trash-can-outline` **Delete** (destructive) — own/permitted

---

## 3. Network posture / DDIL (components/ConnectionBanner, ConnectionDot, NoInternetBanner, NetworkModePicker*, NetworkStatusSheet*, Widgets.kt; connectivity/ConnectionStateHolder.kt)

**Postures** (core): GOOD, FAIR, CONGESTED, OFFLINE, UNKNOWN. **Modes**: AUTO, FULL, CONSERVATIVE, MINIMAL. Manual modes pin posture for feature gates but never show a "slow link" banner/dot.

### 3.1 Connection banner (channel screen, above timeline) — `ConnectionBanner.kt`

Toast-like: flashes ~2.5 s when the desired state changes, then hides (RateLimited stays while limiter open). 4 s grace on open; brief WS drops hidden; Offline only after 2 failures + 500 ms debounce + 2.5 s gap. Fade in/out.

Two shapes:

- **Pill** (offline/connecting/drained): outer pad h 8 v 6, radius 10, h 32, content centred.
- **Network chrome** (Fair/Congested/RateLimited): full-bleed, h 36, pad h 14, start-aligned, leading 3×14 accent bar (radius 1.5) + 10 gap.
  Icon 16 + 6 gap (or 14dp spinner for connecting); text `labelLarge` SemiBold.

| Mode                                                                               | Copy                                                 | Bg                                     | Fg                  | Icon / accent                |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------- | ------------------- | ---------------------------- |
| Connecting                                                                         | Connecting…                                          | `c.away`                               | white               | spinner                      |
| Reconnecting                                                                       | Reconnecting…                                        | `c.away`                               | white               | spinner                      |
| Offline                                                                            | Offline                                              | `c.onSurface`                          | `c.surface`         | M3 ErrorOutline              |
| OfflineQueued                                                                      | Offline — {N} queued, sending on reconnect           | `c.onSurface`                          | `c.surface`         | M3 Schedule (clock)          |
| Fair                                                                               | Degraded link — some features limited                | opaque mix `c.surface` + Marigold 22%  | `c.onSurface`       | M3 WifiOff; accent Marigold  |
| Congested                                                                          | Slow network — images load on tap                    | opaque mix `c.surface` + `c.error` 14% | `c.onSurface`       | M3 WifiOff; accent `c.error` |
| RateLimited                                                                        | Server is limiting requests                          | `BrandTokens.Marigold`                 | `BrandTokens.Denim` | M3 Schedule; accent Denim    |
| Drained                                                                            | Sent — all caught up (iOS: "✓ Sent — all caught up") | `c.success`                            | white               | M3 Check                     |
| iOS uses SF Symbols `wifi.exclamationmark` / `clock` for the network-chrome icons. |

### 3.2 Connection dot — `ConnectionDot.kt`

10dp circle, shown only when NOT healthy (hidden when connected & Good, or manual mode & not offline). Placed in channel-list header (end of server subtitle line, or after title). Tappable (48 target) → **Network status sheet**.

| State                        | Colour      | a11y                 |
| ---------------------------- | ----------- | -------------------- |
| connected + Fair             | `c.away`    | degraded connection  |
| connected + Congested        | `c.error`   | slow network         |
| connected + Unknown          | `c.away`    | measuring connection |
| not connected, authenticated | `c.away`    | reconnecting         |
| offline                      | `c.offline` | offline              |

### 3.3 No-internet banner — `NoInternetBanner.kt` / `NoInternetFrame.kt`

App-wide, above the whole nav host after ~1 min with no network; fill runs under the status bar. Centred row pad v 6: `link-variant-off` 16 + 8 + **"No Internet Connection"** 14sp SemiBold. Fill `c.onSurface` with ink `c.surface` (or inverted to keep status-bar icon contrast).

### 3.4 Network mode picker sheet — `NetworkModePickerContent.kt` (from home `…` → "Network mode")

Sheet bg `c.surfaceElevated`, pad h 20 v 8, bottom 28, gap 4.

- Title **"Network mode"** `titleMedium` SemiBold `c.onSurface`
- Subtitle "Controls how Oxide spends bandwidth on contested or degraded links." `bodySmall` `c.onSurfaceMuted`
- Option rows: radius 12, pad 12, selected bg `c.primary@10%` + M3 Check 22 `c.primary`; title `bodyLarge` (SemiBold selected / Medium); description `bodySmall` `c.onSurfaceMuted`. Tap selects + dismisses.
  | Option       | Description                                                                                      |
  | ------------ | ------------------------------------------------------------------------------------------------ |
  | Auto         | Measure the link and adapt features automatically. Recommended for most use.                     |
  | Full         | Always behave as if the link is good — auto-load images, typing, search, previews, and prefetch. |
  | Conservative | Cap usage like a fair link — smaller backfill, limited parallel downloads, no channel prefetch.  |
  | Minimal      | Congested-link gates — no auto images, typing, search, or previews; smallest backfill.           |

### 3.5 Network status sheet / About — `NetworkStatusSheetContent.kt`

Sheet bg `c.surfaceElevated`, scrollable, pad h 20 v 8, gap 10. Rows (`StatusRow`): label `bodyMedium` `c.onSurfaceMuted` left, value `bodyMedium` Medium `c.onSurface` right. Section headers `titleSmall` SemiBold.

- (About variant) **"About Mattermost"** title, `Version` row, then "Connection" subheader. (Dot variant) title **"Connection"**.
- `Status` (Good / Degraded / Poor / congested / Offline / Measuring… ; manual → "{Mode} (manual)"), `Round-trip` "{n} ms", `Mode` (Auto/Full/Conservative/Minimal), `Socket` Connected/Disconnected.
- **Adaptive features**: Images auto-load, Typing indicators, Search, Link previews, Background sync → "On"/"Limited"; Backfill page {n}; Parallel downloads {n}.
- **Link budget**: This session in / This session out / Downloads / Backfill / Chrome (bytes "B/KB/MB"); Images "Auto"/"Tap to load"; Queued / failed "{q} / {f}".
- (About) toggles: "Diagnostics"; "Stability and performance" (+ "Managed by your organization" when locked); TextButton "Send feedback". Diagnostics on → "Outbox convoy" list ("Nothing queued." or rows "{channel}" / "{state} · {preview}" + "Retry" for failed).

### 3.6 What changes per posture (gates surfaced in UI)

- **Images** (Congested/Minimal, auto-load off): image frame (radius 8, max 480×360, bg `c.chipBg`) shows M3 Image 28 `c.onSurfaceMuted` + **"Tap to load"** `labelMedium` (a11y same); tapping loads; loading = 24dp spinner. Remote/markdown images show a 20dp Image glyph placeholder.
- **Search** disabled: empty state title **"Search unavailable"**, subtitle **"Search is paused on a slow network. Switch to Full mode or wait for a better link."** (VM error "Search paused on a slow network").
- **Typing indicators**, **link previews**, background sync, prefetch → off/limited (no extra copy; previews collapse behind "Show previews"/"Hide previews" toggle).
- **Prefetch on slow links** per-channel pin (channel row long-press, channel info): "Downloads recent posts while the connection is slow. Two channels at a time."; row shows `pin-outline` 14.
- Outbox: own posts show Queued/Sending/Failed (§2.4); OfflineQueued banner shows count.
- Ephemeral server: InfoBanner "Ephemeral session — nothing stored on device" on channel list.
- `ModeBadge` ("Ephemeral" `c.away` / "Persistent" white@55%, `labelSmall`) and `FetchingMessagesStrip` (pill `c.surfaceElevated@95%`, pad 14/8, 14dp spinner `c.primary` + "Fetching messages…" `labelMedium` `c.onSurfaceMuted`) exist as components but are not referenced on Android screens.

---

## 4. Activity tab (home/Activity*, channels/ActivityUnreadToggle.kt, ActivityMarkAllReadButton.kt)

**Top bar** (non-Home tabs use `OxideCenterTopAppBar`): bg `c.sidebarHeaderBg`, title = tab label ("Activity") `titleLarge` `c.sidebarHeaderText`, connection dot, 1dp bottom shadow line (black @35% dark header / 20% light). Actions (44×44 each, glyph 22 `c.sidebarHeaderText`):

1. `playlist-check` — "Mark all activity as read" → AlertDialog: title **"Mark all activity as read?"**, body **"This clears the unread status of every mention, thread and conversation here."**, buttons **"Mark read"** / **"Cancel"**.
2. `filter-variant` unread toggle — off: bare glyph; on: 40dp circle fill `c.sidebarHeaderText`, glyph `c.sidebarHeaderBg`. a11y "Show unread activity only" / "Show all activity".
   (No `…` server menu on non-Home tabs.) Incoming call banners sit under the bar.

**Filter chips** (`ActivityFilterRow.kt`, `OxideFilterChipRow` scrollable, pad h 16 v 8, gap 8): **All · Mentions · Threads · DMs · Sent** (Threads hidden when collapsed threads off).

- Chip (`OxideFilterChip`): h 32, pill, pad h 14, 14sp; selected: fill + border `c.primary`, label SemiBold `c.onPrimary`; unselected: 1dp border `c.onSurface@16%`, label Normal `c.onSurface`.
- Count badge (Mentions = unread mentions, Threads = unread thread mentions, DMs = unread DMs): 6 gap, h 18 min-w 18 pill pad h 5, 11sp/12 SemiBold, "99+" cap; unselected bg `c.primary` text `c.onPrimary`; selected inverted.

**Row** (`ActivityRow.kt`): pad h 16 v 12, bottom 1dp divider `c.onSurface@8%`.

- Left: 40dp avatar (author / last replier) + 18dp kind badge at bottom-end offset (4,4): circle `c.surface` with 2dp `c.surface` ring, 12dp glyph `c.onSurfaceMuted`: Mention `at`, Direct `message-text-outline`, Thread `reply-outline`, Sent `send-outline`. 12 gap.
- Line 1: name (FeedNameStyle 16/22 SemiBold `c.onSurface`; own → "You") … spacer … [failed-send `alert-circle-outline` 20 `c.error`] [compact MentionBadge (thread with unread mentions) OR 8dp dot `c.primary` (unread)] 6 gap, time FeedTimeStyle 12/16 `c.onSurfaceMuted` ("now", "5m", "3h", "Yesterday", weekday "Tue", else "Oct 3").
- Line 2 (top 2, FeedContextStyle 13/18 `c.onSurfaceMuted`): lead + location. Leads: "Mention in ", "Thread in " / "Replied to a thread in ", "Direct message" / "Group message", "Sent in " / "Sent to ". Location = inline `globe`/`lock-outline` 12sp glyph + channel name (Sent to → "@user").
- Body (top 4): message preview FeedBodyStyle 15/20 `c.onSurface`, @mentions/#hashtags SemiBold `c.link`, max 2 lines. Thread rows: + `ThreadReplySummary` (top 8; avatars, `reply-outline`, "N replies"/"N new replies"). Thread with last reply: reply text + quoted **root card** (top 8; radius 4, bg `c.surface`, 1dp `c.onSurface@16%`, pad 12; 20dp avatar + name 14/20 SemiBold; root text top 6).
- Tap: thread rows / channel roots → Thread screen; DMs → channel; replies → channel scrolled to the post.

**Paging**: "Load older mentions" / "Load older threads" row (pad v 12, label `c.primary` (disabled `c.onSurfaceMuted`), 20dp spinner while loading). Pull to refresh. Loading = `LoadingState` spinner.

**Empty states** (`BrandedEmptyState` quiet, 80dp icon circle):

| Filter                                             | M3 icon           | Title                | Subtitle                                                           |
| -------------------------------------------------- | ----------------- | -------------------- | ------------------------------------------------------------------ |
| unread toggle on (any)                             | NotificationsNone | You're all caught up | Nothing unread here. Turn off the unread filter to see everything. |
| All                                                | NotificationsNone | No activity yet      | Mentions, replies, direct messages and what you send show up here. |
| Mentions                                           | AlternateEmail    | No mentions yet      | When someone @mentions you, it'll show up here.                    |
| Threads                                            | Forum             | No thread activity   | Replies in threads you follow show up here.                        |
| DMs                                                | ChatBubbleOutline | No direct messages   | Your direct and group messages show up here.                       |
| Sent                                               | Send              | Nothing sent yet     | Messages you send show up here, with where you sent them.          |
| Bottom tab Activity shows the total mention badge. |

---

## 5. Saved tab (home/SavedScreen.kt, components/FeedHitRow*.kt)

- Top bar: `OxideCenterTopAppBar` title **"Saved"** (bg `c.sidebarHeaderBg`, `c.sidebarHeaderText`), connection dot; no actions.
- Body states: loading `LoadingState`; empty `BrandedEmptyState(quiet)` M3 BookmarkBorder, title **"No saved messages"**, subtitle **"Save messages to find them quickly later."**; else pull-to-refresh list.
- **FeedHitRow** (shared with Search results): pad h 16 v 12; 40dp avatar, 12 gap; line 1 username (FeedNameStyle 16/22 SemiBold `c.onSurface`, 1 line) + 8 + clock time (FeedTimeStyle 12/16 `c.onSurfaceMuted`); line 2 (top 2) **"in {channel}"** FeedContextStyle 13/18 `c.onSurfaceMuted`; body (top 4) FeedBodyStyle 15/20 `c.onSurface`, @mentions/#hashtags SemiBold `c.link`, max 3 lines. Rows separated by 1dp `c.divider` hairline.
- Tap → opens the channel at that post (permalink focus + highlight).

---

## 6. You tab (home/YouScreen.kt, You*.kt, SettingsRoot.kt, LogoutConfirmDialog.kt)

Top bar: `OxideCenterTopAppBar` title **"You"**. Body: vertical scroll on `c.surface` (M3 colorScheme on/onSurface). Fallback when no profile: empty state "Profile unavailable" / "Sign in again to view your profile."

**Identity block** (row pad h 16 v 12, top-aligned):

- 64dp avatar with presence dot (tap → photo picker; a11y "Change profile picture"). 14 gap.
- Display name ("First Last", fallback username, fallback "You") `titleMedium` SemiBold `onSurface`, max 2 lines.
- "@username" `bodyMedium` `onSurface@62%`.
- Custom status line (if set; top 6): emoji + text (soft-truncated 36) + expiry.
- Email `bodyMedium` `onSurface@62%` top 4, soft-truncated 40.

**Hub rows** (`YouTabLink`: min h 48, pad h 16 v 14, glyph 22 + 16 gap, label `bodyLarge` Medium, trailing M3 ChevronRight `onSurfaceVariant`). Each section = `YouHubSection` (top 8 + 1dp `c.divider` hairline above); rows inside a section separated by hairline inset start 52.

| Section                                                                                                                          | Row                                                                                         | Glyph                    | Opens                                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1                                                                                                                                | {presence label}: "Online"/"Away"/"Do Not Disturb"/"Offline"/"Out of Office"/"Set a status" | `check`                  | Presence picker sheet (options Online/Away/Do Not Disturb/Offline with 14dp coloured dot `c.online`/`c.away`/`c.dnd`/`onSurface@35%`; selected row bg `c.primary@8%`, radius 10) |
| 1                                                                                                                                | "Custom status" (has one) / "Set a custom status"                                           | `emoticon-happy-outline` | Custom status editor sheet                                                                                                                                                       |
| 2                                                                                                                                | Your Profile                                                                                | `account-outline`        | Profile form sheet                                                                                                                                                               |
| 2                                                                                                                                | Settings                                                                                    | `settings-outline`       | Settings sheet                                                                                                                                                                   |
| 3                                                                                                                                | Switch server                                                                               | `server-variant`         | Server switcher                                                                                                                                                                  |
| 4                                                                                                                                | Log out (label + icon `c.error`)                                                            | `logout-variant`         | Log out confirm                                                                                                                                                                  |
| Footer: 20 gap, centred "Mattermost EXP {version} ({code})" `labelMedium` `onSurfaceVariant@72%`, min h 48 → About sheet (§3.5). |

**Settings sheet root** (`SettingsRoot.kt` inside `SettingsPage`): title bar (`OxideSheetTitleBar`: min h 52, `close` (root) / `arrow-left` (pages) 24 `c.sheetHeaderText`, title `titleMedium` 18/24 `c.sheetHeaderText`).

- Section header "Notifications" (`titleSmall` `c.onSurface`, pad top 28 bottom 14; later sections preceded by hairline) → row `bell-outline` **Notifications** — value "All new messages" / "Mentions and direct messages" / "Nothing".
- Section "Appearance" → `palette-outline` **Theme** — value current theme name (hidden if theme locked); `message-text-outline` **Display** — value e.g. "12-hour · Show username · Standard".
- `SettingsNavRow`: min h 64, pad h 20 v 12, glyph 24 `c.onSurface`, title `bodyLarge`, value `bodySmall` `c.onSurfaceMuted`, trailing `chevron-right` 20 `c.onSurfaceMuted`.
- Notifications page: notice "Notifications are off" / "You'll still see mention badges in the app, but this device won't get push notifications." + "Open settings"; sections "Push notifications for" (3 choices above), "Replies in threads you follow" ("All replies" / "Mentions only").
- Display page: "Clock" (12-hour / 24-hour), "Teammate names" (Show username / Show nickname / Show full name), "Message layout" (Standard / Compact), "Messages" toggles "Collapse link previews" ("Link previews start collapsed"), "Collapsed reply threads" ("Replies stay in their thread instead of the channel").

**Log out confirm** (AlertDialog):

- Title **"Are you sure you want to log out of {server}?"**, body **"All associated data will be removed."**; if unsent outbox: SemiBold "{N} message(s) has/have not been sent yet and will be lost."; buttons **"Log out"** (`c.error`) / **"Cancel"**.
- Server unreachable variant: title **"Logout not complete"**, body "We could not reach the server, so the session is still active on it and may keep sending notifications to this device. Signing out now removes your data from this phone only.", buttons **"Continue anyway"** (`c.error`) / **"Cancel"**.

---

## 7. Search tab (search/)

Whole screen bg `c.sidebarHeaderBg` (denim); content sheet below the header has 16dp rounded TOP corners and bg `c.surface`.

**Denim header** (`SearchDenimHeader.kt`): pad h 16 (`HeaderIconInset`), bottom 16, under status bar.

- Title row (top 12, or 4 when pushed with back; bottom 12): optional back 44×44 `arrow-left` 24 `c.sidebarHeaderText` + 10 gap; **"Search"** `headlineSmall` SemiBold `c.sidebarHeaderText`.
- **Field** (`DenimSearchField.kt`): h 40, radius 8, bg `c.sidebarHeaderText@12%`, pad start 12 end 4. Leading `magnify` 24 (or `arrow-left` 24 "Cancel" when focused/non-empty); 8 gap; placeholder **"Search messages & files"** `bodyLarge`; icon/placeholder colour `c.sidebarHeaderText@56%`; input text + cursor `c.sidebarHeaderText`; trailing `close` 24 "Clear" when non-empty. Disabled when search gated.

**Content (top→bottom):**

1. Scope strip (after a search; pad 16/8): result tabs as `OxideFilterChip`s **Messages · Files** (gap 8), then team picker right-aligned: team name `bodyMedium` `c.onSurface` + `chevron-down` 14 `c.onSurfaceMuted` (options: active team, other teams, "All teams").
2. Modifier suggestions while typing `from:` / `in:`: horizontal chips on `c.surface`, pad 12/6, gap 8; chip pill radius 20 bg `c.surfaceElevated` — people: 22dp avatar + 8 + label `bodyMedium`; channels: "~name" (DM/GM plain) pad 12/8.
3. Body:
   - **Before searching — Search options** (`SearchOptionsSection.kt`): heading row min h 48 pad h 16: **"Search options"** `titleSmall` SemiBold `c.onSurface` + team picker at end. Rows pad 16/10: 28dp square radius 6 bg `c.onSurface@6%` with `plus` 16 `c.onSurfaceMuted`, 12 gap, label `bodyLarge` `c.onSurface`:
     - "From: a specific user" (inserts `from:`)
     - "In: a specific channel" (inserts `in:`)
     - "- exclude search terms" (inserts `-`)
     - "\"\" messages with phrases" (inserts `""`, caret between quotes)
       (From/In hidden when scope = All teams.)
   - **Recent searches**: not implemented in Oxide (no recent-search list in Android or iOS code).
   - **Searching**: `LoadingState` (36dp spinner, stroke 2.5) + **"Searching…"** `bodyMedium` top 16.
   - **Gated / error**: `BrandedEmptyState` M3 CloudOff **"Search unavailable"** / "Search is paused on a slow network. Switch to Full mode or wait for a better link." (or error text).
   - **No results**: M3 SearchOff **"No results"** / "No messages matched “{q}”. Try fewer words or a different spelling." (Files: "No files matched “{q}”.")
   - **Message result row** (`SearchHitRow.kt`): same anatomy as FeedHitRow (§5): pad 16/12, 40dp avatar, username FeedName + clock time, "in {channel}" context, snippet FeedBody max 3 lines with @mentions/#hashtags SemiBold `c.link` (matched terms highlighted). Tap → channel at post.
   - **File result row**: pad 16/12, M3 InsertDriveFile `c.onSurfaceMuted`, 12 gap, name `titleSmall` `c.onSurface` 1 line, meta `bodySmall`. Tap → image/PDF/text viewer.

- Channel "Search this channel" opens this tab with `in:{channel} ` prefilled.

---

## 8. Servers left drawer (servers/ServerSwitcherDrawerSheet.kt, ServerSwitcherDrawerContent.kt, ServerSwitcherRow.kt, ServerRemoveDialog.kt)

Opened from the `server-variant` header button, the team rail's Servers button, or `…` → "Servers". `ModalNavigationDrawer` from the LEFT, width 320 (`ServersDrawerWidth`), square corners, container `c.sidebar`, scrim black@45%. No swipe-to-open; swipe closes. Covers bottom tabs. a11y "Your servers". iOS: same left dark drawer, presented above the tab bar.

- **Header bar** (bg `c.sidebarHeaderBg`, pad h 12 v 8, min h 48, under status bar): left pill button **"Done"** (bg `c.sidebarHeaderText@14%`, fully round, pad 14/8, `labelLarge` SemiBold `c.sidebarHeaderText`) → closes; centred title **"Your servers"** `titleMedium` SemiBold `c.sidebarHeaderText`; 64dp right spacer to keep title centred.
- **Server row**: pad h 20 (`SidebarRowInset`) v 10, gap 12: 40dp tile radius 8 bg `c.sidebarText@12%` with `server-variant` 22 `c.sidebarText`; column: display name (fallback URL) `bodyLarge` SemiBold `c.sidebarText`, base URL `bodySmall` `c.sidebarTextMuted`; current server → trailing `check` 18 `c.sidebarActiveBorder`. Tap: current → nothing; signed-in → switch; signed-out → its sign-in screen.
- **Swipe left** reveals an 88dp **"Remove"** tile (bg `c.error`, `trash-can-outline` 24 white) → confirm dialog: title **"Remove {server}?"**; body "Deletes all local data for this server." (ephemeral: "Clears this server from memory.") + optional "\n\n{N} message(s) has/have not been sent yet and will be lost."; buttons **"Remove"** / **"Cancel"**.
- **Footer row** (when adding servers is allowed by MDM): min h 48, pad h 20 v 12, gap 12: `plus` 20 + **"Add a server"** `bodyLarge` SemiBold, both `c.sidebarActiveBorder` → Add server sheet.
- (Onboarding server list has a `dots-horizontal` overflow per row with "Persistent storage"/"Ephemeral session" and "Remove server" — not in the drawer.)

---

## 9. Sheets: Team switcher, Find channels, Browse (brief)

All three sit on sidebar colours (`c.sidebar` bg, `c.sidebarText`) as bottom sheets; sheet title bars use `OxideSheetTitleBar` (min h 52, `titleMedium` 18/24 `c.sheetHeaderText`, close/back glyph 24).

### 9.1 Team switcher sheet — `channels/TeamSwitcherSheetContent.kt`, `TeamRow.kt`

Opened by tapping the team name/chevron.

- Title bar **"Switch team"** + trailing `plus` 24 `c.sheetHeaderText` ("Join another team") → team picker.
- Search field when ≥5 teams: pad 16/12/16/4, min h 44, bg `c.sidebarText@8%`, `magnify` 20 `c.sidebarTextMuted`, placeholder **"Find a team"** `bodyLarge`; no hits → "No teams match" `bodyMedium` `c.sidebarTextMuted`.
- Team rows: min h 52, pad h 20, gap 12: 36dp team icon (radius 8, initials) · name `bodyLarge` (SemiBold when active) `c.sidebarText` · indicator slot (min 24): active `check` 20 `c.sidebarActiveBorder`; else MentionBadge (24 h, non-compact); else `UnreadDot` 8 `c.sidebarActiveBorder`. Swipe left → red **"Leave"** tile (`logout-variant`) → dialog **"Leave {team}?"** / "You'll lose access to its channels. To come back, rejoin it if it's open or ask for a new invite." / **Leave** · **Cancel** (error: "Couldn't leave the team" + OK).
- Footer (when >1 team): divider `c.sidebarText@12%` then row min h 52: `dock-left` 22 `c.sidebarText@72%` + **"Hide team sidebar"/"Show team sidebar"** `bodyLarge`.

### 9.2 Find channels sheet — `channels/FindChannelsSheetContent.kt`

Opened by the "Find people or channels…" pill. 92% height, bg `c.sidebar`, no title bar.

- Search field (pad 16/12/16/8): min h 48, radius `BrandRadius.md`, bg `c.sidebarText@8%`, `magnify` 20 `c.sidebarTextMuted`, placeholder **"Search people or channels"**, clear `close` 18 in a circle ("Clear search"). Auto-focused.
- Empty query: three tiles row (pad 16/8, gap 8; tile min h 72, bg `c.sidebarText@8%`, glyph 24 `c.sidebarText@80%`, label `bodySmall`): `globe` **Browse channels** · `account-outline` **Open a DM** · `plus` **New channel**. Then section **"Recent"** (last viewed, up to 20, channel rows as §1.6).
- With query: matching my channels/DMs (channel rows), **"People"** (person rows: avatar + name + "@handle" `labelMedium` `c.sidebarTextMuted`; spinner while opening), **"More channels"** (public non-member, up to 20; row + **"Join"** `labelLarge`). Section labels: 12sp/16 letterSpacing 0.24 `c.sidebarTextMuted`, pad h 20 top 16 bottom 6.
- No hits: `BrandedEmptyState` (onSidebar) **"No matches"** / "Try a different name or username."
- Errors inline: "Couldn't open a message with {name}. Try again." / "Couldn't join {channel}. Try again."

### 9.3 Browse / Direct message / New channel — `browse/BrowseScreen.kt` (titles from `BrowseMode`)

In a sheet: title bar with mode title; full screen: TopAppBar bg `c.sidebarHeaderBg`, `arrow-left` back.

- **Browse channels**: search field "Search channels"; rows = sidebar item rows (globe/lock leading, display name) + trailing button **"Join"** (bg `c.sidebarActiveBorder`, text `c.onSidebarActiveBorder`, radius sm, pad 14/8, SemiBold) or disabled **"Joined"** (`c.sidebarElevated` / `c.sidebarTextMuted`). Empty: "No public channels" / "Nothing to join on this team yet."; no match "No channels found" / "Try a different name."; error "Couldn't load channels" / "Check the connection and try again."
- **Direct message**: "Search people" field; first row `account-multiple-outline` 24 **"New group"** + `chevron-right` 18 → New group picker (title bar "New group", action **"Start"**/"Starting…", "Selected" section, checkbox rows `checkbox-blank-outline`/`checkbox-marked`); captioned people sections; empty "No people found" / "Try a different name or username."
- **New channel**: title-bar action **"Create"**/"Creating…" (`c.sidebarHeaderText`, disabled 48%). Form: `lock-outline` **"Make private"** switch + "When a channel is set to private, only invited team members can access and participate in that channel."; outlined fields **Name** ("Bugs, Marketing"), **Purpose (optional)** ("A channel to file bugs and improvements"; helper "Describe how this channel should be used."), **Header (optional)** ("Use Markdown to format header text"; helper "Specify text to appear in the channel header beside the channel name. For example, include frequently used links by typing link text [Link Title](http://example.com)."). Error fallback "Couldn't create the channel. Try again."

---

## 10. Thread screen header + Follow (channel/header/ThreadHeaderContent.kt, ThreadFollowChip.kt; timeline/ThreadScreen.kt)

Same `ConversationHeader` container as a channel (bg `c.sidebarHeaderBg`, pad h 16, row pad v xs).

- Back: 44×44 `arrow-left` 24 `c.sidebarHeaderText` (never unread tint).
- Title column (start 10, end 8): **"Thread"** `BrandHeading300` `c.sidebarHeaderText`; below (top 1) parent chip text **"in ~{channel}"** (DM/GM: "in {name}"; never doubles a sigil) `BrandChannelHeaderSubtitle` Normal `c.sidebarHeaderTextMuted`, radius-4 tappable → opens parent channel ("Open in ~…"). No author/preview, no playbook/call/… actions in thread header.
- **Follow chip** (trailing): min h 32, radius 16, pad 12/6, `labelMedium` SemiBold. Not following: **"Follow"**, bg `c.sidebarActiveBg`, text `c.sidebarHeaderText`. Following: **"Following"**, bg `c.sidebarHeaderText`, text `c.sidebarHeaderBg`. a11y "Follow thread" / "Following thread".
- Body: root post (full PostRow, no thread footer; Saved pre-header suppressed for the root) → **replies divider**: 1dp rules `c.onSurface@10%` above/below, "{N} reply/replies" `bodyLarge` `c.onSurface@64%` pad 20/10, outer pad v 12 → replies (same grouping rules). No catch-up strip, no bookmarks.
- Compose placeholder "Reply…"; scheduled indicator says "…in thread."
- Agent (AI bot) threads use `AgentThreadHeaderContent` instead (agent name + context meter + new-chat action).
- Entry points: thread footer on a post, "Reply" tile in post actions, Activity thread rows. The **Threads** shortcut tile opens the Activity tab with the **Threads** filter selected (there is no separate Threads screen).

---

## 11. Agents, Playbooks, Drafts entry screens (brief)

All three are pushed full screens from the Home shortcut tiles, with a top bar bg `c.sidebarHeaderBg`, title SemiBold `c.sidebarHeaderText`, back arrow, body bg `c.surface`.

### 11.1 Agents — `agents/AgentsScreen.kt`, `AgentsTopBar.kt`, `AgentThreadRow.kt`

- Top bar: back (M3 ArrowBack), title **"Agents"** (optional muted subtitle `c.sidebarHeaderTextMuted`); action `message-plus-outline` 22 **"New chat"** (when agents available) → New agent chat screen.
- Body: search field "Search conversations" (`magnify` 18 `c.onSurfaceMuted`, clear `close-circle` 18 "Clear search"); grouped list with section labels **Today / Yesterday / Previous 7 days / Conversations**; no match "No matching conversations".
- Thread row: pad 16/10, 40dp agent avatar, 12 gap, title (untitled → "New conversation", truncated 80) `c.onSurface`; meta (top 2) "{agent} · {relative time}" `bodySmall` `c.onSurfaceMuted`.
- States: "Loading agents…"; **"Agents unavailable"** / "The Agents plugin is not installed on this server."; **"No agents yet"** / "Configured AI agents will appear here."; **"No conversations yet"** / "Ask an agent anything. Each chat is its own thread." + action **"Start a chat"**. (M3 AutoAwesome icon.)

### 11.2 Playbooks — `playbooks/PlaybooksContent.kt`, `PlaybookRunRow.kt`, `PlaybookTemplateRow.kt`

- Top bar **"Playbooks"** with back `arrow-left` 24; action `plus` "Start a run".
- Filter chips (`OxideFilterChip`): **In progress · Finished · Templates**.
- Run row: pad h 20 v 14, gap 10: name `bodyLarge` `c.onSurface` + `chevron-right` 18 `c.onSurfaceFaint`; progress bar (h 4, track `c.onSurface@8%`, fill `c.primary`) + 12 + "{done} of {total} tasks" (or "No tasks") `bodySmall` `c.onSurfaceMuted`. Tap → run detail.
- Template row: pad h 20 v 8: title `bodyLarge` + description `bodySmall` `c.onSurfaceMuted`; trailing tonal **"Start"** pill (h 32, bg `c.primary@12%`) → "Start run" sheet with field "Run name" and action **"Start"**.
- Empty: **"No runs in progress"** / "Runs you take part in show up here. Start one from Templates." (+ "Start a run"); **"No finished runs"** / "Runs you took part in show up here once they finish."; **"No playbook templates"** / "Playbooks on this team show up here."; error **"Couldn't load playbooks"** + "Try again". (M3 Checklist icon.)

### 11.3 Drafts — `drafts/DraftsContent.kt`, `DraftRow.kt`, `UnsentDrafts.kt`, `scheduled/ScheduledPostsBody.kt`, `ScheduledPostRow.kt`

- Top bar **"Drafts"** with back. Section chips: **Drafts · Scheduled**.
- Draft row: pad 16/12; place line "In: ~channel" / "To: @user" / "Thread in: …" / "Thread to: …" with channel prefix icon; age `labelSmall` `c.onSurfaceMuted` ("Just now", "N minutes/hours/days/weeks ago"); message (first 160 chars) `bodyMedium` `c.onSurfaceMuted` top 4. Tap → opens conversation; swipe/long-press → actions sheet (bg `c.surface`, rows pad h 20, glyph 22 + 16 gap): `trash-can-outline` **Delete** (`c.error`), `pencil-outline` **Edit**, `clock-send-outline` **Schedule**, `send-outline` **Send**. Dialogs: "Delete draft?" → **Yes, delete** / Cancel; "Send now?" → **Yes, send now** / Cancel.
- Empty drafts: M3 Drafts **"No drafts"** / "Unsent compose text is kept here across channels." (loading "Loading…").
- Scheduled row: time "EEE, MMM d at h:mm a"; failed → "Failed to send at the scheduled time"; actions Delete / Edit / Copy text / `clock-send-outline` Reschedule / Send; dialogs "Delete scheduled post?" → **Delete scheduled post**, "Send now?" → **Send**. Empty: M3 Schedule **"No scheduled posts"** / "Use the schedule action in a channel's compose bar to queue a message for later."

---

## 12. Calls: join banner and current call bar (brief)

These sit in the normal flow under the channel header (`calls/CallBanners.kt`), stacked in this order: incoming-call banners, then the Join banner, then the Current call bar. Visibility comes from `bannersFor()` in `calls/CallEntry.kt`:

- The Join banner shows when the channel has a running call that hasn't been dismissed and I'm not in that call.
- The Current bar shows whenever I'm in any call.

### 12.1 Header call entry (`calls/CallEntry.kt`)

| Action | Label (pending label)      | Glyph           |
| ------ | -------------------------- | --------------- |
| Start  | "Start call" ("Starting…") | `phone`         |
| Join   | "Join call" ("Joining…")   | `phone-in-talk` |
| Return | "Return to call"           | `phone-in-talk` |
| Leave  | "Leave call"               | `phone-hangup`  |

### 12.2 Join call banner (`calls/JoinCallBanner.kt`)

- Container: margin 8 all round, height 40, radius 8, horizontal padding 12, bg `c.online` (green). The whole row is the tap target and joins the call.
- Contents, left to right:
  - `phone-in-talk` 18 in `c.onPrimary`, then an 8 gap.
  - **"Join call"**, `bodyMedium` SemiBold, `c.onPrimary`, then an 8 gap.
  - Elapsed timer, `bodyMedium`, `c.onPrimary@72%`. Format is `mm:ss`, or `h:mm:ss` once past an hour.
  - Flexible spacer.
  - Avatar stack: 24dp avatars that overlap by 8, each with a 2dp ring in `c.online`. If there are more people, a final "+N" chip uses bg `c.onPrimary@24%` with `labelSmall` text in `c.onPrimary`.
- Full state: bg is `c.surfaceElevated`, there is no icon or timer, and the label reads **"Participant limit reached"** in `c.onSurfaceMuted`. It can't be tapped, and the avatar ring changes to `c.surface`.
- Accessibility label: "{label}. {names[, +N]} in the call".

### 12.3 Current call bar (`calls/CurrentCallBar.kt`, `BarButton.kt`)

- Container: margin h 8 v 4, height 60, radius 8, horizontal padding 10.
  - Background is `c.sidebarHeaderBg` with a `sidebarHeaderText@8%` overlay.
  - Border is 1dp `sidebarHeaderText@16%`.
  - Tapping the bar opens the full call screen.
- Leading item is a 40dp circle with bg `fg@16%`.
  - If someone is speaking, it shows the speaker's avatar with a 3dp ring in `c.online@32%`.
  - Otherwise it shows `microphone-off` 20.
- Text column, starting after a 10 gap:
  - Line 1: **"{name} is talking…"** (uses "You" when it's me) or **"No one is talking"**. Style is `bodyMedium` SemiBold in `c.sidebarHeaderText`, single line with ellipsis.
  - Line 2: **"{mm:ss} • {channel name}"** in `bodySmall`, `fg@72%`.
- Mute button (BarButton): 40 circle, bg `sidebarHeaderText@12%`, glyph 20.
  - Glyph is `microphone-off` when muted, `microphone` when not.
  - Label is "Unmute" or "Mute".
  - If unmuting without microphone permission, it opens the call screen instead.
- Divider: 1×24 in `fg@16%`, with 6 margin on each side.
- Leave button: 40 circle, bg `c.dnd` (red), `phone-hangup` 20 in `c.onPrimary`, label "Leave call".

### 12.4 Incoming call banner (`calls/IncomingCallBanner.kt`, for reference)

- Container: margin 8, radius 8, bg `c.online`, min height 48. When stacked, each banner gets a 2dp border in `onPrimary@16%`.
- Contents:
  - 32dp caller avatar, then a 12 gap.
  - Text: **"{name} is inviting you to a call"**. For a group message it reads "{name} is inviting you and N other(s) to a call". The name falls back to "Someone". Style is `bodyMedium` SemiBold in `c.onPrimary`, up to 2 lines.
  - Optional server name below, in `bodySmall`, `onPrimary@72%`.
  - Trailing `close` 22 button with a 48 touch target. Its label is "Decline call" for a DM and "Dismiss" for a group.

### 12.5 Related dialog and notice copy (strings.xml)

- Switch dialog: "Switch call?" / "You are already in a call. Leave it and join this one?" with **Switch** and Cancel.
- End dialog: "End call" / "Leave the call, or end it for everyone?" with **Leave call** and **End call for everyone**.
- Notices:
  - "Calls is not available on this server."
  - "You can't join this call."
  - "The call disconnected."
  - "You were removed from the call by the host."
  - "Microphone permission is off. Tap to open Settings."
- Status: "Connecting…" and "Reconnecting…".
- Call post card: "Call started" / "Call ended" / "Ended at {t} • Lasted {d}", with Join and Leave actions.
