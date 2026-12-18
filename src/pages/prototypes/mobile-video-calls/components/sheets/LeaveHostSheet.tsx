import { MobileMenuItem } from '@mattermost/compass-proto';
import CallSheet from './CallSheet';
import { Icon } from '@mattermost/compass-ui/components/icon';
import ExitToAppIcon from '@mattermost/compass-icons/components/exit-to-app';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';

interface LeaveHostSheetProps {
  open: boolean;
  formFactor?: 'phone' | 'tablet';
  onClose: () => void;
  onEndForEveryone: () => void;
  onLeave: () => void;
}

export default function LeaveHostSheet({
  open,
  formFactor,
  onClose,
  onEndForEveryone,
  onLeave,
}: LeaveHostSheetProps) {
  return (
    <CallSheet
      open={open}
      onClose={onClose}
      title="Leave call"
      formFactor={formFactor}
    >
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
    </CallSheet>
  );
}
