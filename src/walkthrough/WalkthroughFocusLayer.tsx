import { useEffect, useMemo, useRef, useState } from 'react';
import {
  TourPoint,
  type TourPointPointerPosition,
} from '@mattermost/compass-ui/components/tour-point';
import { useExitAnimation } from '@/hooks/useExitAnimation';
import type {
  WalkthroughFocus,
  WalkthroughFocusNote,
  WalkthroughNotePlacement,
} from '@/walkthrough/types';
import styles from './WalkthroughFocusLayer.module.scss';

type StageRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

type RingRect = StageRect & {
  /** CSS border-radius matched to the target, outset by the ring pad. */
  borderRadius: string;
};

/** Panel box in stage-local coordinates (not the TourPoint host anchor). */
type NotePos = {
  top: number;
  left: number;
  width: number;
  height: number;
  /** Stage-fit cap applied to the panel (TourPoint is `width: max-content`). */
  maxWidth: number;
  pointer: TourPointPointerPosition | 'none';
};

type WalkthroughFocusLayerProps = {
  focus: WalkthroughFocus | null;
  /** Scope queries and overlays to the prototype stage root. */
  stageRef: React.RefObject<HTMLElement | null>;
};

const TOUR_POINT_WIDTH = 320;
const TOUR_POINT_FALLBACK_HEIGHT = 180;
/** TourPoint panel's own `max-width`; the stage cap never exceeds it. */
const TOUR_POINT_MAX_WIDTH = 352;
const DOCK_MARGIN = 16;

/** Panel width cap: TourPoint's max, narrowed to fit the stage. */
function noteMaxWidth(stageW: number, margin: number): number {
  return Math.max(0, Math.min(TOUR_POINT_MAX_WIDTH, stageW - margin * 2));
}
/** Match TourPoint pointer height: tip sits this far off the panel edge. */
const POINTER_TIP_GAP = 8;
/** Match TourPoint `--spacing-xl` tip inset for left/right pointer variants. */
const POINTER_EDGE_INSET = 24;
/** Match TourPoint panel-in / `--duration-quick`. */
const NOTE_EXIT_MS = 150;
const GAP = 16;
const MARGIN = 12;
/** Match former outline-offset so the overlay ring sits just outside the target. */
const RING_PAD = 3;
const DEFAULT_RING_RADIUS = 'var(--radius-s)';

/** Grow each px corner radius by `pad` so an outset ring stays concentric. */
function outsetBorderRadius(radius: string, pad: number): string {
  if (!radius || radius === '0px') {
    return pad > 0 ? `${pad}px` : '0';
  }
  return radius
    .split('/')
    .map((axis) =>
      axis
        .trim()
        .split(/\s+/)
        .map((token) => {
          const match = /^(-?[\d.]+)(px|rem|em|%)$/.exec(token);
          if (!match) return token;
          const value = parseFloat(match[1]);
          const unit = match[2];
          // Percent radii (e.g. pills) stay as-is — they already follow the box.
          if (unit === '%') return token;
          return `${Math.max(0, value + pad)}${unit}`;
        })
        .join(' '),
    )
    .join(' / ');
}

function readBorderRadius(el: HTMLElement): string {
  const radius = getComputedStyle(el).borderRadius;
  if (!radius || radius === '0px') return DEFAULT_RING_RADIUS;
  return radius;
}

type EmphasisFlags = { ring: boolean; lightbox: boolean };

/** Lightbox can combine with ring; omit → ring only. */
function resolveEmphasis(focus: WalkthroughFocus): EmphasisFlags {
  const raw = focus.emphasis;
  if (raw == null) return { ring: true, lightbox: false };
  const list = Array.isArray(raw) ? raw : [raw];
  const lightbox = list.includes('lightbox');
  const ring = list.includes('ring') || lightbox;
  return { ring, lightbox };
}

/**
 * TourPoint's root is 0×0 and its panel is absolutely positioned off the root
 * origin (the pointer tip), so measure the panel itself, not the wrapper.
 */
