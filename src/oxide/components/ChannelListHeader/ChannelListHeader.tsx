import type { ReactNode } from 'react';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import ServerVariantIcon from '@mattermost/compass-icons/components/server-variant';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MentionBadge } from '@mattermost/compass-ui/components/mention-badge';
import { ConnectionDot } from '../ConnectionDot';
import { OxideIconButton } from '../OxideIconButton';
import { OxideOverflowMenu, type OxideMenuAction } from '../OxideOverflowMenu';
import styles from './ChannelListHeader.module.scss';

export interface ChannelListHeaderProps {
  /** Team name (falls back to the server name). */
  title: string;
  /** Server name under the team. */
  subtitle?: string;
  /** Opens the team switcher sheet. */
  onTitleClick?: () => void;
  /** Mentions on other teams: drawn as a jewel after the chevron. */
  otherTeamsMentions?: number;
  /** Unread on other teams (no mentions): drawn as a dot. */
  otherTeamsUnread?: boolean;
  /** Opens the servers drawer. Omit when the team rail is shown. */
  onServersClick?: () => void;
  /** Opens the "+" actions sheet. */
  onPlusClick?: () => void;
  /** Rows of the `…` menu (Servers, Network mode, About…). */
  menuItems?: OxideMenuAction[];
  onConnectionClick?: () => void;
  /** Extra content under the header row (banners). */
  children?: ReactNode;
}

/**
 * Home list header (ChannelListChromeHeader.kt): servers button, team name
 * with switcher chevron over the server name, connection dot, `+` and `…`.
 * Sits directly under the status bar on the sidebar colour.
 */
export default function ChannelListHeader({
  title,
  subtitle,
  onTitleClick,
  otherTeamsMentions = 0,
  otherTeamsUnread = false,
  onServersClick,
  onPlusClick,
  menuItems,
  onConnectionClick,
  children,
}: ChannelListHeaderProps) {
  return (
    <header className={styles['channel-list-header']}>
      <div className={styles['channel-list-header__row']}>
        {onServersClick ? (
          <OxideIconButton
            glyph={<ServerVariantIcon />}
            label="Servers"
            tone="sidebar"
            onClick={onServersClick}
          />
        ) : null}
        <button
          type="button"
          className={styles['channel-list-header__titles']}
          onClick={onTitleClick}
          aria-label={`${title}${subtitle ? `, ${subtitle}` : ''}. Switch team`}
        >
          <span className={styles['channel-list-header__title-line']}>
            <span className={styles['channel-list-header__title']}>
              {title}
            </span>
            <Icon
              className={styles['channel-list-header__chevron']}
              glyph={<ChevronDownIcon />}
              size="20"
            />
            {otherTeamsMentions > 0 ? (
              <MentionBadge count={otherTeamsMentions} />
            ) : otherTeamsUnread ? (
              <span className={styles['channel-list-header__unread-dot']} />
            ) : null}
          </span>
          {subtitle ? (
            <span className={styles['channel-list-header__subtitle']}>
              {subtitle}
            </span>
          ) : null}
        </button>
        <span className={styles['channel-list-header__dot']}>
          <ConnectionDot onClick={onConnectionClick} />
        </span>
        <span className={styles['channel-list-header__actions']}>
          <OxideIconButton
            glyph={<PlusIcon />}
            label="Browse, create, or message"
            tone="sidebar"
            onClick={onPlusClick}
          />
          {menuItems?.length ? (
            <OxideOverflowMenu items={menuItems} tone="sidebar" />
          ) : null}
        </span>
      </div>
      {children}
    </header>
  );
}
