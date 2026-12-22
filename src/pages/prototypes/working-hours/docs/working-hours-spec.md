# UX Specs: Notification Schedule

Source: https://mattermost.atlassian.net/wiki/spaces/DES/pages/2790817794/UX+Specs+Notification+Schedule (page version 5). Condensed copy of the spec text; images omitted.

## Overview

"Notification Schedule" lets users specify the times they want to receive notifications. Outside those hours their status automatically switches to Do Not Disturb, silencing all notifications. Use cases: deep work without interruption, limiting work notifications after hours, adapting to shifts / time zones.

## Desktop

Two entry points:

1. **Settings → Notifications tab** has a new section `Notifications Schedule` to enable/disable the schedule and configure the time frame.
2. **Profile icon (top right) → hover Do Not Disturb → submenu → Notification Schedule** opens the Settings modal with the Notification Schedule section expanded.

### Configuration

1. **Days of week** — `Every day`, `Weekdays (Monday - Friday)`, `Custom Schedule`. Custom expands the UI to show all days of the week; click a day to enable/disable notifications on that day.
2. **Time** — a time range in which the user receives notifications. Unless Custom, a single range applies to all active days. With Custom, a different range per day. Any time outside, status is Do Not Disturb.
   - Time fields respect the user's `Clock Display` setting (12h / 24h).
   - Default range 8:00 AM – 6:00 PM (08:00 – 18:00). (The Confluence page says 9:00 AM – 5:00 PM; changed on request.)
   - Increments are half-hour, matching the custom-time Do Not Disturb modal.

## Mobile

Profile tab → **Settings → Notifications** → menu item `Notifications schedule` to enable/disable and configure.

- Days: `Every day`, `Weekdays (Monday - Friday)`, `Custom Schedule`.
- Time: start and end time applying to all active days. With Custom, the user selects days to enable and a different range per enabled day.

## In action

- Once set, the status icon automatically becomes Do Not Disturb during the off period, regardless of current activity status.
- Clicking the profile icon shows Do Not Disturb selected and until when it will remain, like a manual DND with expiry.
- The user can manually change status at any time; it then does not auto-switch to DND until the next cycle starts.

## Working Hours changes (not in the Confluence page)

This is the prototype. Where it differs from the sections above, follow this.

- The feature is renamed from Notification Schedule to **Working Hours**.
- It does not live on the Notifications tab. Settings has an **Availability** section (clock icon), after Notifications. The prototype builds only that tab. **Availability** shows a `NEW` badge in the Settings sidebar (and mobile Settings list) until the user enters Availability; **Working hours** shows a `NEW` badge until the user opens Working hours for the first time. In order:
  1. **Working hours** (the editor below). Collapsed summary: "Off", or the hours line (`Weekdays, 8:00 AM – 6:00 PM`, or for Custom the days grouped by hours, such as `Mon–Thu, 9:00 AM – 5:00 PM · Fri, 9:00 AM – 1:00 PM`; more than two sets of hours reads `Mon–Fri, hours vary`).
  2. **Out of office** — the old "Automatic direct message replies", shown as a static row. Description: "Automatic direct message replies are off".
  3. **Share last active time** — static row, description "On".
- The other way in is the account menu: hover **Do Not Disturb**, then **Working hours**. That row shows **On** or **Off** beside the label, not the hours. It opens Availability with Working hours expanded.
- A schedule starts off (collapsed row reads "Off"), and nothing about working hours applies. Opening the editor keeps **Enable working hours** off; turning it on reveals the default schedule (Weekdays, 8:00 AM – 6:00 PM, both options on), and Cancel discards any unsaved changes.
- **Enable working hours** is the master switch. Its description is "Set your weekly schedule and control when you receive notifications." Off keeps the saved days, times, and status text, collapses that setup, and pauses every effect on you: Do Not Disturb and the custom status. The direct message late-hours notice is about the teammate's local time, so it does not depend on your switch. The collapsed row then reads "Off". Save and Cancel stay visible.
- While the schedule is on, two options follow the days and times. They have a title and a switch, and no description under the title:
  - **Turn on “Do not disturb” when you’re not working** (the original behavior; on by default).
  - **Show a custom status when you’re not working** (on by default). The person picks the emoji (compass-proto `EmojiPopover`; `MobileEmojiPicker` bottom sheet on mobile) and the text; default `⏰ Off hours`. The message is required while this option is on.
- Switching to Custom for the first time starts from the current days and hours. After any day is edited, the Custom schedule is kept when switching away and back.
- Custom Schedule on desktop is a checkbox per day, with that day's time range beside it. The fields have no visible Start time / End time label; screen readers hear the day and field name. Unchecked days read "Off".
- Each working day on desktop has a **Copy to other days** button. It opens a list of the other days with the current working days ticked; copying to an off day turns it on.
- On mobile, **Days of the week** opens a bottom sheet (Every day, Weekdays, or Custom; picking one applies it and closes the sheet):
  - For Every day and Weekdays, Start time and End time sit inline below **Days of the week**.
  - Custom replaces the inline fields with a divider and one row per day, showing its hours or "Off". Each day's sheet has a **Working day** switch, Start/End time fields, **Apply to all working days** (copies the hours to the other working days on Save), and Save (disabled while the end is not after the start; dismissing discards the change).
- Mobile setting labels stay on one line; extra detail goes in the secondary label. Under a **When you’re not working** heading, the two options are **Do not disturb** ("Pause notifications") and **Custom status** ("Let others know you’re off work").
- The mobile path is Profile → Settings → Availability → Working hours. **Working hours** in the Set status sheet opens the same modal directly.
- On desktop and mobile, a line under the hours names the user's time zone ("Your time zone: Eastern Time (GMT-5)"). It is read-only and reflects the time zone in Display settings.
- While a custom status is set it shows in:
  - the account button (the emoji sits in the same control as the avatar; hovering it shows the status text),
  - the account menu (emoji, text, and a control to clear it),
  - the desktop sidebar, on that person's direct-message row (emoji; hovering it shows the status text),
  - a direct-message channel header (emoji and text),
  - that person's message byline (emoji; hovering it shows the status text).
- Working hours also drive the direct-message notice. When the other person is outside their working hours, a moon icon and "The time for {name} is {time}" sit above the message input (screenshot in `shots/`). The icon is Compass Icons `power-sleep`.
