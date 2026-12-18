import {
  CallNotice,
  type CallNoticeItem,
} from '../../../video-calls/components/CallNotice';
import styles from './MobileCallNotices.module.scss';

interface MobileCallNoticesProps {
  notices: readonly CallNoticeItem[];
  onDismiss: (id: string) => void;
  /** Bottom offset in px — keeps notices above the controls bar. */
  bottomOffset?: number;
}

export default function MobileCallNotices({
  notices,
  onDismiss,
  bottomOffset = 0,
}: MobileCallNoticesProps) {
  return (
    <div
      className={styles['call-notices']}
      style={{ bottom: `${bottomOffset}px` }}
    >
      <CallNotice
        notices={notices}
        onDismiss={onDismiss}
        appearance="default"
      />
    </div>
  );
}
