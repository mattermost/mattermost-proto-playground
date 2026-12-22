import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { EmojiPopover, MobileEmojiPicker } from '@mattermost/compass-proto';
import { EmojiButton } from '@mattermost/compass-ui/components/emoji-button';
import { TextInput } from '@mattermost/compass-ui/components/text-input';
import { useOutsideClose } from '@/hooks/useOutsideClose';
import { usePopoverTransition } from '@/hooks/usePopoverTransition';
import styles from './CustomStatusFields.module.scss';

type Props = {
  /** Shown (and focusable) only while the custom status option is on. */
  open: boolean;
  emoji: string;
  text: string;
  onChange: (next: { emoji: string; text: string }) => void;
  /** Mobile forms use large. Default matches the desktop settings field. */
  size?: 'medium' | 'large';
  /** Device frame element. When set, emoji open in a mobile bottom sheet inside it. */
  mobileContainer?: HTMLElement | null;
};

const MAX_LENGTH = 100;

/**
 * Emoji and text for the custom status set outside working hours. The emoji
 * picker is compass-proto's EmojiPopover (MobileEmojiPicker on mobile); this host
 * owns open/close, the portal and positioning, as for every overlay.
 */
export function CustomStatusFields({
  open,
  emoji,
  text,
  onChange,
  size = 'medium',
  mobileContainer,
}: Props) {
  const uid = useId();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pos, setPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    above: boolean;
  } | null>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const isMobile = mobileContainer !== undefined;
  const popoverOpen = pickerOpen && !isMobile;
  const { mounted, visible } = usePopoverTransition(popoverOpen);

  const close = useCallback(() => setPickerOpen(false), []);

  // Collapsing the section closes the picker with it.
  useLayoutEffect(() => {
    if (!open) setPickerOpen(false);
  }, [open]);

  useLayoutEffect(() => {
    if (popoverOpen && triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect();
      // In the bottom third of the viewport the picker opens above the trigger.
      const above = r.top > (window.innerHeight * 2) / 3;
      setPos(
        above
          ? { bottom: window.innerHeight - r.top + 4, left: r.left, above }
          : { top: r.bottom + 4, left: r.left, above },
      );
    }
  }, [popoverOpen]);

  // The picker is portalled outside the Settings dialog, so keyboard users would
  // Tab past it. Move focus into it once it has rendered.
  useEffect(() => {
    if (!visible) return;
    popoverRef.current
      ?.querySelector<HTMLElement>('input, button, [tabindex]')
      ?.focus();
  }, [visible]);

  // Modal traps Tab inside its dialog and the picker sits outside it, so keep Tab
  // cycling within the picker while it is open (the event never reaches the trap).
  useEffect(() => {
    const el = popoverRef.current;
    if (!mounted || !el) return;
    const onTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const items = [
        ...el.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ];
      if (items.length === 0) return;
      e.preventDefault();
      e.stopPropagation();
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey
        ? items[(i <= 0 ? items.length : i) - 1]
        : items[(i + 1) % items.length];
      next.focus();
    };
    el.addEventListener('keydown', onTab);
    return () => el.removeEventListener('keydown', onTab);
  }, [mounted]);

  // Outside mousedown closes, but the trigger toggles itself.
  useOutsideClose(popoverRef, popoverOpen, () => {
    if (!triggerRef.current?.matches(':hover')) close();
  });

  useLayoutEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
        triggerRef.current?.querySelector('button')?.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [pickerOpen, close]);

  const selectEmoji = (picked: string) => {
    onChange({ emoji: picked, text });
    close();
    triggerRef.current?.querySelector('button')?.focus();
  };

  return (
    <div
      className={[
        styles['custom-status'],
        open && styles['custom-status--open'],
        size === 'large' && styles['custom-status--large'],
      ]
        .filter(Boolean)
        .join(' ')}
      inert={!open}
    >
      <div className={styles['custom-status__inner']}>
        <div className={styles['custom-status__row']}>
          <TextInput
            id={`${uid}-text`}
            className={styles['custom-status__text']}
            size={size}
            label="Custom status"
            value={text}
            maxLength={MAX_LENGTH}
            clearable
            onChange={(e) => onChange({ emoji, text: e.target.value })}
            onClear={() => onChange({ emoji, text: '' })}
            invalid={open && text.trim() === ''}
            message={
              open && text.trim() === '' ? 'Enter a status message.' : undefined
            }
            leadingIcon={
              <span ref={triggerRef} className={styles['custom-status__emoji']}>
                <EmojiButton
                  size="small"
                  padding="compact"
                  emoji={emoji}
                  aria-label="Choose status emoji"
                  aria-haspopup="dialog"
                  aria-expanded={pickerOpen}
                  active={pickerOpen}
                  onClick={() => setPickerOpen((v) => !v)}
                />
              </span>
            }
          />
        </div>
      </div>
      {mounted &&
        pos &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: pos.top,
              bottom: pos.bottom,
              left: pos.left,
            }}
            className={[
              styles['custom-status__popover'],
              pos.above && styles['custom-status__popover--above'],
              visible && styles['custom-status__popover--visible'],
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <EmojiPopover onEmojiSelect={selectEmoji} />
          </div>,
          document.body,
        )}
      {mobileContainer &&
        createPortal(
          <MobileEmojiPicker
            open={pickerOpen}
            onClose={close}
            onEmojiSelect={selectEmoji}
          />,
          mobileContainer,
        )}
    </div>
  );
}
