import { useRef, useState } from 'react';
import AtIcon from '@mattermost/compass-icons/components/at';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import EmoticonOutlineIcon from '@mattermost/compass-icons/components/emoticon-outline';
import FormatLetterCaseIcon from '@mattermost/compass-icons/components/format-letter-case';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import SendIcon from '@mattermost/compass-icons/components/send';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { useOxide } from '../../OxideProvider';
import { cx } from '../../utils/cx';
import styles from './ComposeBar.module.scss';

export interface ComposeBarProps {
  /** "Write to {channel}", "Reply…". */
  placeholder: string;
  onSend: (text: string) => void;
  /** Opens the attach sheet. */
  onAttach?: () => void;
  /** "Aiko Tan is typing…" line above the bar (hidden when typing is gated). */
  typing?: string;
  /** Replaces the bar with a muted line (archived, no permission). */
  disabledReason?: string;
}

const TOOLS = [
  { label: 'Rewrite', glyph: <CreationOutlineIcon /> },
  { label: 'Mention', glyph: <AtIcon /> },
  { label: 'Show formatting', glyph: <FormatLetterCaseIcon /> },
  { label: 'Emoji', glyph: <EmoticonOutlineIcon /> },
];

/**
 * Message composer (ComposeBar.kt / OxideComposeChrome.swift). Android: a
 * docked solid bar with a hairline, the field over a toolbar. iOS 26: a
 * floating glass panel that collapses to one capsule (attach · field · send)
 * until focused. Attach is a `chipBg` circle; Send is a `buttonBg` circle.
 * Sending works offline: posts go to the outbox.
 */
export default function ComposeBar({
  placeholder,
  onSend,
  onAttach,
  typing,
  disabledReason,
}: ComposeBarProps) {
  const { platform, gates } = useOxide();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const ios = platform === 'ios';
  const expanded = !ios || focused || text.length > 0;
  const canSend = text.trim().length > 0;

  const send = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText('');
    fieldRef.current?.focus();
  };

  if (disabledReason) {
    return (
      <div className={styles['compose-bar__disabled']}>{disabledReason}</div>
    );
  }

  const attach = (
    <button
      type="button"
      className={styles['compose-bar__attach']}
      aria-label="Attach"
      onClick={onAttach}
    >
      <Icon glyph={<PlusIcon />} size="20" />
    </button>
  );
  const sendButton = (
    <button
      type="button"
      className={styles['compose-bar__send']}
      aria-label={canSend ? 'Send' : 'Send, disabled'}
      aria-disabled={!canSend}
      onMouseDown={(event) => event.preventDefault()}
      onClick={send}
    >
      <Icon glyph={<SendIcon />} size="16" />
    </button>
  );

  return (
    <div
      className={cx(
        styles['compose-bar'],
        styles[`compose-bar--${platform}`],
        expanded && styles['compose-bar--expanded'],
      )}
    >
      {typing && gates.emitTyping ? (
        <div className={styles['compose-bar__typing']}>{typing}</div>
      ) : null}
      <div className={styles['compose-bar__panel']}>
        {!expanded ? attach : null}
        <textarea
          ref={fieldRef}
          className={styles['compose-bar__field']}
          rows={1}
          value={text}
          placeholder={placeholder}
          aria-label={placeholder}
          onChange={(event) => setText(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
        />
        {!expanded ? sendButton : null}
        {expanded ? (
          <div className={styles['compose-bar__toolbar']}>
            {attach}
            {TOOLS.map((tool) => (
              <button
                key={tool.label}
                type="button"
                className={styles['compose-bar__tool']}
                aria-label={tool.label}
                onMouseDown={(event) => event.preventDefault()}
              >
                <Icon glyph={tool.glyph} size="24" />
              </button>
            ))}
            <span className={styles['compose-bar__spacer']} />
            {sendButton}
          </div>
        ) : null}
      </div>
    </div>
  );
}
