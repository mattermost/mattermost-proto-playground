import Button from '@/components/ui/Button/Button';
import Modal from '@/components/ui/Modal/Modal';
import SectionNotice from '@/components/ui/SectionNotice/SectionNotice';
import Scrim from './Scrim';
import { useValueBounds } from './ValueBoundsContext';
import { UNLISTED_CHANNELS_AT_OR_BELOW_CONFIDENTIAL, plural } from './valueBoundsModel';
import styles from './ServerLevelGuards.module.scss';

/**
 * Help + dry run under "Global classification level". The check runs as the
 * admin picks, not after Save. A level with channels above it can't be saved
 * (#39856).
 */
export default function ServerLevelGuards() {
  const vb = useValueBounds();
  const capped = vb.rules.Channels.limit === 'at-or-below-parent';

  return (
    <div className={styles['guards']}>
      <p className={styles['guards__help']}>
        Shown in the banner at the top of Mattermost.
        {capped
          ? ' Channels can’t be classified higher than this level.'
          : ' To stop channels going higher than this level, set a limit on Channels under Applies to.'}
      </p>
      {vb.blocking.length > 0 && vb.serverDraft && (
        <SectionNotice
          type="Warning"
          title={`${plural(vb.blocking.length, 'channel is', 'channels are')} above ${vb.serverDraft}`}
          description={`The server level can't be set to ${vb.serverDraft} until ${
            vb.blocking.length === 1 ? 'that channel is' : 'those channels are'
          } lowered.`}
          primaryButtonLabel="Review channels"
          onPrimaryAction={vb.openWorklist}
        />
      )}
    </div>
  );
}

export function ClearServerLevelModal({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const vb = useValueBounds();
  const capped = vb.rules.Channels.limit === 'at-or-below-parent';
  const total = vb.channels.length + UNLISTED_CHANNELS_AT_OR_BELOW_CONFIDENTIAL;

  return (
    <Scrim onDismiss={onCancel}>
      <Modal
        size="Small"
        title="Turn off global classification?"
        onClose={onCancel}
        footer={
          <>
            <Button emphasis="Tertiary" onClick={onCancel}>
              Cancel
            </Button>
            <Button emphasis="Primary" destructive onClick={onConfirm}>
              Turn off
            </Button>
          </>
        }
      >
        <ul className={styles['guards__effects']}>
          <li>The {vb.serverLevel ?? 'classification'} banner disappears for everyone.</li>
          {capped && (
            <li>
              The limit stops applying to {plural(total, 'channel')}. Any level can be
              picked until a server level is set again.
            </li>
          )}
          <li>The change is recorded in the audit log.</li>
        </ul>
      </Modal>
    </Scrim>
  );
}
