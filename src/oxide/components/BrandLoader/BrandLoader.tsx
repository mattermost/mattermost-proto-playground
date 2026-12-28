import MattermostIcon from '@mattermost/compass-icons/components/mattermost';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { OnboardingButton } from '../OnboardingButton';
import styles from './BrandLoader.module.scss';

export interface BrandLoaderProps {
  /** "Connecting to {host}…", "Signing in…", "Loading login options…". */
  message: string;
  /** Shows a Cancel link under the message (Connecting). */
  onCancel?: () => void;
  className?: string;
}

/**
 * Full-screen brand loader over the Denim surface (`BrandLoadingView`).
 * Simplified from the shells' logo animation: the mark fades in and a ring
 * turns around it. Show it only for operations over ~300 ms.
 */
export default function BrandLoader({
  message,
  onCancel,
  className,
}: BrandLoaderProps) {
  return (
    <div
      className={[styles['brand-loader'], className].filter(Boolean).join(' ')}
      role="status"
      aria-live="polite"
    >
      <span className={styles['brand-loader__logo']} aria-hidden>
        <span className={styles['brand-loader__ring']} />
        <Icon glyph={<MattermostIcon />} size="52" />
      </span>
      <p className={styles['brand-loader__message']}>{message}</p>
      {onCancel ? (
        <OnboardingButton variant="link" onClick={onCancel}>
          Cancel
        </OnboardingButton>
      ) : null}
    </div>
  );
}
