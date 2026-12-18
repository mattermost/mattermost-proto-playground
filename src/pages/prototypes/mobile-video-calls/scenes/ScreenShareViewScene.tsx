import { useState } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import ArrowCollapseIcon from '@mattermost/compass-icons/components/arrow-collapse';
import ArrowExpandIcon from '@mattermost/compass-icons/components/arrow-expand';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import MonitorShareIcon from '@mattermost/compass-icons/components/monitor-share';
import { useMobileVideoCall } from '../mobileVideoCallContext';
import { ROSTER, SELF_ID, DM_PEER_ID, CLIPS } from '../mobileVideoCallsData';
import MobileVideoTile from '../components/MobileVideoTile/MobileVideoTile';
import MobileCallControlsBar from '../components/MobileCallControlsBar/MobileCallControlsBar';
import styles from './ScreenShareViewScene.module.scss';

const FILMSTRIP_MAX = 4;

export default function ScreenShareViewScene() {
  const { state, participants, actions, selfCamera } = useMobileVideoCall();
  const { mode, media, handRaised, sharing } = state;

  const [fit, setFit] = useState<'fit' | 'fill'>('fit');
  const [filmstripOpen, setFilmstripOpen] = useState(true);

  const presenter = sharing
    ? ROSTER.find((p) => p.id === SELF_ID)
    : ROSTER.find((p) => p.id === DM_PEER_ID);

  const presenterName = presenter?.name ?? 'Unknown';
  const filmstripParticipants = participants.slice(0, FILMSTRIP_MAX);

  return (
    <div className={styles['screen-share']}>
      {/* Header */}
      <div className={styles['screen-share__header']}>
        <IconButton
          icon={<Icon glyph={<ChevronDownIcon />} size="24" />}
          onClick={() => actions.setSurface('minimized')}
          aria-label="Minimize"
          size="medium"
          className={styles['screen-share__icon-btn']}
        />
        <div className={styles['screen-share__title']}>
          <Icon
            glyph={<MonitorShareIcon />}
            size="16"
            className={styles['screen-share__share-icon']}
          />
          <span>
            {sharing ? 'You are sharing' : `${presenterName} is sharing`}
          </span>
        </div>
        <IconButton
          icon={
            <Icon
              glyph={
                fit === 'fit' ? <ArrowExpandIcon /> : <ArrowCollapseIcon />
              }
              size="24"
            />
          }
          onClick={() => setFit((f) => (f === 'fit' ? 'fill' : 'fit'))}
          aria-label={fit === 'fit' ? 'Fill screen' : 'Fit screen'}
          size="medium"
          className={styles['screen-share__icon-btn']}
        />
      </div>

      {/* Screen share content */}
      <div
        className={[
          styles['screen-share__content'],
          fit === 'fill' && styles['screen-share__content--fill'],
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div className={styles['screen-share__placeholder']}>
          <Icon glyph={<MonitorShareIcon />} size="40" />
          <span className={styles['screen-share__placeholder-label']}>
            {sharing ? 'Your screen' : `${presenterName}'s screen`}
          </span>
        </div>
      </div>

      {/* Filmstrip */}
      {filmstripOpen && (
        <div className={styles['screen-share__filmstrip']}>
          {filmstripParticipants.map((p) => (
            <div
              key={p.id}
              className={[
                styles['screen-share__thumb'],
                p.id === SELF_ID && styles['screen-share__thumb--self'],
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <MobileVideoTile
                participant={p}
                clips={CLIPS}
                selfCamera={p.id === SELF_ID ? selfCamera.stream : null}
                size="compact"
              />
            </div>
          ))}
          <button
            type="button"
            className={styles['screen-share__filmstrip-toggle']}
            onClick={() => setFilmstripOpen(false)}
            aria-label="Collapse filmstrip"
          >
            <Icon glyph={<ChevronDownIcon />} size="16" />
          </button>
        </div>
      )}

      {!filmstripOpen && (
        <button
          type="button"
          className={styles['screen-share__filmstrip-expand']}
          onClick={() => setFilmstripOpen(true)}
          aria-label="Expand filmstrip"
        >
          <Icon glyph={<ChevronDownIcon />} size="16" />
        </button>
      )}

      {/* Controls */}
      <MobileCallControlsBar
        micOn={media.micOn}
        cameraOn={media.cameraOn}
        mode={mode}
        handRaised={handRaised}
        onMicToggle={actions.toggleMic}
        onCameraToggle={selfCamera.toggle}
        onReactions={() => actions.setActiveSheet('reactions')}
        onMore={() => actions.setActiveSheet('more')}
        onParticipants={() => actions.setActiveSheet('participants')}
        onLeave={() => actions.leave()}
      />
    </div>
  );
}
