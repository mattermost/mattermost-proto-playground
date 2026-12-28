import type { ReactNode } from 'react';
import { DeviceFrame } from '@mattermost/compass-proto';
import { useOxide } from '../../OxideProvider';
import { AndroidFrame } from '../AndroidFrame';
import styles from './OxidePhone.module.scss';

export type OxideSystemBarStyle = 'light' | 'dark';

export interface OxidePhoneProps {
  children?: ReactNode;
  /**
   * Status bar icons: `light` over a dark screen top (Home header, onboarding),
   * `dark` over a light one (Activity, Saved, You on light themes).
   */
  statusBarStyle?: OxideSystemBarStyle;
  /** Android gesture handle colour; `light` over a dark screen bottom. */
  navBarStyle?: OxideSystemBarStyle;
  /** Status bar clock. */
  time?: string;
}

/**
 * The phone an Oxide prototype runs in: an Android frame or the iPhone
 * `DeviceFrame`, picked from the provider's platform. Content is full-bleed;
 * screens pad themselves with `--device-safe-top` / `--device-safe-bottom`.
 * The screen is the overlay root, so sheets and drawers stay inside it.
 */
export default function OxidePhone({
  children,
  statusBarStyle = 'light',
  navBarStyle = 'dark',
  time,
}: OxidePhoneProps) {
  const { platform } = useOxide();
  const app = <div className={styles['oxide-phone']}>{children}</div>;

  if (platform === 'ios') {
    return (
      <DeviceFrame
        insetContent={false}
        statusBarStyle={statusBarStyle}
        time={time}
      >
        {app}
      </DeviceFrame>
    );
  }

  return (
    <AndroidFrame
      statusBarStyle={statusBarStyle}
      navBarStyle={navBarStyle}
      time={time}
    >
      {app}
    </AndroidFrame>
  );
}
