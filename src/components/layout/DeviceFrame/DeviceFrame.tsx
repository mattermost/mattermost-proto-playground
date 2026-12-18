import { useMemo, type CSSProperties, type ReactNode } from 'react';
import {
  DeviceFrameContext,
  type DeviceFrameContextValue,
  type DeviceFrameFormFactor,
  type DeviceFrameStatusBarStyle,
} from './DeviceFrameContext';
import styles from './DeviceFrame.module.scss';

/** iPhone logical display size (points). */
export const DEVICE_FRAME_WIDTH = 393;
export const DEVICE_FRAME_HEIGHT = 852;

/** Portrait safe-area insets for iPhone 17. */
export const DEVICE_SAFE_TOP = 62;
export const DEVICE_SAFE_BOTTOM = 34;
export const DEVICE_STATUS_BAR_HEIGHT = 54;

/** iPad landscape logical display size (points). */
export const TABLET_FRAME_WIDTH = 1024;
export const TABLET_FRAME_HEIGHT = 768;

/** Landscape safe-area insets for iPad. */
export const TABLET_SAFE_TOP = 24;
export const TABLET_SAFE_BOTTOM = 20;
export const TABLET_STATUS_BAR_HEIGHT = 24;

export interface DeviceFrameProps {
  children?: ReactNode;
  /** Hardware form factor. Defaults to `'phone'`. */
  device?: DeviceFrameFormFactor;
  /** Clock text in the status bar. Defaults to Apple’s demo time. */
  time?: string;
  /**
   * Status bar glyph/text color.
   * `dark` = dark content on a light screen; `light` = light content on a dark screen.
   */
  statusBarStyle?: DeviceFrameStatusBarStyle;
  /**
   * Optional override for the bottom home indicator color.
   * Defaults to `--center-channel-color`; set `'light'` on dark full-bleed
   * screens (e.g. video calls) so the indicator stays legible.
   */
  homeIndicatorStyle?: DeviceFrameStatusBarStyle;
  /**
   * When true (default), children sit in a viewport bounded by `--device-safe-top`
   * and `--device-safe-bottom` so both normal-flow and `position: absolute`
   * overlays stay clear of the status bar and home indicator.
   * Set false for full-bleed scenes that manage safe insets themselves, or keep
   * true and pass `background` for a full-bleed backdrop behind safe content.
   */
  insetContent?: boolean;
  /**
   * Optional full-bleed background layer (`inset: 0`) rendered behind the
   * content container, allowing edge-to-edge video/fills while keeping
   * interactive children inside the safe viewport.
   */
  background?: ReactNode;
  className?: string;
}

function SignalIcon() {
  return (
    <svg
      className={styles['device-frame__status-icon']}
      width="17"
      height="12"
      viewBox="0 0 17 12"
      aria-hidden
    >
      <rect x="0" y="7.5" width="3" height="4.5" rx="0.5" fill="currentColor" />
      <rect x="4.5" y="5" width="3" height="7" rx="0.5" fill="currentColor" />
      <rect x="9" y="2.5" width="3" height="9.5" rx="0.5" fill="currentColor" />
      <rect x="13.5" y="0" width="3" height="12" rx="0.5" fill="currentColor" />
    </svg>
  );
}

function WifiIcon() {
  return (
    <svg
      className={styles['device-frame__status-icon']}
      width="16"
      height="12"
      viewBox="0 0 16 12"
      aria-hidden
    >
      <path
        fill="currentColor"
        d="M8 9.75a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Zm-3.1-2.05a4.4 4.4 0 0 1 6.2 0l-.95.95a3.05 3.05 0 0 0-4.3 0l-.95-.95Zm-2.15-2.15a7.45 7.45 0 0 1 10.5 0l-.95.95a6.1 6.1 0 0 0-8.6 0l-.95-.95Z"
      />
    </svg>
  );
}

