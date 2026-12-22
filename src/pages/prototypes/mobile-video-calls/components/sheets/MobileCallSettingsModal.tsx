import { MobileModal, MobileMenuItem } from '@mattermost/compass-proto';
import { Switch } from '@mattermost/compass-ui/components/switch';
import styles from './MobileCallSettingsModal.module.scss';

interface MobileCallSettingsModalProps {
  skipPreJoin: boolean;
  cameraOn: boolean;
  soundOn: boolean;
  onSkipPreJoinChange: (v: boolean) => void;
  onSoundOnChange: (v: boolean) => void;
  onClose: () => void;
}

export default function MobileCallSettingsModal({
  skipPreJoin,
  cameraOn,
  soundOn,
  onSkipPreJoinChange,
  onSoundOnChange,
  onClose,
}: MobileCallSettingsModalProps) {
  return (
    <MobileModal title="Call settings" onCloseClick={onClose}>
      <div className={styles['settings']}>
        <section className={styles['settings__section']}>
          <h3 className={styles['settings__heading']}>Audio</h3>
          <MobileMenuItem
            label="Sounds"
            trailingVisual={
              <Switch
                checked={soundOn}
                onChange={(e) => onSoundOnChange(e.target.checked)}
                aria-label="Sounds"
              />
            }
          />
        </section>
        <section className={styles['settings__section']}>
          <h3 className={styles['settings__heading']}>Video</h3>
          <MobileMenuItem
            label="Camera on when joining"
            trailingVisual={
              <Switch
                checked={cameraOn}
                onChange={() => {}}
                aria-label="Camera on when joining"
              />
            }
          />
        </section>
        <section className={styles['settings__section']}>
          <h3 className={styles['settings__heading']}>General</h3>
          <MobileMenuItem
            label="Skip pre-join"
            secondaryLabel="Start calls immediately without a lobby"
            secondaryLabelPosition="below"
            trailingVisual={
              <Switch
                checked={skipPreJoin}
                onChange={(e) => onSkipPreJoinChange(e.target.checked)}
                aria-label="Skip pre-join"
              />
            }
          />
        </section>
      </div>
    </MobileModal>
  );
}
