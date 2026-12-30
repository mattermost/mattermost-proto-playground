# Boards — prompt

Saved from the request that started this prototype (December 2026).

> Okay, I think this is good. Now, based on the same product trail that we
> have, we need to also add the board's prototype as well into the proto
> playground and wherever.

"The same product trail" is the product rail from the Conflux (Docs)
prototype: `ProductShell`, `ProductRail` and `ProductRailTeamButton` in
`@mattermost/compass-proto`.

Decisions confirmed in that session:

- **Scope:** all five board views (Kanban, Table, Calendar, Gallery,
  Timeline) plus the card modal.
- **Kit location:** the Boards components live in `@mattermost/compass-proto`
  (`packages/compass-proto/src/boards/` in compass-design), like the Oxide and
  Conflux kits. The playground keeps only the orchestrator and the scene.
- **Reference data:** a test board ("Project Tasks", from the plugin's
  Project Tasks template) was created on a local Mattermost server running the
  plugin. Five more cards with due dates, an assignee and hours were added,
  plus Gallery and Timeline views, so every view has something to show.
- **Fidelity:** the prototype must match the live plugin. Measure it in the
  browser against the live board; do not judge it from the code.
