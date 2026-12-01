import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import {
  PopoverMenu,
  PopoverMenuDivider,
} from '@mattermost/compass-ui/components/popover-menu';
import { SegmentedControl } from '@mattermost/compass-ui/components/segmented-control';
import { TextInput } from '@mattermost/compass-ui/components/text-input';
import { TileButton } from '@mattermost/compass-ui/components/tile-button';
import ArrowDownIcon from '@mattermost/compass-icons/components/arrow-down';
import ArrowLeftIcon from '@mattermost/compass-icons/components/arrow-left';
import ArrowRightIcon from '@mattermost/compass-icons/components/arrow-right';
import ArrowUpIcon from '@mattermost/compass-icons/components/arrow-up';
import CloseIcon from '@mattermost/compass-icons/components/close';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import DragVerticalIcon from '@mattermost/compass-icons/components/drag-vertical';
import PencilOutlineIcon from '@mattermost/compass-icons/components/pencil-outline';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import TrashCanOutlineIcon from '@mattermost/compass-icons/components/trash-can-outline';
import { useOutsideClose } from '@/hooks/useOutsideClose';
import {
  COLUMN_LAYOUTS,
  type ColumnLayout,
  type DashboardSection,
  type SpaceComponent,
} from '../spaceTemplates';
import {
  locate,
  placeAt,
  type AddOption,
  type DashboardItem,
  type Spot,
} from './dashboardLayout';
import styles from '../Spaces.module.scss';
import dash from './Dashboard.module.scss';
import { RichTextEditor } from './RichTextEditor';

/** Two columns start even; one column folds everything into itself. */
function relayout(
  section: DashboardSection,
  layout: ColumnLayout,
): DashboardSection {
  const count = COLUMN_LAYOUTS[layout].columns;
  const columns = section.columns.slice(0, count).map((col) => [...col]);
  for (const extra of section.columns.slice(count)) {
    columns[count - 1] = [...columns[count - 1]!, ...extra];
  }
  while (columns.length < count) columns.push([]);
  return { ...section, layout, columns, split: section.split ?? 0.5 };
}

const SPLIT_MIN = 0.25;
const SPLIT_MAX = 0.75;
const clampSplit = (value: number) =>
  Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, value));

const LAYOUT_OPTIONS: { key: ColumnLayout; label: string }[] = [
  { key: '1', label: 'One column' },
  { key: '2', label: 'Two columns' },
];

/** Where each widget sits, relative to the dashboard, so scrolling doesn't count. */
function measure(root: HTMLElement | null, panels: Map<string, HTMLElement>) {
  const map = new Map<string, { x: number; y: number }>();
  const box = root?.getBoundingClientRect();
  if (!box) return map;
  panels.forEach((el, id) => {
    const rect = el.getBoundingClientRect();
    map.set(id, { x: rect.left - box.left, y: rect.top - box.top });
  });
  return map;
}

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface DragState {
  id: string;
  width: number;
  offsetX: number;
  offsetY: number;
  x: number;
  y: number;
  /** The layout before the drag, for Escape. */
  before: DashboardSection[];
}

interface MoveOption {
  label: string;
  key: 'up' | 'down' | 'left' | 'right';
  glyph: ReactNode;
  run: () => void;
}

export interface DashboardProps {
  items: Record<string, DashboardItem>;
  sections: DashboardSection[];
  onSectionsChange: (sections: DashboardSection[]) => void;
  /** Edit mode: section bars, column add buttons, dragging, resizing. */
  arranging: boolean;
  addOptions: AddOption[];
  /** Remove from the dashboard. The caller decides whether data goes too. */
  onRemove: (id: string) => void;
  /** Open the add tray in the first column on mount, for an empty Space. */
  startAdding?: boolean;
  /**
   * Outside edit mode: no widget cards or ⋯ menus. Lines separate the two
   * columns and the widgets stacked in a column instead. Edit mode keeps
   * the cards.
   */
  quiet?: boolean;
}

