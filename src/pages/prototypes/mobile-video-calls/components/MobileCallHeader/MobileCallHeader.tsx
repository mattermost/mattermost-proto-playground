import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import SwapHorizontalIcon from '@mattermost/compass-icons/components/swap-horizontal';
import ViewGridPlusOutlineIcon from '@mattermost/compass-icons/components/view-grid-plus-outline';
import FormatListBulletedIcon from '@mattermost/compass-icons/components/format-list-bulleted';
import { RecordingIndicator } from '@mattermost/compass-proto';
import styles from './MobileCallHeader.module.scss';

export interface MobileCallHeaderProps {
  title: string;
  elapsedLabel?: string;
  recording?: boolean;
  cameraOn: boolean;
  mode: 'video' | 'audio' | 'phone';
  view?: 'speaker' | 'grid';
  showViewToggle?: boolean;
  onMinimize?: () => void;
  onFlipCamera?: () => void;
  onStopRecording?: () => void;
  onViewToggle?: () => void;
}

export default function MobileCallHeader({
  title,
  elapsedLabel,
  recording,
  cameraOn,
  mode,
  view = 'speaker',
  showViewToggle = false,
  onMinimize,
  onFlipCamera,
  onStopRecording,
  onViewToggle,
}: MobileCallHeaderProps) {
  return (
    <div className={styles['call-header']}>
      {/* Left: elapsed timer (80 px) */}
      <div className={styles['call-header__left']}>
        {elapsedLabel && (
          <span className={styles['call-header__timer']}>{elapsedLabel}</span>
        )}
        {recording && (
          <RecordingIndicator
            state="recording"
            onStop={onStopRecording}
            className={styles['call-header__recording']}
          />
        )}
      </div>

      {/* Center: conversation title */}
      <div className={styles['call-header__center']}>
        <span className={styles['call-header__title']}>{title}</span>
      </div>

      {/* Right: view toggle + flip camera + minimize */}
      <div className={styles['call-header__right']}>
        {showViewToggle && (
          <IconButton
            icon={
              <Icon
                glyph={
                  view === 'grid' ? (
                    <FormatListBulletedIcon />
                  ) : (
                    <ViewGridPlusOutlineIcon />
                  )
                }
                size="20"
              />
            }
            onClick={onViewToggle}
            aria-label={view === 'grid' ? 'Speaker view' : 'Grid view'}
            size="small"
            className={styles['call-header__icon-btn']}
          />
        )}
        {mode === 'video' && cameraOn && (
          <IconButton
            icon={<Icon glyph={<SwapHorizontalIcon />} size="20" />}
            onClick={onFlipCamera}
            aria-label="Flip camera"
            size="small"
            className={styles['call-header__icon-btn']}
          />
        )}
        <IconButton
          icon={<Icon glyph={<ChevronDownIcon />} size="20" />}
          onClick={onMinimize}
          aria-label="Minimize call"
          size="small"
          className={styles['call-header__icon-btn']}
        />
      </div>
    </div>
  );
}
