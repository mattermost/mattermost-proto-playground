import type { FlipBox } from './components/VideoStage/flip';

/**
 * Hand-off of the self preview between the pre-join / calling scene and the
 * live call. Those are two separate scenes that crossfade, so the video tile
 * cannot be one element. Instead the outgoing scene registers its preview box
 * while it is on screen, and the incoming stage reads it once on mount and
 * FLIPs its own self tile from there to its resting place.
 *
 * The outgoing scene stays mounted for the crossfade, so its element is still
 * in the DOM (and measurable) when the stage mounts; after that it is gone and
 * the box is no longer offered.
 */
let source: HTMLElement | null = null;

/** Ref callback for the pre-join preview box (null on unmount). */
export function registerSelfPreview(el: HTMLElement | null) {
  source = el;
}

/** The preview's on-screen box, once; null when there is none to animate from. */
export function takeSelfPreviewBox(): FlipBox | null {
  const el = source;
  source = null;
  if (!el?.isConnected) return null;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  return {
    cx: r.left + r.width / 2,
    cy: r.top + r.height / 2,
    w: r.width,
    h: r.height,
  };
}
