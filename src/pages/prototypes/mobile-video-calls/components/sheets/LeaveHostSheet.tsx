import { MobileBottomSheet, MobileMenuItem } from '@mattermost/compass-proto';
import { Icon } from '@mattermost/compass-ui/components/icon';
import ExitToAppIcon from '@mattermost/compass-icons/components/exit-to-app';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';

interface LeaveHostSheetProps {
  open: boolean;
  onClose: () => void;
  onEndForEveryone: () => void;
  onLeave: () => void;
}

export default function LeaveHostSheet({
  open,
  onClose,
  onEndForEveryone,
  onLeave,
}: LeaveHostSheetProps) {
  return (
    <MobileBottomSheet open={open} onClose={onClose} title="Leave call">
      <MobileMenuItem
        label="End call for everyone"
        secondaryLabel="This will end the call for all participants"
        secondaryLabelPosition="below"
        leadingVisual={<Icon glyph={<PhoneHangupIcon />} size="20" />}
        destructive
        onClick={() => {
          onEndForEveryone();
          onClose();
        }}
      />
      <MobileMenuItem
        label="Leave"
        secondaryLabel="Someone else will continue hosting"
        secondaryLabelPosition="below"
        leadingVisual={<Icon glyph={<ExitToAppIcon />} size="20" />}
        onClick={() => {
          onLeave();
          onClose();
        }}
      />
    </MobileBottomSheet>
  );
}
