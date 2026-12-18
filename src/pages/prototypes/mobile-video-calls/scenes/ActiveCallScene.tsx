import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useVoiceActivity } from '../../video-calls/hooks/useVoiceActivity';
import MobileModalStage from '@/components/layout/MobileModalStage';
import { useCallTimer } from '../../video-calls/hooks/useCallTimer';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import { ROSTER, SELF_ID, DM_PEER_ID, CLIPS } from '../mobileVideoCallsData';
import type { CallNoticeItem } from '../../video-calls/components/CallNotice';
import MobileCallHeader from '../components/MobileCallHeader/MobileCallHeader';
import MobileCallControlsBar from '../components/MobileCallControlsBar/MobileCallControlsBar';
import MobileVideoStage from '../components/MobileVideoStage/MobileVideoStage';
import MobileAudioRoom from '../components/MobileAudioRoom/MobileAudioRoom';
import MobileReactionBurst from '../components/MobileReactionBurst/MobileReactionBurst';
import MobileCallNotices from '../components/MobileCallNotices/MobileCallNotices';
import IncomingWhileInCallCard from '../components/sheets/IncomingWhileInCallCard';
import LeaveHostSheet from '../components/sheets/LeaveHostSheet';
import TileActionSheet from '../components/sheets/TileActionSheet';
import ReactionsSheet from '../components/sheets/ReactionsSheet';
import DevicePickerSheet from '../components/sheets/DevicePickerSheet';
import CallMoreSheet from '../components/sheets/CallMoreSheet';
import ParticipantsSheet from '../components/sheets/ParticipantsSheet';
import CallChatSheet from '../components/sheets/CallChatSheet';
import MobileCallSettingsModal from '../components/sheets/MobileCallSettingsModal';
import styles from './ActiveCallScene.module.scss';

const REACTION_MS = 2500;

// Match --device-safe-top / --device-safe-bottom CSS variable defaults.
// Tiles never extend behind the OS status bar or home indicator.
const SAFE_TOP = 62;
const SAFE_BOTTOM = 34;
// Extra breathing room below the last tile (--spacing-m = 16px).
const STAGE_BOTTOM_PAD = 16;

/** Listens to the mic stream and updates self-speaking state in real time. */
function SelfVoiceActivity() {
  const { state, actions, selfCamera } = useMobileVideoCall();
  const enabled = state.phase === 'active' && state.media.micOn;
  useVoiceActivity({
    stream: selfCamera.stream,
    enabled: enabled && !!selfCamera.stream,
    onChange: actions.setSelfSpeaking,
  });
  return null;
}

const byId = (id: string) => ROSTER.find((p) => p.id === id) ?? ROSTER[0];

