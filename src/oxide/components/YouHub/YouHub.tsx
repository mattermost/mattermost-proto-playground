import type { ReactNode } from 'react';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import type { OxidePresence } from '../../types';
import { cx } from '../../utils/cx';
import styles from './YouHub.module.scss';

const PRESENCE = {
  online: 'online',
  away: 'away',
  dnd: 'do-not-disturb',
  offline: 'offline',
} as const;

export interface YouIdentityProps {
  name: string;
  username: string;
  avatarSrc?: string;
  presence?: OxidePresence;
  email?: string;
  /** Custom status line ("🚨 On watch until 18:00"). */
  status?: ReactNode;
}

/** You tab identity block (YouScreen.kt): 64 avatar, name, @username, email. */
export function YouIdentity({
  name,
  username,
  avatarSrc,
  presence,
  email,
  status,
}: YouIdentityProps) {
  return (
    <div className={styles['you-hub__identity']}>
      <UserAvatar
        size="64"
        src={avatarSrc}
        alt=""
        name={name}
        status={presence ? PRESENCE[presence] : undefined}
      />
      <div className={styles['you-hub__who']}>
        <span className={styles['you-hub__name']}>{name}</span>
        <span className={styles['you-hub__muted']}>@{username}</span>
        {status ? (
          <span className={styles['you-hub__status']}>{status}</span>
        ) : null}
        {email ? (
          <span className={styles['you-hub__muted']}>{email}</span>
        ) : null}
      </div>
    </div>
  );
}

export interface YouSectionProps {
  children: ReactNode;
}

/** A hub section: 8 above, a hairline, rows separated by inset hairlines. */
export function YouSection({ children }: YouSectionProps) {
  return <div className={styles['you-hub__section']}>{children}</div>;
}

export interface YouRowProps {
  glyph: ReactNode;
  label: ReactNode;
  /** Log out: icon and label in the error colour. */
  destructive?: boolean;
  onClick?: () => void;
}

/**
 * Hub row (YouTabLink): glyph 22 + label, both `onSurface` (never link
 * blue), trailing chevron. Only Log out is red.
 */
export function YouRow({
  glyph,
  label,
  destructive = false,
  onClick,
}: YouRowProps) {
  return (
    <button
      type="button"
      className={cx(
        styles['you-hub__row'],
        destructive && styles['you-hub__row--destructive'],
      )}
      onClick={onClick}
    >
      <Icon glyph={glyph} size="20" />
      <span className={styles['you-hub__label']}>{label}</span>
      {destructive ? null : (
        <Icon
          className={styles['you-hub__chevron']}
          glyph={<ChevronRightIcon />}
          size="20"
        />
      )}
    </button>
  );
}
