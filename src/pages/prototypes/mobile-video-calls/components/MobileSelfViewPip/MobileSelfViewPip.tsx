import { SelfViewPip } from '../../../video-calls/components/SelfViewPip';
import type { SelfViewPipCorner } from '../../../video-calls/components/SelfViewPip';
import { VideoTile } from '../../../video-calls/components/VideoTile';
import type {
  VideoStageParticipant,
  VideoStageClip,
} from '../../../video-calls/components/VideoStage';

export interface MobileSelfViewPipProps {
  self: VideoStageParticipant;
  clips?: Record<string, VideoStageClip>;
  selfCamera?: MediaStream | null;
  cameraFacing?: 'front' | 'back';
  corner?: SelfViewPipCorner;
  defaultCorner?: SelfViewPipCorner;
  onCornerChange?: (corner: SelfViewPipCorner) => void;
  hidden?: boolean;
  onHiddenChange?: (hidden: boolean) => void;
}

export default function MobileSelfViewPip({
  self: p,
  clips = {},
  selfCamera,
  corner,
  defaultCorner = 'bottom-right',
  onCornerChange,
  hidden,
  onHiddenChange,
}: MobileSelfViewPipProps) {
  const clip = p.clipId ? clips[p.clipId] : undefined;
  const useStream = !!selfCamera;
  return (
    <SelfViewPip
      size="compact"
      corner={corner}
      defaultCorner={defaultCorner}
      onCornerChange={onCornerChange}
      hidden={hidden}
      onHiddenChange={onHiddenChange}
    >
      <VideoTile
        name={p.name}
        avatarSrc={p.avatarSrc}
        videoSrc={useStream ? undefined : clip?.src}
        posterSrc={clip?.poster}
        clipOffset={clip?.offset}
        stream={useStream ? selfCamera : undefined}
        mirrored={useStream}
        cameraOn={p.cameraOn}
        blurBackground={p.blurBackground}
        muted={p.muted}
        speaking={!!p.talking && !p.muted}
        selfLabel="You"
        size="default"
      />
    </SelfViewPip>
  );
}