function BatteryIcon() {
  return (
    <svg
      className={styles['device-frame__status-icon']}
      width="27"
      height="13"
      viewBox="0 0 27 13"
      aria-hidden
    >
      <rect
        x="0.5"
        y="0.5"
        width="23"
        height="12"
        rx="3.5"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.4"
      />
      <rect x="2" y="2" width="18" height="9" rx="2" fill="currentColor" />
      <path
        fill="currentColor"
        fillOpacity="0.4"
        d="M25 4.5c.8.4 1.3 1.2 1.3 2s-.5 1.6-1.3 2V4.5Z"
      />
    </svg>
  );
}

/**
 * Mobile device chrome for phone (iPhone 17, 393×852) and tablet (iPad, 1024×768)
 * prototypes. Exposes `--device-safe-top`, `--device-safe-bottom`, and
 * `--device-status-bar-height` plus `useDeviceFrame()` for child components.
 */
export default function DeviceFrame({
  children,
  device = 'phone',
  time = '9:41',
  statusBarStyle = 'dark',
  homeIndicatorStyle,
  insetContent = true,
  background,
  className,
}: DeviceFrameProps) {
  const isTablet = device === 'tablet';
  const width = isTablet ? TABLET_FRAME_WIDTH : DEVICE_FRAME_WIDTH;
  const height = isTablet ? TABLET_FRAME_HEIGHT : DEVICE_FRAME_HEIGHT;
  const safeTop = isTablet ? TABLET_SAFE_TOP : DEVICE_SAFE_TOP;
  const safeBottom = isTablet ? TABLET_SAFE_BOTTOM : DEVICE_SAFE_BOTTOM;
  const statusBarHeight = isTablet
    ? TABLET_STATUS_BAR_HEIGHT
    : DEVICE_STATUS_BAR_HEIGHT;

  const contextValue = useMemo<DeviceFrameContextValue>(
    () => ({
      device,
      width,
      height,
      safeTop,
      safeBottom,
      statusBarHeight,
      insetContent,
    }),
    [device, width, height, safeTop, safeBottom, statusBarHeight, insetContent],
  );

  const rootClass = [
    styles['device-frame'],
    styles[`device-frame--${device}`],
    styles[`device-frame--status-${statusBarStyle}`],
    homeIndicatorStyle && styles[`device-frame--home-${homeIndicatorStyle}`],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const rootStyle = {
    '--device-width': `${width}px`,
    '--device-height': `${height}px`,
    '--device-safe-top': `${safeTop}px`,
    '--device-safe-bottom': `${safeBottom}px`,
    '--device-status-bar-height': `${statusBarHeight}px`,
  } as CSSProperties;

  return (
    <DeviceFrameContext.Provider value={contextValue}>
      <div
        className={rootClass}
        data-device={isTablet ? 'ipad' : 'iphone-17'}
        data-device-form-factor={device}
        data-device-inset={insetContent ? 'safe' : 'full-bleed'}
        style={rootStyle}
      >
        <div className={styles['device-frame__chassis']}>
          {!isTablet && (
            <div className={styles['device-frame__buttons']} aria-hidden>
              <span className={styles['device-frame__button-action']} />
              <span className={styles['device-frame__button-volume-up']} />
              <span className={styles['device-frame__button-volume-down']} />
              <span className={styles['device-frame__button-power']} />
            </div>
          )}

          <div className={styles['device-frame__bezel']}>
            <div
              className={styles['device-frame__screen']}
              style={{ width, height }}
            >
              {background != null && (
                <div className={styles['device-frame__background']}>
                  {background}
                </div>
              )}

              <div className={styles['device-frame__status-bar']}>
                <span className={styles['device-frame__time']}>{time}</span>
                <div className={styles['device-frame__status-trailing']}>
                  <SignalIcon />
                  <WifiIcon />
                  <BatteryIcon />
                </div>
              </div>

              {!isTablet && (
                <div
                  className={styles['device-frame__dynamic-island']}
                  aria-hidden
                />
              )}

              <div
                className={[
                  styles['device-frame__content'],
                  insetContent && styles['device-frame__content--inset'],
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {children}
              </div>

              <div
                className={styles['device-frame__home-indicator']}
                aria-hidden
              />
            </div>
          </div>
        </div>
      </div>
    </DeviceFrameContext.Provider>
  );
}
