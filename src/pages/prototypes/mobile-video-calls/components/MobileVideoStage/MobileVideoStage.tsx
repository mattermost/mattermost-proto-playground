import { Component, useCallback, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { PaginationDots } from '@mattermost/compass-ui/components/pagination-dots';
import { VideoStage } from '../../../video-calls/components/VideoStage';
import {
  measureBoxes,
  playFlip,
  readTiming,
  prefersReducedMotion,
} from '../../../video-calls/components/VideoStage/flip';
import type { FlipBox } from '../../../video-calls/components/VideoStage/flip';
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
  /** Opaque key: when it changes FLIP fires (e.g. HUD show/hide). */
  hudKey?: string;
  /** Padding in px to inset tiles away from the HUD header overlay. */
  topInset?: number;
  /** Padding in px to inset tiles away from the HUD controls overlay. */
  bottomInset?: number;
}

// ---------------------------------------------------------------------------
// FLIP boundary (same pattern as desktop VideoStage → FlipBoundary)
// ---------------------------------------------------------------------------

interface PhoneFlipBoundaryProps {
  flipKey: string;
  nodes: ReadonlyMap<string, HTMLElement>;
  rootRef: { current: HTMLElement | null };
  children: ReactNode;
}

class PhoneFlipBoundary extends Component<PhoneFlipBoundaryProps> {
  getSnapshotBeforeUpdate(
    prev: PhoneFlipBoundaryProps,
  ): Map<string, FlipBox> | null {
    if (prev.flipKey === this.props.flipKey || prefersReducedMotion()) {
      return null;
    }
    return measureBoxes(this.props.nodes);
  }

  componentDidUpdate(
    _prev: PhoneFlipBoundaryProps,
    _state: unknown,
    first: Map<string, FlipBox> | null,
  ) {
    const root = this.props.rootRef.current;
    if (!first || !root) return;
    const scale = root.offsetWidth
      ? root.getBoundingClientRect().width / root.offsetWidth
      : 1;
    playFlip(this.props.nodes, first, readTiming(root), scale || 1);
  }

  render() {
    return this.props.children;
  }
}

