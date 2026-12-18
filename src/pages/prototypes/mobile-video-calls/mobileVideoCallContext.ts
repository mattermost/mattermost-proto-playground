import { createContext, useContext } from 'react';
import type { VideoParticipant } from '@/types/videoCall';
import type {
  MobileVideoCallActions,
  MobileVideoCallState,
} from './useMobileVideoCallState';
import type { MobileSelfCamera } from './useMobileSelfCamera';

export interface MobileVideoCallContextValue {
  state: MobileVideoCallState;
  participants: VideoParticipant[];
  actions: MobileVideoCallActions;
  selfCamera: MobileSelfCamera;
}

export const MobileVideoCallContext =
  createContext<MobileVideoCallContextValue | null>(null);

export function useMobileVideoCall(): MobileVideoCallContextValue {
  const ctx = useContext(MobileVideoCallContext);
  if (!ctx) {
    throw new Error(
      'useMobileVideoCall must be used within the MobileVideoCalls prototype',
    );
  }
  return ctx;
}
