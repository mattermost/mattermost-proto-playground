import FilterVariantIcon from '@mattermost/compass-icons/components/filter-variant';
import MagnifyIcon from '@mattermost/compass-icons/components/magnify';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { cx } from '../../utils/cx';
import styles from './FindChannelsRow.module.scss';

export interface FindChannelsRowProps {
  /** Unread-only filter state. */
  unreadOnly?: boolean;
  onUnreadOnlyChange?: (unreadOnly: boolean) => void;
  /** Opens the Find channels sheet. */
  onFind?: () => void;
}

/**
 * Filter circle + "Find people or channels…" pill under the Home header
 * (OxideSidebarFindChannelsButton.kt). The pill is a button that opens the
 * Find sheet; it is not a text field.
 */
export default function FindChannelsRow({
  unreadOnly = false,
  onUnreadOnlyChange,
  onFind,
}: FindChannelsRowProps) {
  return (
    <div className={styles['find-channels-row']}>
      <button
        type="button"
        className={cx(
          styles['find-channels-row__filter'],
          unreadOnly && styles['find-channels-row__filter--on'],
        )}
        aria-pressed={unreadOnly}
        aria-label={
          unreadOnly ? 'Show all channels' : 'Show unread channels only'
        }
        onClick={() => onUnreadOnlyChange?.(!unreadOnly)}
      >
        <Icon glyph={<FilterVariantIcon />} size="20" />
      </button>
      <button
        type="button"
        className={styles['find-channels-row__find']}
        onClick={onFind}
      >
        <Icon glyph={<MagnifyIcon />} size="16" />
        Find people or channels…
      </button>
    </div>
  );
}
