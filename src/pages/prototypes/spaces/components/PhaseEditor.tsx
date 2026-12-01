import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { Radio } from '@mattermost/compass-ui/components/radio';
import { TextInput } from '@mattermost/compass-ui/components/text-input';
import DragVerticalIcon from '@mattermost/compass-icons/components/drag-vertical';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import TrashCanOutlineIcon from '@mattermost/compass-icons/components/trash-can-outline';
import styles from './PhaseEditor.module.scss';

export interface PhaseEditorProps {
  phases: readonly string[];
  onChange: (phases: string[]) => void;
  /** Index of the current phase. Omit to hide the current-phase picker. */
  current?: number;
  onCurrentChange?: (index: number) => void;
}

interface DragState {
  id: string;
  /** Pointer distance from the row's top edge when the drag began. */
  grab: number;
  /** Latest pointer position, relative to the list. */
  y: number;
}

let nextId = 0;
const makeId = () => `phase-${++nextId}`;

/**
 * Edit a Space's phases: rename, reorder (drag the handle, or use the arrow
 * keys on it), add or remove them, and pick which one the Space is in.
 * Phases are optional and separate from status.
 */
export function PhaseEditor({
  phases,
  onChange,
  current,
  onCurrentChange,
}: PhaseEditorProps) {
  // Stable row ids so a row keeps its input and focus while it moves.
  const [ids, setIds] = useState<string[]>(() => phases.map(makeId));
  const rowIds =
    ids.length === phases.length
      ? ids
      : phases.map((_, i) => ids[i] ?? `pending-${i}`);
  useEffect(() => {
    if (ids.length !== phases.length) {
      setIds((prev) => phases.map((_, i) => prev[i] ?? makeId()));
    }
  }, [ids.length, phases]);

  const listRef = useRef<HTMLOListElement>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const before = useRef<Map<string, number> | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = drag;

  const tops = () => {
    const map = new Map<string, number>();
    rows.current.forEach((el, id) => map.set(id, el.offsetTop));
    return map;
  };

  /** Keep the dragged row under the pointer, whatever slot it sits in. */
  const follow = () => {
    const state = dragRef.current;
    const el = state ? rows.current.get(state.id) : undefined;
    if (!state || !el) return;
    el.style.transform = `translateY(${state.y - state.grab - el.offsetTop}px)`;
  };

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= phases.length) return;
    before.current = tops();
    const reorder = <T,>(list: readonly T[]) => {
      const next = [...list];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved!);
      return next;
    };
    setIds(reorder(rowIds));
    onChange(reorder(phases));
    if (current === undefined || !onCurrentChange) return;
    if (current === from) onCurrentChange(to);
    else if (from < current && current <= to) onCurrentChange(current - 1);
    else if (to <= current && current < from) onCurrentChange(current + 1);
  };

  // Slide the other rows from their old slots into their new ones.
  useLayoutEffect(() => {
    const old = before.current;
    before.current = null;
    if (!old) return;
    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    rows.current.forEach((el, id) => {
      if (id === dragRef.current?.id) return;
      const delta = (old.get(id) ?? el.offsetTop) - el.offsetTop;
      if (!delta || reduce) return;
      el.style.transition = 'none';
      el.style.transform = `translateY(${delta}px)`;
      void el.offsetHeight;
      el.style.transition = '';
      el.style.transform = '';
    });
    follow();
  }, [phases]);

  // Pointer drag: the row follows the pointer and the order updates live.
  useEffect(() => {
    if (!drag) return;
    const id = drag.id;
    const onMove = (event: PointerEvent) => {
      const list = listRef.current;
      const state = dragRef.current;
      if (!list || !state) return;
      const y = event.clientY - list.getBoundingClientRect().top;
      dragRef.current = { ...state, y };
      setDrag(dragRef.current);
      follow();
      const order = rowIds;
      const from = order.indexOf(id);
      // The slot whose midpoint the dragged row's centre has passed.
      const el = rows.current.get(id);
      const centre = y - state.grab + (el?.offsetHeight ?? 0) / 2;
      let to = 0;
      order.forEach((other, i) => {
        const row = rows.current.get(other);
        if (!row || other === id) return;
        if (centre > row.offsetTop + row.offsetHeight / 2) {
          to = i < from ? i + 1 : i;
        }
      });
      if (to !== from) move(from, to);
    };
    const end = () => {
      const el = rows.current.get(id);
      if (el) el.style.transform = '';
      setDrag(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
    // Listeners re-bind when the order changes so `move` sees fresh indexes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag?.id, phases]);

  const startDrag = (id: string, event: ReactPointerEvent<HTMLElement>) => {
    const list = listRef.current;
    const el = rows.current.get(id);
    if (!list || !el || event.button !== 0) return;
    event.preventDefault();
    const y = event.clientY - list.getBoundingClientRect().top;
    setDrag({ id, grab: y - el.offsetTop, y });
  };

  const onHandleKey = (index: number, event: ReactKeyboardEvent) => {
    const by = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    move(index, index + by);
  };

  const remove = (index: number) => {
    setIds(rowIds.filter((_, i) => i !== index));
    onChange(phases.filter((_, i) => i !== index));
    if (current !== undefined && current >= index && current > 0) {
      onCurrentChange?.(current - 1);
    }
  };

  const add = () => {
    setIds([...rowIds, makeId()]);
    onChange([...phases, `Phase ${phases.length + 1}`]);
  };

  return (
    <div
      className={`${styles['phase-editor']} ${drag ? styles['phase-editor--dragging'] : ''}`}
    >
      <ol ref={listRef} className={styles['phase-editor__list']}>
        {phases.map((phase, i) => {
          const id = rowIds[i]!;
          const name = phase || `phase ${i + 1}`;
          return (
            <li
              key={id}
              ref={(el) => {
                if (el) rows.current.set(id, el);
                else rows.current.delete(id);
              }}
              className={`${styles['phase-editor__row']} ${drag?.id === id ? styles['phase-editor__row--lifted'] : ''}`}
            >
              <button
                type="button"
                className={styles['phase-editor__handle']}
                aria-label={`Reorder ${name}. Drag, or use the up and down arrow keys.`}
                disabled={phases.length === 1}
                onPointerDown={(event) => startDrag(id, event)}
                onKeyDown={(event) => onHandleKey(i, event)}
              >
                <Icon glyph={<DragVerticalIcon />} size="16" />
              </button>
              <span className={styles['phase-editor__number']} aria-hidden>
                {i + 1}
              </span>
              <TextInput
                className={styles['phase-editor__field']}
                aria-label={`Phase ${i + 1} name`}
                value={phase}
                onChange={(event) =>
                  onChange(
                    phases.map((p, j) => (j === i ? event.target.value : p)),
                  )
                }
              />
              {onCurrentChange ? (
                <Radio
                  className={styles['phase-editor__current']}
                  name="current-phase"
                  checked={current === i}
                  onChange={() => onCurrentChange(i)}
                >
                  Current
                </Radio>
              ) : null}
              <IconButton
                size="x-small"
                icon={<TrashCanOutlineIcon />}
                aria-label={`Remove ${name}`}
                disabled={phases.length === 1}
                onClick={() => remove(i)}
              />
            </li>
          );
        })}
      </ol>
      <Button
        emphasis="tertiary"
        size="small"
        className={styles['phase-editor__add']}
        leadingIcon={<Icon glyph={<PlusIcon />} />}
        onClick={add}
      >
        Add phase
      </Button>
    </div>
  );
}
