import { useCallback, useRef, useState } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import ChevronLeftIcon from '@mattermost/compass-icons/components/chevron-left';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import VideoOnIcon from '@mattermost/compass-icons/components/video-outline';
import VideoOffIcon from '@mattermost/compass-icons/components/video-off-outline';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { useCallTimer } from '../../../video-calls/hooks/useCallTimer';
import { DEVICE_SAFE_TOP } from '@/components/layout/DeviceFrame/DeviceFrame';
import styles from './MobileCallWidget.module.scss';

export type WidgetCorner =
  'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface MobileCallWidgetProps {
  mode: 'video' | 'audio' | 'phone';
  micOn: boolean;
  cameraOn: boolean;
  callStartedAt: number | null;
  remoteParticipantName?: string;
  remoteAvatarSrc?: string;
  remoteClipSrc?: string;
  remoteClipPoster?: string;
  defaultCorner?: WidgetCorner;
  onExpand?: () => void;
  onLeave?: () => void;
  onMicToggle?: () => void;
  onCameraToggle?: () => void;
}

const DRAG_THRESHOLD = 8;
const SNAP_GAP = 12;
/** Gap used for top-corner snap: clears the OS status bar / Dynamic Island. */
const TOP_SNAP_GAP = DEVICE_SAFE_TOP + SNAP_GAP;
/** Width of the visible tab when the widget is stashed off-screen. */
const STASH_TAB = 32;
/** How far past the edge the widget's center must travel to trigger a stash. */
const STASH_TRIGGER_RATIO = 0.25;

