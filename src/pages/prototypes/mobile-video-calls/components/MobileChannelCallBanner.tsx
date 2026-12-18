import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { Icon } from '@mattermost/compass-ui/components/icon';
import CloseIcon from '@mattermost/compass-icons/components/close';
import styles from './MobileChannelCallBanner.module.scss';

interface MobileChannelCallBannerProps {
  callerName: string;
  callerAvatarSrc?: string;
  onJoin?: () => void;
  onDismiss?: () => void;
}

export default function MobileChannelCallBanner({
  callerName,
  callerAvatarSrc,
  onJoin,
  onDismiss,
}: MobileChannelCallBannerProps) {
  return (
    <button
      className={styles['call-banner']}
      onClick={onJoin}
      type="button"
      aria-label={`${callerName} is inviting you to a call. Tap to join.`}
    >
      <UserAvatar
        src={callerAvatarSrc}
        alt={callerName}
        size="24"
        className={styles['call-banner__avatar']}
      />
      <span className={styles['call-banner__text']}>
        <strong className={styles['call-banner__caller']}>{callerName}</strong>
        {' is inviting you to a call'}
      </span>
      {onDismiss && (
        <span
          className={styles['call-banner__dismiss']}
          role="button"
          tabIndex={0}
          aria-label="Dismiss"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.stopPropagation();
              onDismiss();
            }
          }}
        >
          <Icon glyph={<CloseIcon />} size="16" />
        </span>
      )}
    </button>
  );
}
