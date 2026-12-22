import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { UserAvatarGroup } from '@mattermost/compass-ui/components/user-avatar-group';
import PhoneInTalkIcon from '@mattermost/compass-icons/components/phone-in-talk';
import CloseIcon from '@mattermost/compass-icons/components/close';
import styles from './MobileChannelCallBanner.module.scss';

export interface BannerParticipant {
  name: string;
  src?: string;
}

interface MobileChannelCallBannerProps {
  /** Elapsed time label, e.g. "4 mins ago". */
  elapsedLabel?: string;
  /** Up to 3 participants shown as an avatar group. */
  participants?: BannerParticipant[];
  onJoin?: () => void;
  onDismiss?: () => void;
}

export default function MobileChannelCallBanner({
  elapsedLabel,
  participants = [],
  onJoin,
  onDismiss,
}: MobileChannelCallBannerProps) {
  return (
    <div className={styles['call-banner']} role="presentation">
      {/* Left: tap-to-join area */}
      <button
        type="button"
        className={styles['call-banner__join-btn']}
        onClick={onJoin}
        aria-label={`Join call${elapsedLabel ? `, started ${elapsedLabel}` : ''}`}
      >
        <span className={styles['call-banner__icon-wrap']}>
          <Icon glyph={<PhoneInTalkIcon />} size="16" />
        </span>
        <span className={styles['call-banner__text']}>
          <span className={styles['call-banner__label']}>Join call</span>
          {elapsedLabel && (
            <span className={styles['call-banner__elapsed']}>
              {elapsedLabel}
            </span>
          )}
        </span>
      </button>

      {/* Right: avatar group + dismiss */}
      <div className={styles['call-banner__right']}>
        {participants.length > 0 && (
          <UserAvatarGroup
            avatars={participants.map((p) => ({
              key: p.name,
              name: p.name,
              src: p.src,
            }))}
            size="24"
            max={3}
            className={styles['call-banner__avatars']}
          />
        )}
        {onDismiss && (
          <IconButton
            icon={<Icon glyph={<CloseIcon />} size="16" />}
            onClick={onDismiss}
            aria-label="Dismiss"
            size="small"
            className={styles['call-banner__dismiss']}
          />
        )}
      </div>
    </div>
  );
}
