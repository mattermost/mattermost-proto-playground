import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import SwapHorizontalIcon from '@mattermost/compass-icons/components/swap-horizontal';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import { RecordingIndicator } from '@mattermost/compass-proto';
import AudioRouteIcon from '../AudioRouteIcon';
import type { AudioRoute } from '../../mobileVideoCallsData';
import styles from './MobileCallHeader.module.scss';

export interface MobileCallHeaderProps {
  title: string;
  elapsedLabel?: string;
  recording?: boolean;
  audioRoute: AudioRoute;
  cameraOn: boolean;
  mode: 'video' | 'audio' | 'phone';
  view: string;
  onMinimize?: () => void;
  onFlipCamera?: () => void;
  onAudioRoute?: () => void;
  onViewToggle?: () => void;
  onStopRecording?: () => void;
}

export default function MobileCallHeader({
  title,
  elapsedLabel,
  recording,
  audioRoute,
  cameraOn,
  mode,
  view,
  onMinimize,
  onFlipCamera,
  onAudioRoute,
  onViewToggle,
  onStopRecording,
}: MobileCallHeaderProps) {
  return (
    <div className={styles['call-header']}>
      <div className={styles['call-header__left']}>
        <IconButton
          icon={<Icon glyph={<ChevronDownIcon />} size="24" />}
          onClick={onMinimize}
          aria-label="Minimize call"
          size="medium"
          className={styles['call-header__icon-btn']}
        />
        <div className={styles['call-header__info']}>
          <span className={styles['call-header__title']}>{title}</span>
          {elapsedLabel && (
            <span className={styles['call-header__timer']}>{elapsedLabel}</span>
          )}
        </div>
        {recording && (
          <RecordingIndicator
            state="recording"
            onStop={onStopRecording}
            className={styles['call-header__recording']}
          />
        )}
      </div>
      <div className={styles['call-header__right']}>
        {mode === 'video' && cameraOn && (
          <IconButton
            icon={<Icon glyph={<SwapHorizontalIcon />} size="24" />}
            onClick={onFlipCamera}
            aria-label="Flip camera"
            size="medium"
            className={styles['call-header__icon-btn']}
          />
        )}
        <IconButton
          icon={<AudioRouteIcon route={audioRoute} size="24" />}
          onClick={onAudioRoute}
          aria-label="Audio route"
          size="medium"
          className={styles['call-header__icon-btn']}
        />
        {mode === 'video' && (
          <IconButton
            icon={<Icon glyph={<DotsHorizontalIcon />} size="24" />}
            onClick={onViewToggle}
            aria-label={`View: ${view}`}
            size="medium"
            className={styles['call-header__icon-btn']}
          />
        )}
      </div>
    </div>
  );
}
