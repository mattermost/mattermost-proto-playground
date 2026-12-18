import { useCallback, useRef, useState } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import VideoOnIcon from '@mattermost/compass-icons/components/video-outline';
import VideoOffIcon from '@mattermost/compass-icons/components/video-off-outline';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { useCallTimer } from '../../../video-calls/hooks/useCallTimer';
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
  /** Looping remote clip to show in the video widget background. */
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

  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({
    active: false,
    dx: 0,
    dy: 0,
    startX: 0,
    startY: 0,
  });

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      // Don't start drag tracking when clicking a control
      if ((e.target as HTMLElement).closest(`.${styles['widget__controls']}`)) {
        return;
      }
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
      onExpand?.();
      return;
    }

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

    // Current top-left in container coords (accounting for active translate)
    const currentLeft = elRect.left - cRect.left;
    const currentTop = elRect.top - cRect.top;

    // Center determines nearest corner
    const isLeft = currentLeft + wW / 2 < cW / 2;
    const isTop = currentTop + wH / 2 < cH / 2;
    const newCorner =
      `${isTop ? 'top' : 'bottom'}-${isLeft ? 'left' : 'right'}` as WidgetCorner;

    // Widget top-left position at target corner
    const targetLeft = isLeft ? SNAP_GAP : cW - wW - SNAP_GAP;
    const targetTop = isTop ? SNAP_GAP : cH - wH - SNAP_GAP;

    // Set corner (jumps position) with compensation translate to keep widget in place
    const compensateX = currentLeft - targetLeft;
    const compensateY = currentTop - targetTop;

    setSnapping(false);
    setCorner(newCorner);
    setTranslate({ x: compensateX, y: compensateY });

    // Next frame: enable transition, animate translate to 0
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setSnapping(true);
        setTranslate({ x: 0, y: 0 });
      });
    });
  }, [onExpand]);

  const handlePointerCancel = useCallback(() => {
    drag.current.active = false;
    setTranslate({ x: 0, y: 0 });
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
        margin: SNAP_GAP,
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
        onClick={onExpand}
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
    </div>
  );
}