export default function ActiveCallScene() {
  const { state, participants, actions, selfCamera } = useMobileVideoCall();
  const {
    mode,
    callContext,
    view,
    sharing: isSharing,
    pinnedId,
    recording,
    externalEnabled,
    handRaised,
    media,
    audioRoute,
    cameraFacing,
    formFactor,
    activeSheet,
    settingsOpen,
    tileActionTargetId,
    incomingWhileInCall,
    gridPage,
    notices,
    callStartedAt,
    skipPreJoin,
    soundOn,
  } = state;

  const { label: elapsedLabel } = useCallTimer(callStartedAt);

  // ── HUD visibility (manual tap-to-toggle only, no auto-hide) ──────────────
  const [hudVisible, setHudVisible] = useState(true);

  // Measure overlay heights for tile insets (runs before paint)
  const headerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const [insets, setInsets] = useState({ top: 0, bottom: 0 });

  useLayoutEffect(() => {
    const measure = () => {
      setInsets({
        top: headerRef.current?.offsetHeight ?? 0,
        bottom: controlsRef.current?.offsetHeight ?? 0,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (headerRef.current) ro.observe(headerRef.current);
    if (controlsRef.current) ro.observe(controlsRef.current);
    return () => ro.disconnect();
  }, []);

  // Canvas tap: interactive element or PiP → no-op; empty stage area → toggle HUD
  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      if (target.closest('button, [role="button"], a')) return;
      if (target.closest('[data-pip-no-hud]')) return;
      setHudVisible((v) => !v);
    },
    [],
  );

  // Show HUD whenever a sheet opens
  useEffect(() => {
    if (activeSheet || settingsOpen) setHudVisible(true);
  }, [activeSheet, settingsOpen]);

  // ── Reaction burst ────────────────────────────────────────────────────────
  const [burst, setBurst] = useState<{ emoji: string; key: number } | null>(
    null,
  );
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const triggerReaction = useCallback(
    (emoji: string) => {
      clearTimeout(reactionTimer.current);
      setBurst((prev) => ({ emoji, key: (prev?.key ?? 0) + 1 }));
      actions.pushNotice({ kind: 'reaction', text: emoji, emoji });
      reactionTimer.current = setTimeout(() => setBurst(null), REACTION_MS);
    },
    [actions],
  );

  const noticeItems: CallNoticeItem[] = notices.map((n) => ({
    id: n.id,
    kind: n.kind as CallNoticeItem['kind'],
    text: n.text,
    emoji: n.kind === 'reaction' ? n.text : undefined,
  }));

  const conversationName =
    callContext === 'dm'
      ? byId(DM_PEER_ID).name
      : callContext === 'channel'
        ? 'UX Design'
        : ROSTER.slice(1, 3)
            .map((p) => p.name.split(' ')[0])
            .join(', ');

  const tileTarget = tileActionTargetId
    ? ROSTER.find((p) => p.id === tileActionTargetId)
    : null;

  const incomingCaller = byId(DM_PEER_ID);
  const isHost = state.callerId === SELF_ID;

  const handleLeave = () => {
    if (isHost && callContext !== 'dm') {
      actions.setActiveSheet('leave-host');
    } else {
      actions.leave();
    }
  };

  const closeSheet = () => actions.setActiveSheet(null);

  const isAudioOnly = mode === 'audio' || mode === 'phone';

  const settingsModal = settingsOpen ? (
    <MobileCallSettingsModal
      skipPreJoin={skipPreJoin}
      cameraOn={media.cameraOn}
      soundOn={soundOn}
      onSkipPreJoinChange={actions.setSkipPreJoin}
      onSoundOnChange={actions.setSoundOn}
      onClose={() => actions.setSettingsOpen(false)}
    />
  ) : null;

  const hudHiddenClass = !hudVisible ? styles['active-call__hud--hidden'] : '';

  return (
    <MobileModalStage open={settingsOpen} modal={settingsModal}>
      <SelfVoiceActivity />
      {/* Outer: position:relative container; click on empty area toggles HUD */}
      <div
        className={styles['active-call']}
        style={{ backgroundColor: '#1a1a1a' }}
        onClick={handleCanvasClick}
        role="presentation"
      >
        {/* Stage fills full area; padding insets tiles away from HUD overlays.
            CSS transition on padding keeps tiles in sync with the HUD slide. */}
        <div
          className={styles['active-call__stage']}
          style={{
            paddingTop: hudVisible ? insets.top : SAFE_TOP,
            paddingBottom:
              (hudVisible ? insets.bottom : SAFE_BOTTOM) + STAGE_BOTTOM_PAD,
          }}
        >
          {isAudioOnly ? (
            <MobileAudioRoom participants={participants} />
          ) : (
            <MobileVideoStage
              participants={participants}
              clips={CLIPS}
              selfCamera={selfCamera.stream}
              view={view}
              sharing={isSharing}
              pinnedId={pinnedId}
              formFactor={formFactor}
              page={gridPage}
              onPageChange={actions.setGridPage}
              onTileAction={(id) => {
                actions.setTileActionTarget(id);
                actions.setActiveSheet('tile-actions');
                setHudVisible(true);
              }}
            />
          )}
        </div>

        {/* HUD header — absolute overlay, slides up on hide */}
        <div
          ref={headerRef}
          className={[styles['active-call__hud'], hudHiddenClass]
            .filter(Boolean)
            .join(' ')}
        >
          <MobileCallHeader
            title={conversationName}
            elapsedLabel={elapsedLabel}
            recording={recording}
            cameraOn={media.cameraOn}
            mode={mode}
            view={view === 'grid' ? 'grid' : 'speaker'}
            showViewToggle={!isAudioOnly && participants.length >= 2}
            onBack={() => actions.setSurface('minimized')}
            onFlipCamera={() =>
              actions.setCameraFacing(
                cameraFacing === 'front' ? 'back' : 'front',
              )
            }
            onStopRecording={() => actions.setRecording(false)}
            onViewToggle={() =>
              actions.setView(view === 'grid' ? 'speaker' : 'grid')
            }
          />
        </div>

        {/* Reaction burst — bounded to the tile area, above controls */}
        {burst && (
          <MobileReactionBurst
            emoji={burst.emoji}
            burstKey={burst.key}
            bottomOffset={hudVisible ? insets.bottom : SAFE_BOTTOM}
          />
        )}

        {/* Notices — positioned above the controls bar, slide with HUD */}
        <MobileCallNotices
          notices={noticeItems}
          onDismiss={actions.dismissNotice}
          bottomOffset={hudVisible ? insets.bottom : SAFE_BOTTOM}
        />

        {/* HUD controls — absolute overlay, slides down on hide */}
        <div
          ref={controlsRef}
          className={[styles['active-call__controls-hud'], hudHiddenClass]
            .filter(Boolean)
            .join(' ')}
        >
          <MobileCallControlsBar
            micOn={media.micOn}
            cameraOn={media.cameraOn}
            mode={mode}
            handRaised={handRaised}
            onMicToggle={actions.toggleMic}
            onCameraToggle={selfCamera.toggle}
            onReactions={() => actions.setActiveSheet('reactions')}
            onMore={() => actions.setActiveSheet('more')}
            onLeave={handleLeave}
          />
        </div>

        {/* Incoming while in call */}
        {incomingWhileInCall && (
          <IncomingWhileInCallCard
            callerName={incomingCaller.name}
            callerAvatarSrc={incomingCaller.avatarSrc}
            onDecline={() => actions.setIncomingWhileInCall(false)}
            onEndAndAccept={() => {
              actions.setIncomingWhileInCall(false);
              actions.leave();
              actions.accept();
            }}
          />
        )}

        {/* Sheets */}
        <ReactionsSheet
          open={activeSheet === 'reactions'}
          formFactor={formFactor}
          handRaised={handRaised}
          onClose={closeSheet}
          onReact={triggerReaction}
          onToggleHand={actions.toggleHand}
        />

        <DevicePickerSheet
          open={activeSheet === 'devices'}
          formFactor={formFactor}
          audioRoute={audioRoute}
          cameraFacing={cameraFacing}
          cameraOn={media.cameraOn}
          micOn={media.micOn}
          mode={mode}
          onClose={closeSheet}
          onAudioRoute={actions.setAudioRoute}
          onCameraFacing={actions.setCameraFacing}
        />

        <CallMoreSheet
          open={activeSheet === 'more'}
          formFactor={formFactor}
          handRaised={handRaised}
          recording={recording}
          externalEnabled={externalEnabled}
          callContext={callContext}
          onClose={closeSheet}
          onOpenParticipants={() => actions.setActiveSheet('participants')}
          onToggleHand={actions.toggleHand}
          onToggleRecording={() => actions.setRecording(!recording)}
          onOpenChat={() => actions.setActiveSheet('chat')}
          onShareScreen={() => {
            actions.setSharing(true);
            closeSheet();
          }}
          onOpenInfo={() => actions.setActiveSheet('info')}
          onOpenSettings={() => {
            closeSheet();
            actions.setSettingsOpen(true);
          }}
          onExternalEnabledChange={actions.setExternalEnabled}
        />

        <ParticipantsSheet
          open={activeSheet === 'participants'}
          formFactor={formFactor}
          participants={participants}
          selfId={SELF_ID}
          onClose={closeSheet}
          onTapParticipant={(id) => {
            actions.setTileActionTarget(id);
            closeSheet();
            actions.setActiveSheet('tile-actions');
          }}
        />

        <CallChatSheet
          open={activeSheet === 'chat'}
          formFactor={formFactor}
          callStartedAt={callStartedAt}
          onClose={closeSheet}
        />

        <TileActionSheet
          open={activeSheet === 'tile-actions'}
          formFactor={formFactor}
          participantName={tileTarget?.name ?? ''}
          isPinned={!!pinnedId && tileTarget?.id === pinnedId}
          isSelf={tileTarget?.id === SELF_ID}
          onClose={closeSheet}
          onPin={() => {
            actions.setPinned(
              pinnedId === tileTarget?.id ? null : (tileTarget?.id ?? null),
            );
          }}
          onMute={() => tileTarget && actions.muteParticipant(tileTarget.id)}
          onMakeHost={() => {}}
          onRemove={() =>
            tileTarget && actions.removeParticipant(tileTarget.id)
          }
        />

        <LeaveHostSheet
          open={activeSheet === 'leave-host'}
          formFactor={formFactor}
          onClose={closeSheet}
          onEndForEveryone={actions.leave}
          onLeave={actions.leave}
        />
      </div>
    </MobileModalStage>
  );
}
