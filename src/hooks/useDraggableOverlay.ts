import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';

export interface OverlayPoint {
  x: number;
  y: number;
}

export interface OverlaySize {
  width: number;
  height: number;
}

export interface OverlayInsets {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export type StashedEdge = 'left' | 'right' | null;

export interface UseDraggableOverlayOptions {
  /** Initial position inside the bounds coordinate space. */
  initialPosition: OverlayPoint;
  /** Enclosing container dimensions (e.g. from `useDeviceFrame()`). */
  bounds: OverlaySize;
  /** Draggable widget dimensions. */
  itemSize: OverlaySize;
  /** Safe-area + gutter insets inside `bounds`. */
  insets?: OverlayInsets;
  /** Pointer travel in px before a press becomes a drag. Default: `6`. */
  dragThreshold?: number;
  /** Snap horizontally to the nearest safe edge on release. Default: `true`. */
  snapToEdge?: boolean;
  /**
   * Allow dragging past the left or right edge to collapse into an off-screen
   * edge-stash tab. Default: `false`.
   */
  allowEdgeStash?: boolean;
  /**
   * Fraction of `itemSize.width` dragged past the horizontal edge to trigger
   * stashing when `allowEdgeStash` is true. Default: `0.35`.
   */
  stashThreshold?: number;
  /** Disable dragging (e.g. while stashed or locked). Default: `false`. */
  disabled?: boolean;
}

export interface DraggableOverlayHandlers {
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void;
  onClickCapture: (event: ReactMouseEvent<HTMLElement>) => void;
}

export interface UseDraggableOverlayResult {
  position: OverlayPoint;
  isDragging: boolean;
  stashedEdge: StashedEdge;
  setPosition: (next: OverlayPoint) => void;
  stash: (edge: 'left' | 'right') => void;
  unstash: () => void;
  dragHandlers: DraggableOverlayHandlers;
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

/**
 * Pointer-based dragging for floating mobile/tablet overlays (PiP tiles,
 * floating call widgets) with clean drag-vs-tap separation, safe-area bounds
 * clamping, edge snapping, and optional off-screen edge-stash tabs.
 *
 * Spread `dragHandlers` onto the draggable element and disable CSS transform
 * transitions while `isDragging` is true.
 */
export function useDraggableOverlay({
  initialPosition,
  bounds,
  itemSize,
  insets,
  dragThreshold = 6,
  snapToEdge = true,
  allowEdgeStash = false,
  stashThreshold = 0.35,
  disabled = false,
}: UseDraggableOverlayOptions): UseDraggableOverlayResult {
  const insetTop = insets?.top ?? 0;
  const insetRight = insets?.right ?? 0;
  const insetBottom = insets?.bottom ?? 0;
  const insetLeft = insets?.left ?? 0;

  const minX = insetLeft;
  const maxX = Math.max(minX, bounds.width - insetRight - itemSize.width);
  const minY = insetTop;
  const maxY = Math.max(minY, bounds.height - insetBottom - itemSize.height);

  const [position, setPositionState] = useState<OverlayPoint>(() => ({
    x: clamp(initialPosition.x, minX, maxX),
    y: clamp(initialPosition.y, minY, maxY),
  }));
  const [isDragging, setIsDragging] = useState(false);
  const [stashedEdge, setStashedEdge] = useState<StashedEdge>(null);

  const positionRef = useRef(position);
  positionRef.current = position;

  const pointerIdRef = useRef<number | null>(null);
  const startPointerRef = useRef<OverlayPoint>({ x: 0, y: 0 });
  const startOriginRef = useRef<OverlayPoint>({ x: 0, y: 0 });
  const didDragRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const suppressResetRafRef = useRef<number>(0);

  // Keep widget inside bounds when container size or safe-area insets change.
  useEffect(() => {
    setPositionState((prev) => {
      const nextX = clamp(prev.x, minX, maxX);
      const nextY = clamp(prev.y, minY, maxY);
      if (nextX === prev.x && nextY === prev.y) return prev;
      return { x: nextX, y: nextY };
    });
  }, [minX, maxX, minY, maxY]);

  useEffect(() => {
    return () => {
      if (suppressResetRafRef.current) {
        cancelAnimationFrame(suppressResetRafRef.current);
      }
    };
  }, []);

  const setPosition = useCallback(
    (next: OverlayPoint) => {
      setPositionState({
        x: clamp(next.x, minX, maxX),
        y: clamp(next.y, minY, maxY),
      });
    },
    [minX, maxX, minY, maxY],
  );

  const stash = useCallback((edge: 'left' | 'right') => {
    setStashedEdge(edge);
  }, []);

  const unstash = useCallback(() => {
    setStashedEdge((prev) => {
      if (prev === 'left') {
        setPositionState((pos) => ({
          x: minX,
          y: clamp(pos.y, minY, maxY),
        }));
      } else if (prev === 'right') {
        setPositionState((pos) => ({
          x: maxX,
          y: clamp(pos.y, minY, maxY),
        }));
      }
      return null;
    });
  }, [minX, maxX, minY, maxY]);

  const scheduleSuppressReset = useCallback(() => {
    if (suppressResetRafRef.current) {
      cancelAnimationFrame(suppressResetRafRef.current);
    }
    suppressResetRafRef.current = requestAnimationFrame(() => {
      suppressNextClickRef.current = false;
      suppressResetRafRef.current = 0;
    });
  }, []);

  const finishDrag = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (pointerIdRef.current !== event.pointerId) return;
      pointerIdRef.current = null;

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      if (!didDragRef.current) {
        setIsDragging(false);
        return;
      }

      event.stopPropagation();
      didDragRef.current = false;
      suppressNextClickRef.current = true;
      scheduleSuppressReset();
      setIsDragging(false);

      const { x, y } = positionRef.current;
      const clampedY = clamp(y, minY, maxY);

      if (allowEdgeStash) {
        const stashDistance = itemSize.width * stashThreshold;
        if (x < minX - stashDistance) {
          setStashedEdge('left');
          setPositionState({ x: minX, y: clampedY });
          return;
        }
        if (x > maxX + stashDistance) {
          setStashedEdge('right');
          setPositionState({ x: maxX, y: clampedY });
          return;
        }
      }

      const finalX = snapToEdge
        ? x - minX <= maxX - x
          ? minX
          : maxX
        : clamp(x, minX, maxX);

      setPositionState({ x: finalX, y: clampedY });
    },
    [
      allowEdgeStash,
      itemSize.width,
      maxX,
      maxY,
      minX,
      minY,
      scheduleSuppressReset,
      snapToEdge,
      stashThreshold,
    ],
  );

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (disabled) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      pointerIdRef.current = event.pointerId;
      startPointerRef.current = { x: event.clientX, y: event.clientY };
      startOriginRef.current = positionRef.current;
      didDragRef.current = false;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [disabled],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (pointerIdRef.current !== event.pointerId) return;

