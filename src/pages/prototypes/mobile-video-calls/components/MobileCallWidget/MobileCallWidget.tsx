import { useCallback, useRef, useState } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import PhoneInTalkIcon from '@mattermost/compass-icons/components/phone-in-talk';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import CameraIcon from '@mattermost/compass-icons/components/camera-outline';
import CameraOffIcon from '@mattermost/compass-icons/components/video-off-outline';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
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
  defaultCorner?: WidgetCorner;
  onExpand?: () => void;
  onLeave?: () => void;
  onMicToggle?: () => void;
  onCameraToggle?: () => void;
}

const SWIPE_THRESHOLD = 60;
const SNAP_MARGIN = 16;

export default function MobileCallWidget({
  mode,
  micOn,
  cameraOn,
  callStartedAt,
  remoteParticipantName = 'Participant',
  remoteAvatarSrc,
  defaultCorner = 'bottom-right',
  onExpand,
  onLeave,
  onMicToggle,
  onCameraToggle,
}: MobileCallWidgetProps) {
  const { label: timer } = useCallTimer(callStartedAt);
  const [corner, setCorner] = useState<WidgetCorner>(defaultCorner);
  const [dismissed, setDismissed] = useState(false);
  const [showPullTab, setShowPullTab] = useState(false);

  const dragRef = useRef({ startX: 0, startY: 0, dragging: false });

  const snapToCorner = useCallback(
    (x: number, y: number, containerW: number, containerH: number) => {
      const isLeft = x < containerW / 2;
      const isTop = y < containerH / 2;
      setCorner(
        `${isTop ? 'top' : 'bottom'}-${isLeft ? 'left' : 'right'}` as WidgetCorner,
      );
    },
    [],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        dragging: true,
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragRef.current.dragging) return;
      dragRef.current.dragging = false;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;

      if (Math.abs(dx) > SWIPE_THRESHOLD || Math.abs(dy) > SWIPE_THRESHOLD) {
        // Swipe off → show pull tab
        setDismissed(true);
        setShowPullTab(true);
        return;
      }

      const container = (e.currentTarget as HTMLElement).closest(
        '[data-widget-container]',
      ) as HTMLElement | null;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      snapToCorner(
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height,
      );
    },
    [snapToCorner],
  );

  if (dismissed) {
    if (!showPullTab) return null;
    // Pull tab at the right edge
    const isTop = corner.startsWith('top');
    return (
      <div
        className={[
          styles['pull-tab'],
          isTop ? styles['pull-tab--top'] : styles['pull-tab--bottom'],
        ].join(' ')}
        style={{
          top: isTop ? SNAP_MARGIN : undefined,
          bottom: isTop ? undefined : SNAP_MARGIN,
        }}
      >
        <button
          type="button"
          className={styles['pull-tab__btn']}
          onClick={() => {
            setDismissed(false);
            setShowPullTab(false);
          }}
          aria-label="Restore call widget"
        >
          <Icon glyph={<ChevronRightIcon />} size="20" />
          <Icon glyph={<PhoneInTalkIcon />} size="20" />
        </button>
      </div>
    );
  }

  const isAudio = mode === 'audio' || mode === 'phone';

  return (
    <div
      className={[
        styles['widget'],
        styles[`widget--${corner}`],
        isAudio ? styles['widget--audio'] : styles['widget--video'],
      ].join(' ')}
      data-widget-corner={corner}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      style={{ margin: SNAP_MARGIN }}
    >
      {/* Expand tap target */}
      <button
        type="button"
        className={styles['widget__expand']}
        onClick={onExpand}
        aria-label="Expand call"
      />

      {/* Content */}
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
          {/* Remote video placeholder */}
          <div className={styles['widget__video-bg']} />
          <div className={styles['widget__timer-overlay']}>{timer}</div>
        </div>
      )}

      {/* Controls */}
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
                glyph={cameraOn ? <CameraIcon /> : <CameraOffIcon />}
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
