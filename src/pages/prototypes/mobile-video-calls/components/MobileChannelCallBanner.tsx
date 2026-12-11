import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import PhoneIcon from '@mattermost/compass-icons/components/phone';
import { formatCallDuration } from '../../video-calls/hooks/useCallTimer';
import styles from './MobileChannelCallBanner.module.scss';

interface MobileChannelCallBannerProps {
  participantCount: number;
  elapsedSeconds: number;
  onJoin?: () => void;
  onDismiss?: () => void;
}

export default function MobileChannelCallBanner({
  participantCount,
  elapsedSeconds,
  onJoin,
  onDismiss,
}: MobileChannelCallBannerProps) {
  return (
    <div className={styles['call-banner']}>
      <span className={styles['call-banner__icon']}>
        <Icon glyph={<PhoneIcon />} size="16" />
      </span>
      <span className={styles['call-banner__text']}>
        {participantCount} {participantCount === 1 ? 'person' : 'people'} in a
        call · {formatCallDuration(elapsedSeconds)}
      </span>
      <div className={styles['call-banner__actions']}>
        {onJoin && (
          <Button emphasis="primary" size="x-small" onClick={onJoin}>
            Join
          </Button>
        )}
        {onDismiss && (
          <Button emphasis="tertiary" size="x-small" onClick={onDismiss}>
            Dismiss
          </Button>
        )}
      </div>
    </div>
  );
}
