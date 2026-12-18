import {
  CallNotice,
  type CallNoticeItem,
} from '../../../video-calls/components/CallNotice';
import styles from './MobileCallNotices.module.scss';

interface MobileCallNoticesProps {
  notices: readonly CallNoticeItem[];
  onDismiss: (id: string) => void;
}

export default function MobileCallNotices({
  notices,
  onDismiss,
}: MobileCallNoticesProps) {
  return (
    <CallNotice
      notices={notices}
      onDismiss={onDismiss}
      appearance="default"
      className={styles['call-notices']}
    />
  );
}
