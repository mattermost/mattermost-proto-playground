import { MobileMenuItem } from '@mattermost/compass-proto';
import CallSheet from './CallSheet';
import { Icon } from '@mattermost/compass-ui/components/icon';
import VideoOutlineIcon from '@mattermost/compass-icons/components/video-outline';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import CellphoneIcon from '@mattermost/compass-icons/components/cellphone';
import LinkIcon from '@mattermost/compass-icons/components/link-variant';
import CogIcon from '@mattermost/compass-icons/components/cog-outline';
import { useMobileVideoCall } from '../../mobileVideoCallContext';

interface StartCallSheetProps {
  open: boolean;
  formFactor?: 'phone' | 'tablet';
  onClose: () => void;
}

export default function StartCallSheet({
  open,
  formFactor,
  onClose,
}: StartCallSheetProps) {
  const { state, actions } = useMobileVideoCall();
  const { features, callContext } = state;

  function start(opts: Parameters<typeof actions.startCall>[0]) {
    actions.startCall(opts);
    onClose();
  }

  return (
    <CallSheet
      open={open}
      onClose={onClose}
      title="Start a call"
      formFactor={formFactor}
    >
      {features.video && (
        <MobileMenuItem
          label="Start video call"
          leadingVisual={<Icon glyph={<VideoOutlineIcon />} size="20" />}
          onClick={() => start({ video: true })}
        />
      )}
      <MobileMenuItem
        label="Start audio call"
        leadingVisual={<Icon glyph={<MicrophoneIcon />} size="20" />}
        onClick={() => start({ audioOnly: true })}
      />
      <MobileMenuItem
        label="Copy call link"
        leadingVisual={<Icon glyph={<LinkIcon />} size="20" />}
        onClick={onClose}
        divider={!(callContext === 'dm' && features.phone)}
      />
      {callContext === 'dm' && features.phone && (
        <MobileMenuItem
          label="Phone call"
          secondaryLabel="Marco Rinaldi · Office"
          secondaryLabelPosition="below"
          leadingVisual={<Icon glyph={<CellphoneIcon />} size="20" />}
          onClick={() => start({ phone: true })}
          divider
        />
      )}
      <MobileMenuItem
        label="Call settings"
        leadingVisual={<Icon glyph={<CogIcon />} size="20" />}
        onClick={onClose}
      />
    </CallSheet>
  );
}
