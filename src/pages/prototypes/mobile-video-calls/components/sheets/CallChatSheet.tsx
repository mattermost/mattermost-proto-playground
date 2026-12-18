import { useState, useEffect } from 'react';
import CallSheet from './CallSheet';
import { MobileMessage, MobileMessageInput } from '@mattermost/compass-proto';
import { avatars } from '@/fixtures/avatarRegistry';
import {
  getCallChat,
  appendCallChat,
  markCallChatSeen,
} from '../../../video-calls/scenes/callChat';
import styles from './CallChatSheet.module.scss';

interface CallChatSheetProps {
  open: boolean;
  formFactor?: 'phone' | 'tablet';
  callStartedAt: number | null;
  selfName?: string;
  onClose: () => void;
}

export default function CallChatSheet({
  open,
  formFactor,
  callStartedAt,
  selfName = 'Leonard Riley',
  onClose,
}: CallChatSheetProps) {
  const [messages, setMessages] = useState(() => getCallChat(callStartedAt));
  const [draft, setDraft] = useState('');

  useEffect(() => {
    setMessages(getCallChat(callStartedAt));
  }, [callStartedAt]);

  useEffect(() => {
    if (open) {
      markCallChatSeen(callStartedAt);
    }
  }, [open, callStartedAt]);

  const send = (text: string) => {
    const time = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
    const updated = appendCallChat(callStartedAt, {
      id: `me-${Date.now()}`,
      username: selfName,
      avatarSrc: avatars['leonard-riley'],
      timestamp: time,
      text,
    });
    setMessages(updated);
    setDraft('');
  };

  return (
    <CallSheet
      open={open}
      onClose={onClose}
      title="Call chat"
      formFactor={formFactor}
    >
      <div className={styles['chat']}>
        <div className={styles['chat__messages']}>
          {messages.map((m) => (
            <MobileMessage
              key={m.id}
              username={m.username}
              avatarAlt={m.username}
              avatarSrc={m.avatarSrc}
              timestamp={m.timestamp}
            >
              <span>{m.text}</span>
            </MobileMessage>
          ))}
        </div>
        <div className={styles['chat__input']}>
          <MobileMessageInput
            value={draft}
            onChange={setDraft}
            onSend={() => {
              if (draft.trim()) send(draft.trim());
            }}
            placeholder="Message…"
          />
        </div>
      </div>
    </CallSheet>
  );
}
