import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import ChevronLeftIcon from '@mattermost/compass-icons/components/chevron-left';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import { RecordingIndicator } from '@mattermost/compass-proto';
import {
  ViewGridGlyph,
  ViewSpeakerGlyph,
} from '../../../video-calls/components/ViewGlyphs';

/**
 * Camera-flip icon (front ↔ back camera switch).
 * Inline SVG because @mattermost/compass-icons v0.1.67 does not yet include
 * camera-flip-outline. Replace with the compass-icons import once available.
 */
function CameraFlipGlyph({ size = 20 }: { size?: number | string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M20 5H17L15 3H9L7 5H4C2.9 5 2 5.9 2 7V19C2 20.1 2.9 21 4 21H20C21.1 21 22 20.1 22 19V7C22 5.9 21.1 5 20 5M20 19H4V7H8.11L10.11 5H13.89L15.89 7H20V19M12 8C9.2 8 7 10.2 7 13H9L6 16L3 13H5C5 9.1 8.1 6 12 6V8M15 10L18 7L21 10H19C19 13.9 15.9 17 12 17V15C14.8 15 17 12.8 17 10H15Z" />
    </svg>
  );
}
import styles from './MobileCallHeader.module.scss';

export interface MobileCallHeaderProps {
  title: string;
  elapsedLabel?: string;
  recording?: boolean;
  cameraOn: boolean;
  mode: 'video' | 'audio' | 'phone';
  view?: 'speaker' | 'grid';
  showViewToggle?: boolean;
  onBack?: () => void;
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
  onBack,
  onMinimize,
  onFlipCamera,
  onStopRecording,
  onViewToggle,
}: MobileCallHeaderProps) {
  return (
    <div className={styles['call-header']}>
      {/* Left: back + timer */}
      <div className={styles['call-header__left']}>
        {onBack && (
          <IconButton
            icon={<Icon glyph={<ChevronLeftIcon />} size="20" />}
            onClick={onBack}
            aria-label="Back to conversation"
            size="small"
            style="inverted"
            className={styles['call-header__icon-btn']}
          />
        )}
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
                    <ViewSpeakerGlyph size={20} />
                  ) : (
                    <ViewGridGlyph />
                  )
                }
                size="20"
              />
            }
            onClick={onViewToggle}
            aria-label={view === 'grid' ? 'Speaker view' : 'Grid view'}
            size="small"
            style="inverted"
            className={styles['call-header__icon-btn']}
          />
        )}
        {mode === 'video' && cameraOn && (
          <IconButton
            icon={<Icon glyph={<CameraFlipGlyph size={20} />} size="20" />}
            onClick={onFlipCamera}
            aria-label="Flip camera"
            size="small"
            style="inverted"
            className={styles['call-header__icon-btn']}
          />
        )}
        <IconButton
          icon={<Icon glyph={<ChevronDownIcon />} size="20" />}
          onClick={onMinimize}
          aria-label="Minimize call"
          size="small"
          style="inverted"
          className={styles['call-header__icon-btn']}
        />
      </div>
    </div>
  );
}
