import { useEffect, useState } from 'react';
import { Modal, ModalOverlay } from '@mattermost/compass-ui/components/modal';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import NotificationsSettings from './NotificationsSettings';
import SettingsSidebar from './SettingsSidebar';
import {
  activeWindows,
  rangeError,
  scheduleDraft,
  statusInvalid,
  type ScheduleState,
} from '../workingHoursData';
import styles from './SettingsModal.module.scss';

type Props = {
  open: boolean;
  /** Element the scrim is staged in (keeps it inside the prototype shell). */
  container: HTMLElement | null;
  onClose: () => void;
  /** Open with the Working Hours section expanded (profile-menu entry). */
  startExpanded: boolean;
  schedule: ScheduleState;
  clock24: boolean;
  onSave: (next: ScheduleState) => void;
  /** Walkthrough mode: sit below the walkthrough focus layer so rings and notes show over the modal. */
  walkthroughActive?: boolean;
  /** Open the editor with the schedule switched on, so a walkthrough step has controls to show. */
  seedOn?: boolean;
};

function isInvalid(s: ScheduleState): boolean {
  // Turning the feature off can always be saved; the setup is kept as-is.
  if (!s.enabled) return false;
  const ranges = Object.values(activeWindows(s));
  if (statusInvalid(s)) return true;
  if (ranges.length === 0) return true; // custom with no days selected
  return ranges.some((r) => !!r && rangeError(r) !== null);
}

/** Settings modal with only the Notifications → Working hours section built. */
export function SettingsModal({
  open,
  container,
  onClose,
  startExpanded,
  schedule,
  clock24,
  onSave,
  walkthroughActive = false,
  seedOn = false,
}: Props) {
  const [expanded, setExpanded] = useState(startExpanded);
  const [draft, setDraft] = useState<ScheduleState>(schedule);
  const [workingHoursSeen, setWorkingHoursSeen] = useState(startExpanded);

  // Re-seed whenever the modal is (re)opened from a different entry point.
  useEffect(() => {
    if (open) {
      setExpanded(startExpanded);
      const opened = scheduleDraft(schedule);
      setDraft(
        startExpanded
          ? seedOn
            ? { ...opened, enabled: true }
            : opened
          : schedule,
      );
      if (startExpanded) setWorkingHoursSeen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, startExpanded]);

  const noDays = Object.keys(activeWindows(draft)).length === 0;

  return (
    <ModalOverlay
      open={open}
      onClose={onClose}
      container={container}
      lockScroll={false}
      zIndex={walkthroughActive ? 40 : undefined}
      style={{ position: 'absolute' }}
    >
      <Modal
        open={open}
        title="Settings"
        size="large"
        className={styles['settings-modal']}
        bodyPadding="none"
        scrollable={false}
        onClose={onClose}
      >
        <div className={styles['settings-modal__layout']}>
          <SettingsSidebar activeId="availability" />
          <Scrollbar className={styles['settings-modal__pane']}>
            <NotificationsSettings
              schedule={schedule}
              draft={draft}
              onDraftChange={setDraft}
              clock24={clock24}
              expanded={expanded}
              showNewBadge={!workingHoursSeen}
              invalid={isInvalid(draft)}
              noDays={noDays}
              onEdit={() => {
                setDraft(scheduleDraft(schedule));
                setWorkingHoursSeen(true);
                setExpanded(true);
              }}
              onSave={() => {
                onSave({ ...draft, configured: true });
                setExpanded(false);
              }}
              onCancel={() => {
                setDraft(schedule);
                setExpanded(false);
              }}
            />
          </Scrollbar>
        </div>
      </Modal>
    </ModalOverlay>
  );
}
