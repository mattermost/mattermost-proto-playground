import { useState } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Modal, ModalOverlay } from '@mattermost/compass-ui/components/modal';
import { Select } from '@mattermost/compass-ui/components/select';
import { TextArea } from '@mattermost/compass-ui/components/text-area';
import { TextInput } from '@mattermost/compass-ui/components/text-input';
import { DEFAULT_STATUSES } from '../spacesBasicData';
import styles from './BasicModals.module.scss';

export interface NewSpaceInput {
  name: string;
  description: string;
  statusId: string | null;
}

export interface CreateSpaceModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: NewSpaceInput) => void;
}

/** A Space starts empty: a name, an optional description and status. */
export function CreateSpaceModal({
  open,
  onClose,
  onCreate,
}: CreateSpaceModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('none');

  const reset = () => {
    setName('');
    setDescription('');
    setStatus('none');
  };

  const create = () => {
    if (!name.trim()) return;
    onCreate({
      name: name.trim(),
      description: description.trim(),
      statusId: status === 'none' ? null : status,
    });
  };

  return (
    <ModalOverlay open={open} onClose={onClose} onExited={reset}>
      <Modal
        title="New Space"
        onClose={onClose}
        footer={
          <>
            <Button emphasis="tertiary" onClick={onClose}>
              Cancel
            </Button>
            <Button emphasis="primary" disabled={!name.trim()} onClick={create}>
              Create Space
            </Button>
          </>
        }
      >
        <form
          className={styles['basic-modal']}
          onSubmit={(event) => {
            event.preventDefault();
            create();
          }}
        >
          <p className={styles['basic-modal__intro']}>
            A Space groups channels, pages, boards and runs. Only you can open
            it until you invite people.
          </p>
          <TextInput
            label="Name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Credential spray response"
          />
          <TextArea
            label="Description (optional)"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <Select
            label="Status"
            value={status}
            onChange={setStatus}
            zIndex={1100}
            options={[
              { value: 'none', label: 'No status' },
              ...DEFAULT_STATUSES.filter((option) => !option.finished).map(
                (option) => ({ value: option.id, label: option.label }),
              ),
            ]}
          />
        </form>
      </Modal>
    </ModalOverlay>
  );
}
