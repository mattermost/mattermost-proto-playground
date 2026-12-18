import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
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
      <path d="M20 5H16.83L15 3H9L7.17 5H4C2.9 5 2 5.9 2 7V19C2 20.11 2.9 21 4 21H20C21.11 21 22 20.11 22 19V7C22 5.9 21.11 5 20 5M20 19H4V7H8.05L9.88 5H14.12L16 7H20V19M5 12H7.1C7.65 9.29 10.29 7.55 13 8.1C13.76 8.25 14.43 8.59 15 9L13.56 10.45C13.11 10.17 12.58 10 12 10C10.74 10 9.6 10.8 9.18 12H11L8 15L5 12M16.91 14C16.36 16.71 13.72 18.45 11 17.9C10.25 17.74 9.58 17.41 9 17L10.44 15.55C10.9 15.83 11.43 16 12 16C13.27 16 14.41 15.2 14.83 14H13L16 11L19 14H16.91Z" />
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
            icon={<Icon glyph={<ChevronDownIcon />} size="20" />}
            onClick={onBack}
            aria-label="Minimize call"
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
      </div>
    </div>
  );
}
