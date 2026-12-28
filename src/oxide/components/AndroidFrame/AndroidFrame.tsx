import { useState, type CSSProperties, type ReactNode } from 'react';
import { OverlayRootProvider } from '@mattermost/compass-proto';
import styles from './AndroidFrame.module.scss';

/**
 * Android phone logical display (dp) — Pixel-class 20:9 portrait.
 * Prototype-only: `DeviceFrame` in compass-proto is iPhone-only, and Oxide
 * ships an Android-first Compose shell, so this frame stays with the prototype.
 */
export const ANDROID_FRAME_WIDTH = 412;
export const ANDROID_FRAME_HEIGHT = 892;
/** Status bar (edge-to-edge: app content draws behind it). */
export const ANDROID_SAFE_TOP = 32;
/** Gesture navigation bar. */
export const ANDROID_SAFE_BOTTOM = 20;

export type AndroidFrameStatusBarStyle = 'dark' | 'light';

export interface AndroidFrameProps {
  children?: ReactNode;
  time?: string;
  /** `light` = light icons for a dark screen top; `dark` = dark icons. */
  statusBarStyle?: AndroidFrameStatusBarStyle;
  /** `light` = light gesture handle for a dark screen bottom. */
  navBarStyle?: AndroidFrameStatusBarStyle;
  className?: string;
}

function SignalIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      <path d="M13 1v12H1L13 1Z" fill="currentColor" />
    </svg>
  );
}

function WifiIcon() {
  return (
    <svg width="16" height="13" viewBox="0 0 16 13" aria-hidden>
      <path
        d="M8 12.5 0.2 3.6A11.5 11.5 0 0 1 8 .5c2.9 0 5.6 1.1 7.8 3.1L8 12.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

function BatteryIcon() {
  return (
    <svg width="9" height="15" viewBox="0 0 9 15" aria-hidden>
      <rect x="2.5" y="0" width="4" height="2" rx="0.5" fill="currentColor" />
      <rect
        x="0"
        y="1.5"
        width="9"
        height="13.5"
        rx="1.5"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Android device chrome: punch-hole camera, edge-to-edge status bar and a
 * gesture handle. Like `DeviceFrame`, the screen is the overlay root, so
 * sheets, drawers and menus stage inside it.
 */
export default function AndroidFrame({
  children,
  time = '9:41',
  statusBarStyle = 'light',
  navBarStyle = 'dark',
  className,
}: AndroidFrameProps) {
  const [screen, setScreen] = useState<HTMLDivElement | null>(null);

  const rootStyle = {
    '--device-width': `${ANDROID_FRAME_WIDTH}px`,
    '--device-height': `${ANDROID_FRAME_HEIGHT}px`,
    '--device-safe-top': `${ANDROID_SAFE_TOP}px`,
    '--device-safe-bottom': `${ANDROID_SAFE_BOTTOM}px`,
    '--device-status-bar-height': `${ANDROID_SAFE_TOP}px`,
  } as CSSProperties;

  return (
    <div
      className={[
        styles['android-frame'],
        styles[`android-frame--status-${statusBarStyle}`],
        styles[`android-frame--nav-${navBarStyle}`],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      data-device="android"
      style={rootStyle}
    >
      <div className={styles['android-frame__chassis']}>
        <span className={styles['android-frame__button-power']} aria-hidden />
        <span className={styles['android-frame__button-volume']} aria-hidden />
        <div
          className={styles['android-frame__screen']}
          ref={setScreen}
          style={{ width: ANDROID_FRAME_WIDTH, height: ANDROID_FRAME_HEIGHT }}
        >
          <OverlayRootProvider root={screen}>
            <div className={styles['android-frame__status-bar']}>
              <span className={styles['android-frame__time']}>{time}</span>
              <span className={styles['android-frame__camera']} aria-hidden />
              <span className={styles['android-frame__status-icons']}>
                <WifiIcon />
                <SignalIcon />
                <BatteryIcon />
              </span>
            </div>
            <div className={styles['android-frame__content']}>{children}</div>
            <div className={styles['android-frame__gesture-bar']} aria-hidden>
              <span className={styles['android-frame__gesture-handle']} />
            </div>
          </OverlayRootProvider>
        </div>
      </div>
    </div>
  );
}
