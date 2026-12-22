import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useExitAnimation } from '@/hooks/useExitAnimation';
import MobileDeviceFrame from '@/components/layout/MobileDeviceFrame';
import SceneSwitcher from '@/components/navigation/SceneSwitcher/SceneSwitcher';
import { usePrototypeChrome } from '@/contexts/PrototypeChromeContext';
import type { CallContext, CallPhase } from '@/types/videoCall';
import ParticipantCountControl from '../video-calls/chrome/ParticipantCountControl';
import {
  playSound,
  stopSound,
  setSoundsEnabled,
} from '../video-calls/callSounds';
import FormFactorControl from './chrome/FormFactorControl';
import { MobileVideoCallContext } from './mobileVideoCallContext';
import {
  CONTEXTS,
  PHASES,
  SURFACES,
  phaseAvailableForMode,
  surfaceAvailable,
  type MobileSurface,
} from './mobileVideoCalls.scenes';
import { useMobileVideoCallState } from './useMobileVideoCallState';
import { useMobileSelfCamera } from './useMobileSelfCamera';
import HomeTabScene from './scenes/HomeTabScene';
import ConversationScene from './scenes/ConversationScene';
import PreJoinScene from './scenes/PreJoinScene';
import CallingScene from './scenes/CallingScene';
import IncomingCallScene from './scenes/IncomingCallScene';
import JoiningScene from './scenes/JoiningScene';
import ActiveCallScene from './scenes/ActiveCallScene';
import ScreenShareViewScene from './scenes/ScreenShareViewScene';
import MobileCallWidget from './components/MobileCallWidget/MobileCallWidget';
import { ROSTER, DM_PEER_ID, CLIPS } from './mobileVideoCallsData';
import styles from './MobileVideoCalls.module.scss';

function frameOuterSize(formFactor: 'phone' | 'tablet') {
  const bezel = formFactor === 'tablet' ? 12 : 9;
  const w =
    (formFactor === 'tablet' ? 1024 : 393) +
    bezel * 2 +
    (formFactor === 'phone' ? 6 : 0);
  const h = (formFactor === 'tablet' ? 768 : 852) + bezel * 2;
  return { w, h };
}

function useScaleToFit(formFactor: 'phone' | 'tablet') {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const measure = useCallback(() => {
    const el = wrapperRef.current?.parentElement;
    if (!el) return;

    const cs = getComputedStyle(el);
    const availW =
      el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const availH =
      el.clientHeight -
      parseFloat(cs.paddingTop) -
      parseFloat(cs.paddingBottom);

    const { w: outerW, h: outerH } = frameOuterSize(formFactor);
    const next = Math.min(1, availW / outerW, availH / outerH);
    setScale((prev) => (Math.abs(prev - next) > 0.005 ? next : prev));
  }, [formFactor]);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (wrapperRef.current?.parentElement) {
      ro.observe(wrapperRef.current.parentElement);
    }
    return () => ro.disconnect();
  }, [measure]);

  return { wrapperRef, scale };
}

