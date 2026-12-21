import { useCallback, useMemo, useState } from 'react';
import {
  MAX_PARTICIPANTS,
  type CallContext,
  type CallFeatures,
  type CallMode,
  type CallNotice,
  type CallPhase,
  type JoinMode,
  type MediaPrefs,
  type StageView,
  type VideoParticipant,
} from '@/types/videoCall';
import type { DeviceFormFactor } from '@/components/layout/MobileDeviceFrame';
import {
  DM_PEER_ID,
  GROUP_STARTER_ID,
  ONGOING_ELAPSED_MS,
  ROSTER,
  SELF_ID,
  type AudioRoute,
  type CameraFacing,
} from './mobileVideoCallsData';
import {
  mattermostModeFor,
  phaseAvailable,
  phaseAvailableForMode,
  surfaceAvailable,
  type MobileSurface,
} from './mobileVideoCalls.scenes';

export type MobileSheet =
  | 'start-call'
  | 'participants'
  | 'chat'
  | 'reactions'
  | 'devices'
  | 'more'
  | 'info'
  | 'tile-actions'
  | 'leave-host'
  | null;

export type RemoteVideo =
  'on' | 'off' | 'loading' | 'poor' | 'reconnecting' | 'mixed';

export type MyConnection = 'good' | 'poor' | 'reconnecting';

export interface MobileVideoCallState {
  callContext: CallContext;
  features: CallFeatures;
  mode: CallMode;
  skipPreJoin: boolean;
  selfSpeaking: boolean;
  phase: CallPhase;
  surface: MobileSurface;
  joinMode: JoinMode;
  media: MediaPrefs;
  count: number;
  remoteVideo: RemoteVideo;
  connectingVideo: boolean;
  connectingIds: string[];
  myConnection: MyConnection;
  overrides: Record<string, Partial<VideoParticipant>>;
  removedIds: string[];
  view: StageView;
  pinnedId: string | null;
  handRaised: boolean;
  sharing: boolean;
  recording: boolean;
  externalEnabled: boolean;
  notices: CallNotice[];
  callStartedAt: number | null;
  endedDurationSec: number;
  endedAt: number | null;
  recordingsMade: number;
  callerId: string;
  ongoingStartedAt: number;
  groupCount: number;
  missedCall: boolean;
  declinedCall: boolean;
  canceledCall: boolean;
  soundOn: boolean;

  // Mobile-specific state
  formFactor: DeviceFormFactor;
  activeSheet: MobileSheet;
  tileActionTargetId: string | null;
  settingsOpen: boolean;
  cameraFacing: CameraFacing;
  audioRoute: AudioRoute;
  remoteScreenShare: boolean;
  incomingWhileInCall: boolean;
  hudVisible: boolean;
  gridPage: number;
  navScreen: 'home' | 'channel';
}

const DEFAULT_GROUP_COUNT = 4;

const INITIAL_STATE: MobileVideoCallState = {
  features: { video: true, phone: true },
  mode: 'video',
  skipPreJoin: false,
  selfSpeaking: false,
  callContext: 'dm',
  phase: 'idle',
  surface: 'full-screen',
  joinMode: 'start',
  media: { micOn: true, cameraOn: false, useWebcam: false },
  count: 2,
  remoteVideo: 'on',
  connectingVideo: false,
  connectingIds: [],
  myConnection: 'good',
  overrides: {},
  removedIds: [],
  view: 'speaker',
  pinnedId: null,
  handRaised: false,
  sharing: false,
  recording: false,
  externalEnabled: false,
  notices: [],
  callStartedAt: null,
  endedDurationSec: 0,
  endedAt: null,
  recordingsMade: 0,
  callerId: SELF_ID,
  ongoingStartedAt: Date.now() - ONGOING_ELAPSED_MS,
  groupCount: DEFAULT_GROUP_COUNT,
  missedCall: false,
  declinedCall: false,
  canceledCall: false,
  soundOn: true,

  // Mobile defaults
  formFactor: 'phone',
  activeSheet: null,
  tileActionTargetId: null,
  settingsOpen: false,
  cameraFacing: 'front',
  audioRoute: 'speaker',
  remoteScreenShare: false,
  incomingWhileInCall: false,
  hudVisible: true,
  gridPage: 1,
  navScreen: 'home',
};

function clampCount(count: number) {
  return Math.min(MAX_PARTICIPANTS, Math.max(2, Math.round(count)));
}

