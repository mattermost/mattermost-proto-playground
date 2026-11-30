# Spaces prototype: feedback round 1 (late November)

Inputs for the "what is a Space" pass, collected from the Ops Center pod channel,
the "Could Spaces be the organizing entity" thread, the Operations demo notes, the
milestone review, and a 1:1 between Asaad and Matt. Links are in `README.md`.

## Ownership split (Asaad and Matt 1:1)

- Asaad owns the Space concept for the cross-pod meeting: **what a Space is, what
  it contains**, tested against the use-case switcher.
- Matt owns Home (the aggregate view across Spaces). Leave Home alone in this pass.
- Bugs Matt flagged:
  - The sidebar looks like it has **Spaces inside Spaces** (missions and
    workstreams render with the Space glyph).
  - The **board shows the Space's status** at the top. The status belongs to the
    Space only.
- Direction Asaad proposed: **one Space primitive**, shaped by a **type template**
  (Operation, Case, Event, Project, Library) that sets vocabulary, phases, and which
  overview widgets appear. If that gets too complex, the fallback is to split types.

## What a Space needs (Trevor, Matt's thread)

1. **Lifecycle is the core, not grouping.** State, a timeframe, a close-out.
2. **Standing and episodic Spaces are different.** A library is standing knowledge.
   Episodic Spaces **reference** it at a pinned version. They don't contain it.
3. **Nesting with status rolling up:** operation → mission → run.
4. **A Space aggregates; it doesn't grant access.** Roll-ups never show what a viewer
   can't see, not even that it exists.
5. **Shared structure is separate from personal arrangement.** The sidebar projects
   the Space; people keep a personal Watching list.
6. **One core primitive, with the vocabulary supplied by type.** People see their own
   word: Operation, Case, Project.
7. **Records are members too**, not just channels, boards, runs, and pages.

## Phases (Chris on Julien's task-lists-as-phases POC)

- By default, the current phase is the **furthest phase where work has started**.
  Waiting for every task to close doesn't work.
- **The lead can override** the phase. Record who changed it and when.
- **Skipped is not done.** A skipped phase closes so the Space moves on, but it shows
  as skipped and reports don't count it as finished work.

## Operations scope (Chris, Daniel, Nevy, milestone review)

- Chris: an operation can hold **its own one-off tasks** as well as runs.
  Daniel: runs already allow one-off tasks. Show both and flag it.
- Daniel: watch the **admin overhead**. Don't make people create a second object per
  incident. Capabilities stay on playbooks and runs where possible.
- Nevy: we need a **rule for how status combines across levels**. Is one blocked
  task "at risk" for the whole operation?
- Chris: **measures are defined once** at org level (name, target, owner, optional
  label such as MTTA) and **bound per playbook** to its own two points. Reports roll
  the measure up across playbooks. The dashboard is in scope.
- Asaad: **export the whole Space**, not just one run.
- Joram (milestone review): the multi-playbook container is next half. This pass is
  a concept for alignment, not a build plan.
- Daniel (Spaces thread): don't cram too many components in. The core has to work
  for every Space type.

## Not available as text

Chris's two newest videos ("Ops Center Pod Walkthrough" and "signal-to-resolution")
are video attachments in the channel with no transcript. This pass works from his
written posts and the transcript of his earlier case-management demo.

## Round 2: templates, status and measures (27 Nov)

Asaad's ask: people create Spaces from **different templates**, and decide which
runs and channels to attach, with **some attached by default**. A Space
**may or may not have a status**, and the **metrics it tracks come in different
kinds**.

What the channels say:

- **Trevor (Spaces thread):** core supplies the scaffolding; types supply the
  vocabulary, states, templates and views. A Space can be **seeded from an
  authoritative record** (an ATO) or set up by hand. Standing knowledge rolls up
  freshness, not progress. "Let the customer dictate the vocabulary."