export default function MobileCallWidget({
  mode,
  micOn,
  cameraOn,
  callStartedAt,
  remoteParticipantName = 'Participant',
  remoteAvatarSrc,
  remoteClipSrc,
  remoteClipPoster,
  defaultCorner = 'bottom-right',
  onExpand,
  onLeave,
  onMicToggle,
  onCameraToggle,
}: MobileCallWidgetProps) {
  const { label: timer } = useCallTimer(callStartedAt);
  const [corner, setCorner] = useState<WidgetCorner>(defaultCorner);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [snapping, setSnapping] = useState(false);
  const [stashed, setStashed] = useState(false);
  const [stashSide, setStashSide] = useState<'left' | 'right' | null>(null);

  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({
    active: false,
    dx: 0,
    dy: 0,
    startX: 0,
    startY: 0,
  });
  // Set true when a real drag completes; suppresses the stray click on the
  // expand button that the browser fires after pointerup.
  const suppressExpand = useRef(false);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      if (target.closest(`.${styles['widget__controls']}`)) return;
      if (target.closest(`.${styles['widget__stash-handle']}`)) return;
      drag.current = {
        active: true,
        dx: 0,
        dy: 0,
        startX: e.clientX,
        startY: e.clientY,
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setSnapping(false);
    },
    [],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!drag.current.active) return;
      const dx = e.clientX - drag.current.startX;
      const dy = e.clientY - drag.current.startY;
      drag.current.dx = dx;
      drag.current.dy = dy;
      setTranslate({ x: dx, y: dy });
    },
    [],
  );

  const handlePointerUp = useCallback(() => {
    if (!drag.current.active) return;
    drag.current.active = false;

    const { dx, dy } = drag.current;
    const dist = Math.hypot(dx, dy);

    if (dist < DRAG_THRESHOLD) {
      setTranslate({ x: 0, y: 0 });
      // Tap — let the expand button's onClick handle it; do not call onExpand here.
      return;
    }

    // Real drag: suppress the stray click that fires on the expand button.
    suppressExpand.current = true;
    setTimeout(() => {
      suppressExpand.current = false;
    }, 0);

    const el = ref.current;
    const container = el?.closest(
      '[data-widget-container]',
    ) as HTMLElement | null;

    if (!el || !container) {
      setTranslate({ x: 0, y: 0 });
      return;
    }

    const elRect = el.getBoundingClientRect();
    const cRect = container.getBoundingClientRect();
    const wW = elRect.width;
    const wH = elRect.height;
    const cW = cRect.width;
    const cH = cRect.height;

    const currentLeft = elRect.left - cRect.left;
    const currentTop = elRect.top - cRect.top;
    const centerX = currentLeft + wW / 2;

    // Check if the widget's center has gone past either edge → stash.
    const stashOffset = wW * STASH_TRIGGER_RATIO;
    if (centerX < -stashOffset) {
      // Stash left: slide all but STASH_TAB px off the left edge.
      const isTop = currentTop + wH / 2 < cH / 2;
      const newCorner: WidgetCorner = isTop ? 'top-left' : 'bottom-left';
      const compensateX = currentLeft - SNAP_GAP;
      const compensateY =
        currentTop - (isTop ? TOP_SNAP_GAP : cH - wH - SNAP_GAP);
      setSnapping(false);
      setStashed(true);
      setStashSide('left');
      setCorner(newCorner);
      setTranslate({ x: compensateX, y: compensateY });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setSnapping(true);
          setTranslate({ x: -(wW - STASH_TAB + SNAP_GAP), y: 0 });
        });
      });
      return;
    }

    if (centerX > cW + stashOffset) {
      // Stash right: slide all but STASH_TAB px off the right edge.
      const isTop = currentTop + wH / 2 < cH / 2;
      const newCorner: WidgetCorner = isTop ? 'top-right' : 'bottom-right';
      const compensateX = currentLeft - (cW - wW - SNAP_GAP);
      const compensateY =
        currentTop - (isTop ? TOP_SNAP_GAP : cH - wH - SNAP_GAP);
      setSnapping(false);
      setStashed(true);
      setStashSide('right');
      setCorner(newCorner);
      setTranslate({ x: compensateX, y: compensateY });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setSnapping(true);
          setTranslate({ x: wW - STASH_TAB + SNAP_GAP, y: 0 });
        });
      });
      return;
    }

    // Normal corner snap.
    const isLeft = centerX < cW / 2;
    const isTop = currentTop + wH / 2 < cH / 2;
    const newCorner =
      `${isTop ? 'top' : 'bottom'}-${isLeft ? 'left' : 'right'}` as WidgetCorner;

    const targetLeft = isLeft ? SNAP_GAP : cW - wW - SNAP_GAP;
    const targetTop = isTop ? TOP_SNAP_GAP : cH - wH - SNAP_GAP;
    const compensateX = currentLeft - targetLeft;
    const compensateY = currentTop - targetTop;

    setSnapping(false);
    setCorner(newCorner);
    setTranslate({ x: compensateX, y: compensateY });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setSnapping(true);
        setTranslate({ x: 0, y: 0 });
      });
    });
  }, []);

  const handlePointerCancel = useCallback(() => {
    drag.current.active = false;
    setTranslate({ x: 0, y: 0 });
  }, []);

  const unstash = useCallback(() => {
    // translate is currently at stash offset; spring back to the corner (0,0).
    setStashed(false);
    setStashSide(null);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setSnapping(true);
        setTranslate({ x: 0, y: 0 });
      });
    });
  }, []);

  const isAudio = mode === 'audio' || mode === 'phone';

  return (
    <div
      ref={ref}
      className={[
        styles['widget'],
        styles[`widget--${corner}`],
        isAudio ? styles['widget--audio'] : styles['widget--video'],
        snapping ? styles['widget--snapping'] : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        transform: `translate(${translate.x}px, ${translate.y}px)`,
        // Top corners must clear the OS status bar; bottom corners use the
        // standard gap.  Side margins are uniform.
        marginTop: corner.startsWith('top') ? TOP_SNAP_GAP : SNAP_GAP,
        marginBottom: corner.startsWith('bottom') ? SNAP_GAP : 0,
        marginLeft: corner.endsWith('left') ? SNAP_GAP : 0,
        marginRight: corner.endsWith('right') ? SNAP_GAP : 0,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onTransitionEnd={() => setSnapping(false)}
    >
      {/* Transparent expand tap target behind controls */}
      <button
        type="button"
        className={styles['widget__expand']}
        onClick={() => {
          if (suppressExpand.current) return;
          onExpand?.();
        }}
        aria-label="Expand call"
      />

      {isAudio ? (
        <div className={styles['widget__audio-content']}>
          <UserAvatar
            size="40"
            src={remoteAvatarSrc}
            alt={remoteParticipantName}
            className={styles['widget__avatar']}
          />
          <div className={styles['widget__info']}>
            <span className={styles['widget__name']}>
              {remoteParticipantName}
            </span>
            <span className={styles['widget__timer']}>{timer}</span>
          </div>
        </div>
      ) : (
        <div className={styles['widget__video-content']}>
          {remoteClipSrc ? (
            <video
              key={remoteClipSrc}
              className={styles['widget__video-bg']}
              src={remoteClipSrc}
              poster={remoteClipPoster}
              autoPlay
              loop
              muted
              playsInline
            />
          ) : (
            <div className={styles['widget__video-bg']} />
          )}
          <div className={styles['widget__timer-overlay']}>{timer}</div>
        </div>
      )}

      <div className={styles['widget__controls']}>
        <IconButton
          icon={
            <Icon
              glyph={micOn ? <MicrophoneIcon /> : <MicrophoneOffIcon />}
              size="20"
            />
          }
          onClick={(e) => {
            e.stopPropagation();
            onMicToggle?.();
          }}
          aria-label={micOn ? 'Mute' : 'Unmute'}
          size="small"
          className={styles['widget__ctrl-btn']}
        />
        {!isAudio && (
          <IconButton
            icon={
              <Icon
                glyph={cameraOn ? <VideoOnIcon /> : <VideoOffIcon />}
                size="20"
              />
            }
            onClick={(e) => {
              e.stopPropagation();
              onCameraToggle?.();
            }}
            aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
            size="small"
            className={styles['widget__ctrl-btn']}
          />
        )}
        <IconButton
          icon={<Icon glyph={<PhoneHangupIcon />} size="20" />}
          onClick={(e) => {
            e.stopPropagation();
            onLeave?.();
          }}
          aria-label="Leave call"
          size="small"
          className={[
            styles['widget__ctrl-btn'],
            styles['widget__leave-btn'],
          ].join(' ')}
        />
      </div>

      {/* Edge stash handle — tap to restore */}
      {stashed && stashSide && (
        <button
          type="button"
          className={[
            styles['widget__stash-handle'],
            styles[`widget__stash-handle--${stashSide}`],
          ].join(' ')}
          onClick={(e) => {
            e.stopPropagation();
            unstash();
          }}
          aria-label="Restore call widget"
        >
          <Icon
            glyph={
              stashSide === 'left' ? <ChevronRightIcon /> : <ChevronLeftIcon />
            }
            size="16"
          />
        </button>
      )}
    </div>
  );
}