      const dx = event.clientX - startPointerRef.current.x;
      const dy = event.clientY - startPointerRef.current.y;

      if (!didDragRef.current) {
        if (Math.hypot(dx, dy) < dragThreshold) return;
        didDragRef.current = true;
        setIsDragging(true);
      }

      event.stopPropagation();

      const overscroll = allowEdgeStash ? itemSize.width * 0.65 : 0;
      const nextX = clamp(
        startOriginRef.current.x + dx,
        minX - overscroll,
        maxX + overscroll,
      );
      const nextY = clamp(startOriginRef.current.y + dy, minY, maxY);

      setPositionState({ x: nextX, y: nextY });
    },
    [allowEdgeStash, dragThreshold, itemSize.width, maxX, maxY, minX, minY],
  );

  const onClickCapture = useCallback((event: ReactMouseEvent<HTMLElement>) => {
    if (!suppressNextClickRef.current) return;
    suppressNextClickRef.current = false;
    if (suppressResetRafRef.current) {
      cancelAnimationFrame(suppressResetRafRef.current);
      suppressResetRafRef.current = 0;
    }
    event.preventDefault();
    event.stopPropagation();
  }, []);

  return {
    position,
    isDragging,
    stashedEdge,
    setPosition,
    stash,
    unstash,
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishDrag,
      onPointerCancel: finishDrag,
      onClickCapture,
    },
  };
}
