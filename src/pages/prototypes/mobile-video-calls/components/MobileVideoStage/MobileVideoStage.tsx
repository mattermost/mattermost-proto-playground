import { useState } from 'react';
import { PaginationDots } from '@mattermost/compass-ui/components/pagination-dots';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { VideoStage } from '../../../video-calls/components/VideoStage';
import { useStageLayout } from '../../../video-calls/hooks/useStageLayout';
import MobileVideoTile from '../MobileVideoTile/MobileVideoTile';
import MobileSelfViewPip from '../MobileSelfViewPip/MobileSelfViewPip';
import type {
  VideoStageParticipant,
  VideoStageClip,
} from '../../../video-calls/components/VideoStage';
import type { StageView } from '@/types/videoCall';
import styles from './MobileVideoStage.module.scss';

/** Tiles per page on phone grid. */
const PHONE_PAGE_SIZE = 6;

function phoneGridCols(count: number) {
  if (count <= 2) return 1;
  return 2;
}

export interface MobileVideoStageProps {
  participants: VideoStageParticipant[];
  clips?: Record<string, VideoStageClip>;
  selfCamera?: MediaStream | null;
  view: StageView;
  sharing?: boolean;
  pinnedId?: string | null;
  formFactor: 'phone' | 'tablet';
  page?: number;
  onPageChange?: (page: number) => void;
  onTileAction?: (participantId: string) => void;
}

function PhoneGridStage({
  participants,
  clips,
  selfCamera,
  view,
  sharing,
  pinnedId,
  page,
  onPageChange,
  onTileAction,
}: MobileVideoStageProps) {
  const [internalPage, setInternalPage] = useState(1);
  const activePage = page ?? internalPage;
  const setPage = onPageChange ?? setInternalPage;

  // 1:1 DM layout
  if (participants.length === 2) {
    const remote = participants.find((p) => !p.self);
    const self = participants.find((p) => p.self);
    return (
      <div className={styles['stage__fullbleed']}>
        {remote && (
          <MobileVideoTile
            participant={remote}
            clips={clips}
            pinnedId={pinnedId}
            onTap={onTileAction}
            className={styles['stage__fullbleed-tile']}
          />
        )}
        {self && (
          <MobileSelfViewPip
            self={self}
            clips={clips}
            selfCamera={selfCamera}
            defaultCorner="bottom-right"
          />
        )}
      </div>
    );
  }

  // Speaker view
  if ((view === 'speaker' || view === 'speaker-side') && !sharing) {
    const self = participants.find((p) => p.self);
    const others = participants.filter((p) => !p.self);
    const featured = pinnedId
      ? (participants.find((p) => p.id === pinnedId) ?? others[0])
      : (others.find((p) => p.talking) ?? others[0]);
    const strip = participants.filter((p) => p !== featured);
    return (
      <div className={styles['stage__speaker']}>
        <div className={styles['stage__speaker-featured']}>
          {featured && (
            <MobileVideoTile
              participant={featured}
              clips={clips}
              pinnedId={pinnedId}
              onTap={onTileAction}
              className={styles['stage__tile']}
            />
          )}
          {self && featured !== self && (
            <MobileSelfViewPip
              self={self}
              clips={clips}
              selfCamera={selfCamera}
              defaultCorner="bottom-right"
            />
          )}
        </div>
        <Scrollbar className={styles['stage__strip']} alwaysVisible>
          <div className={styles['stage__strip-inner']}>
            {strip.map((p) =>
              p.self ? (
                <div key={p.id} className={styles['stage__strip-tile']}>
                  <MobileVideoTile
                    participant={p}
                    clips={clips}
                    selfCamera={selfCamera}
                    size="compact"
                    onTap={onTileAction}
                  />
                </div>
              ) : (
                <div key={p.id} className={styles['stage__strip-tile']}>
                  <MobileVideoTile
                    participant={p}
                    clips={clips}
                    size="compact"
                    pinnedId={pinnedId}
                    onTap={onTileAction}
                  />
                </div>
              ),
            )}
          </div>
        </Scrollbar>
      </div>
    );
  }

  // Grid view (paged for 7+)
  const totalPages = Math.ceil(participants.length / PHONE_PAGE_SIZE);
  const pagedParticipants =
    participants.length > PHONE_PAGE_SIZE
      ? participants.slice(
          (activePage - 1) * PHONE_PAGE_SIZE,
          activePage * PHONE_PAGE_SIZE,
        )
      : participants;
  const cols = phoneGridCols(participants.length);

  return (
    <div className={styles['stage__grid-wrap']}>
      <div
        className={styles['stage__grid']}
        style={{ '--cols': cols } as React.CSSProperties}
      >
        {pagedParticipants.map((p) => (
          <div key={p.id} className={styles['stage__grid-cell']}>
            <MobileVideoTile
              participant={p}
              clips={clips}
              selfCamera={p.self ? selfCamera : null}
              pinnedId={pinnedId}
              onTap={onTileAction}
            />
          </div>
        ))}
      </div>
      {totalPages > 1 && (
        <PaginationDots
          pages={totalPages}
          activePage={activePage}
          onPageChange={setPage}
          dotStyle="inverted"
          className={styles['stage__dots']}
        />
      )}
    </div>
  );
}

function TabletStage({
  participants,
  clips,
  selfCamera,
  view,
  sharing,
  pinnedId,
}: MobileVideoStageProps) {
  const layout = useStageLayout(participants, view, !!sharing, { pinnedId });
  return (
    <VideoStage
      participants={participants}
      clips={clips}
      layout={layout}
      selfStream={selfCamera ?? undefined}
      pinnedId={pinnedId}
      getTileMenu={() => undefined}
      compact
      className={styles['stage__tablet']}
    />
  );
}

export default function MobileVideoStage({
  formFactor,
  ...props
}: MobileVideoStageProps) {
  if (formFactor === 'tablet') {
    return (
      <div className={styles['stage']}>
        <TabletStage formFactor="tablet" {...props} />
      </div>
    );
  }
  return (
    <div className={styles['stage']}>
      <PhoneGridStage formFactor="phone" {...props} />
    </div>
  );
}
