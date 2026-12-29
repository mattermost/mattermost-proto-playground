# Mattermost Oxide — prompt

Saved from the request that started this prototype (December 2026).

> We need to start doing these one by one too, lets first add Mattermost Oxide
> to the proto playground. Thoroughly, can you start working on that?

Follow-ups in the same session:

> Obviously, we're not going to be building it in Swift or Compose or whatever
> it is. We are going to be building it directly in HTML, like, or React or
> whatever it is.

> I'm not sure if we need to add the mobile components to Compass yet, because
> they're not going to be used elsewhere, right? We can leverage anything coming
> from Compass, like the theme colors or whatever it is, if we need it.

> Before you build anything, I also want you to have a look at the way things
> are done previously, so that we don't deviate from the standards of the way
> things are built. Obviously, they're going to be visually be very different
> with different types of styles and effects and stuff. But we still need to
> provide designers. This prototyping playground is for designers to build
> things, or even for PMs to build things. So it should be built in a way, this
> Oxide framework, that it's much easier for people to use and also follows
> certain standards.

Decisions confirmed in that session:

- **Structure:** a shared Oxide kit in `src/oxide/` (typed components with
  JSDoc, fixtures, a provider), an "Oxide sample" prototype built only from the
  kit, and docs and agent guidance. Compass stays untouched.
- **Platforms:** Android and iOS. Every kit component reads the platform from
  one provider, and a top-nav switcher flips any Oxide prototype.

## What that means for this prototype

- Recreate the Oxide mobile client (Android Compose shell and iOS SwiftUI shell)
  as a clickable React prototype in the playground, so designers can work on
  Oxide flows without a device build.
- Cover the shipped surface: onboarding, the Home channel list and its tabs,
  channel and thread, sheets and the servers drawer, and the DDIL network
  states that set Oxide apart from mobile v2.
- Oxide-only chrome lives in the shared kit, `src/oxide/`, so other Oxide
  prototypes reuse it. It is not added to `@mattermost/compass-proto` or
  `@mattermost/compass-ui`. Compass supplies
  theme and colour tokens, Compass icons, and existing primitives where they
  fit.

## Follow-up feedback (29 Dec 2026)

- The phone was too big for the page. It should be smaller, or zoom to fit the
  available screen.
- The Android tab bar looked odd (grey bar, hairline, pill), and it was unclear
  whether the real app draws it that way.
- The calls experience was missing.

What changed: `OxidePrototype` fits the phone to the page, with a Fit / 100%
control. The tab bar was checked against `OxideHomeScaffold.kt`: the grey fill
(page colour darkened 14%) and the hairline are how the current Android shell
draws it. Calls were added from `ui/calls/` (spec §12): the header call
button, the Join banner, the current call bar and the call screen.
