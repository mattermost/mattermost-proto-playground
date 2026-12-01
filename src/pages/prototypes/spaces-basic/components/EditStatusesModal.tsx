import { useState } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Checkbox } from '@mattermost/compass-ui/components/checkbox';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { Modal, ModalOverlay } from '@mattermost/compass-ui/components/modal';
import { Select } from '@mattermost/compass-ui/components/select';
import { TextInput } from '@mattermost/compass-ui/components/text-input';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import TrashCanOutlineIcon from '@mattermost/compass-icons/components/trash-can-outline';
import {
  STATUS_COLORS,
  type StatusColor,
  type StatusOption,
} from '../spacesBasicData';
import { StatusDot } from './StatusPicker';
import styles from './EditStatusesModal.module.scss';

export interface EditStatusesModalProps {
  open: boolean;
  spaceName: string;
  statuses: StatusOption[];
  onClose: () => void;
  onSave: (statuses: StatusOption[]) => void;
}

/**
 * The owner names, colors, adds and removes a Space's statuses, and marks
 * which ones mean the work is finished.
 */
export function EditStatusesModal(props: EditStatusesModalProps) {
  // A new editor each time it opens, so edits start from the saved list.
  const [session, setSession] = useState(0);
  const [wasOpen, setWasOpen] = useState(props.open);
  if (props.open !== wasOpen) {
    setWasOpen(props.open);
    if (props.open) setSession((n) => n + 1);
  }
  return (
    <ModalOverlay open={props.open} onClose={props.onClose}>
      <Editor key={session} {...props} />
    </ModalOverlay>
  );
}

function Editor({
  spaceName,
  statuses,
  onClose,
  onSave,
}: EditStatusesModalProps) {
  const [draft, setDraft] = useState<StatusOption[]>(statuses);
  const blank = draft.some((status) => !status.label.trim());

  const update = (id: string, patch: Partial<StatusOption>) =>
    setDraft((prev) =>
      prev.map((status) =>
        status.id === id ? { ...status, ...patch } : status,
      ),
    );

  const add = () =>
    setDraft((prev) => [
      ...prev,
      { id: `status-${Date.now()}`, label: '', color: 'neutral' },
    ]);

  return (
    <Modal
      title="Edit statuses"
      subtitle={spaceName}
      onClose={onClose}
      scrollable
      footer={
        <>
          <Button emphasis="tertiary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            emphasis="primary"
            disabled={blank || draft.length === 0}
            onClick={() =>
              onSave(
                draft.map((status) => ({
                  ...status,
                  label: status.label.trim(),
                })),
              )
            }
          >
            Save
          </Button>
        </>
      }
    >
      <div className={styles['edit-statuses']}>
        <p className={styles['edit-statuses__intro']}>
          Statuses say where this Space is. Only this Space uses them. A
          finished status offers to archive the Space.
        </p>
        <ol className={styles['edit-statuses__list']}>
          {draft.map((status, index) => (
            <li key={status.id} className={styles['edit-statuses__row']}>
              <Select
                size="small"
                aria-label={`Color for ${status.label || `status ${index + 1}`}`}
                className={styles['edit-statuses__color']}
                value={status.color}
                leadingIcon={<StatusDot color={status.color} />}
                zIndex={1100}
                onChange={(value) =>
                  update(status.id, { color: value as StatusColor })
                }
                options={STATUS_COLORS.map((color) => ({
                  value: color.value,
                  label: color.label,
                  leadingVisual: <StatusDot color={color.value} />,
                }))}
              />
              <TextInput
                size="small"
                aria-label={`Name for status ${index + 1}`}
                className={styles['edit-statuses__name']}
                value={status.label}
                placeholder="Status name"
                onChange={(event) =>
                  update(status.id, { label: event.target.value })
                }
              />
              <Checkbox
                checked={Boolean(status.finished)}
                onChange={() =>
                  update(status.id, { finished: !status.finished })
                }
              >
                Finished
              </Checkbox>
              <IconButton
                size="small"
                icon={<TrashCanOutlineIcon />}
                aria-label={`Remove ${status.label || 'this status'}`}
                disabled={draft.length === 1}
                onClick={() =>
                  setDraft((prev) =>
                    prev.filter((other) => other.id !== status.id),
                  )
                }
              />
            </li>
          ))}
        </ol>
        <Button
          emphasis="tertiary"
          size="small"
          className={styles['edit-statuses__add']}
          leadingIcon={<PlusIcon />}
          onClick={add}
        >
          Add status
        </Button>
      </div>
    </Modal>
  );
}