function countFor(context: CallContext, groupCount: number) {
  return context === 'dm' ? 2 : groupCount;
}

function pinWithin(pinnedId: string | null, count: number) {
  return pinnedId && ROSTER.slice(0, count).some((p) => p.id === pinnedId)
    ? pinnedId
    : null;
}

function joinModeFor(
  context: CallContext,
  fromPhase: CallPhase = 'idle',
  current: JoinMode = 'start',
): JoinMode {
  if (context === 'dm') return 'start';
  if (fromPhase === 'ongoing') return 'join-group';
  if (fromPhase === 'idle') return 'start';
  return current;
}

function releaseCamera(media: MediaPrefs): MediaPrefs {
  return { ...media, cameraOn: false, useWebcam: false };
}

const PER_CALL_RESET: Partial<MobileVideoCallState> = {
  selfSpeaking: false,
  remoteVideo: 'on',
  connectingVideo: false,
  connectingIds: [],
  myConnection: 'good',
  recording: false,
  handRaised: false,
  removedIds: [],
  overrides: {},
  notices: [],
  pinnedId: null,
  activeSheet: null,
  tileActionTargetId: null,
  hudVisible: true,
  gridPage: 1,
  remoteScreenShare: false,
  incomingWhileInCall: false,
};

const CALL_RESET: Partial<MobileVideoCallState> = {
  ...PER_CALL_RESET,
  phase: 'idle',
  surface: 'full-screen',
  sharing: false,
  callStartedAt: null,
  settingsOpen: false,
};

function endCall(
  s: MobileVideoCallState,
  leaving = false,
): MobileVideoCallState {
  const groupOrChannel = s.callContext !== 'dm';
  const continues = groupOrChannel && (leaving || s.callerId !== SELF_ID);
  return {
    ...s,
    ...CALL_RESET,
    mode: mattermostModeFor(s.features),
    phase: continues ? 'ongoing' : 'idle',
    ongoingStartedAt:
      continues && leaving && s.callerId === SELF_ID && s.callStartedAt
        ? s.callStartedAt
        : s.ongoingStartedAt,
    media: releaseCamera(s.media),
  };
}

let noticeSeq = 0;
const MAX_NOTICES = 5;
const PERSISTENT_NOTICE_KINDS: readonly CallNotice['kind'][] = [
  'network',
  'permission',
  'device',
  'recording-started',
];

function trimNotices(list: CallNotice[]): CallNotice[] {
  const out = [...list];
  while (out.length > MAX_NOTICES) {
    const i = out.findIndex((n) => !PERSISTENT_NOTICE_KINDS.includes(n.kind));
    out.splice(i === -1 ? 0 : i, 1);
  }
  return out;
}

const MY_CONNECTION_NOTICE: Record<MyConnection, string | null> = {
  good: null,
  poor: 'Your connection is poor. Video may pause.',
  reconnecting: 'Reconnecting to the call…',
};

