import type { ReactNode } from 'react';
import { useOxide } from '../../OxideProvider';
import { cx } from '../../utils/cx';
import { OxideTabBar, type OxideHomeTab } from '../OxideTabBar';
import styles from './OxideTabScaffold.module.scss';

export interface OxideTabScaffoldProps {
  tab: OxideHomeTab;
  onTabChange: (tab: OxideHomeTab) => void;
  /** Unread mentions on the Activity tab. */
  activityBadge?: number;
  /** The current tab's screen, usually an `OxideScreen`. */
  children: ReactNode;
}

/**
 * Signed-in shell: the current tab's screen above the Home tab bar. On
 * Android the bar is docked under the screen; on iOS it floats over it and
 * `OxideScreen` pads its list so the last row clears the bar.
 */
export default function OxideTabScaffold({
  tab,
  onTabChange,
  activityBadge,
  children,
}: OxideTabScaffoldProps) {
  const { platform } = useOxide();
  return (
    <div
      className={cx(
        styles['oxide-tab-scaffold'],
        styles[`oxide-tab-scaffold--${platform}`],
      )}
    >
      <div className={styles['oxide-tab-scaffold__content']}>{children}</div>
      <OxideTabBar
        active={tab}
        onChange={onTabChange}
        activityBadge={activityBadge}
      />
    </div>
  );
}
