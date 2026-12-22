import { useEffect, useState } from 'react';
import BellOutlineIcon from '@mattermost/compass-icons/components/bell-outline';
import ClockOutlineIcon from '@mattermost/compass-icons/components/clock-outline';
import DockLeftIcon from '@mattermost/compass-icons/components/dock-left';
import EyeOutlineIcon from '@mattermost/compass-icons/components/eye-outline';
import PhoneInTalkIcon from '@mattermost/compass-icons/components/phone-in-talk';
import TuneIcon from '@mattermost/compass-icons/components/tune';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { UserSettingsModal } from '@mattermost/compass-proto';
import NotificationsSettings from './NotificationsSettings';
import {
  activeWindows,
  rangeError,
  scheduleDraft,
  statusInvalid,
  type ScheduleState,
} from '../workingHoursData';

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

const NAV_GROUPS = [
  {
    items: [
      {
        id: 'notifications',
        label: 'Notifications',
        icon: <Icon glyph={<BellOutlineIcon />} size="16" />,
      },
      {
        id: 'availability',
        label: 'Availability',
        icon: <Icon glyph={<ClockOutlineIcon />} size="16" />,
      },
      {
        id: 'display',
        label: 'Display',
        icon: <Icon glyph={<EyeOutlineIcon />} size="16" />,
      },
      {
        id: 'sidebar',
        label: 'Sidebar',
        icon: <Icon glyph={<DockLeftIcon />} size="16" />,
      },
      {
        id: 'advanced',
        label: 'Advanced',
        icon: <Icon glyph={<TuneIcon />} size="16" />,
      },
    ],
  },
  {
    heading: 'PLUGIN PREFERENCES',
    items: [
      {
        id: 'calls',
        label: 'Calls',
        icon: <Icon glyph={<PhoneInTalkIcon />} size="16" />,
      },
    ],
  },
];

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
    } else {
      // Collapse the sections and drop unsaved edits while the modal exits, so
      // the next open starts clean instead of reviving the last state.
      setExpanded(false);
      setDraft(schedule);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, startExpanded]);

  const noDays = Object.keys(activeWindows(draft)).length === 0;

  return (
    <UserSettingsModal
      open={open}
      onClose={onClose}
      container={container}
      lockScroll={false}
      zIndex={walkthroughActive ? 40 : undefined}
      overlayStyle={{ position: 'absolute' }}
      navGroups={NAV_GROUPS}
      activeNavId="availability"
    >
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
    </UserSettingsModal>
  );
}
