/**
 * Playground-local extension of the compass-proto DeviceFrame.
 * Adds tablet (iPad landscape) form factor that the published component does
 * not yet support, and an 'auto' status-bar-style that follows the active theme.
 *
 * Phone rendering delegates entirely to the compass-proto DeviceFrame.
 * Tablet rendering uses a lightweight custom frame with equivalent CSS variables.
 */
import type { CSSProperties, ReactNode } from 'react';
import { DeviceFrame } from '@mattermost/compass-proto';

export type DeviceFormFactor = 'phone' | 'tablet';
export type MobileDeviceFrameStatusBarStyle = 'auto' | 'dark' | 'light';

/** iPad landscape logical display size (points). */
export const TABLET_FRAME_WIDTH = 1024;
export const TABLET_FRAME_HEIGHT = 768;

/** iPad landscape safe-area insets. */
export const TABLET_SAFE_TOP = 24;
export const TABLET_SAFE_BOTTOM = 20;
export const TABLET_STATUS_BAR_HEIGHT = 24;

export interface MobileDeviceFrameProps {
  children?: ReactNode;
  time?: string;
  statusBarStyle?: MobileDeviceFrameStatusBarStyle;
  insetContent?: boolean;
  formFactor?: DeviceFormFactor;
  className?: string;
}

/** Minimal iPad landscape chrome — a thin bezel around a 1024×768 screen. */
function TabletFrame({
  children,
  insetContent = true,
  className,
}: {
  children?: ReactNode;
  insetContent?: boolean;
  className?: string;
}) {
  const outerStyle: CSSProperties = {
    display: 'inline-flex',
    flexDirection: 'column',
    alignItems: 'center',
    flexShrink: 0,
  };

  const bezelStyle: CSSProperties = {
    padding: 12,
    background:
      'linear-gradient(160deg, #3a3a3c 0%, #1c1c1e 42%, #0a0a0a 100%)',
    borderRadius: 32,
    boxShadow:
      'inset 0 0 0 1px rgba(255,255,255,0.08), 0 24px 48px rgba(0,0,0,0.28)',
  };

  const screenVars = {
    '--device-width': `${TABLET_FRAME_WIDTH}px`,
    '--device-height': `${TABLET_FRAME_HEIGHT}px`,
    '--device-safe-top': `${TABLET_SAFE_TOP}px`,
    '--device-safe-bottom': `${TABLET_SAFE_BOTTOM}px`,
    '--device-status-bar-height': `${TABLET_STATUS_BAR_HEIGHT}px`,
  } as CSSProperties;

  const screenStyle: CSSProperties = {
    ...screenVars,
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 20,
    backgroundColor: 'var(--center-channel-bg)',
    color: 'var(--center-channel-color)',
    width: TABLET_FRAME_WIDTH,
    height: TABLET_FRAME_HEIGHT,
    isolation: 'isolate',
  };

  const contentStyle: CSSProperties = {
    position: 'absolute',
    inset: 0,
    zIndex: 1,
    overflow: 'auto',
    display: 'flex',
    flexDirection: 'column',
    boxSizing: 'border-box',
    ...(insetContent
      ? {
          paddingTop: TABLET_STATUS_BAR_HEIGHT,
          paddingBottom: TABLET_SAFE_BOTTOM,
        }
      : {}),
  };

  return (
    <div style={outerStyle} className={className}>
      <div style={bezelStyle}>
        <div style={screenStyle}>
          <div style={contentStyle}>{children}</div>
        </div>
      </div>
    </div>
  );
}

/**
 * Drop-in replacement for `DeviceFrame` that adds `formFactor='tablet'` and
 * `statusBarStyle='auto'` on top of the published compass-proto component.
 */
export default function MobileDeviceFrame({
  children,
  time,
  statusBarStyle = 'auto',
  insetContent = true,
  formFactor = 'phone',
  className,
}: MobileDeviceFrameProps) {
  if (formFactor === 'tablet') {
    return (
      <TabletFrame insetContent={insetContent} className={className}>
        {children}
      </TabletFrame>
    );
  }

  // 'auto' isn't supported by the published component; map it to 'dark'
  // (the light sidebar background) since the call overlay always uses 'light'
  // and 'auto' is only used by the base app which is on a light background.
  const resolvedStyle = statusBarStyle === 'auto' ? 'dark' : statusBarStyle;

  return (
    <DeviceFrame
      time={time}
      statusBarStyle={resolvedStyle}
      insetContent={insetContent}
      className={className}
    >
      {children}
    </DeviceFrame>
  );
}
