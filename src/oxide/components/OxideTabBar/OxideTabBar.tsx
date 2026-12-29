import { Icon } from '@mattermost/compass-ui/components/icon';
import { MentionBadge } from '@mattermost/compass-ui/components/mention-badge';
import { useOxide } from '../../OxideProvider';
import { cx } from '../../utils/cx';
import { OXIDE_HOME_TABS, type OxideHomeTab } from './homeTabs';
import styles from './OxideTabBar.module.scss';

export interface OxideTabBarProps {
  active: OxideHomeTab;
  onChange: (tab: OxideHomeTab) => void;
  /** Unread mentions on the Activity tab. */
  activityBadge?: number;
  className?: string;
}

/**
 * Home tab bar. Android: docked Material navigation bar with the selected
 * pill, hairline on top, gesture inset inside. iOS 26: floating glass
 * capsule with Search as a separate round button (`TabRole.search`). Both
 * take the dark scheme over Home and the light scheme elsewhere.
 *
 * Usually placed for you by `OxideTabScaffold`.
 */
export default function OxideTabBar({
  active,
  onChange,
  activityBadge = 0,
  className,
}: OxideTabBarProps) {
  const { platform } = useOxide();
  const ios = platform === 'ios';
  const tabs = ios
    ? OXIDE_HOME_TABS.filter((tab) => tab.id !== 'search')
    : OXIDE_HOME_TABS;
  const search = OXIDE_HOME_TABS.find((tab) => tab.id === 'search');

  const renderTab = (tab: (typeof OXIDE_HOME_TABS)[number]) => {
    const selected = tab.id === active;
    const badge = tab.id === 'activity' ? activityBadge : 0;
    return (
      <button
        key={tab.id}
        type="button"
        role="tab"
        aria-selected={selected}
        aria-label={badge > 0 ? `${tab.label}, ${badge} unread` : tab.label}
        className={cx(
          styles['oxide-tab-bar__tab'],
          selected && styles['oxide-tab-bar__tab--selected'],
        )}
        onClick={() => onChange(tab.id)}
      >
        <span className={styles['oxide-tab-bar__glyph']}>
          <span className={styles['oxide-tab-bar__icon']}>
            <Icon glyph={tab.glyph} size="24" />
          </span>
          {badge > 0 ? (
            <MentionBadge
              className={styles['oxide-tab-bar__badge']}
              count={badge}
              location="icon-button"
            />
          ) : null}
        </span>
        <span className={styles['oxide-tab-bar__label']}>{tab.label}</span>
      </button>
    );
  };

  return (
    <nav
      className={cx(
        styles['oxide-tab-bar'],
        styles[`oxide-tab-bar--${platform}`],
        active === 'home' && styles['oxide-tab-bar--home'],
        className,
      )}
      aria-label="Home tabs"
    >
      <div className={styles['oxide-tab-bar__tabs']} role="tablist">
        {tabs.map(renderTab)}
      </div>
      {ios && search ? (
        <button
          type="button"
          aria-label={search.label}
          aria-pressed={active === 'search'}
          className={cx(
            styles['oxide-tab-bar__search'],
            active === 'search' && styles['oxide-tab-bar__search--selected'],
          )}
          onClick={() => onChange('search')}
        >
          <Icon glyph={search.glyph} size="24" />
        </button>
      ) : null}
    </nav>
  );
}
