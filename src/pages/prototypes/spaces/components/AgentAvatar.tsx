import { Icon } from '@mattermost/compass-ui/components/icon';
import BookOutlineIcon from '@mattermost/compass-icons/components/book-outline';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import EyeOutlineIcon from '@mattermost/compass-icons/components/eye-outline';
import MagnifyIcon from '@mattermost/compass-icons/components/magnify';
import TextBoxOutlineIcon from '@mattermost/compass-icons/components/text-box-outline';
import type { AgentGlyph, SpaceAgent } from '../spaceAgents';
import styles from './AgentAvatar.module.scss';

const GLYPH: Record<AgentGlyph, React.ReactNode> = {
  lead: <CreationOutlineIcon />,
  report: <TextBoxOutlineIcon />,
  watch: <EyeOutlineIcon />,
  records: <BookOutlineIcon />,
  search: <MagnifyIcon />,
};

/**
 * An agent's tile. The glyph says what kind of job it does. The agent that
 * runs the Space gets a filled tile so it stands out from the ones it hands
 * work to.
 */
export function AgentAvatar({
  agent,
  size = 'medium',
  plain = false,
  iconSize,
  round = false,
}: {
  agent: Pick<SpaceAgent, 'glyph' | 'lead' | 'name'>;
  size?: 'small' | 'medium' | 'large';
  /** No filled tile for the lead: the same soft tile as every other row's icon. */
  plain?: boolean;
  iconSize?: '12' | '16' | '20';
  /** A circle, for an avatar beside a message or a name. */
  round?: boolean;
}) {
  return (
    <span
      className={`${styles['agent-avatar']} ${styles[`agent-avatar--${size}`]} ${
        agent.lead && !plain ? styles['agent-avatar--lead'] : ''
      } ${round ? styles['agent-avatar--round'] : ''}`}
      role="img"
      aria-label={agent.name}
    >
      <Icon
        glyph={GLYPH[agent.glyph]}
        size={iconSize ?? (size === 'small' ? '12' : '16')}
      />
    </span>
  );
}
