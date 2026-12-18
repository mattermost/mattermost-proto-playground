import { MobileBottomSheet, MobileMenuItem } from '@mattermost/compass-proto';
import { Icon } from '@mattermost/compass-ui/components/icon';
import AccountRemoveOutlineIcon from '@mattermost/compass-icons/components/account-minus-outline';
import CrownIcon from '@mattermost/compass-icons/components/crown-outline';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import PinIcon from '@mattermost/compass-icons/components/pin';
import PinOffIcon from '@mattermost/compass-icons/components/pin-outline';

interface TileActionSheetProps {
  open: boolean;
  participantName: string;
  isPinned: boolean;
  isSelf: boolean;
  onClose: () => void;
  onPin: () => void;
  onMute: () => void;
  onMakeHost: () => void;
  onRemove: () => void;
}

export default function TileActionSheet({
  open,
  participantName,
  isPinned,
  isSelf,
  onClose,
  onPin,
  onMute,
  onMakeHost,
  onRemove,
}: TileActionSheetProps) {
  return (
    <MobileBottomSheet open={open} onClose={onClose} title={participantName}>
      <MobileMenuItem
        label={isPinned ? 'Unpin' : 'Pin to stage'}
        leadingVisual={
          <Icon glyph={isPinned ? <PinOffIcon /> : <PinIcon />} size="20" />
        }
        onClick={() => {
          onPin();
          onClose();
        }}
      />
      {!isSelf && (
        <>
          <MobileMenuItem
            label="Mute"
            leadingVisual={<Icon glyph={<MicrophoneOffIcon />} size="20" />}
            onClick={() => {
              onMute();
              onClose();
            }}
          />
          <MobileMenuItem
            label="Make host"
            leadingVisual={<Icon glyph={<CrownIcon />} size="20" />}
            onClick={() => {
              onMakeHost();
              onClose();
            }}
          />
          <MobileMenuItem
            label="Remove from call"
            leadingVisual={
              <Icon glyph={<AccountRemoveOutlineIcon />} size="20" />
            }
            destructive
            onClick={() => {
              onRemove();
              onClose();
            }}
          />
        </>
      )}
    </MobileBottomSheet>
  );
}
