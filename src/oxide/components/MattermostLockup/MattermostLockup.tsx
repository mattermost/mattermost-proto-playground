import MattermostIcon from '@mattermost/compass-icons/components/mattermost';
import { Icon } from '@mattermost/compass-ui/components/icon';
import MattermostWordmark from '../../assets/mattermost-wordmark.svg?react';
import styles from './MattermostLockup.module.scss';

export type MattermostLockupVariant = 'wordmark' | 'title';

export interface MattermostLockupProps {
  /**
   * `wordmark`: mark + the Mattermost wordmark vector + Oxide badge (Welcome).
   * `title`: mark + "Mattermost Oxide" set in Metropolis (Experimental notice).
   */
  variant?: MattermostLockupVariant;
  /** Hides the Oxide badge on the `wordmark` variant. */
  hideBadge?: boolean;
  className?: string;
}

/**
 * Brand lockup on the Denim surface. The app is never called
 * "Mattermost EXP" on screen; the badge says "Oxide".
 */
export default function MattermostLockup({
  variant = 'wordmark',
  hideBadge = false,
  className,
}: MattermostLockupProps) {
  return (
    <div
      className={[
        styles['mattermost-lockup'],
        styles[`mattermost-lockup--${variant}`],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon
        className={styles['mattermost-lockup__mark']}
        glyph={<MattermostIcon />}
        size={variant === 'title' ? '28' : '24'}
      />
      {variant === 'title' ? (
        <span className={styles['mattermost-lockup__title']}>
          Mattermost Oxide
        </span>
      ) : (
        <>
          <MattermostWordmark
            className={styles['mattermost-lockup__wordmark']}
            role="img"
            aria-label="Mattermost"
          />
          {hideBadge ? null : (
            <span className={styles['mattermost-lockup__badge']}>Oxide</span>
          )}
        </>
      )}
    </div>
  );
}
