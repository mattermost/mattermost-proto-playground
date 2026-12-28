import type { ReactNode } from 'react';
import ArrowLeftIcon from '@mattermost/compass-icons/components/arrow-left';
import ChevronLeftIcon from '@mattermost/compass-icons/components/chevron-left';
import { useOxide } from '../../OxideProvider';
import { cx } from '../../utils/cx';
import { OxideIconButton } from '../OxideIconButton';
import styles from './ConversationHeader.module.scss';

export interface ConversationHeaderProps {
  /** Channel name, or "Thread". */
  title: ReactNode;
  /** "18 members · Private", or "in ~incident-response" for threads. */
  subtitle?: ReactNode;
  onBack: () => void;
  /** Other channels have unreads: the back glyph switches to the unread tint. */
  backUnread?: boolean;
  /** Tap the title block → channel info (or the parent channel in a thread). */
  onTitleClick?: () => void;
  /** Trailing actions: call, playbook, `…` (`OxideOverflowMenu`), Follow. */
  actions?: ReactNode;
  /** Strips docked under the header (classification, catch-up, calls). */
  children?: ReactNode;
}

/**
 * Channel and thread header (ChannelHeaderContent.kt): back, then a
 * start-aligned title (Heading 300) over a 12 subtitle, trailing actions.
 * Denim under the status bar; no info icon (tap the title instead).
 */
export default function ConversationHeader({
  title,
  subtitle,
  onBack,
  backUnread = false,
  onTitleClick,
  actions,
  children,
}: ConversationHeaderProps) {
  const { platform } = useOxide();
  return (
    <header className={styles['conversation-header']}>
      <div className={styles['conversation-header__row']}>
        <OxideIconButton
          className={cx(
            backUnread && styles['conversation-header__back--unread'],
          )}
          glyph={platform === 'ios' ? <ChevronLeftIcon /> : <ArrowLeftIcon />}
          label={backUnread ? 'Back, unread in other channels' : 'Back'}
          back
          onClick={onBack}
        />
        <button
          type="button"
          className={styles['conversation-header__titles']}
          onClick={onTitleClick}
          disabled={!onTitleClick}
        >
          <span className={styles['conversation-header__title']}>{title}</span>
          {subtitle ? (
            <span className={styles['conversation-header__subtitle']}>
              {subtitle}
            </span>
          ) : null}
        </button>
        {actions ? (
          <div className={styles['conversation-header__actions']}>
            {actions}
          </div>
        ) : null}
      </div>
      {children}
    </header>
  );
}
