import { MobileBottomSheet, MobileMenuItem } from '@mattermost/compass-proto';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { Icon } from '@mattermost/compass-ui/components/icon';
import HandRightOutlineIcon from '@mattermost/compass-icons/components/hand-right-outline';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import type { VideoParticipant } from '@/types/videoCall';

interface ParticipantsSheetProps {
  open: boolean;
  participants: readonly VideoParticipant[];
  selfId: string;
  onClose: () => void;
  onTapParticipant?: (id: string) => void;
}

export default function ParticipantsSheet({
  open,
  participants,
  selfId,
  onClose,
  onTapParticipant,
}: ParticipantsSheetProps) {
  const raisedHands = participants.filter((p) => p.handRaised);
  const others = participants.filter((p) => !p.handRaised);

  const renderParticipant = (p: VideoParticipant) => (
    <MobileMenuItem
      key={p.id}
      label={p.id === selfId ? `${p.name} (You)` : p.name}
      leadingVisual={<UserAvatar src={p.avatarSrc} alt={p.name} size="32" />}
      trailingVisual={
        p.handRaised ? (
          <Icon glyph={<HandRightOutlineIcon />} size="20" />
        ) : p.muted ? (
          <Icon glyph={<MicrophoneOffIcon />} size="20" />
        ) : undefined
      }
      onClick={
        onTapParticipant && p.id !== selfId
          ? () => {
              onTapParticipant(p.id);
              onClose();
            }
          : undefined
      }
    />
  );

  return (
    <MobileBottomSheet
      open={open}
      onClose={onClose}
      title={`Participants (${participants.length})`}
    >
      {raisedHands.length > 0 && raisedHands.map(renderParticipant)}
      {others.map(renderParticipant)}
    </MobileBottomSheet>
  );
}