// ---------------------------------------------------------------------------
// Phone grid stage
// ---------------------------------------------------------------------------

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
  hudKey,
  topInset,
  bottomInset,
}: MobileVideoStageProps) {
  const [internalPage, setInternalPage] = useState(1);
  const activePage = page ?? internalPage;
  const setPage = onPageChange ?? setInternalPage;

  const count = participants.length;

  // FLIP infrastructure
  const nodes = useRef(new Map<string, HTMLElement>());
  const rootRef = useRef<HTMLDivElement>(null);

  const register = useCallback((id: string, el: HTMLElement | null) => {
    if (el) {
      nodes.current.set(id, el);
    } else {
      nodes.current.delete(id);
    }
  }, []);

  const flipKey = useMemo(
    () =>
      `${view}|${sharing ? 'share' : ''}|${count}|${activePage}|${hudKey ?? ''}`,
    [view, sharing, count, activePage, hudKey],
  );

  const content = (() => {
    // 1:1 DM or speaker view: remote fullscreen + self PiP
    if (count === 2 && view !== 'grid') {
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
              nodeRef={(el) => register(remote.id, el)}
              className={styles['stage__fullbleed-tile']}
            />
          )}
          {self && (
            // data-pip-no-hud: tells ActiveCallScene.handleCanvasClick to skip
            // HUD toggle when the tap lands on or inside the PiP.
            <div data-pip-no-hud>
              <MobileSelfViewPip
                self={self}
                clips={clips}
                selfCamera={selfCamera}
                defaultCorner="bottom-right"
              />
            </div>
          )}
        </div>
      );
    }

    // 2-person grid view: vertical 50/50 split
    if (count === 2 && view === 'grid') {
      return (
        <div className={styles['stage__split']}>
          {participants.map((p) => (
            <MobileVideoTile
              key={p.id}
              participant={p}
              clips={clips}
              selfCamera={p.self ? selfCamera : null}
              pinnedId={pinnedId}
              onTap={onTileAction}
              nodeRef={(el) => register(p.id, el)}
              className={styles['stage__split-tile']}
            />
          ))}
        </div>
      );
    }

    // Speaker view (3+ participants, no screen share)
    if ((view === 'speaker' || view === 'speaker-side') && !sharing) {
      const self = participants.find((p) => p.self);
      const others = participants.filter((p) => !p.self);
      const featured = pinnedId
        ? (participants.find((p) => p.id === pinnedId) ?? others[0])
        : (others.find((p) => p.talking) ?? others[0]);
      const strip = participants.filter((p) => p !== featured && !p.self);
      return (
        <div className={styles['stage__speaker']}>
          <div className={styles['stage__speaker-featured']}>
            {featured && (
              <MobileVideoTile
                participant={featured}
                clips={clips}
                pinnedId={pinnedId}
                onTap={onTileAction}
                nodeRef={(el) => register(featured.id, el)}
                className={styles['stage__tile']}
              />
            )}
            {self && featured !== self && (
              <div data-pip-no-hud>
                <MobileSelfViewPip
                  self={self}
                  clips={clips}
                  selfCamera={selfCamera}
                  defaultCorner="bottom-right"
                />
              </div>
            )}
          </div>
          <div className={styles['stage__strip']}>
            <div className={styles['stage__strip-inner']}>
              {strip.map((p) => (
                <div key={p.id} className={styles['stage__strip-tile']}>
                  <MobileVideoTile
                    participant={p}
                    clips={clips}
                    selfCamera={p.self ? selfCamera : null}
                    size="compact"
                    pinnedId={pinnedId}
                    onTap={onTileAction}
                    nodeRef={(el) => register(p.id, el)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // Grid view — paged for 7+
    const totalPages = Math.ceil(count / PHONE_PAGE_SIZE);
    const pagedParticipants =
      count > PHONE_PAGE_SIZE
        ? participants.slice(
            (activePage - 1) * PHONE_PAGE_SIZE,
            activePage * PHONE_PAGE_SIZE,
          )
        : participants;

    // 3-person: 2+1 layout
    if (pagedParticipants.length === 3) {
      const [a, b, c] = pagedParticipants;
      return (
        <div className={styles['stage__grid-wrap']}>
          <div className={styles['stage__grid-3']}>
            <div className={styles['stage__grid-3-row']}>
              <div className={styles['stage__grid-cell']}>
                <MobileVideoTile
                  participant={a}
                  clips={clips}
                  selfCamera={a.self ? selfCamera : null}
                  pinnedId={pinnedId}
                  onTap={onTileAction}
                  nodeRef={(el) => register(a.id, el)}
                />
              </div>
              <div className={styles['stage__grid-cell']}>
                <MobileVideoTile
                  participant={b}
                  clips={clips}
                  selfCamera={b.self ? selfCamera : null}
                  pinnedId={pinnedId}
                  onTap={onTileAction}
                  nodeRef={(el) => register(b.id, el)}
                />
              </div>
            </div>
            <div className={styles['stage__grid-cell']}>
              <MobileVideoTile
                participant={c}
                clips={clips}
                selfCamera={c.self ? selfCamera : null}
                pinnedId={pinnedId}
                onTap={onTileAction}
                nodeRef={(el) => register(c.id, el)}
              />
            </div>
          </div>
        </div>
      );
    }

    const cols = 2;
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
                nodeRef={(el) => register(p.id, el)}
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
  })();

  return (
    <div
      ref={rootRef}
      className={styles['stage__phone-root']}
      style={{
        paddingTop: topInset ? `${topInset}px` : undefined,
        paddingBottom: bottomInset ? `${bottomInset}px` : undefined,
      }}
    >
      <PhoneFlipBoundary
        flipKey={flipKey}
        nodes={nodes.current}
        rootRef={rootRef}
      >
        {content}
      </PhoneFlipBoundary>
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
