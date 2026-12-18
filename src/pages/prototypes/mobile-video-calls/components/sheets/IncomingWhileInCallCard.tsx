import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import PhoneIcon from '@mattermost/compass-icons/components/phone';
import styles from './IncomingWhileInCallCard.module.scss';

interface IncomingWhileInCallCardProps {
  callerName: string;
  callerAvatarSrc?: string;
  onDecline: () => void;
  onEndAndAccept: () => void;
}

export default function IncomingWhileInCallCard({
  callerName,
  callerAvatarSrc,
  onDecline,
  onEndAndAccept,
}: IncomingWhileInCallCardProps) {
  return (
    <div className={styles['incoming-card']}>
      <div className={styles['incoming-card__content']}>
        <UserAvatar
          src={callerAvatarSrc}
          alt={callerName}
          size="64"
          className={styles['incoming-card__avatar']}
        />
        <span className={styles['incoming-card__name']}>
          {callerName} is calling
        </span>
        <span className={styles['incoming-card__body']}>
          You&rsquo;re currently in a call. Do you want to end your current call
          and accept?
        </span>
        <div className={styles['incoming-card__actions']}>
          <Button
            emphasis="tertiary"
            destructive
            size="medium"
            leadingIcon={<Icon glyph={<PhoneHangupIcon />} size="20" />}
            onClick={onDecline}
            className={styles['incoming-card__btn']}
          >
            Decline
          </Button>
          <Button
            emphasis="primary"
            size="medium"
            leadingIcon={<Icon glyph={<PhoneIcon />} size="20" />}
            onClick={onEndAndAccept}
            className={styles['incoming-card__btn']}
          >
            End &amp; accept
          </Button>
        </div>
      </div>
    </div>
  );
}
