import Modal from '@/components/ui/Modal/Modal';
import Button from '@/components/ui/Button/Button';
import styles from './ReplaceValueModal.module.scss';

export interface BlockedValueDeleteDialogProps {
  onClose: () => void;
}

export default function BlockedValueDeleteDialog({
  onClose,
}: BlockedValueDeleteDialogProps) {
  return (
    <div className={styles['replace']} role="presentation">
      <button
        type="button"
        className={styles['replace__scrim']}
        aria-label="Close"
        onClick={onClose}
      />
      <div className={styles['replace__dialog']}>
        <Modal
          size="Small"
          title="Can't delete this value"
          onClose={onClose}
          headerDivider={false}
          footerDivider={false}
          footer={
            <div className={styles['replace__footer']}>
              <Button emphasis="Primary" onClick={onClose}>
                OK
              </Button>
            </div>
          }
        >
          <p className={styles['replace__lead']} role="alert">
            This value is applied to channels. You cannot delete it.
          </p>
        </Modal>
      </div>
    </div>
  );
}
