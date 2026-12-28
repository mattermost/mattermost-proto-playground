import type { ReactNode } from 'react';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { cx } from '../../utils/cx';
import styles from './OxideScreen.module.scss';

/** Which theme roles paint the screen body. */
export type OxideScreenSurface = 'surface' | 'sidebar' | 'header';

export interface OxideScreenProps {
  /** Top chrome: `OxideTopBar`, `ChannelListHeader`, `ConversationHeader`… */
  header?: ReactNode;
  /** Pinned under the header, outside the scroll (banners, filter chips). */
  subheader?: ReactNode;
  /** Scrolling content. */
  children?: ReactNode;
  /** Pinned under the scroll (the compose bar). */
  footer?: ReactNode;
  /**
   * `surface`: center-channel colours (default). `sidebar`: the Home list.
   * `header`: denim behind a rounded surface sheet (the Search tab).
   */
  surface?: OxideScreenSurface;
  /** Skip the built-in scroll when the body scrolls itself (timelines). */
  scroll?: boolean;
  className?: string;
  bodyClassName?: string;
}

/**
 * One app screen: header, optional pinned subheader, a scrolling body and an
 * optional footer. Handles the status-bar inset and the iOS floating tab bar
 * clearance, so screens only supply content.
 */
export default function OxideScreen({
  header,
  subheader,
  children,
  footer,
  surface = 'surface',
  scroll = true,
  className,
  bodyClassName,
}: OxideScreenProps) {
  return (
    <section
      className={cx(
        styles['oxide-screen'],
        styles[`oxide-screen--${surface}`],
        footer ? styles['oxide-screen--has-footer'] : false,
        className,
      )}
    >
      {header}
      <div className={styles['oxide-screen__sheet']}>
        {subheader}
        {scroll ? (
          <Scrollbar
            className={styles['oxide-screen__scroll']}
            color={surface === 'sidebar' ? '--sidebar-text-rgb' : undefined}
          >
            <div className={cx(styles['oxide-screen__body'], bodyClassName)}>
              {children}
            </div>
          </Scrollbar>
        ) : (
          <div
            className={cx(
              styles['oxide-screen__body'],
              styles['oxide-screen__body--fill'],
              bodyClassName,
            )}
          >
            {children}
          </div>
        )}
        {footer}
      </div>
    </section>
  );
}
