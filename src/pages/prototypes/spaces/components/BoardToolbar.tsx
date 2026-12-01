import {
  useCallback,
  useEffect,
  useRef,
  useState,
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
import { SearchInput } from '@mattermost/compass-ui/components/search-input';
import ArrowCollapseIcon from '@mattermost/compass-icons/components/arrow-collapse';
import ArrowExpandIcon from '@mattermost/compass-icons/components/arrow-expand';
import EyeOutlineIcon from '@mattermost/compass-icons/components/eye-outline';
import FilterVariantIcon from '@mattermost/compass-icons/components/filter-variant';
import KanbanIcon from '@mattermost/compass-icons/components/kanban';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import SortAscendingIcon from '@mattermost/compass-icons/components/sort-ascending';
import TableLargeIcon from '@mattermost/compass-icons/components/table-large';
import TuneIcon from '@mattermost/compass-icons/components/tune';
import { useOutsideClose } from '@/hooks/useOutsideClose';
import styles from './BoardToolbar.module.scss';

export type BoardViewType = 'board' | 'table';

export interface BoardViewTab {
  id: string;
  title: string;
  type: BoardViewType;
}

const VIEW_GLYPH: Record<BoardViewType, ReactNode> = {
  board: <KanbanIcon />,
  table: <TableLargeIcon />,
};

/**
 * The view bar, as in Boards: one tab per view with its layout glyph, the
 * selected one underlined, an add-view button, and board actions at the end.
 */
export function BoardViewTabs({
  views,
  activeId,
  onSelect,
  onAdd,
  fullScreen,
  onToggleFullScreen,
}: {
  views: BoardViewTab[];
  activeId: string;
  onSelect: (id: string) => void;
  onAdd: (type: BoardViewType) => void;
  fullScreen: boolean;
  onToggleFullScreen: () => void;
}) {
  return (
    <nav className={styles['board-tabs']} aria-label="Board views">
      <div className={styles['board-tabs__list']}>
        {views.map((view) => (
          <button
            key={view.id}
            type="button"
            className={`${styles['board-tabs__tab']} ${
              view.id === activeId ? styles['board-tabs__tab--selected'] : ''
            }`}
            aria-current={view.id === activeId ? 'page' : undefined}
            onClick={() => onSelect(view.id)}
          >
            <Icon glyph={VIEW_GLYPH[view.type]} size="16" />
            <span className={styles['board-tabs__title']}>{view.title}</span>
          </button>
        ))}
      </div>
      <Menu
        trigger={(open, toggle) => (
          <IconButton
            size="small"
            icon={<Icon glyph={<PlusIcon />} />}
            aria-label="Add a new view"
            aria-haspopup="menu"
            aria-expanded={open}
            toggled={open}
            onClick={toggle}
          />
        )}
      >
        {(close) => (
          <>
            <MenuItem
              role="menuitem"
              label="Board"
              leadingVisual={<Icon glyph={<KanbanIcon />} />}
              onClick={() => {
                close();
                onAdd('board');
              }}
            />
            <MenuItem
              role="menuitem"
              label="Table"
              leadingVisual={<Icon glyph={<TableLargeIcon />} />}
              onClick={() => {
                close();
                onAdd('table');
              }}
            />
          </>
        )}
      </Menu>
      <div className={styles['board-tabs__actions']}>
        <Button
          emphasis="dim"
          size="small"
          compact
          leadingIcon={<Icon glyph={<TuneIcon />} />}
        >
          Manage attributes
        </Button>
        <IconButton
          size="small"
          icon={
            <Icon
              glyph={fullScreen ? <ArrowCollapseIcon /> : <ArrowExpandIcon />}
            />
          }
          aria-label={fullScreen ? 'Exit full screen' : 'Full screen'}
          toggled={fullScreen}
          onClick={onToggleFullScreen}
        />
      </div>
    </nav>
  );
}

/** A trigger and its popover menu, closed by choosing, Escape or a click outside. */
export function Menu({
  trigger,
  children,
  align = 'start',
}: {
  trigger: (open: boolean, toggle: () => void) => ReactNode;
  children: (close: () => void) => ReactNode;
  /** Which edge of the trigger the menu lines up with. */
  align?: 'start' | 'end';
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
  return (
    <div className={styles['board-menu']} ref={ref}>
      {trigger(open, () => setOpen((value) => !value))}
      <div
        className={`${styles['board-menu__surface']} ${
          align === 'end' ? styles['board-menu__surface--end'] : ''
        }`}
      >
        <PopoverMenu open={open} role="menu">
          {children(close)}
        </PopoverMenu>
      </div>
    </div>
  );
}

export interface ToolbarOption {
  key: string;
  label: string;
  checked: boolean;
}

/** One toolbar trigger (a dim button with an optional badge) and its menu. */
function ToolbarMenu({
  label,
  glyph,
  badge,
  options,
  multi = false,
  active = false,
  onChoose,
  footer,
}: {
  label: string;
  glyph: ReactNode;
  badge?: string | number;
  options: ToolbarOption[];
  /** Check boxes (any number) rather than radios (one). */
  multi?: boolean;
  /** The setting changes what the view shows (a filter, a non-default sort). */
  active?: boolean;
  onChoose: (key: string) => void;
  footer?: { label: string; onSelect: () => void };
}) {
  return (
    <Menu
      trigger={(open, toggle) => (
        <Button
          className={`${styles['board-toolbar__button']} ${
            open || active ? styles['board-toolbar__button--active'] : ''
          }`}
          emphasis="dim"
          size="small"
          compact
          leadingIcon={<Icon glyph={glyph} />}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={toggle}
        >
          {label}
          {badge !== undefined && badge !== '' ? (
            <span className={styles['board-toolbar__badge']}>{badge}</span>
          ) : null}
        </Button>
      )}
    >
      {(close) => (
        <>
          {options.map((option) => (
            <MenuItem
              key={option.key}
              role={multi ? 'menuitemcheckbox' : 'menuitemradio'}
              aria-checked={option.checked}
              label={option.label}
              leadingElement={false}
              trailingElement={option.checked}
              onClick={() => {
                onChoose(option.key);
                if (!multi) close();
              }}
            />
          ))}
          {footer ? (
            <>
              <PopoverMenuDivider />
              <MenuItem
                role="menuitem"
                label={footer.label}
                onClick={() => {
                  footer.onSelect();
                  close();
                }}
              />
            </>
          ) : null}
        </>
      )}
    </Menu>
  );
}

/**
 * The row under the view bar, as in Boards: the view's settings on the left
 * (group by, properties, filter, sort) and search on the right.
 */
export function BoardToolbar({
  groupBy,
  showGroupBy,
  onGroupBy,
  groupOptions,
  fields,
  onField,
  statuses,
  onStatus,
  onClearFilter,
  sort,
  onSort,
  sortOptions,
  search,
  onSearch,
}: {
  groupBy: string;
  showGroupBy: boolean;
  onGroupBy: (key: string) => void;
  groupOptions: { key: string; label: string }[];
  fields: ToolbarOption[];
  onField: (key: string) => void;
  statuses: ToolbarOption[];
  onStatus: (key: string) => void;
  onClearFilter: () => void;
  sort: string;
  onSort: (key: string) => void;
  sortOptions: { key: string; label: string }[];
  search: string;
  onSearch: (text: string) => void;
}) {
  const groupLabel = groupOptions.find(
    (option) => option.key === groupBy,
  )?.label;
  const filterCount = statuses.filter((status) => status.checked).length;
  const sortLabel = sortOptions.find((option) => option.key === sort)?.label;
  return (
    <div
      className={styles['board-toolbar']}
      role="group"
      aria-label="View options"
    >
      <div className={styles['board-toolbar__controls']}>
        {showGroupBy ? (
          <ToolbarMenu
            label="Group by"
            glyph={<LayersOutlineIcon />}
            badge={groupLabel}
            options={groupOptions.map((option) => ({
              ...option,
              checked: option.key === groupBy,
            }))}
            onChoose={onGroupBy}
          />
        ) : null}
        <ToolbarMenu
          label="Properties"
          glyph={<EyeOutlineIcon />}
          badge={fields.filter((field) => field.checked).length}
          options={fields}
          multi
          onChoose={onField}
        />
        <ToolbarMenu
          label="Filter"
          glyph={<FilterVariantIcon />}
          badge={filterCount || undefined}
          active={filterCount > 0}
          options={statuses}
          multi
          onChoose={onStatus}
          footer={
            filterCount
              ? { label: 'Clear filter', onSelect: onClearFilter }
              : undefined
          }
        />
        <ToolbarMenu
          label="Sort"
          glyph={<SortAscendingIcon />}
          badge={sort === sortOptions[0]?.key ? undefined : sortLabel}
          active={sort !== sortOptions[0]?.key}
          options={sortOptions.map((option) => ({
            ...option,
            checked: option.key === sort,
          }))}
          onChoose={onSort}
        />
      </div>
      <SearchInput
        className={styles['board-toolbar__search']}
        size="small"
        placeholder="Search cards"
        aria-label="Search cards"
        value={search}
        onChange={(event) => onSearch(event.target.value)}
        onClear={() => onSearch('')}
      />
    </div>
  );
}