export function useMobileVideoCallState() {
  const [state, setState] = useState<MobileVideoCallState>(INITIAL_STATE);

  const patch = useCallback((next: Partial<MobileVideoCallState>) => {
    setState((s) => ({ ...s, ...next }));
  }, []);

  const participants = useMemo<VideoParticipant[]>(() => {
    const present = ROSTER.slice(0, state.count).filter(
      (p) => !state.removedIds.includes(p.id),
    );
    const focusId = present.find((p) => p.id !== SELF_ID)?.id;
    const list = present.map((p) => {
      const merged = { ...p, ...state.overrides[p.id] };
      const cameraAvailable = state.mode === 'video';
      if (p.id === SELF_ID) {
        return {
          ...merged,
          muted: !state.media.micOn,
          talking: state.selfSpeaking && state.media.micOn,
          cameraOn: cameraAvailable && state.media.cameraOn,
          blurBackground: !!state.media.blurBackground,
          handRaised: state.handRaised,
          sharing: state.sharing,
          connection: state.myConnection,
        };
      }
      const focus = p.id === focusId;
      const connection =
        focus &&
        (state.remoteVideo === 'poor' || state.remoteVideo === 'reconnecting')
          ? state.remoteVideo
          : merged.connection;
      if (!cameraAvailable) return { ...merged, connection, cameraOn: false };
      if (
        (focus && (state.remoteVideo === 'loading' || state.connectingVideo)) ||
        state.connectingIds.includes(p.id)
      ) {
        return { ...merged, connection, cameraOn: true, videoLoading: true };
      }
      const remoteIndex = ROSTER.filter((r) => r.id !== SELF_ID).findIndex(
        (r) => r.id === p.id,
      );
      const off =
        state.remoteVideo === 'off' ||
        (state.remoteVideo === 'mixed' && remoteIndex % 2 === 1);
      return off
        ? { ...merged, connection, cameraOn: false }
        : { ...merged, connection };
    });

    let haveSpeaker = state.selfSpeaking && state.media.micOn;
    return list.map((p) => {
      if (p.self || !p.talking) return p;
      if (haveSpeaker) return { ...p, talking: false };
      haveSpeaker = true;
      return p;
    });
  }, [
    state.mode,
    state.selfSpeaking,
    state.count,
    state.removedIds,
    state.overrides,
    state.remoteVideo,
    state.connectingVideo,
    state.connectingIds,
    state.myConnection,
    state.media,
    state.handRaised,
    state.sharing,
  ]);

  const actions = useMemo(
    () => ({
      patch,

      setContext: (context: CallContext) =>
        setState((s) => {
          const keepPhase = phaseAvailableForMode(s.mode, context, s.phase);
          return {
            ...s,
            callContext: context,
            count: countFor(context, s.groupCount),
            pinnedId: pinWithin(s.pinnedId, countFor(context, s.groupCount)),
            joinMode: joinModeFor(context, s.phase, s.joinMode),
            remoteVideo:
              context === 'dm' && s.remoteVideo === 'mixed'
                ? 'on'
                : s.remoteVideo,
            ...(keepPhase
              ? {}
              : {
                  ...CALL_RESET,
                  mode: mattermostModeFor(s.features),
                  media: releaseCamera(s.media),
                }),
          };
        }),

      setPhase: (phase: CallPhase) =>
        setState((s) => {
          if (!phaseAvailable(s.callContext, phase)) return s;
          const mode =
            phase !== 'idle' &&
            phaseAvailableForMode(s.mode, s.callContext, phase)
              ? s.mode
              : mattermostModeFor(s.features);
          const surface = surfaceAvailable(phase, s.surface, mode)
            ? s.surface
            : 'full-screen';
          return {
            ...s,
            ...PER_CALL_RESET,
            mode,
            media: phase === 'idle' ? releaseCamera(s.media) : s.media,
            phase,
            surface,
            joinMode: joinModeFor(s.callContext, s.phase, s.joinMode),
            callStartedAt: phase === 'active' ? Date.now() : null,
            sharing: phase === 'active' ? s.sharing : false,
            missedCall: false,
            declinedCall: false,
            canceledCall: false,
            endedAt: null,
            recordingsMade: 0,
            callerId:
              phase === 'incoming' || phase === 'joining'
                ? DM_PEER_ID
                : phase === 'ongoing'
                  ? GROUP_STARTER_ID
                  : s.phase === 'idle'
                    ? SELF_ID
                    : s.callerId,
          };
        }),

      setSurface: (surface: MobileSurface) =>
        setState((s) =>
          surfaceAvailable(s.phase, surface, s.mode) ? { ...s, surface } : s,
        ),

      setFeatures: (next: Partial<CallFeatures>) =>
        setState((s) => {
          const features = { ...s.features, ...next };
          if (s.mode === 'phone' && !features.phone) {
            return {
              ...endCall(s),
              features,
              mode: mattermostModeFor(features),
            };
          }
          if (s.mode === 'phone') return { ...s, features };
          const mode = mattermostModeFor(features);
          return {
            ...s,
            features,
            mode,
            media: mode === 'audio' ? releaseCamera(s.media) : s.media,
          };
        }),

      setCount: (count: number) =>
        setState((s) => {
          const next = clampCount(count);
          return {
            ...s,
            count: next,
            groupCount: s.callContext === 'dm' ? s.groupCount : next,
            removedIds: [],
            pinnedId: pinWithin(s.pinnedId, next),
          };
        }),

      setFormFactor: (formFactor: DeviceFormFactor) =>
        setState((s) => ({ ...s, formFactor })),

      setTileActionTarget: (tileActionTargetId: string | null) =>
        setState((s) => ({ ...s, tileActionTargetId })),

      setActiveSheet: (activeSheet: MobileSheet) =>
        setState((s) => ({ ...s, activeSheet })),

      setSettingsOpen: (settingsOpen: boolean) =>
        setState((s) => ({ ...s, settingsOpen })),

      setCameraFacing: (cameraFacing: CameraFacing) =>
        setState((s) => ({ ...s, cameraFacing })),

      setAudioRoute: (audioRoute: AudioRoute) =>
        setState((s) => ({ ...s, audioRoute })),

      setNavScreen: (navScreen: 'home' | 'channel') =>
        setState((s) => ({ ...s, navScreen })),

      toggleMic: () =>
        setState((s) => ({
          ...s,
          media: { ...s.media, micOn: !s.media.micOn },
        })),

      setMedia: (next: Partial<MediaPrefs>) =>
        setState((s) => ({
          ...s,
          media: {
            ...s.media,
            ...next,
            ...(s.mode === 'video'
              ? {}
              : { cameraOn: false, useWebcam: false }),
          },
        })),

      toggleCamera: () =>
        setState((s) => {
          if (s.mode !== 'video') return s;
          const cameraOn = !s.media.cameraOn;
          return {
            ...s,
            media: {
              ...s.media,
              cameraOn,
              useWebcam: cameraOn ? true : s.media.useWebcam,
            },
          };
        }),

      toggleHand: () => setState((s) => ({ ...s, handRaised: !s.handRaised })),

      leave: () =>
        setState((s) => ({
          ...endCall(s, true),
          endedDurationSec: s.callStartedAt
            ? Math.max(1, Math.round((Date.now() - s.callStartedAt) / 1000))
            : 0,
          endedAt: s.callStartedAt ? Date.now() : s.endedAt,
        })),

      cancelCall: () =>
        setState((s) =>
          s.phase === 'calling'
            ? { ...endCall(s), canceledCall: true }
            : endCall(s),
        ),

      setSkipPreJoin: (skipPreJoin: boolean) =>
        setState((s) => ({ ...s, skipPreJoin })),

      setSoundOn: (soundOn: boolean) => setState((s) => ({ ...s, soundOn })),

      setRemoteVideo: (remoteVideo: RemoteVideo) =>
        setState((s) => ({ ...s, remoteVideo })),

      setMyConnection: (myConnection: MyConnection) =>
        setState((s) => {
          if (s.myConnection === myConnection) return s;
          const rest = s.notices.filter((n) => n.kind !== 'network');
          const text = MY_CONNECTION_NOTICE[myConnection];
          return {
            ...s,
            myConnection,
            notices: text
              ? trimNotices([
                  ...rest,
                  { id: `notice-${++noticeSeq}`, kind: 'network', text },
                ])
              : rest,
          };
        }),

      setView: (view: StageView) => setState((s) => ({ ...s, view })),

      setPinned: (pinnedId: string | null) =>
        setState((s) => (s.pinnedId === pinnedId ? s : { ...s, pinnedId })),

      setRecording: (recording: boolean) =>
        setState((s) => ({
          ...s,
          recording,
          recordingsMade: recording ? s.recordingsMade : s.recordingsMade,
        })),

      setExternalEnabled: (externalEnabled: boolean) =>
        setState((s) => ({ ...s, externalEnabled })),

      setSelfSpeaking: (selfSpeaking: boolean) =>
        setState((s) => ({ ...s, selfSpeaking })),

      setSharing: (sharing: boolean) => setState((s) => ({ ...s, sharing })),

      removeParticipant: (id: string) =>
        setState((s) => ({
          ...s,
          removedIds: s.removedIds.includes(id)
            ? s.removedIds
            : [...s.removedIds, id],
        })),

      muteParticipant: (id: string) =>
        setState((s) => ({
          ...s,
          overrides: {
            ...s.overrides,
            [id]: { ...s.overrides[id], muted: true },
          },
        })),

      setRemoteScreenShare: (remoteScreenShare: boolean) =>
        setState((s) => ({ ...s, remoteScreenShare })),

      setIncomingWhileInCall: (incomingWhileInCall: boolean) =>
        setState((s) => ({ ...s, incomingWhileInCall })),

      setHudVisible: (hudVisible: boolean) =>
        setState((s) => ({ ...s, hudVisible })),

      setGridPage: (gridPage: number) => setState((s) => ({ ...s, gridPage })),

      pushNotice: (notice: Omit<CallNotice, 'id'>) =>
        setState((s) => ({
          ...s,
          notices: trimNotices([
            ...s.notices,
            { ...notice, id: `notice-${++noticeSeq}` },
          ]),
        })),

      dismissNotice: (id: string) =>
        setState((s) => ({
          ...s,
          notices: s.notices.filter((n) => n.id !== id),
        })),

      /**
       * Open decision (noted in plan): all call types go to full-screen on
       * initiation, following Phase 1 answer-intent spec (4828626953) rather
       * than 4653645825 which scopes this to DM only.
       */
      startCall: (opts?: {
        audioOnly?: boolean;
        video?: boolean;
        phone?: boolean;
      }) =>
        setState((s) => {
          if (opts?.phone) {
            if (!s.features.phone || s.callContext !== 'dm') return s;
            return {
              ...s,
              ...PER_CALL_RESET,
              mode: 'phone',
              phase: 'calling',
              surface: 'full-screen',
              joinMode: 'start',
              missedCall: false,
              declinedCall: false,
              canceledCall: false,
              endedDurationSec: 0,
              endedAt: null,
              recordingsMade: 0,
              callerId: SELF_ID,
              navScreen: 'channel',
              media: releaseCamera(s.media),
            };
          }
          const mode = mattermostModeFor(s.features);
          // Google Meet mobile pattern: 1:1 (DM) calls go directly to ringing
          // with no pre-join screen. Channel/GM calls show a pre-join lobby
          // first (unless skipPreJoin is explicitly enabled in the chrome).
          const skip =
            s.phase !== 'ongoing' && (s.callContext === 'dm' || s.skipPreJoin);
          const media =
            opts?.audioOnly || mode === 'audio'
              ? releaseCamera(s.media)
              : opts?.video
                ? { ...s.media, cameraOn: true, useWebcam: true }
                : s.media;
          if (skip) {
            const dm = s.callContext === 'dm';
            return {
              ...s,
              ...PER_CALL_RESET,
              mode,
              phase: dm ? 'calling' : 'active',
              surface: 'full-screen',
              joinMode: dm ? 'start' : 'join-group',
              missedCall: false,
              declinedCall: false,
              canceledCall: false,
              endedDurationSec: 0,
              endedAt: null,
              recordingsMade: 0,
              callStartedAt: dm ? null : Date.now(),
              callerId: SELF_ID,
              navScreen: 'channel',
              media,
            };
          }
          return {
            ...s,
            ...PER_CALL_RESET,
            mode,
            phase: 'pre-join',
            surface: 'full-screen',
            joinMode: s.phase === 'ongoing' ? 'join-group' : 'start',
            missedCall: false,
            declinedCall: false,
            canceledCall: false,
            endedDurationSec: 0,
            endedAt: null,
            recordingsMade: 0,
            callerId: SELF_ID,
            navScreen: 'channel',
            media,
          };
        }),

      /**
       * Confirm the pre-join lobby and advance to the calling / joining phase.
       * DM: phase → 'calling' (rings the peer).
       * GM / Channel: phase → 'joining' (brief connecting screen → active).
       * No-op when not in pre-join.
       */
      confirmPreJoin: () =>
        setState((s) => {
          if (s.phase !== 'pre-join') return s;
          const dm = s.callContext === 'dm';
          return {
            ...s,
            ...PER_CALL_RESET,
            phase: dm ? 'calling' : 'joining',
            callStartedAt: dm ? null : Date.now(),
          };
        }),

      /** Accept incoming ring — skips pre-join (open decision: pre-join kept for join-ongoing). */
      accept: (opts?: { audioOnly?: boolean }) =>
        setState((s) => ({
          ...s,
          phase: 'joining',
          surface: 'full-screen',
          media: opts?.audioOnly ? { ...s.media, cameraOn: false } : s.media,
        })),

      /** Joining completed; transition to active. */
      joined: () =>
        setState((s) =>
          s.phase === 'joining'
            ? { ...s, phase: 'active', callStartedAt: Date.now() }
            : s,
        ),

      /** Decline an incoming ring — returns to chat with a declined-call post. */
      decline: () => setState((s) => ({ ...endCall(s), declinedCall: true })),

      /** Incoming call rang out without answer (30s timeout). */
      missIncoming: () =>
        setState((s) => ({ ...endCall(s), missedCall: true })),

      reset: () => setState(INITIAL_STATE),
    }),
    [patch],
  );

  return { state, participants, actions };
}

export type MobileVideoCallActions = ReturnType<
  typeof useMobileVideoCallState
>['actions'];
