import { useState, type ReactNode } from 'react';
import ArrowLeftIcon from '@mattermost/compass-icons/components/arrow-left';
import CloseIcon from '@mattermost/compass-icons/components/close';
import MagnifyIcon from '@mattermost/compass-icons/components/magnify';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { cx } from '../../utils/cx';
import { ConnectionDot } from '../ConnectionDot';
import styles from './SearchHeader.module.scss';

export interface SearchHeaderProps {
  value: string;
  onChange: (value: string) => void;
  /** Enter in the field. */
  onSubmit?: (value: string) => void;
  /** Search is gated (slow link / offline): the field is disabled. */
  disabled?: boolean;
  onConnectionClick?: () => void;
  /** Extra content inside the denim, under the field. */
  children?: ReactNode;
}

/**
 * Search tab header (SearchDenimHeader.kt): "Search" title over a 40 tall
 * field, "Search messages & files". While focused or filled the magnifier
 * becomes a back arrow that clears and blurs.
 */
export default function SearchHeader({
  value,
  onChange,
  onSubmit,
  disabled = false,
  onConnectionClick,
  children,
}: SearchHeaderProps) {
  const [focused, setFocused] = useState(false);
  const active = focused || value.length > 0;

  return (
    <header className={styles['search-header']}>
      <h1 className={styles['search-header__title']}>
        Search
        <ConnectionDot onClick={onConnectionClick} />
      </h1>
      <div
        className={cx(
          styles['search-header__field'],
          focused && styles['search-header__field--focused'],
          disabled && styles['search-header__field--disabled'],
        )}
      >
        {active ? (
          <button
            type="button"
            className={styles['search-header__icon-button']}
            aria-label="Cancel"
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => {
              onChange('');
              (
                event.currentTarget.parentElement?.querySelector(
                  'input',
                ) as HTMLInputElement | null
              )?.blur();
              setFocused(false);
            }}
          >
            <Icon glyph={<ArrowLeftIcon />} size="24" />
          </button>
        ) : (
          <span className={styles['search-header__icon']}>
            <Icon glyph={<MagnifyIcon />} size="24" />
          </span>
        )}
        <input
          className={styles['search-header__input']}
          type="search"
          value={value}
          disabled={disabled}
          placeholder="Search messages & files"
          aria-label="Search messages & files"
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') onSubmit?.(value);
          }}
        />
        {value ? (
          <button
            type="button"
            className={styles['search-header__icon-button']}
            aria-label="Clear"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onChange('')}
          >
            <Icon glyph={<CloseIcon />} size="24" />
          </button>
        ) : null}
      </div>
      {children}
    </header>
  );
}