function measureNote(
  host: HTMLElement | null,
  stageW: number,
  margin: number,
): {
  width: number;
  height: number;
} {
  const panel = host?.querySelector<HTMLElement>(
    '[class*="tour-point__panel"]',
  );
  // Apply the cap for the current stage width before reading, so a resized
  // stage never measures the panel under a stale cap (or stale wrap height).
  host?.style.setProperty(
    '--wt-note-max-width',
    `${noteMaxWidth(stageW, margin)}px`,
  );
  return {
    width: panel?.offsetWidth || TOUR_POINT_WIDTH,
    height: panel?.offsetHeight || TOUR_POINT_FALLBACK_HEIGHT,
  };
}

/**
 * Host coordinates for TourPoint: the pointer tip for anchored notes (mirrors
 * the per-position panel offsets in TourPoint CSS), or the panel's top-left
 * when there is no pointer.
 */
function hostPoint(pos: NotePos): { top: number; left: number } {
  const { top, left, width, height, pointer } = pos;
  switch (pointer) {
    case 'top-center':
      return { top: top - POINTER_TIP_GAP, left: left + width / 2 };
    case 'top-left':
      return { top: top - POINTER_TIP_GAP, left: left + POINTER_EDGE_INSET };
    case 'top-right':
      return {
        top: top - POINTER_TIP_GAP,
        left: left + width - POINTER_EDGE_INSET,
      };
    case 'bottom-center':
      return { top: top + height + POINTER_TIP_GAP, left: left + width / 2 };
    case 'bottom-left':
      return {
        top: top + height + POINTER_TIP_GAP,
        left: left + POINTER_EDGE_INSET,
      };
    case 'bottom-right':
      return {
        top: top + height + POINTER_TIP_GAP,
        left: left + width - POINTER_EDGE_INSET,
      };
    case 'left-center':
      return { top: top + height / 2, left: left - POINTER_TIP_GAP };
    case 'right-center':
      return { top: top + height / 2, left: left + width + POINTER_TIP_GAP };
    default:
      return { top, left };
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max);
}

function isVerticallyScrollable(el: HTMLElement): boolean {
  // Compass Scrollbar (SimpleBar) scrolls on this node, not overflow CSS alone.
  if (el.classList.contains('simplebar-content-wrapper')) {
    return el.scrollHeight > el.clientHeight + 1;
  }
  const oy = getComputedStyle(el).overflowY;
  return (
    (oy === 'auto' || oy === 'scroll' || oy === 'overlay') &&
    el.scrollHeight > el.clientHeight + 1
  );
}

/**
 * Scroll nested overflow/SimpleBar ancestors so `el` is visible, then the
 * nearest window scroll. Returns true if any scroll position changed.
 * Tall targets align to the top of the scrollport so clipped tails come into view.
 */
function scrollFocusTargetIntoView(el: HTMLElement): boolean {
  let moved = false;
  let node: HTMLElement | null = el.parentElement;
  while (node && node !== document.documentElement) {
    if (isVerticallyScrollable(node)) {
      const port = node.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      const pad = 12;
      const clipped =
        box.top < port.top + pad || box.bottom > port.bottom - pad;
      if (clipped) {
        const next = node.scrollTop + (box.top - port.top) - pad;
        if (Math.abs(next - node.scrollTop) > 1) {
          node.scrollTop = next;
          moved = true;
        }
      }
    }
    node = node.parentElement;
  }
  el.scrollIntoView({
    block: 'nearest',
    inline: 'nearest',
    behavior: 'instant',
  });
  return moved;
}

/**
 * Pick top/bottom-* pointer and card left so the tip aims at `targetCx`.
 * Prefers center, then left/right edge variants when the card is clamped.
 */
function alignHorizontal(
  targetCx: number,
  noteW: number,
  stageW: number,
  edge: 'top' | 'bottom',
): { left: number; pointer: TourPointPointerPosition } {
  const minLeft = MARGIN;
  const maxLeft = Math.max(minLeft, stageW - noteW - MARGIN);

  const options: {
    left: number;
    pointer: TourPointPointerPosition;
    tip: number;
  }[] = [
    {
      left: clamp(targetCx - noteW / 2, minLeft, maxLeft),
      pointer: `${edge}-center`,
      tip: 0,
    },
    {
      left: clamp(targetCx - POINTER_EDGE_INSET, minLeft, maxLeft),
      pointer: `${edge}-left`,
      tip: 0,
    },
    {
      left: clamp(targetCx - (noteW - POINTER_EDGE_INSET), minLeft, maxLeft),
      pointer: `${edge}-right`,
      tip: 0,
    },
  ];

  for (const opt of options) {
    const tipOffset = opt.pointer.endsWith('-center')
      ? noteW / 2
      : opt.pointer.endsWith('-left')
        ? POINTER_EDGE_INSET
        : noteW - POINTER_EDGE_INSET;
    opt.tip = opt.left + tipOffset;
  }

  options.sort(
    (a, b) => Math.abs(a.tip - targetCx) - Math.abs(b.tip - targetCx),
  );
  return { left: options[0].left, pointer: options[0].pointer };
}

