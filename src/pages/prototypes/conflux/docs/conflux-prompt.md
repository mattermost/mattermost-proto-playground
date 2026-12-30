# Conflux (Docs) — prompt

Saved from the request that started this prototype (December 2026).

> Now that this is done, we need to go ahead and actually work on adding
> Mattermost docs or the local plugin conflux to the proto playground, very
> similar to how we've added Oxide.

Follow-ups in the same session:

> And we may also have to, again, move the components for some of the Oxide
> stuff into Compass design as we did it. But in the proto one.

> You can do whatever it is that you want so that we can get the best
> experience out of it. Also, I think there are certain components, like, for
> example, the product sidebar that we recently added that should go into the
> core components, I think. Maybe. Just like the team sidebar is. Wherever the
> team sidebar is, I think the new product rail should go inside of it.

Decisions confirmed in that session:

- **Scope:** the space home and the page view only.
- **Editor:** static rendered pages. There is no editor; pages render from
  fixtures.
- **Kit location:** the Conflux components live in `@mattermost/compass-proto`
  (`packages/compass-proto/src/conflux/` in compass-design), the same as the
  Oxide kit. The playground keeps only the orchestrator and the scene.
- **Product rail:** `ProductRail`, `ProductShell` and `ProductRailTeamButton`
  already sit in compass-proto beside `TeamSidebar`, so nothing moved.
- **Reference data:** a test space ("Product Handbook", 11 pages) was created on
  a local Mattermost server running the plugin. The kit fixtures mirror it, and
  measurements were taken from it (see [`conflux-spec.md`](conflux-spec.md)).