- **Daniel (Ops Center pod):** "a Playbook Run can have a Status, not an Operation
  necessarily." Custom statuses live on the playbook. Watch admin overhead.
- **Chris (Ops Center pod):** an operation "has its own status/progress bar".
  Measures are **one org-level list** (name, definition, target, owner, optional
  MTTA-style label, what it applies to), each playbook binds its own points, and
  targets can be hours or days.
- **Nevy (POC):** blocked tasks and waiting time roll up. Daniel's demo: "5 tasks
  blocked" and staleness when a run hasn't been updated.
- **Katie:** Post Sales wants Ops Center for customer operations.

How the prototype answers it:

- **Templates:** Air operation, Incident case, Security project, Customer
  onboarding, Reference library, Blank. Each sets the word, the status kind, the
  playbooks it starts, the channels it creates, existing work it offers to link,
  and default measures. Every default can be changed before the Space exists.
- **Status kinds:** phases and health, health only, freshness, or **no status**
  (each run keeps its own).
- **Measure kinds:** timing (two points against a target), count (against a
  threshold), progress (done out of total) and freshness (time since last update
  or review).

## Round 3: dashboards, missions and runs (27 Nov)

Asaad's review of the prototype:

- A blank Space should let people **add components to its dashboard**: text,
  pages, runs, channels and measures. A Space can be only documents, or hold
  runs and channels, or nothing yet.
- Agent work had a border inside a border.
- Missions and "Runs and boards" read as duplicates. Runs now sit under their
  mission, and the board is a link on that panel.
- "What's in it" was unclear. It's now **About**: how the Space is set up, its
  records, references and close-out. The overview already lists the contents.
- Follow-up: components get a **⋯ menu** (edit, move, remove) instead of an Edit
  button. Text is **Markdown**. The dashboard is **sections of one to three
  columns** that people arrange with drag and drop or the menu. A Space can
  **gain, change or drop a status** after it's created.
- Existing Spaces (like Operation BLUE HARBOR) use the **same dashboard**: every
  panel is a widget people can move, remove and add back, and they can post
  Markdown text widgets such as an update.
- Dashboard sections are **one or two columns**, and two columns **resize** by
  dragging the bar between them. Dragging a widget moves the others out of the
  way as you go.
- **Phases are optional and separate from status.** Any Space can add, rename,
  reorder or remove phases and set the current one. Status is now Health,
  Freshness or No status.
- Phases reorder by **dragging a handle** (or arrow keys on it), not up and
  down buttons. "Edit phases" sits at the end of the Set phase menu.
- **No tabs on a Space.** The dashboard is the Space. About and Pages and
  library are gone; the Pages widget lists every page plus linked library
  documents.
- The sidebar has **one Spaces category** (no Active or Reference split, no
  explanation lines). An open Space lists its runs, channels and pages under
  it. Channel rows use the standard public and private channel glyphs.
- **Status and phases live in the header only.** They're no longer tiles in
  Add a widget, since neither one becomes a widget.
- The **text widget is WYSIWYG**: a toolbar for bold, italic, code, link,
  heading, lists and quote. It still saves Markdown underneath.
- **Dashboards default to two columns**, including new Spaces with no side
  widgets.
- Measures are **metrics** in Chris's demo. The library now includes his
  step-transition metrics (scoping time, legal review turnaround, time to
  executive brief, and so on), the timing type is called **Elapsed time**, and
  **New metric** defines one (name, type, from and to step, target, optional
  label) that every Space can then pick. Combo metrics are not built yet.
- **Measures are called Metrics** everywhere people see them, matching Chris's
  demo (widget, Add a metric, New Space step, template copy).
- **No groups inside a Space, only runs.** A mission is a run of the Mission
  playbook; the playbook only sets the name ("Mission · On station"). Its task
  lists are its stages, so its stage follows Chris's furthest-started rule.
  Cells and workstreams were folders, so they're gone and their runs remain.
  The Runs widget is one flat list, status rolls up from runs, and the board
  groups by run or owner.
