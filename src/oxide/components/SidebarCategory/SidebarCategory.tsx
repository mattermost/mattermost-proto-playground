import { useId, useState, type ReactNode } from 'react';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { cx } from '../../utils/cx';
import styles from './SidebarCategory.module.scss';

export interface SidebarCategoryProps {
  /** Category name; drawn uppercase. */
  title: string;
  /** Channel count after the title. */
  count?: number;
  /** Controlled collapsed state. */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** `ChannelRow`s. Hidden when collapsed. */
  children: ReactNode;
  /**
   * Rows that stay visible while collapsed: unread channels and the open
   * one (CategorySection.kt).
   */
  collapsedChildren?: ReactNode;
}

/**
 * Collapsible sidebar category: sticky header with a leading 18 chevron and
 * an uppercase 12/600 title (CollapsibleCategoryHeader.kt).
 */
export default function SidebarCategory({
  title,
  count,
  collapsed: controlled,
  defaultCollapsed = false,
  onCollapsedChange,
  children,
  collapsedChildren,
}: SidebarCategoryProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultCollapsed);
  const collapsed = controlled ?? uncontrolled;
  const bodyId = useId();

  const toggle = () => {
    setUncontrolled(!collapsed);
    onCollapsedChange?.(!collapsed);
  };

  return (
    <section className={styles['sidebar-category']}>
      <h2 className={styles['sidebar-category__heading']}>
        <button
          type="button"
          className={styles['sidebar-category__header']}
          aria-expanded={!collapsed}
          aria-controls={bodyId}
          onClick={toggle}
        >
          <Icon
            className={cx(
              styles['sidebar-category__chevron'],
              collapsed && styles['sidebar-category__chevron--collapsed'],
            )}
            glyph={<ChevronDownIcon />}
            size="16"
          />
          {title}
          {count ? <span>{count}</span> : null}
        </button>
      </h2>
      <div
        id={bodyId}
        className={cx(
          styles['sidebar-category__collapse'],
          !collapsed && styles['sidebar-category__collapse--open'],
        )}
        aria-hidden={collapsed}
        inert={collapsed}
      >
        <div className={styles['sidebar-category__rows']}>{children}</div>
      </div>
      {collapsed ? collapsedChildren : null}
    </section>
  );
}