type Candidate = NotePos & { score: number; side: WalkthroughNotePlacement };

/** Place TourPoint in stage-local coordinates, aiming the pointer at the target. */
function placeNote(
  target: StageRect,
  noteHeight: number,
  noteWidth: number,
  stageW: number,
  stageH: number,
  preferred?: WalkthroughNotePlacement,
): NotePos | 'dock' {
  const maxWidth = noteMaxWidth(stageW, MARGIN);
  const width = Math.min(noteWidth, maxWidth);
  const height = noteHeight;
  const targetCx = target.left + target.width / 2;
  const targetCy = target.top + target.height / 2;
  const candidates: Candidate[] = [];

  const spaceBelow = stageH - (target.top + target.height) - MARGIN;
  if (spaceBelow >= height + GAP) {
    const { left, pointer } = alignHorizontal(targetCx, width, stageW, 'top');
    candidates.push({
      top: target.top + target.height + GAP,
      left,
      pointer,
      width,
      height,
      maxWidth,
      score: spaceBelow,
      side: 'below',
    });
  }

  const spaceAbove = target.top - MARGIN;
  if (spaceAbove >= height + GAP) {
    const { left, pointer } = alignHorizontal(
      targetCx,
      width,
      stageW,
      'bottom',
    );
    candidates.push({
      top: target.top - GAP - height,
      left,
      pointer,
      width,
      height,
      maxWidth,
      score: spaceAbove,
      side: 'above',
    });
  }

  const spaceRight = stageW - (target.left + target.width) - MARGIN;
  if (spaceRight >= width + GAP) {
    candidates.push({
      top: clamp(
        targetCy - height / 2,
        MARGIN,
        Math.max(MARGIN, stageH - height - MARGIN),
      ),
      left: target.left + target.width + GAP,
      pointer: 'left-center',
      width,
      height,
      maxWidth,
      score: spaceRight,
      side: 'right',
    });
  }

  const spaceLeft = target.left - MARGIN;
  if (spaceLeft >= width + GAP) {
    candidates.push({
      top: clamp(
        targetCy - height / 2,
        MARGIN,
        Math.max(MARGIN, stageH - height - MARGIN),
      ),
      left: target.left - GAP - width,
      pointer: 'right-center',
      width,
      height,
      maxWidth,
      score: spaceLeft,
      side: 'left',
    });
  }

  if (!candidates.length) return 'dock';

  if (preferred) {
    const preferredHit = candidates.find((c) => c.side === preferred);
    if (preferredHit) {
      return {
        top: preferredHit.top,
        left: preferredHit.left,
        pointer: preferredHit.pointer,
        width,
        height,
        maxWidth,
      };
    }
  }

  // Prefer the roomiest side; below wins ties so the first look reads naturally.
  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const rank = (p: TourPointPointerPosition | 'none') =>
      p.startsWith('top')
        ? 0
        : p.startsWith('bottom')
          ? 1
          : p.startsWith('left')
            ? 2
            : 3;
    return rank(a.pointer) - rank(b.pointer);
  });

  const best = candidates[0];
  return {
    top: best.top,
    left: best.left,
    width,
    height,
    maxWidth,
    pointer: best.pointer,
  };
}

function dockedPos(
  noteWidth: number,
  noteHeight: number,
  stageW: number,
  stageH: number,
): NotePos {
  const margin = DOCK_MARGIN;
  const width = Math.min(noteWidth, noteMaxWidth(stageW, margin));
  return {
    top: Math.max(margin, stageH - noteHeight - margin),
    left: Math.max(margin, stageW - width - margin),
    width,
    height: noteHeight,
    maxWidth: noteMaxWidth(stageW, margin),
    pointer: 'none',
  };
}

function toStageLocal(target: DOMRect, stage: DOMRect): StageRect {
  return {
    top: target.top - stage.top,
    left: target.left - stage.left,
    width: target.width,
    height: target.height,
  };
}

