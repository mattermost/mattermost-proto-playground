import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import ContentCopyIcon from '@mattermost/compass-icons/components/content-copy';
import { Button } from '@mattermost/compass-ui/components/button';
import { Checkbox } from '@mattermost/compass-ui/components/checkbox';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import {
  PopoverMenu,
  PopoverMenuTitle,
} from '@mattermost/compass-ui/components/popover-menu';
import { useOutsideClose } from '@/hooks/useOutsideClose';
import { usePopoverTransition } from '@/hooks/usePopoverTransition';
import { DAYS, type DayId } from '../workingHoursData';
import styles from '../WorkingHours.module.scss';

type PopoverStyle = CSSProperties & { '--popover-transform-origin'?: string };

type Props = {
  day: DayId;
  /** Days ticked when the popover opens. */
  workingDays: DayId[];
  disabled?: boolean;
  onCopy: (to: DayId[]) => void;
};

/** Copies one day's hours to the days picked in a popover. */
export function CopyHoursButton({ day, workingDays, disabled, onCopy }: Props) {
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<DayId[]>([]);
  const [position, setPosition] = useState<PopoverStyle>({});
  const triggerRef = useRef<HTMLSpanElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const { mounted } = usePopoverTransition(open);
  const label = DAYS.find((d) => d.id === day)?.label ?? '';

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.querySelector('button')?.focus();
  }, []);

  const toggle = () => {
    if (open || !triggerRef.current) {
      close();
      return;
    }
    const r = triggerRef.current.getBoundingClientRect();
    const right = window.innerWidth - r.right;
    const below = window.innerHeight - r.bottom >= r.top;
    setPosition({
      right,
      ...(below
        ? { top: r.bottom + 4 }
        : { bottom: window.innerHeight - r.top + 4 }),
      '--popover-transform-origin': below ? 'top right' : 'bottom right',
    });
    setSelected(workingDays.filter((d) => d !== day));
    setOpen(true);
  };

  useOutsideClose(popoverRef, open, () => {
    if (!triggerRef.current?.matches(':hover')) close();
  });

  useEffect(() => {
    if (!open || !mounted) return;
    const focusable = () =>
      Array.from(
        popoverRef.current?.querySelectorAll<HTMLElement>(
          'input, button:not(:disabled)',
        ) ?? [],
      );
    focusable()[0]?.focus({ preventScroll: true });

    // The popover is portaled outside the modal, so keep its keys from the modal's focus trap.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close(true);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        const items = focusable();
        const i = items.indexOf(document.activeElement as HTMLElement);
        const step = e.shiftKey ? -1 : 1;
        items[(i + step + items.length) % items.length]?.focus();
      }
    };
    const onScroll = () => close();
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('scroll', onScroll, true);
    };
  }, [open, mounted, close]);

  return (
    <>
      <span
        ref={triggerRef}
        className={[styles['copy-hours'], open && styles['copy-hours--open']]
          .filter(Boolean)
          .join(' ')}
      >
        <IconButton
          size="x-small"
          icon={<Icon glyph={<ContentCopyIcon />} />}
          aria-label={`Copy ${label} hours to other days`}
          title="Copy to other days"
          aria-haspopup="dialog"
          aria-expanded={open}
          active={open}
          disabled={disabled}
          onClick={toggle}
        />
      </span>
      {mounted &&
        createPortal(
          <div
            ref={popoverRef}
            className={styles['copy-hours__popover']}
            style={position}
          >
            <PopoverMenu open={open} role="dialog" aria-labelledby={titleId}>
              <PopoverMenuTitle id={titleId}>
                Copy {label} hours to
              </PopoverMenuTitle>
              <div className={styles['copy-hours__days']}>
                {DAYS.filter((d) => d.id !== day).map((d) => (
                  <Checkbox
                    key={d.id}
                    checked={selected.includes(d.id)}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? [...selected, d.id]
                          : selected.filter((id) => id !== d.id),
                      )
                    }
                  >
                    {d.label}
                  </Checkbox>
                ))}
              </div>
              <div className={styles['copy-hours__footer']}>
                <Button
                  emphasis="secondary"
                  size="small"
                  disabled={selected.length === 0}
                  onClick={() => {
                    onCopy(selected);
                    close(true);
                  }}
                >
                  Copy
                </Button>
              </div>
            </PopoverMenu>
          </div>,
          document.body,
        )}
    </>
  );
}
