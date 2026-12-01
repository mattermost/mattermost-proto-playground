import { useState } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { Tooltip } from '@mattermost/compass-ui/components/tooltip';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import { useExitAnimation } from '@/hooks/useExitAnimation';
import styles from './AskAiButton.module.scss';

/**
 * The AI icon that appears on a row when you hover or focus it. Its tooltip
 * says Ask AI; clicking asks the Space's agent about that row.
 */
export function AskAiButton({
  about,
  onClick,
}: {
  /** What the row is, for the accessible name. */
  about: string;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const tip = useExitAnimation(hovered || focused, 150);

  return (
    <div
      className={styles['ask-ai']}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <IconButton
        size="small"
        className={styles['ask-ai__button']}
        icon={<Icon glyph={<CreationOutlineIcon />} />}
        aria-label={`Ask AI about: ${about}`}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onClick={onClick}
      />
      {tip.rendered ? (
        <div
          className={`${styles['ask-ai__tooltip']} ${
            tip.exiting ? styles['ask-ai__tooltip--exiting'] : ''
          }`}
          role="presentation"
        >
          <Tooltip label="Ask AI" arrow="bottom" />
        </div>
      ) : null}
    </div>
  );
}