/**
 * A dashboard people arrange: sections of one or two columns, widgets in
 * any column and order. In edit mode, drag a widget by its handle and the
 * others slide out of the way; drag the bar between two columns to resize
 * them. The ⋯ menu moves widgets too, and works without a pointer.
 */
export function Dashboard({
  items,
  sections,
  onSectionsChange,
  arranging,
  addOptions,
  onRemove,
  startAdding = false,
  quiet = false,
}: DashboardProps) {
  const [adding, setAdding] = useState<Spot | null>(() =>
    startAdding && sections[0] ? { sectionId: sections[0].id, col: 0 } : null,
  );
  const [drag, setDrag] = useState<DragState | null>(null);
  const [resizing, setResizing] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panels = useRef(new Map<string, HTMLElement>());
  const columns = useRef(new Map<string, HTMLElement>());
  const grids = useRef(new Map<string, HTMLElement>());
  const before = useRef<Map<string, { x: number; y: number }> | null>(null);
  const latest = useRef(sections);
  latest.current = sections;

  useEffect(() => {
    if (!arranging) setAdding(null);
  }, [arranging]);

  /** Every layout change goes through here so the widgets can glide. */
  const commit = useCallback(
    (next: DashboardSection[]) => {
      before.current = measure(rootRef.current, panels.current);
      onSectionsChange(next);
    },
    [onSectionsChange],
  );

  // FLIP: start each moved widget where it was, then let it glide home.
  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    if (!was || reducedMotion()) return;
    const now = measure(rootRef.current, panels.current);
    now.forEach((pos, id) => {
      const prev = was.get(id);
      const el = panels.current.get(id);
      if (!prev || !el) return;
      const dx = prev.x - pos.x;
      const dy = prev.y - pos.y;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.style.transition = 'none';
      el.style.transform = `translate(${dx}px, ${dy}px)`;
      void el.getBoundingClientRect();
      el.style.transition =
        'transform var(--duration-quick) var(--ease-transition)';
      el.style.transform = '';
    });
  }, [sections]);

  // Pointer drag: the widget follows the pointer and the layout updates live.
  useEffect(() => {
    if (!drag) return;
    const id = drag.id;
    const onMove = (event: PointerEvent) => {
      setDrag((prev) =>
        prev ? { ...prev, x: event.clientX, y: event.clientY } : prev,
      );
      let target: { key: string; el: HTMLElement } | null = null;
      let best = Infinity;
      columns.current.forEach((el, key) => {
        const rect = el.getBoundingClientRect();
        const dx = Math.max(
          rect.left - event.clientX,
          0,
          event.clientX - rect.right,
        );
        const dy = Math.max(
          rect.top - event.clientY,
          0,
          event.clientY - rect.bottom,
        );
        const distance = dx * 4 + dy;
        if (distance < best) {
          best = distance;
          target = { key, el };
        }
      });
      if (!target) return;
      const [sectionId, colText] = (target as { key: string }).key.split('|');
      const col = Number(colText);
      const section = latest.current.find((item) => item.id === sectionId);
      if (!section) return;
      const others = (section.columns[col] ?? []).filter((x) => x !== id);
      const beforeId = others.find((other) => {
        const el = panels.current.get(other);
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return event.clientY < rect.top + rect.height / 2;
      });
      const next = placeAt(
        latest.current,
        id,
        { sectionId: sectionId!, col },
        beforeId,
      );
      if (JSON.stringify(next) !== JSON.stringify(latest.current)) {
        commit(next);
      }
      // Scroll the page when the pointer nears its top or bottom edge.
      const scroller = rootRef.current?.closest<HTMLElement>(
        '.simplebar-content-wrapper',
      );
      if (scroller) {
        const rect = scroller.getBoundingClientRect();
        if (event.clientY < rect.top + 48) scroller.scrollBy(0, -16);
        else if (event.clientY > rect.bottom - 48) scroller.scrollBy(0, 16);
      }
    };
    const onUp = () => setDrag(null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      commit(drag.before);
      setDrag(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKey);
    };
    // Listeners only need re-binding when a new drag starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag?.id, commit]);

  // Column resize: drag the bar between two columns.
  useEffect(() => {
    if (!resizing) return;
    const onMove = (event: PointerEvent) => {
      const grid = grids.current.get(resizing);
      if (!grid) return;
      const rect = grid.getBoundingClientRect();
      const split = clampSplit((event.clientX - rect.left) / rect.width);
      onSectionsChange(
        latest.current.map((item) =>
          item.id === resizing ? { ...item, split } : item,
        ),
      );
    };
    const onUp = () => setResizing(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [resizing, onSectionsChange]);

  const setSplit = (sectionId: string, split: number) =>
    onSectionsChange(
      sections.map((item) =>
        item.id === sectionId ? { ...item, split: clampSplit(split) } : item,
      ),
    );

  const moveSection = (index: number, by: -1 | 1) => {
    const next = [...sections];
    const [moved] = next.splice(index, 1);
    next.splice(index + by, 0, moved!);
    commit(next);
  };

  const moveOptions = (id: string): MoveOption[] => {
    const at = locate(sections, id);
    if (!at) return [];
    const { section, col, index } = at;
    const column = section.columns[col]!;
    const here = { sectionId: section.id, col };
    const options: MoveOption[] = [];
    if (index > 0) {
      options.push({
        key: 'up',
        label: 'Move up',
        glyph: <ArrowUpIcon />,
        run: () => commit(placeAt(sections, id, here, column[index - 1])),
      });
    }
    if (index < column.length - 1) {
      options.push({
        key: 'down',
        label: 'Move down',
        glyph: <ArrowDownIcon />,
        run: () => commit(placeAt(sections, id, here, column[index + 2])),
      });
    }
    if (col > 0) {
      options.push({
        key: 'left',
        label: 'Move to the left column',
        glyph: <ArrowLeftIcon />,
        run: () =>
          commit(
            placeAt(sections, id, { sectionId: section.id, col: col - 1 }),
          ),
      });
    }
    if (col < section.columns.length - 1) {
      options.push({
        key: 'right',
        label: 'Move to the right column',
        glyph: <ArrowRightIcon />,
        run: () =>
          commit(
            placeAt(sections, id, { sectionId: section.id, col: col + 1 }),
          ),
      });
    }
    return options;
  };

  const startDrag = (id: string, event: ReactPointerEvent<HTMLElement>) => {
    const el = panels.current.get(id);
    if (!el || event.button !== 0) return;
    event.preventDefault();
    const rect = el.getBoundingClientRect();
    setAdding(null);
    setDrag({
      id,
      width: rect.width,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      x: event.clientX,
      y: event.clientY,
      before: sections,
    });
  };

  const rootRect = drag ? rootRef.current?.getBoundingClientRect() : undefined;
  const dragged = drag ? items[drag.id] : undefined;

  const renderColumn = (section: DashboardSection, col: number) => {
    const column = section.columns[col] ?? [];
    const spot = { sectionId: section.id, col };
    const key = `${section.id}|${col}`;
    const isAdding = adding?.sectionId === section.id && adding.col === col;
    return (
      <div
        key={key}
        ref={(el) => {
          if (el) columns.current.set(key, el);
          else columns.current.delete(key);
        }}
        className={`${dash['dashboard__column']} ${
          arranging ? dash['dashboard__column--arranging'] : ''
        }`}
      >
        {column.map((id) => {
          const item = items[id];
          if (!item) return null;
          const moves = moveOptions(id);
          return (
            <Panel
              key={id}
              item={item}
              placeholder={drag?.id === id}
              panelRef={(el) => {
                if (el) panels.current.set(id, el);
                else panels.current.delete(id);
              }}
              handle={
                arranging ? (
                  <button
                    type="button"
                    className={dash['dashboard__handle']}
                    aria-label={`Move ${item.title}. Drag, or use the arrow keys.`}
                    onPointerDown={(event) => startDrag(id, event)}
                    onKeyDown={(event) => {
                      const key = {
                        ArrowUp: 'up',
                        ArrowDown: 'down',
                        ArrowLeft: 'left',
                        ArrowRight: 'right',
                      }[event.key];
                      const move = moves.find((m) => m.key === key);
                      if (!move) return;
                      event.preventDefault();
                      move.run();
                    }}
                  >
                    <Icon glyph={<DragVerticalIcon />} size="16" />
                  </button>
                ) : null
              }
              menu={
                // A quiet dashboard only shows widget menus while editing.
                quiet && !arranging ? undefined : (
                  <PanelMenu
                    label={item.title}
                    actions={item.actions}
                    onEdit={item.onEdit}
                    moves={moves}
                    onRemove={() => onRemove(id)}
                  />
                )
              }
            />
          );
        })}
        {arranging ? (
          isAdding ? (
            <AddTray
              options={addOptions}
              onPick={(option) => {
                setAdding(null);
                option.onAdd(spot);
              }}
              onClose={() => setAdding(null)}
            />
          ) : (
            <Button
              emphasis="tertiary"
              size="small"
              className={dash['dashboard__add-component']}
              leadingIcon={<Icon glyph={<PlusIcon />} />}
              onClick={() => setAdding(spot)}
            >
              Add widget
            </Button>
          )
        ) : null}
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      className={`${dash['dashboard']} ${drag ? dash['dashboard--dragging'] : ''} ${
        quiet && !arranging ? dash['dashboard--quiet'] : ''
      }`}
    >
      {sections.map((section, sectionIndex) => {
        const split = section.split ?? 0.5;
        const two = section.layout === '2';
        return (
          <section
            key={section.id}
            className={`${dash['dashboard__section']} ${
              arranging ? dash['dashboard__section--arranging'] : ''
            }`}
            aria-label={`Section ${sectionIndex + 1}`}
          >
            {arranging ? (
              <div className={dash['dashboard__section-bar']}>
                <span className={dash['dashboard__section-label']}>
                  Section {sectionIndex + 1}
                </span>
                <SegmentedControl
                  size="small"
                  aria-label="Columns"
                  value={section.layout}
                  onChange={(key) =>
                    commit(
                      sections.map((item) =>
                        item.id === section.id
                          ? relayout(item, key as ColumnLayout)
                          : item,
                      ),
                    )
                  }
                  options={LAYOUT_OPTIONS.map((option) => ({
                    key: option.key,
                    label: option.label,
                  }))}
                />
                <span className={dash['dashboard__section-actions']}>
                  <IconButton
                    size="x-small"
                    icon={<ArrowUpIcon />}
                    aria-label="Move section up"
                    disabled={sectionIndex === 0}
                    onClick={() => moveSection(sectionIndex, -1)}
                  />
                  <IconButton
                    size="x-small"
                    icon={<ArrowDownIcon />}
                    aria-label="Move section down"
                    disabled={sectionIndex === sections.length - 1}
                    onClick={() => moveSection(sectionIndex, 1)}
                  />
                  <IconButton
                    size="x-small"
                    icon={<TrashCanOutlineIcon />}
                    aria-label={
                      section.columns.some((col) => col.length)
                        ? 'Move or remove its widgets to delete this section'
                        : 'Delete section'
                    }
                    disabled={
                      sections.length === 1 ||
                      section.columns.some((col) => col.length > 0)
                    }
                    onClick={() =>
                      commit(sections.filter((item) => item.id !== section.id))
                    }
                  />
                </span>
              </div>
            ) : null}
            <div
              ref={(el) => {
                if (el) grids.current.set(section.id, el);
                else grids.current.delete(section.id);
              }}
              className={`${dash['dashboard__columns']} ${
                two ? dash['dashboard__columns--two'] : ''
              }`}
              style={
                two
                  ? ({
                      '--col-a': `${split}fr`,
                      '--col-b': `${1 - split}fr`,
                    } as CSSProperties)
                  : undefined
              }
            >
              {renderColumn(section, 0)}
              {two ? (
                <>
                  {arranging ? (
                    <button
                      type="button"
                      className={`${dash['dashboard__splitter']} ${
                        resizing === section.id
                          ? dash['dashboard__splitter--active']
                          : ''
                      }`}
                      aria-label={`Resize columns. Left column is ${Math.round(split * 100)}% wide. Use the arrow keys.`}
                      onPointerDown={(event) => {
                        if (event.button !== 0) return;
                        event.preventDefault();
                        setResizing(section.id);
                      }}
                      onKeyDown={(event) => {
                        const step = event.shiftKey ? 0.1 : 0.05;
                        if (event.key === 'ArrowLeft') {
                          event.preventDefault();
                          setSplit(section.id, split - step);
                        } else if (event.key === 'ArrowRight') {
                          event.preventDefault();
                          setSplit(section.id, split + step);
                        }
                      }}
                    >
                      <span className={dash['dashboard__splitter-line']} />
                      <span className={dash['dashboard__splitter-label']}>
                        {Math.round(split * 100)} /{' '}
                        {Math.round((1 - split) * 100)}
                      </span>
                    </button>
                  ) : (
                    <span aria-hidden className={dash['dashboard__gutter']} />
                  )}
                  {renderColumn(section, 1)}
                </>
              ) : null}
            </div>
          </section>
        );
      })}
      {arranging ? (
        <Button
          emphasis="tertiary"
          size="medium"
          className={dash['dashboard__add-section']}
          leadingIcon={<Icon glyph={<PlusIcon />} />}
          onClick={() =>
            commit([
              ...sections,
              {
                id: `section-${Date.now().toString(36)}`,
                layout: '2',
                split: 0.5,
                columns: [[], []],
              },
            ])
          }
        >
          Add section
        </Button>
      ) : null}
      {drag && dragged && rootRect ? (
        <div
          className={dash['dashboard__ghost']}
          style={{
            width: drag.width,
            left: drag.x - rootRect.left - drag.offsetX,
            top: drag.y - rootRect.top - drag.offsetY,
          }}
          aria-hidden
        >
          <Panel item={dragged} />
        </div>
      ) : null}
    </div>
  );
}

function AddTray({
  options,
  onPick,
  onClose,
}: {
  options: AddOption[];
  onPick: (option: AddOption) => void;
  onClose: () => void;
}) {
  return (
    <div className={dash['dashboard__tray']} role="group" aria-label="Add">
      <div className={dash['dashboard__tray-header']}>
        <span className={dash['dashboard__tray-title']}>Add a widget</span>
        <IconButton
          size="x-small"
          icon={<CloseIcon />}
          aria-label="Close"
          onClick={onClose}
        />
      </div>
      <div className={dash['dashboard__tiles']}>
        {options.map((option) => (
          <TileButton
            key={option.key}
            className={dash['dashboard__tile']}
            icon={<Icon glyph={option.glyph} />}
            label={
              <span className={dash['dashboard__tile-text']}>
                <span>{option.label}</span>
                <span className={dash['dashboard__tile-detail']}>
                  {option.detail}
                </span>
              </span>
            }
            disabled={option.disabled}
            onClick={() => onPick(option)}
          />
        ))}
      </div>
    </div>
  );
}

function Panel({
  item,
  handle,
  menu,
  placeholder = false,
  panelRef,
}: {
  item: DashboardItem;
  handle?: ReactNode;
  menu?: ReactNode;
  /** The widget being dragged leaves this outline where it will land. */
  placeholder?: boolean;
  panelRef?: (el: HTMLElement | null) => void;
}) {
  const headingId = `dash-${item.id}${panelRef ? '' : '-ghost'}`;
  return (
    <section
      ref={panelRef}
      className={`${styles['spaces__panel']} ${dash['dashboard__panel']} ${
        placeholder ? dash['dashboard__panel--placeholder'] : ''
      }`}
      aria-labelledby={headingId}
    >
      <div className={styles['spaces__panel-header']}>
        {handle}
        <h2 id={headingId} className={styles['spaces__panel-title']}>
          {item.title}
        </h2>
        {item.titleExtra}
        <span className={styles['spaces__panel-aside']}>{item.aside}</span>
        {menu}
      </div>
      {item.body}
    </section>
  );
}

/** The ⋯ menu on every widget: edit, move, remove. */
function PanelMenu({
  label,
  actions = [],
  onEdit,
  moves,
  onRemove,
}: {
  label: string;
  actions?: { label: string; glyph: ReactNode; onSelect: () => void }[];
  onEdit?: () => void;
  moves: { label: string; glyph: ReactNode; run: () => void }[];
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useOutsideClose(ref, open, close);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
  const choose = (run: () => void) => {
    setOpen(false);
    run();
  };
  return (
    <div className={dash['dashboard__menu-anchor']} ref={ref}>
      <IconButton
        size="x-small"
        icon={<DotsHorizontalIcon />}
        aria-label={`${label} options`}
        aria-haspopup="menu"
        aria-expanded={open}
        toggled={open}
        onClick={() => setOpen((value) => !value)}
      />
      <div className={dash['dashboard__menu']}>
        <PopoverMenu open={open} role="menu" aria-label={`${label} options`}>
          {actions.map((action) => (
            <MenuItem
              key={action.label}
              role="menuitem"
              label={action.label}
              leadingVisual={<Icon glyph={action.glyph} />}
              onClick={() => choose(action.onSelect)}
            />
          ))}
          {actions.length ? <PopoverMenuDivider /> : null}
          {onEdit ? (
            <MenuItem
              role="menuitem"
              label="Edit"
              leadingVisual={<Icon glyph={<PencilOutlineIcon />} />}
              onClick={() => choose(onEdit)}
            />
          ) : null}
          {moves.map((move) => (
            <MenuItem
              key={move.label}
              role="menuitem"
              label={move.label}
              leadingVisual={<Icon glyph={move.glyph} />}
              onClick={() => choose(move.run)}
            />
          ))}
          {onEdit || moves.length ? <PopoverMenuDivider /> : null}
          <MenuItem
            role="menuitem"
            label="Remove from dashboard"
            leadingVisual={<Icon glyph={<TrashCanOutlineIcon />} />}
            destructive
            onClick={() => choose(onRemove)}
          />
        </PopoverMenu>
      </div>
    </div>
  );
}

/** Heading and Markdown body for a text widget. */
export function TextEditor({
  item,
  onCancel,
  onSave,
}: {
  item: SpaceComponent;
  onCancel: () => void;
  onSave: (next: SpaceComponent) => void;
}) {
  const [title, setTitle] = useState(item.title ?? 'Notes');
  const [body, setBody] = useState(item.body ?? '');
  return (
    <>
      <TextInput
        label="Heading"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <RichTextEditor label="Text" value={body} onChange={setBody} />
      <div className={dash['dashboard__actions']}>
        <Button emphasis="tertiary" size="small" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          emphasis="primary"
          size="small"
          onClick={() =>
            onSave({ ...item, title: title.trim() || 'Notes', body })
          }
        >
          Save
        </Button>
      </div>
    </>
  );
}

/** Header button that switches the dashboard into edit mode and back. */
export function EditDashboardButton({
  arranging,
  onToggle,
  size = 'small',
}: {
  arranging: boolean;
  onToggle: () => void;
  size?: 'x-small' | 'small';
}) {
  return (
    <Button
      emphasis={arranging ? 'secondary' : 'tertiary'}
      size={size}
      leadingIcon={
        arranging ? undefined : <Icon glyph={<PencilOutlineIcon />} />
      }
      aria-pressed={arranging}
      onClick={onToggle}
    >
      {arranging ? 'Done' : 'Edit'}
    </Button>
  );
}
