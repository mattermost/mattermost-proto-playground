import { MobileMenuItem, CallInfoPanel } from '@mattermost/compass-proto';
import CallSheet from './CallSheet';
import { Icon } from '@mattermost/compass-ui/components/icon';
import AccountMultipleOutlineIcon from '@mattermost/compass-icons/components/account-multiple-outline';
import ChatOutlineIcon from '@mattermost/compass-icons/components/message-outline';
import CogOutlineIcon from '@mattermost/compass-icons/components/cog-outline';
import HandRightOutlineIcon from '@mattermost/compass-icons/components/hand-right-outline';
import HandRightIcon from '@mattermost/compass-icons/components/hand-right';
import InformationOutlineIcon from '@mattermost/compass-icons/components/information-outline';
import MonitorShareIcon from '@mattermost/compass-icons/components/monitor-share';
import RecordIcon from '@mattermost/compass-icons/components/record-circle-outline';
import {
  DIAL_IN_NUMBER,
  DIAL_IN_PIN,
  EXTERNAL_LINK,
  INTERNAL_LINK,
} from '@/fixtures/calls/callConstants';
import styles from './CallMoreSheet.module.scss';

interface CallMoreSheetProps {
  open: boolean;
  formFactor?: 'phone' | 'tablet';
  handRaised: boolean;
  recording: boolean;
  externalEnabled: boolean;
  callContext: string;
  onClose: () => void;
  onOpenParticipants: () => void;
  onToggleHand: () => void;
  onToggleRecording: () => void;
  onOpenChat: () => void;
  onShareScreen: () => void;
  onOpenInfo: () => void;
  onOpenSettings: () => void;
  onExternalEnabledChange: (v: boolean) => void;
}

export default function CallMoreSheet({
  open,
  formFactor,
  handRaised,
  recording,
  externalEnabled,
  callContext,
  onClose,
  onOpenParticipants,
  onToggleHand,
  onToggleRecording,
  onOpenChat,
  onShareScreen,
  onOpenInfo,
  onOpenSettings,
  onExternalEnabledChange,
}: CallMoreSheetProps) {
  return (
    <CallSheet
      open={open}
      onClose={onClose}
      title="More options"
      formFactor={formFactor}
    >
      <MobileMenuItem
        label="Participants"
        leadingVisual={
          <Icon glyph={<AccountMultipleOutlineIcon />} size="20" />
        }
        onClick={() => {
          onOpenParticipants();
          onClose();
        }}
      />
      <MobileMenuItem
        label={handRaised ? 'Lower hand' : 'Raise hand'}
        leadingVisual={
          <Icon
            glyph={handRaised ? <HandRightIcon /> : <HandRightOutlineIcon />}
            size="20"
          />
        }
        onClick={() => {
          onToggleHand();
          onClose();
        }}
      />
      <MobileMenuItem
        label={recording ? 'Stop recording' : 'Record call'}
        leadingVisual={<Icon glyph={<RecordIcon />} size="20" />}
        onClick={() => {
          onToggleRecording();
          onClose();
        }}
      />
      <MobileMenuItem
        label="Call chat"
        leadingVisual={<Icon glyph={<ChatOutlineIcon />} size="20" />}
        onClick={() => {
          onOpenChat();
          onClose();
        }}
      />
      <MobileMenuItem
        label="Share screen"
        leadingVisual={<Icon glyph={<MonitorShareIcon />} size="20" />}
        onClick={() => {
          onShareScreen();
          onClose();
        }}
      />
      <MobileMenuItem
        label="Call info"
        leadingVisual={<Icon glyph={<InformationOutlineIcon />} size="20" />}
        onClick={() => {
          onOpenInfo();
          onClose();
        }}
      />
      <MobileMenuItem
        label="Call settings"
        leadingVisual={<Icon glyph={<CogOutlineIcon />} size="20" />}
        onClick={() => {
          onOpenSettings();
          onClose();
        }}
      />
      {callContext !== 'dm' && (
        <div className={styles['call-info-panel']}>
          <CallInfoPanel
            fullWidth
            externalLink={EXTERNAL_LINK}
            internalLink={INTERNAL_LINK}
            dialInNumber={DIAL_IN_NUMBER}
            dialInPin={DIAL_IN_PIN}
            externalEnabled={externalEnabled}
            onExternalEnabledChange={onExternalEnabledChange}
          />
        </div>
      )}
    </CallSheet>
  );
}
