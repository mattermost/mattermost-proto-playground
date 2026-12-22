import type { CallContext, CallMode, CallPhase } from '@/types/videoCall';

/**
 * Mobile surfaces replace the desktop widget/window split:
 * - `full-screen`: full-screen dark call experience (equivalent to desktop window)
 * - `minimized`: persistent in-app call widget while browsing
 */
export type MobileSurface = 'full-screen' | 'minimized';

export const CONTEXTS: { id: CallContext; label: string }[] = [
  { id: 'dm', label: 'DM' },
  { id: 'gm', label: 'GM' },
  { id: 'channel', label: 'Channel' },
];

export const PHASES: { id: CallPhase; label: string }[] = [
  { id: 'idle', label: 'No call' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'pre-join', label: 'Pre-join' },
  { id: 'calling', label: 'Calling' },
  { id: 'incoming', label: 'Incoming' },
  { id: 'joining', label: 'Joining' },
  { id: 'active', label: 'In call' },
];

export const SURFACES: { id: MobileSurface; label: string }[] = [
  { id: 'full-screen', label: 'Full' },
  { id: 'minimized', label: 'Widget' },
];

export function phaseAvailable(context: CallContext, phase: CallPhase) {
  if (phase === 'calling' || phase === 'incoming' || phase === 'joining') {
    return context === 'dm';
  }
  if (phase === 'ongoing') return context !== 'dm';
  return true;
}

export function phaseAvailableForMode(
  mode: CallMode,
  context: CallContext,
  phase: CallPhase,
) {
  if (mode === 'phone') {
    return (
      context === 'dm' &&
      (phase === 'idle' || phase === 'calling' || phase === 'active')
    );
  }
  return phaseAvailable(context, phase);
}

export function surfaceAvailable(
  phase: CallPhase,
  surface: MobileSurface,
  mode: CallMode = 'video',
): boolean {
  if (mode === 'phone') return surface === 'full-screen';
  if (
    phase === 'idle' ||
    phase === 'ongoing' ||
    phase === 'incoming' ||
    phase === 'joining'
  ) {
    return surface === 'full-screen';
  }
  if (surface === 'minimized') return phase === 'active';
  return surface === 'full-screen';
}

export function mattermostModeFor(features: {
  video: boolean;
  phone: boolean;
}): CallMode {
  return features.video ? 'video' : 'audio';
}
