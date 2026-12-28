import { createContext, useContext } from 'react';

/** Which native shell to draw: Android Compose or iOS SwiftUI. */
export type OxidePlatform = 'android' | 'ios';

/**
 * Network posture as the shells see it. Oxide's core estimates it from link
 * hints and round-trip times (Good / Fair / Congested / Offline) and the
 * shells only render it. Fair looks like Good apart from smaller backfill
 * pages, so the kit offers the three postures that change the UI.
 */
export type OxideNetworkPosture = 'good' | 'congested' | 'offline';

/**
 * Core `FeatureGates` for a posture (adaptive-network.mdc). Components read
 * these instead of guessing link quality, exactly like the shells.
 */
export interface OxideFeatureGates {
  /** Thumbnails and gallery images load without a tap. */
  autoLoadImages: boolean;
  /** Search runs (offline, the Search tab explains why it can't). */
  searchEnabled: boolean;
  /** Open Graph link preview cards. */
  linkPreviews: boolean;
  /** Typing indicators are sent and shown. */
  emitTyping: boolean;
}

export function featureGatesFor(
  posture: OxideNetworkPosture,
  mode: OxideNetworkMode = 'auto',
): OxideFeatureGates {
  // Manual modes pin the gates; Auto follows the measured link.
  const good =
    posture !== 'offline' &&
    (mode === 'full' ||
      mode === 'conservative' ||
      (mode === 'auto' && posture === 'good'));
  return {
    autoLoadImages: good,
    searchEnabled: good,
    linkPreviews: good,
    emitTyping: good,
  };
}

/**
 * User-chosen network mode (Network mode sheet). Manual modes pin the gates
 * and never show a slow-link banner or dot; only Offline still shows.
 */
export type OxideNetworkMode = 'auto' | 'full' | 'conservative' | 'minimal';

/** What the connection banner and dot should show for this posture + mode. */
export function visiblePosture(
  posture: OxideNetworkPosture,
  mode: OxideNetworkMode,
): OxideNetworkPosture {
  if (posture === 'offline') return 'offline';
  return mode === 'auto' ? posture : 'good';
}

export interface OxideContextValue {
  platform: OxidePlatform;
  posture: OxideNetworkPosture;
  /** Posture as the banner and dot show it (manual modes hide slow links). */
  shownPosture: OxideNetworkPosture;
  gates: OxideFeatureGates;
  mode: OxideNetworkMode;
  setMode: (mode: OxideNetworkMode) => void;
  /** Present when the prototype lets screens change the posture (Network mode sheet). */
  setPosture?: (posture: OxideNetworkPosture) => void;
}

export const OxideContext = createContext<OxideContextValue | null>(null);

/** Platform, network posture and feature gates for any Oxide kit component. */
export function useOxide(): OxideContextValue {
  const ctx = useContext(OxideContext);
  if (!ctx) {
    throw new Error('Oxide kit components must render inside <OxideProvider>');
  }
  return ctx;
}
