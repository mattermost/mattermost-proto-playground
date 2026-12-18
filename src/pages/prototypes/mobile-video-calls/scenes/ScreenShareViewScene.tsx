import { useCallback, useState } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import ArrowCollapseIcon from '@mattermost/compass-icons/components/arrow-collapse';
import ArrowExpandIcon from '@mattermost/compass-icons/components/arrow-expand';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import MonitorShareIcon from '@mattermost/compass-icons/components/monitor-share';
import ChevronLeftIcon from '@mattermost/compass-icons/components/chevron-left';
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

  // Manual tap-to-toggle HUD (no auto-hide)
  const [hudVisible, setHudVisible] = useState(true);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      if (target.closest('button, [role="button"], a')) return;
      setHudVisible((v) => !v);
    },
    [],
  );

  const presenter = sharing
    ? ROSTER.find((p) => p.id === SELF_ID)
    : ROSTER.find((p) => p.id === DM_PEER_ID);

  const presenterName = presenter?.name ?? 'Unknown';
  const filmstripParticipants = participants.slice(0, FILMSTRIP_MAX);

  const hudHiddenClass = !hudVisible ? styles['screen-share__hud--hidden'] : '';

  return (
    <div
      className={styles['screen-share']}
      onClick={handleCanvasClick}
      role="presentation"
    >
      {/* Screen share content — always fills the full area */}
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

      {/* HUD header — absolute overlay, slides up on hide */}
      <div
        className={[styles['screen-share__header'], hudHiddenClass]
          .filter(Boolean)
          .join(' ')}
      >
        {/* Back to conversation */}
        <IconButton
          icon={<Icon glyph={<ChevronLeftIcon />} size="24" />}
          onClick={() => actions.setSurface('minimized')}
          aria-label="Back to conversation"
          size="medium"
          style="inverted"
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
          style="inverted"
          className={styles['screen-share__icon-btn']}
        />
        <IconButton
          icon={<Icon glyph={<ChevronDownIcon />} size="24" />}
          onClick={() => actions.setSurface('minimized')}
          aria-label="Minimize call"
          size="medium"
          style="inverted"
          className={styles['screen-share__icon-btn']}
        />
      </div>

      {/* Filmstrip + controls — absolute overlay at bottom, slides down on hide */}
      <div
        className={[styles['screen-share__bottom-hud'], hudHiddenClass]
          .filter(Boolean)
          .join(' ')}
      >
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

        <MobileCallControlsBar
          micOn={media.micOn}
          cameraOn={media.cameraOn}
          mode={mode}
          handRaised={handRaised}
          onMicToggle={actions.toggleMic}
          onCameraToggle={selfCamera.toggle}
          onReactions={() => actions.setActiveSheet('reactions')}
          onMore={() => actions.setActiveSheet('more')}

          onLeave={() => actions.leave()}
        />
      </div>
    </div>
  );
}
