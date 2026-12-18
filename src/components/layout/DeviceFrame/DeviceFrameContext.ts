import { createContext, useContext } from 'react';

export type DeviceFrameFormFactor = 'phone' | 'tablet';
export type DeviceFrameStatusBarStyle = 'dark' | 'light';

export interface DeviceFrameContextValue {
  device: DeviceFrameFormFactor;
  width: number;
  height: number;
  safeTop: number;
  safeBottom: number;
  statusBarHeight: number;
  insetContent: boolean;
}

export const DeviceFrameContext = createContext<DeviceFrameContextValue | null>(
  null,
);

/**
 * Returns the enclosing `DeviceFrame` form factor and safe-area metrics,
 * or `null` when rendered outside a `DeviceFrame`.
 */
export function useDeviceFrame(): DeviceFrameContextValue | null {
  return useContext(DeviceFrameContext);
}