function unionClientRects(rects: DOMRectReadOnly[]): DOMRect {
  let top = Infinity;
  let left = Infinity;
  let bottom = -Infinity;
  let right = -Infinity;
  for (const r of rects) {
    top = Math.min(top, r.top);
    left = Math.min(left, r.left);
    bottom = Math.max(bottom, r.bottom);
    right = Math.max(right, r.right);
  }
  return new DOMRect(left, top, right - left, bottom - top);
}

type NoteSnapshot = {
  id: string;
  note: WalkthroughFocusNote;
  pos: NotePos;
  mode: 'anchored' | 'docked';
};

export default function WalkthroughFocusLayer({
  focus,
  stageRef,
}: WalkthroughFocusLayerProps) {
  const [targetLocal, setTargetLocal] = useState<StageRect | null>(null);
  /** Per-target rings drawn in this layer (avoids overflow clipping on the element). */
  const [ringLocals, setRingLocals] = useState<RingRect[]>([]);
  /** Stage-local bounds of `[data-wt-shell]`, or full stage when absent. */
  const [shellLocal, setShellLocal] = useState<StageRect | null>(null);
  const [notePos, setNotePos] = useState<NotePos | null>(null);
  const [noteMode, setNoteMode] = useState<'anchored' | 'docked' | 'dismissed'>(
    'anchored',
  );
  /** Ring/lightbox stay until the user interacts with a focus target. */
  const [calloutActive, setCalloutActive] = useState(true);
  const [entered, setEntered] = useState(false);
  const noteRef = useRef<HTMLDivElement>(null);
  const snapshotRef = useRef<NoteSnapshot | null>(null);
  const placedForFocusRef = useRef<string | null>(null);
  /** Scroll-into-view once per focus id (noteMode reruns must not re-scroll). */
  const scrolledForFocusRef = useRef<string | null>(null);

  const emphasis = useMemo(
    () => (focus ? resolveEmphasis(focus) : null),
    [focus],
  );

  useEffect(() => {
    setNoteMode('anchored');
    setNotePos(null);
    setTargetLocal(null);
    setRingLocals([]);
    setShellLocal(null);
    setCalloutActive(true);
    setEntered(false);
    placedForFocusRef.current = null;
    scrolledForFocusRef.current = null;
  }, [focus?.id]);

  useEffect(() => {
    if (!focus) return;

    let frame = 0;
    const findAll = () =>
      Array.from(
        (stageRef.current ?? document).querySelectorAll(
          `[data-wt-focus="${CSS.escape(focus.id)}"]`,
        ),
      ) as HTMLElement[];

    const measure = (opts?: {
      forcePlace?: boolean;
      bringIntoView?: boolean;
      /** Mark this focus id as scrolled (use on the last staggered pass). */
      commitScroll?: boolean;
    }) => {
      const stage = stageRef.current;
      if (!stage) {
        setTargetLocal(null);
        setRingLocals([]);
        setShellLocal(null);
        return;
      }
      const stageRect = stage.getBoundingClientRect();
      const shellEl = stage.querySelector(
        '[data-wt-shell]',
      ) as HTMLElement | null;
      setShellLocal(
        shellEl
          ? toStageLocal(shellEl.getBoundingClientRect(), stageRect)
          : {
              top: 0,
              left: 0,
              width: stageRect.width,
              height: stageRect.height,
            },
      );

      const els = findAll();
      if (!els.length) {
        setTargetLocal(null);
        setRingLocals([]);
        // Menu/overlay focus targets often unmount on click — still dock the note.
        if (focus.note && noteMode === 'docked') {
          const { width: noteW, height: noteH } = measureNote(
            noteRef.current,
            stageRect.width,
            DOCK_MARGIN,
          );
          setNotePos(
            dockedPos(noteW, noteH, stageRect.width, stageRect.height),
          );
        }
        return;
      }

      // Nested Scrollbar/SimpleBar: scroll once per focus id before measuring.
      // Staggered timers may call this again; remounts need early passes, but
      // noteMode-driven effect reruns must not yank the scrollport.
      if (
        opts?.bringIntoView &&
        noteMode === 'anchored' &&
        scrolledForFocusRef.current !== focus.id
      ) {
        scrollFocusTargetIntoView(els[0]);
        if (opts.commitScroll) scrolledForFocusRef.current = focus.id;
      }

      const clientRects = els.map((el) => el.getBoundingClientRect());
      const local = toStageLocal(unionClientRects(clientRects), stageRect);
      setTargetLocal(local);
      setRingLocals(
        emphasis?.ring
          ? els.map((el, i) => ({
              ...toStageLocal(clientRects[i], stageRect),
              borderRadius: readBorderRadius(el),
            }))
          : [],
      );

      if (!focus.note || noteMode === 'dismissed') return;

      const { width: noteW, height: noteH } = measureNote(
        noteRef.current,
        stageRect.width,
        noteMode === 'docked' ? DOCK_MARGIN : MARGIN,
      );
      const alreadyPlaced = placedForFocusRef.current === focus.id;

      if (noteMode === 'docked') {
        setNotePos(dockedPos(noteW, noteH, stageRect.width, stageRect.height));
        return;
      }

      // Avoid mid-entrance jumps from the second measure pass.
      if (alreadyPlaced && !opts?.forcePlace) return;

      const placed = placeNote(
        local,
        noteH,
        noteW,
        stageRect.width,
        stageRect.height,
        focus.notePlacement,
      );
      if (placed === 'dock') {
        setNoteMode('docked');
        setNotePos(dockedPos(noteW, noteH, stageRect.width, stageRect.height));
      } else {
        setNotePos(placed);
      }
      placedForFocusRef.current = focus.id;
    };

    // Staggered place: overlays/stamps often remount after ~150–180ms (resets scroll).
    // Scroll on each pass until commitScroll on the last one locks this focus id.
    const t1 = window.setTimeout(
      () => measure({ forcePlace: true, bringIntoView: true }),
      80,
    );
    const t2 = window.setTimeout(
      () => measure({ forcePlace: true, bringIntoView: true }),
      220,
    );
    const t3 = window.setTimeout(
      () =>
        measure({ forcePlace: true, bringIntoView: true, commitScroll: true }),
      400,
    );

    // Late passes: menus and popovers can still be animating in after the staggered
    // passes above, so settle the ring and note on their final box.
    const t4 = window.setTimeout(() => measure({ forcePlace: true }), 700);
    const t5 = window.setTimeout(() => measure({ forcePlace: true }), 1100);

    const onScroll = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => measure({ forcePlace: true }));
    };

    // ResizeObserver catches stage resize from Jump-panel expand/collapse (not a
    // window resize — the narrative slot CSS-transitions and the stage flexes).
    const ro = new ResizeObserver(onScroll);
    if (stageRef.current) ro.observe(stageRef.current);

    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
      window.cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [focus, emphasis, noteMode, stageRef]);

  useEffect(() => {
    if (!focus) return;

    const focusTargets = () =>
      Array.from(
        (stageRef.current ?? window.document).querySelectorAll(
          `[data-wt-focus="${CSS.escape(focus.id)}"]`,
        ),
      ) as HTMLElement[];

    const onInteract = (event: Event) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (noteRef.current?.contains(target)) return;

      const dockNote = () => {
        if (!focus.note || noteMode !== 'anchored') return;
        setNoteMode('docked');
        const stage = stageRef.current;
        if (!stage) return;
        const stageRect = stage.getBoundingClientRect();
        const { width: noteW, height: noteH } = measureNote(
          noteRef.current,
          stageRect.width,
          DOCK_MARGIN,
        );
        setNotePos(dockedPos(noteW, noteH, stageRect.width, stageRect.height));
      };

      const hitFocusTarget = focusTargets().some((el) => el.contains(target));
      if (hitFocusTarget) {
        setCalloutActive(false);
        dockNote();
        return;
      }

      // Other stage interaction: dock the TourPoint, keep ring/lightbox
      // (lightbox dim dismiss is handled on the overlay itself).
      const stage = stageRef.current;
      if (stage && !stage.contains(target)) return;
      dockNote();
    };

    window.document.addEventListener('mousedown', onInteract, true);
    window.document.addEventListener('focusin', onInteract, true);
    return () => {
      window.document.removeEventListener('mousedown', onInteract, true);
      window.document.removeEventListener('focusin', onInteract, true);
    };
  }, [focus, noteMode, stageRef]);

  const noteOpen = Boolean(
    focus?.note &&
    noteMode !== 'dismissed' &&
    notePos != null &&
    (noteMode === 'docked' || noteMode === 'anchored'),
  );

  if (noteOpen && focus?.note && notePos) {
    snapshotRef.current = {
      id: focus.id,
      note: focus.note,
      pos: notePos,
      mode: noteMode === 'docked' ? 'docked' : 'anchored',
    };
  }

  const { rendered: noteRendered, exiting: noteExiting } = useExitAnimation(
    noteOpen,
    NOTE_EXIT_MS,
  );
  const snapshot = snapshotRef.current;

  useEffect(() => {
    if (!noteRendered || noteExiting) {
      setEntered(false);
      return;
    }
    const id = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setEntered(true));
    });
    return () => window.cancelAnimationFrame(id);
  }, [noteRendered, noteExiting, snapshot?.id]);

  if (!focus && !noteRendered) return null;

  const showLightbox = Boolean(
    focus && calloutActive && emphasis?.lightbox && targetLocal && shellLocal,
  );
  const showRings = Boolean(
    focus && calloutActive && emphasis?.ring && ringLocals.length,
  );

  const pad = 4;
  // Cutout is positioned inside the shell-scoped lightbox.
  const cutout =
    targetLocal && shellLocal
      ? {
          top: targetLocal.top - shellLocal.top - pad,
          left: targetLocal.left - shellLocal.left - pad,
          width: targetLocal.width + pad * 2,
          height: targetLocal.height + pad * 2,
          borderRadius: outsetBorderRadius(
            ringLocals[0]?.borderRadius ?? DEFAULT_RING_RADIUS,
            pad,
          ),
        }
      : null;

  const display = snapshot;
  const pointerPosition = display?.pos.pointer ?? 'none';
  const host = display ? hostPoint(display.pos) : null;

  return (
    <div
      className={styles['wt-focus']}
      aria-hidden={!noteRendered || noteExiting}
    >
      {showLightbox && cutout && shellLocal && (
        <div
          className={styles['wt-focus__lightbox']}
          role="presentation"
          aria-hidden
          onMouseDown={(e) => {
            // Dim only — cutout has pointer-events: none so target stays clickable.
            e.preventDefault();
            e.stopPropagation();
            setCalloutActive(false);
            if (focus?.note && noteMode === 'anchored') {
              setNoteMode('docked');
              const stage = stageRef.current;
              if (stage) {
                const stageRect = stage.getBoundingClientRect();
                const { width: noteW, height: noteH } = measureNote(
                  noteRef.current,
                  stageRect.width,
                  DOCK_MARGIN,
                );
                setNotePos(
                  dockedPos(noteW, noteH, stageRect.width, stageRect.height),
                );
              }
            }
          }}
          style={{
            top: shellLocal.top,
            left: shellLocal.left,
            width: shellLocal.width,
            height: shellLocal.height,
          }}
        >
          <div
            className={styles['wt-focus__cutout']}
            style={{
              top: cutout.top,
              left: cutout.left,
              width: cutout.width,
              height: cutout.height,
              borderRadius: cutout.borderRadius,
            }}
          />
        </div>
      )}

      {showRings &&
        ringLocals.map((rect, i) => (
          <div
            key={`${rect.top}-${rect.left}-${i}`}
            className={styles['wt-focus__ring']}
            style={{
              top: rect.top - RING_PAD,
              left: rect.left - RING_PAD,
              width: rect.width + RING_PAD * 2,
              height: rect.height + RING_PAD * 2,
              borderRadius: outsetBorderRadius(rect.borderRadius, RING_PAD),
            }}
          />
        ))}

      {noteRendered && display && host && (
        <div
          ref={noteRef}
          className={[
            styles['wt-focus__note'],
            entered && !noteExiting ? styles['wt-focus__note--entered'] : '',
            noteExiting ? styles['wt-focus__note--exiting'] : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{
            top: host.top,
            left: host.left,
            ['--wt-note-max-width' as string]: `${Math.max(0, display.pos.maxWidth)}px`,
          }}
        >
          <TourPoint
            title={display.note.title}
            pointerPosition={pointerPosition}
            showPulsingDot={false}
            onClose={() => setNoteMode('dismissed')}
          >
            <ul className={styles['wt-focus__note-list']}>
              {display.note.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </TourPoint>
        </div>
      )}
    </div>
  );
}
