import { useRef, useState } from 'react';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import SendOutlineIcon from '@mattermost/compass-icons/components/send-outline';
import { Icon } from '@mattermost/compass-ui/components/icon';
import styles from './AgentChatBox.module.scss';

export interface AgentChatBoxProps {
  placeholder: string;
  /** Called with the message when it's sent. */
  onSend?: (text: string) => void;
  /** Accessible name for the field. */
  label?: string;
  /** A smaller, lighter pill for use in a header. */
  compact?: boolean;
}

/**
 * Agent chat pill from the agents-vision prototype (plus, field, send).
 * MessageInput is the channel composer, so it does not carry this shape.
 */
export function AgentChatBox({
  placeholder,
  onSend,
  label = 'Ask about your work',
  compact = false,
}: AgentChatBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState('');
  const canSend = draft.trim().length > 0;
  const send = () => {
    if (!canSend) return;
    onSend?.(draft.trim());
    setDraft('');
  };

  return (
    <div
      className={`${styles['agent-chat-box']} ${
        compact ? styles['agent-chat-box--compact'] : ''
      }`}
    >
      <button
        type="button"
        className={styles['agent-chat-box__plus']}
        aria-label="Add to your question"
        onClick={() => inputRef.current?.focus()}
      >
        <Icon glyph={<PlusIcon />} size="16" />
      </button>
      <input
        ref={inputRef}
        className={styles['agent-chat-box__input']}
        type="text"
        placeholder={placeholder}
        value={draft}
        aria-label={label}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && canSend) {
            event.preventDefault();
            send();
          }
        }}
      />
      <button
        type="button"
        className={styles['agent-chat-box__send']}
        aria-label="Send message"
        disabled={!canSend}
        onClick={send}
      >
        <Icon glyph={<SendOutlineIcon />} size="16" />
      </button>
    </div>
  );
}
