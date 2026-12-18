import { VideoTile } from '../../../video-calls/components/VideoTile';
import type {
  VideoStageParticipant,
  VideoStageClip,
} from '../../../video-calls/components/VideoStage';
import styles from './MobileVideoTile.module.scss';

export interface MobileVideoTileProps {
  participant: VideoStageParticipant;
  clips?: Record<string, VideoStageClip>;
  selfCamera?: MediaStream | null;
  size?: 'default' | 'compact';
  paused?: boolean;
  pinnedId?: string | null;
  onTap?: (id: string) => void;
  /** Callback to register this tile's outer element for FLIP animation. */
  nodeRef?: (el: HTMLElement | null) => void;
  className?: string;
}

export default function MobileVideoTile({
  participant: p,
  clips = {},
  selfCamera,
  size = 'default',
  paused = false,
  pinnedId,
  onTap,
  nodeRef,
  className,
}: MobileVideoTileProps) {
  const clip = p.clipId ? clips[p.clipId] : undefined;
  const useStream = !!p.self && !!selfCamera;
  return (
    <div
      ref={nodeRef}
      className={[styles['mobile-tile'], className].filter(Boolean).join(' ')}
      onClick={onTap ? () => onTap(p.id) : undefined}
      role={onTap ? 'button' : undefined}
      tabIndex={onTap ? 0 : undefined}
      onKeyDown={
        onTap
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onTap(p.id);
              }
            }
          : undefined
      }
      aria-label={onTap ? `${p.name} — tap for actions` : undefined}
    >
      <VideoTile
        name={p.name}
        avatarSrc={p.avatarSrc}
        videoSrc={useStream ? undefined : clip?.src}
        posterSrc={clip?.poster}
        clipOffset={clip?.offset}
        clipMirrored={clip?.mirrored}
        stream={useStream ? selfCamera : undefined}
        mirrored={useStream}
        cameraOn={p.cameraOn}
        blurBackground={p.blurBackground}
        muted={p.muted}
        speaking={!!p.talking && !p.muted}
        handRaised={p.handRaised}
        host={p.host}
        pinned={!!pinnedId && p.id === pinnedId}
        reaction={p.reaction}
        connection={p.connection}
        videoLoading={p.videoLoading}
        paused={paused}
        size={size}
        selfLabel={p.self ? 'You' : undefined}
      />
    </div>
  );
}
