import { useCallback, useEffect, useRef } from 'react';
import type { MediaPrefs } from '@/types/videoCall';
import { useLocalCamera } from '../video-calls/hooks/useLocalCamera';
import { useMediaDevices } from '../video-calls/hooks/useMediaDevices';
import type { MobileVideoCallActions } from './useMobileVideoCallState';

export interface MobileSelfCamera {
  stream: MediaStream | null;
  status: ReturnType<typeof useLocalCamera>['status'];
  toggle: () => void;
  retry: () => void;
}

/**
 * Self-camera lifecycle for the mobile prototype.
 * Reuses the same underlying hooks as the desktop video-calls prototype,
 * adapting them to the mobile state/actions API. Opt-in only: nothing is
 * requested until the user turns the camera on.
 */
export function useMobileSelfCamera(
  media: MediaPrefs,
  actions: MobileVideoCallActions,
): MobileSelfCamera {
  const devices = useMediaDevices({ enabled: media.useWebcam });
  const realCameraId = devices.cameras.some(
    (c) => c.deviceId === media.cameraDeviceId,
  )
    ? media.cameraDeviceId
    : undefined;

  const camera = useLocalCamera({
    enabled: media.useWebcam && media.cameraOn,
    deviceId: realCameraId,
  });

  const lastStatus = useRef(camera.status);
  useEffect(() => {
    if (lastStatus.current === camera.status) return;
    lastStatus.current = camera.status;
    if (camera.status === 'denied') {
      actions.setMedia({ cameraOn: false });
      actions.pushNotice({
        kind: 'permission',
        text: 'Camera access was blocked. Allow it in your browser settings.',
      });
    } else if (camera.status === 'unavailable') {
      actions.setMedia({ cameraOn: false });
      actions.pushNotice({
        kind: 'device',
        text: camera.error ?? 'Your camera is unavailable.',
      });
    }
  }, [camera.status, camera.error, actions]);

  const toggle = useCallback(() => {
    if (media.cameraOn) {
      actions.setMedia({ cameraOn: false });
    } else {
      actions.setMedia({ cameraOn: true, useWebcam: true });
    }
  }, [media.cameraOn, actions]);

  return {
    stream: camera.stream,
    status: camera.status,
    toggle,
    retry: camera.retry,
  };
}