- **The playbook decides what its runs are called** everywhere: Mission,
  Incident, Rescue (air ops); Inject, Coordination, Tasking (exercise);
  Incident, Investigation, Notice (ransomware); Failover, Restore (DR);
  Triage, Release, Review (DevSecOps). Template playbooks carry the name too,
  so runs started in a new Space use it.
- **Showcase:** Air operations now has two Spaces. Next to Operation BLUE
  HARBOR is **Air Ops SOP library**, a standing library with freshness status,
  no phases or runs, a brief, five pages, two metrics and two channels.
- Run widgets follow the playbook's run name: BLUE HARBOR has **Missions**
  and **Incidents** widgets; the exercise shows **Injects**; Spaces with mixed
  run names keep **Runs**.
- **Add a metric** (and New metric) works on every Space's Metrics widget,
  including the built-in ones like BLUE HARBOR. New metrics are shared
  across Spaces.
- The **Space header scrolls with the page** instead of staying fixed, on every Space dashboard.
- Once half the Space header has scrolled away, a **one-line compact header**
  slides in: title, status, current phase, lead and Edit dashboard.
- The current phase's ring no longer crowds its label.
- New Space, last step: Status, Phases and Metrics are separate labelled
  sections, and each **metric type is an accordion** with a "2 selected" count.
  Types holding a pick start open.
- **No inline create fields under widgets.** The widget's ⋯ menu has **Link a
  channel**, **Link a run** or **Start a run**, and **Add a page**. Linked
  channels and runs stay where they are.

## Agents round (Asaad and Matt, 27 Nov DM)

Matt's main gap: agents were barely visible. Imagine a Space as a project
where several agents do long-running work. An agent could run the whole
operation: watch it, surface what matters, hand work to other agents, and
assign people to tasks. What they agreed:

- The overview shows agent work at a glance, not every step. An agent may be
  doing 10 to 20 things; showing all of it would make the overview about
  agents.
- Each Space gets an **Agents** row in the sidebar that opens an inbox-like
  view: everything the agents are working on across runs, channels and
  pages, plus the chats people had with them (including chats with several
  people). Individual agent chats don't get their own sidebar rows.
- **Add an agent** asks what the agent should do, and it starts.
- An **Ask** button at the top right of the Space opens an agent panel on the
  right, to ask about the operation.

What changed in the prototype:

- **Agents row** under each Space in the sidebar, with a count of what waits
  on you. Opening a Space now expands it in the sidebar.
- **Agents view**: a roster of the Space's agents (the lead one "Runs this
  Space", the others "Take work from" it), a list that mixes their work and
  chats with things that need you first (filters: All, Needs you, Working,
  Done, Chats), and a detail pane. Work shows where it happens, who handed it
  over or was assigned, the steps, and the question or draft waiting on you.
  Chats are threads with a composer, and you can ask about any piece of work.
- BLUE HARBOR has four agents: **Ops agent** (runs the operation, asks how to
  cover the MSN-104 ISR gap, assigned the CSAR crew brief to Austin Arthur),
  **SITREP agent** (1800Z draft ready for review), **Maintenance agent**
  (pulling the MSN-104 jet's history) and **Fuel watch**. The SOP library has
  a Library agent; other use cases get a lead agent and their own agent.
- **Add an agent**: a dialog asks what it should do (with examples), an
  optional name, what it can read, and whether it takes work from the lead
  agent. It starts right away and opens on the Agents page.
- The overview's **Agents** widget shows the count, who runs the Space and the
  top four items, with **Open agents** and **Add an agent** in its ⋯ menu.
  The lead agent's questions also show in **Needs attention** with **Answer**.
- **Ask** in the Space header (and the compact header) opens a right panel to
  chat with the lead agent. The chat is saved with the Space and opens in the
  Agents view with **Open in Agents**.
- Not done yet: created Spaces have no Agents widget on their dashboard, and
  Ask only shows once a Space has a lead agent.
