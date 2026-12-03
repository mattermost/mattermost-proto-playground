# [AI DRAFT] Channel Required Attributes — parked flows

Handoff for the next implementation pass. Source spec: [Channel Required Attributes - DRAFT](https://mattermost.atlassian.net/wiki/spaces/ICT/pages/5055971336/Channel+Required+Attributes+-+DRAFT) (page `5055971336`, epic MM-70742).

This prototype already covers the make-required gate, the missing-channel review, notify, delete-and-replace, System Console channel settings, and the channel-admin path (bot message → channel with info open → set the value). The flows below are specified and deliberately not built here.

## Decisions that stay

- Admin-chosen **new-channel Default** stays. Spec 6.5 rejects a server-invented default that fills existing empty channels. Copy already says the default applies to newly created channels only.
- **Required cannot turn on** while any existing channel lacks a value (spec 6.6 point 1). The switch stays off. Notice title is “Set channel attribute values”.
- Connected-workspace channels are **flagged and listed** with the other missing channels (`circle-multiple-outline`). Do not add a preset picker on the make-required screen. Spec 6.2 and 6.6 point 2 describe that picker; Product rejected it for this screen.
- Do not add “Label this yourself” or “Can’t see Classification”. Channels with a channel admin show the admin names. Rows with no channel admin are the only ones left out of the notify count.
- People who can create a channel can set the value. If they cannot set it, they do not get create-channel. Do not build the spec 4.1 who-can-set coupling.
- Delete of an in-use value is **replace, then delete**. Unused values delete immediately. This is the confirmation in spec 7.A (“Choose a replacement”).
- Ranked-hierarchical attributes and the clearance cap (spec 8) are out of this prototype.
- Unarchive stays the current warning modal. Spec 7.A’s “Set and unarchive” form is parked below.

## Already in the prototype

| Flow | Spec | Where to look |
| --- | --- | --- |
| Existing channels block Required | 6.6 point 1 | Attribute hub, Classification, Required switch. Notice names archived channels and channels shared from a connected workspace. |
| Review + notify channel admins | 7, “messages from the list” | Review channels modal; Notify channel admins modal. |
| Set a value on one existing channel | 7.A System Console sentence; channel-admin path | `?screen=channel-settings&attr=classification&channel=…` and the channel-view prototype below. |
| Bot message updates as values are set | Channel-admin notification | Scene exists at `/prototypes/channel-attributes-channel-view?view=bot-message`. The post chrome there is the wrong implementation. Replace it per **Bot message** below before treating this scene as done. |
| Several missing attributes on one channel | 4.3 empty value | Open a channel from that message. Info RHS highlights each empty field. Header info control shows a count. |
| Delete an option that is in use | 7.A replacement confirmation | Caveat → NOFORN → Remove option. |

Review hub: `/prototypes/attribute-hub-channel-aligned-per-resource?attr=classification`

## Bot message — do this first

The scene at `/prototypes/channel-attributes-channel-view?view=bot-message` (`AdminNotifyDmView.tsx`) draws its own Urgent row, its own checkboxes, and its own “notifications repeat every X years” line. Replace that post. The body is currently supported Mattermost markdown. Priority is the existing message-priority feature. Nothing else. Do not add a custom post component, a custom checkbox list, or a priority label drawn inside the message.

**Priority.** The post is Urgent, with persistent notifications turned on.

- Post metadata: `metadata.priority.priority = "urgent"` and `metadata.priority.persistent_notifications = true` (`PostPriorityMetadata` in `webapp/platform/types/src/posts.ts`).
- The label is the existing one: `PriorityLabel` in `webapp/channels/src/components/post_priority/post_priority_label.tsx`, mounted from `post_component.tsx`. Urgent is the danger tag, `alert-outline`, text “URGENT”.
- The sidebar mark is the existing one: `webapp/channels/src/components/post_priority/post_priority_badge.tsx`.
- Retrigger is the existing persistent-notification behavior on an urgent post: repeats until the recipient acknowledges, using System Console → Priority & Urgent Notifications (frequency in minutes, max repeats, max recipients). The earlier “every X years” note is that interval for this system post. Put it on that existing setting. Confirm the number with Product. Do not write a repeat sentence into the post.

**Body.** Markdown the server already renders. Task lists are `- [ ]` and `- [x]` (`list-item--task-list` in `webapp/channels/src/sass/layout/_markdown.scss`; the checkbox is disabled). Channel names are ordinary markdown links. The link opens that channel with channel info, which this prototype already does.

- More than one channel: a task list. When the admin sets Classification on a channel, edit this same post and check that item (`- [x]`).
- Exactly one channel: one sentence with a link. Not a task list. When the value is set, edit the sentence to say it is set.

Several channels, after Incident Bridge is set:

```markdown
@asaad.mahmood wants you to set a Classification value on these channels:

- [ ] [Ops Planning](channel-link)
- [x] [Incident Bridge](channel-link)
- [ ] [Program ALPHA Staff](channel-link)
```

One channel, still open:

```markdown
@asaad.mahmood wants you to set a Classification value on [Ops Planning](channel-link).
```

One channel, done:

```markdown
@asaad.mahmood set Classification on Ops Planning.
```

Keep the behavior already wired: opening a link lands on that channel with the info RHS, and setting Classification updates this post. Delete the custom markup in `AdminNotifyDmView.tsx` and `AdminNotifyDmView.module.scss` (`admin-notify-dm__priority`, `admin-notify-dm__checklist`, `admin-notify-dm__repeat`). The playground `Message` component has no priority prop; render the product `PriorityLabel` (or the same tag) above the markdown body. Do not invent a second urgent treatment.

## Parked, in spec 11.3 order

Until these land, the spec says the channels they cover are flagged.

### 1. Team-creation preset — spec 6.3, priority 11.3.1

New teams create Town Square and Off-Topic. When an attribute is Required, create-team gains a step that asks for those values and applies them to both default channels. mmctl: `mmctl team create --default-channel-attribute Program=BOREALIS`. The API takes the same values. Without them the team is still created and Town Square / Off-Topic are flagged.

Left to build: the create-team step and the mmctl/API field. Do not invent a team-wide default (spec 6.5).

### 2. Fill many at once — spec 7.B, priority 11.3.2

From the missing-values list, filter (team, or source), select channels, **Set Program**, confirm (“Set Program to BOREALIS on 312 channels?”). Each channel is checked and audited on its own. Failures are listed. One-time action, not a default.

Left to build: multi-select and the confirm step on the review list. The list itself already exists.

### 3. Banner inside the channel — spec 7.C, priority 11.3.3

People who can see and set the attribute see “This channel has no Program. [Set Program]”. Everyone else sees nothing. One banner covers every source.

Left to build: the in-channel banner. The info RHS error fields in this prototype are the channel-admin path, not this banner. Spec 7 also says creation errors never name the attribute, and list messages only go to channel admins allowed to see it.

### 4. Values in the restore dialog — spec 7.A, priority 11.3.4

Restoring an archived channel is a person’s action, same rule as create (spec 4.2).

- If they can set the value, they must fill it. “Set and unarchive” saves values and restores in one step. If save fails, the channel stays archived. No “Unarchive anyway”.
- If they are not allowed to set it, restore and flag.
- System Console channel page: system admins can always set values, so they must fill them there too.

Today’s dialog only warns (MM-70717). This work replaces that warning. **Leave the current unarchive modal** until this is picked up. Members: archive keeps members and drops the access policy; restore brings the same members back and does not re-attach the policy.

### 5. Import preset — spec 6.4, priority 11.3.5

Import files have no attribute values yet. The admin supplies one preset for the run: `mmctl import process <file> --attribute Program=BOREALIS`. Without it, imported channels are flagged.

Open decision (spec 6.4 / 14): a person runs every import, so rule 6.1 says refuse instead, once the preset exists. Spec recommends refuse, with a message that names `--attribute`.

Later, separate ticket (11.3.8): per-channel values in the import file, plus a dry run that reports missing values before write.

### 6. Partner connection preset — spec 6.2 and 6.6 point 2, priority 11.3.6

Incoming shared channels are created here with no attribute values. The preset lives on the connection in **System Console > Connected Workspaces**, next to the team already stored there.

- Accepting a connection asks for every Required attribute. Accept stays disabled until the values are set (6.1 rule 1: you can only preset a value you are allowed to set).
- Changing the preset later is on the connection page. A checkbox, unticked by default, can also fill that partner’s channels that still have no value. It never changes channels that already have one.
- Without a preset, partner channels are flagged.
- Spec 6.6 point 2: the make-required screen lists connections with no preset and offers a value picker. That is a **warning, not a block** (open decision). **Do not add those pickers to the make-required screen.** This prototype flags those channels and lists them with the others.

### 7. New plugin API, then Playbooks — spec 5, priority 11.3.7

| Path | If a required value is missing | Spec status |
| --- | --- | --- |
| Webapp Create channel, and your own API scripts | Refused | Works today. Error id `api.channel.create_channel.missing_required_attributes.app_error` (HTTP 400). The error does not name the attribute. |
| Mobile Create channel and Convert to channel | Refused | Blocked until mobile asks ([mobile PR #10146](https://github.com/mattermost/mattermost-mobile/pull/10146)). Main reason the flag cannot be on by default. |
| Convert group message to private channel | Refused | Ask required attributes in the same form as create. If save fails, conversion is undone and it stays a group message. |
| mmctl, including `--local` | Refused | `mmctl channel create --team eng --name ops-room --attribute Program=AURORA`. `--local` skips permission checks and still enforces this rule. |
| Playbooks run | Refused after Playbooks moves | Preset on the playbook. Run form starts filled in; the starter can change unlocked values. Start run disabled if a required value is empty. Until then, flag the channels. |
| Plugins, new `CreateChannelWithAttributes` | Refused | Creates the channel and values in one step. Name not final. |
| Plugins, current plugin API | Flagged | Keep the current API working. |
| Bulk import | Preset, else flagged | 6.4 |
| Partner share | Preset, else flagged | 6.2 |
| New team default channels | Preset, else flagged | 6.3 |
| Boards, Spaces, `/test`, `/manualtest` | Not checked | Out of scope with DMs and group messages (spec 12). |

### 8. Per-channel import file values — spec 6.4 later, priority 11.3.8

See import preset above. Dry run reports gaps before anything is written.

### 9. List improvements and policy warnings — spec 7.D and 7.E, priority 11.3.9

- **D.** Count on the System Console menu (“Channel attributes · 12 missing”), filters by source (import, plugin, partner, restored), summary after each import.
- **E.** Before an access policy sync, the list marks private channels that would lose every member, and shows them first. Open question: should sync skip a private channel with no value instead of removing everyone?

Access policies (spec 10): a policy that reads a channel attribute removes everyone from a private channel that has no value for it. Public channels only gain members. Required works without policies, but this is why customers care.

### 10. Clearance cap — spec 8, priority 11.3.10

Classification only. Today anyone allowed to set it can pick any level.

- Too high: creator can be removed from their own private channel at the next sync.
- Too low: the channel is exposed. Spec treats this as the more dangerous case.

Options: A accept and document (today), B cap at the creator’s clearance, C warn and allow confirm. Spec recommends **B plus a raise-only lock**. Needs Product and Security. **Do not build it in this prototype.** Ranked-hierarchical attributes are also out.

## Preset rules that apply to every parked preset — spec 6.1

1. Only preset a value you are allowed to set.
2. Recheck on every use. If the option is gone, flag “preset no longer valid”. Never refuse that channel and never label it with a bad value.
3. Audit which preset labeled the channel and who set the preset.
4. Never replace asking a person who is present. A form may start filled in. It may not start with a guess.
5. Changing a saved preset affects new channels only. Never relabel existing ones. Under an access policy, a new label changes who may be in a private channel.

There is no preset for a whole team (that would be a default, spec 6.5).

## Value Bounds meeting points — spec 9

Not built. Five places the two specs meet:

1. A ceiling with an empty server level must not refuse every classification. Spec prefers passing the check up a level. Otherwise adding a ceiling is refused while the server level is empty.
2. A ceiling plus visibility can leave someone with no options, so they cannot create a channel. Spec 8 should decide that on purpose.
3. Locks refuse clears on their own. Turning Required off must not allow clearing a locked value.
4. Flagged channels under a lock: banner, list, and preset screens warn “This can’t be changed later.”
5. “Option in use” delete check is shared with Value Bounds. The replacement modal in this prototype is the UX for that check.

## Also parked

- **Spec 7.F, before opt-in.** One-click fix for old attributes whose who-can-set setup breaks 4.1. This prototype does not build 4.1. Creators who cannot set the value do not get create-channel.
- **Spec 4.3.** Missing means empty, spaces, an empty selection, or a value that points at a deleted option. The review list should count channels that point at a deleted option (spec 7.A).
- **Spec 4.2.** On create, Member, Channel admin, and Creator are asked. A system admin creating someone else’s channel flags it instead of being asked. Machine paths in section 5 follow the table above.
- **Spec 12, out of scope.** Syncing values to partner servers. Server defaults. Boards, Spaces, DMs, group messages. Renaming an option (breaks access policies that store the name). Deleting an attribute a policy reads (private channels lose members at the next sync; spec proposes refusing the delete and naming the policies).

## Open decisions to leave for Product

- Spec 6.4: refuse an import that has no preset, once presets exist. Spec recommends yes.
- Spec 6.6: partner channels count toward the “existing channels must have a value” block. Spec recommends yes. This prototype already counts them in the block.
- Spec 6.6 point 2: future connections without a preset are a warning, not a block. The on-screen pickers were rejected.
- Spec 7.E: skip sync on a private channel with no value, instead of removing everyone.
- Spec 8: clearance cap, option B plus raise-only lock.
