import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import CloseIcon from '@mattermost/compass-icons/components/close';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import { usePopoverTransition } from '@/hooks/usePopoverTransition';
import styles from './AgentFab.module.scss';

export interface AgentFabProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  agentName: string;
  /** The chat, shown in a popover above the button. */
  children: ReactNode;
}

/**
 * A round button that floats at the bottom right of a Space. It opens the
 * Space's agent in a popover, so you can ask from anywhere in the Space.
 */
export function AgentFab({
  open,
  onToggle,
  onClose,
  agentName,
  children,
}: AgentFabProps) {
  const { mounted, visible } = usePopoverTransition(open);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Escape closes the chat and puts focus back on the button.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      onClose();
      buttonRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <div className={styles['agent-fab']}>
      {mounted ? (
        <div
          className={`${styles['agent-fab__popover']} ${
            visible ? styles['agent-fab__popover--open'] : ''
          }`}
          role="dialog"
          aria-label={`Ask ${agentName}`}
        >
          {children}
        </div>
      ) : null}
      <button
        ref={buttonRef}
        type="button"
        className={styles['agent-fab__button']}
        aria-label={open ? `Close ${agentName}` : `Ask ${agentName}`}
        aria-expanded={open}
        onClick={onToggle}
      >
        <Icon
          glyph={open ? <CloseIcon /> : <CreationOutlineIcon />}
          size="24"
        />
      </button>
    </div>
  );
}
