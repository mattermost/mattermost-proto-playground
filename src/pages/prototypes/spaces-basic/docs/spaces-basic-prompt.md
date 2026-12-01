# Prompt

> I had a recent google meet convo about this, can you work on that feedback and create a new link for the simplified spaces, before that ask me any questions that may be needed.

The meeting is the Nov 30 2026 Spaces/Projects/Operations conversation (linked in [README.md](README.md)).

## Answers to the scoping questions

- **Where it lives:** a new route next to the full prototype, `/prototypes/spaces-basic`, on the same site.
- **Overview shows:** lifecycle status, description and owner, members, and recent activity, besides what the Space holds.
- **Permission scenarios:** a partial-access view, invite confirmation, add-item gating, and a sanitized view.
- **Files:** out for now, until the MetLife requirements come in.

## Follow-up feedback (Dec 1)

> The status dropdown here should look more like a status dropdown, with colors etc and ability to edit the status fields too (as an owner)

> I'm not sure if it's valuable to actually show the channels, the pages and the boards inside of it, because we can already see them in the left-hand sidebar. I think we still need to see what needs attention, what is blocking, and all of this can be AI powered as well, potentially. It can inform us what's blocking, and we can directly go to it. People who have mentioned me, or things that need your attention. Playbook runs are fine. We can have a playbook run section with their individual statuses as well.

> We dont have any roles right? so how will these be assigned, maybe we can remove this? (the job titles under Members)

> I think we can still keep the agents part right? Asking an agent and the agents view from before?

> Why so many tabs (on the Agents page)

> We can even remove the dropdown (the agent picker on the Agents page)

## Follow-up from a conversation with Matt (Dec 1)

> We're not going to have an ask button at the top. We're going to have a floating circular button on the bottom right that opens the agent popover, and I can ask questions directly there. So it's always going to be floating. Then we need to add a few more widgets, and we also need a way to configure this particular space in terms of widgets as well. The first widget is going to be a bookmarks widget, where I can bookmark any spaces, any boards, any links, any files directly at the top of the space or anywhere in the particular space, because I need to have the editing capability in the space as well and how to move the widgets. The second widget I need is a board preview. That board preview is going to allow me to link a board and display the board in full as a view in this particular space. Matt also wasn't sure about the bordered containers we have on these widgets. If we have them as widgets in the editing state, that's fine. But by default, he wasn't sure if we should have all of these visible borders because they just add a lot of noise.

> In our recent activity we also need a card like this to point out the thing that we're pointing to (mobile Activity feed screenshot)

> Instead of just chips, we can show them as cards too. [icon] Title description. Actually lets have 3 sizes in there too: Small, Medium, Large. In large card view, we can have: [Small preview of the thing] Title

> Edit dashboard should not be a button, it should be a dropdown when we click on the title, with additional options too in there

> I think having these floating doesn't look good. We should maybe have them in a card style like we have them in other places. And the add bookmarks button should not be there. There should be just a way to edit the bookmarks widget, and then there we can add bookmarks to it as well or configure its styling as well.

> The AI popover is too big, make it smaller.

> I think we need to get rid of the cards UI and instead have borders between the sections and borders between the two columns. And maybe borders between the widgets as well, maybe. I'm not sure about the widget part though.

> And the recent activity should at most have 5 items, or maybe 3 items or 4 items, with a view all button or something.

> On each of these ones (Needs your attention rows), I need a hover state with an AI button, just an AI icon which says Ask AI. If I click on that, it can allow me to ask a question to AI related to that point.

> Ignore the top / bottom border between sections
