import type { ReactNode } from 'react';
import ArrowLeftIcon from '@mattermost/compass-icons/components/arrow-left';
import ChevronLeftIcon from '@mattermost/compass-icons/components/chevron-left';
import { useOxide } from '../../OxideProvider';
import { cx } from '../../utils/cx';
import { ConnectionDot } from '../ConnectionDot';
import { OxideIconButton } from '../OxideIconButton';
import styles from './OxideTopBar.module.scss';

export interface OxideTopBarProps {
  title: ReactNode;
  /** Shows the platform back button (`arrow-left` / `chevron-left`). */
  onBack?: () => void;
  /** Trailing header buttons (`OxideIconButton`, `OxideOverflowMenu`). */
  actions?: ReactNode;
  /** Opens the network status sheet from the connection dot. */
  onConnectionClick?: () => void;
  /** Content under the title row, inside the denim (search field). */
  children?: ReactNode;
  className?: string;
}

/**
 * Denim top bar for Activity, Saved, You and pushed screens
 * (`OxideCenterTopAppBar`): centred title, connection dot, trailing actions,
 * hairline shadow underneath.
 */
export default function OxideTopBar({
  title,
  onBack,
  actions,
  onConnectionClick,
  children,
  className,
}: OxideTopBarProps) {
  const { platform } = useOxide();
  return (
    <header
      className={cx(
        styles['oxide-top-bar'],
        styles[`oxide-top-bar--${platform}`],
        className,
      )}
    >
      <div className={styles['oxide-top-bar__row']}>
        <div className={styles['oxide-top-bar__side']}>
          {onBack ? (
            <OxideIconButton
              glyph={
                platform === 'ios' ? <ChevronLeftIcon /> : <ArrowLeftIcon />
              }
              label="Back"
              back
              onClick={onBack}
            />
          ) : null}
        </div>
        <h1 className={styles['oxide-top-bar__title']}>
          <span className={styles['oxide-top-bar__title-text']}>{title}</span>
          <ConnectionDot onClick={onConnectionClick} />
        </h1>
        <div
          className={cx(
            styles['oxide-top-bar__side'],
            styles['oxide-top-bar__side--end'],
          )}
        >
          {actions}
        </div>
      </div>
      {children}
    </header>
  );
}