export default function MobileVideoCalls() {
  const { setCenterSlot, setStartSlot } = usePrototypeChrome();
  const { state, participants, actions } = useMobileVideoCallState();
  const selfCamera = useMobileSelfCamera(state.media, actions);
  const {
    callContext,
    phase,
    surface,
    count,
    mode,
    formFactor,
    navScreen,
    sharing,
    media,
    callStartedAt,
  } = state;

  const { wrapperRef, scale } = useScaleToFit(formFactor);

  // Sync soundOn toggle with callSounds module
  useEffect(() => {
    setSoundsEnabled(state.soundOn);
  }, [state.soundOn]);

  // Play / stop sounds on phase transitions
  const prevPhaseRef = useRef<CallPhase>(phase);
  useEffect(() => {
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = phase;
    if (prev === phase) return;

    switch (phase) {
      case 'calling':
        playSound('ring-outgoing', { loop: true });
        break;
      case 'incoming':
        playSound('ring-incoming', { loop: true });
        break;
      case 'joining':
        stopSound();
        break;
      case 'active':
        stopSound();
        playSound('join-self');
        break;
      case 'idle':
      case 'ongoing':
        if (prev === 'active') playSound('leave');
        else stopSound();
        break;
      case 'pre-join':
        stopSound();
        break;
    }
  }, [phase]);

  // Start slot: form factor toggle
  useEffect(() => {
    setStartSlot(
      <FormFactorControl value={formFactor} onChange={actions.setFormFactor} />,
    );
    return () => setStartSlot(null);
  }, [formFactor, actions, setStartSlot]);

  // Center slot: scene switchers
  useEffect(() => {
    setCenterSlot(
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-xs)',
        }}
      >
        <SceneSwitcher
          scenes={CONTEXTS}
          activeId={callContext}
          onChange={(id) => actions.setContext(id as CallContext)}
          ariaLabel="Conversation"
        />
        <SceneSwitcher
          scenes={PHASES.map((p) => ({
            ...p,
            disabled: !phaseAvailableForMode(mode, callContext, p.id),
          }))}
          activeId={phase}
          onChange={(id) => actions.setPhase(id as CallPhase)}
          ariaLabel="Call phase"
        />
        <SceneSwitcher
          scenes={SURFACES.map((s) => ({
            ...s,
            disabled: !surfaceAvailable(phase, s.id, mode),
          }))}
          activeId={surface}
          onChange={(id) => actions.setSurface(id as MobileSurface)}
          ariaLabel="Call surface"
        />
        <ParticipantCountControl
          count={count}
          onChange={actions.setCount}
          disabled={callContext === 'dm'}
        />
      </div>,
    );
    return () => setCenterSlot(null);
  }, [callContext, phase, surface, count, mode, actions, setCenterSlot]);

  const ctxValue = useMemo(
    () => ({ state, participants, actions, selfCamera }),
    [state, participants, actions, selfCamera],
  );

  const showCallOverlay =
    phase !== 'idle' && phase !== 'ongoing' && surface === 'full-screen';
  const showWidget = phase === 'active' && surface === 'minimized';

  const { rendered: overlayRendered, exiting: overlayExiting } =
    useExitAnimation(showCallOverlay, 300);
  const { rendered: widgetRendered, exiting: widgetExiting } = useExitAnimation(
    showWidget,
    400,
  );
  const channelOpen = navScreen === 'channel';

  const dmPeer = ROSTER.find((p) => p.id === DM_PEER_ID);
  const isTablet = formFactor === 'tablet';

  const { w: outerW, h: outerH } = frameOuterSize(formFactor);
  const marginH = ((scale - 1) * outerH) / 2;
  const marginW = ((scale - 1) * outerW) / 2;

  return (
    <MobileVideoCallContext.Provider value={ctxValue}>
      <div className={styles['mobile-video-calls']}>
        <div
          ref={wrapperRef}
          className={styles['mobile-video-calls__scale-wrapper']}
          style={{
            transform: `scale(${scale})`,
            margin: `${marginH}px ${marginW}px`,
          }}
        >
          <MobileDeviceFrame
            formFactor={formFactor}
            insetContent={false}
            statusBarStyle="light"
          >
            <div
              className={styles['mobile-video-calls__app-layer']}
              data-widget-container
            >
              {isTablet ? (
                /* ── Tablet: permanent split-view ── */
                <>
                  <div className={styles['mobile-video-calls__tablet-sidebar']}>
                    <HomeTabScene />
                  </div>
                  <div className={styles['mobile-video-calls__tablet-content']}>
                    <ConversationScene hideBack={true} />
                  </div>
                </>
              ) : (
                /* ── Phone: single-pane slide navigation ── */
                <div className={styles['mobile-video-calls__nav-stack']}>
                  <div
                    className={[
                      styles['mobile-video-calls__layer'],
                      styles['mobile-video-calls__home-layer'],
                      channelOpen &&
                        styles['mobile-video-calls__home-layer--behind'],
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-hidden={channelOpen}
                  >
                    <HomeTabScene />
                  </div>
                  <div
                    className={[
                      styles['mobile-video-calls__layer'],
                      styles['mobile-video-calls__channel-layer'],
                      channelOpen &&
                        styles['mobile-video-calls__channel-layer--open'],
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-hidden={!channelOpen}
                  >
                    <ConversationScene />
                  </div>
                </div>
              )}

              {overlayRendered && (
                <div
                  className={[
                    styles['mobile-video-calls__call-overlay'],
                    overlayExiting &&
                      styles['mobile-video-calls__call-overlay--exiting'],
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <CallOverlayRouter phase={phase} sharing={sharing} />
                </div>
              )}
              {widgetRendered && (
                <div
                  className={[
                    styles['mobile-video-calls__widget-wrap'],
                    widgetExiting &&
                      styles['mobile-video-calls__widget-wrap--exiting'],
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <MobileCallWidget
                    mode={mode}
                    micOn={media.micOn}
                    cameraOn={media.cameraOn}
                    callStartedAt={callStartedAt}
                    remoteParticipantName={dmPeer?.name}
                    remoteAvatarSrc={dmPeer?.avatarSrc}
                    remoteClipSrc={
                      dmPeer?.clipId ? CLIPS[dmPeer.clipId]?.src : undefined
                    }
                    remoteClipPoster={
                      dmPeer?.clipId ? CLIPS[dmPeer.clipId]?.poster : undefined
                    }
                    onExpand={() => actions.setSurface('full-screen')}
                    onLeave={actions.leave}
                    onMicToggle={actions.toggleMic}
                    onCameraToggle={actions.toggleCamera}
                  />
                </div>
              )}
            </div>
          </MobileDeviceFrame>
        </div>
      </div>
    </MobileVideoCallContext.Provider>
  );
}

function CallOverlayRouter({
  phase,
  sharing,
}: {
  phase: CallPhase;
  sharing: boolean;
}) {
  switch (phase) {
    case 'pre-join':
      return <PreJoinScene />;
    case 'calling':
      return <CallingScene />;
    case 'incoming':
      return <IncomingCallScene />;
    case 'joining':
      return <JoiningScene />;
    case 'active':
      return sharing ? <ScreenShareViewScene /> : <ActiveCallScene />;
    default:
      return null;
  }
}
