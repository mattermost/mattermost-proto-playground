import { RightSidebar } from '@mattermost/compass-proto';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import ForumOutlineIcon from '@mattermost/compass-icons/components/forum-outline';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import { RightSidebarHeader } from '@mattermost/compass-ui/components/right-sidebar-header';
import type { AgentChat, SpaceAgent } from '../spaceAgents';
import { AgentAvatar } from './AgentAvatar';
import { AgentChatBox } from './AgentChatBox';
import { AgentMessages } from './AgentMessages';
import styles from './AskAgentPanel.module.scss';

export interface AskAgentPanelProps {
  spaceName: string;
  /** The agent that runs the Space. It answers here. */
  agent: SpaceAgent;
  agents: SpaceAgent[];
  /** The chat open in this panel, once there is one. */
  chat?: AgentChat;
  /** Earlier chats with this agent, to pick up again. */
  recent?: AgentChat[];
  onSend: (text: string) => void;
  /** Opens an earlier chat in the panel. */
  onOpenChat: (chatId: string) => void;
  /** Leaves the chat and goes back to the start of the panel. */
  onBack: () => void;
  onClose: () => void;
  /** Questions to start with. Defaults to the BLUE HARBOR ones. */
  suggestions?: string[];
  /** Asking about one thing, e.g. a row in Needs your attention. */
  context?: { title: string; detail?: string };
}

const SUGGESTIONS = [
  'What needs me right now?',
  'Summarize the last 6 hours',
  'Who is on the mission that’s in trouble?',
];

/**
 * Ask the Space's agent anything about the Space, from any screen in it.
 * The chat is saved with the Space, so it also shows on the Agents page.
 */
export function AskAgentPanel({
  spaceName,
  agent,
  agents,
  chat,
  recent = [],
  onSend,
  onOpenChat,
  onBack,
  onClose,
  suggestions = SUGGESTIONS,
  context,
}: AskAgentPanelProps) {
  return (
    <div className={styles['ask-agent']}>
      <RightSidebar
        alignBody={chat ? 'end' : 'start'}
        header={
          <RightSidebarHeader
            title={`Ask ${agent.name}`}
            secondaryTitle={spaceName}
            leadingIcon={
              chat || context ? undefined : (
                <AgentAvatar agent={agent} size="small" />
              )
            }
            onBack={chat || context ? onBack : undefined}
            backLabel="Back to the start"
            onClose={onClose}
            closeLabel="Close agent panel"
          />
        }
        footer={
          <div className={styles['ask-agent__composer']}>
            <AgentChatBox
              placeholder={
                context ? 'Ask about this' : `Ask about ${spaceName}`
              }
              label={`Ask ${agent.name} about ${spaceName}`}
              onSend={onSend}
            />
          </div>
        }
      >
        {chat ? (
          <div className={styles['ask-agent__body']}>
            <AgentMessages messages={chat.messages} agents={agents} />
          </div>
        ) : (
          <div className={styles['ask-agent__body']}>
            {context ? (
              <div className={styles['ask-agent__context']}>
                <span className={styles['ask-agent__context-label']}>
                  Asking about
                </span>
                <span className={styles['ask-agent__context-title']}>
                  {context.title}
                </span>
                {context.detail ? (
                  <span className={styles['ask-agent__context-detail']}>
                    {context.detail}
                  </span>
                ) : null}
              </div>
            ) : (
              <div className={styles['ask-agent__intro']}>
                <AgentAvatar agent={agent} size="large" round />
                <p className={styles['ask-agent__lede']}>
                  {agent.name} watches everything in {spaceName}. Ask it what
                  needs you, what changed, or who owns what.
                </p>
                <p className={styles['ask-agent__note']}>
                  It reads only what you can open. The chat stays with this
                  Space, so you and others can pick it up later here or on the
                  Agents page.
                </p>
              </div>
            )}
            <div className={styles['ask-agent__suggestions']}>
              {suggestions.map((text) => (
                <Button
                  key={text}
                  emphasis="tertiary"
                  size="small"
                  onClick={() => onSend(text)}
                >
                  {text}
                </Button>
              ))}
            </div>
            {recent.length && !context ? (
              <section
                className={styles['ask-agent__recent']}
                aria-label="Recent chats"
              >
                <h3 className={styles['ask-agent__subhead']}>Recent chats</h3>
                {recent.slice(0, 3).map((item) => (
                  <MenuItem
                    key={item.id}
                    label={item.title}
                    secondaryLabel={item.updated}
                    leadingVisual={<Icon glyph={<ForumOutlineIcon />} />}
                    onClick={() => onOpenChat(item.id)}
                  />
                ))}
              </section>
            ) : null}
          </div>
        )}
      </RightSidebar>
    </div>
  );
}

/** The Ask button at the top right of a Space. Opens the agent panel. */
export function AskAgentButton({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      emphasis={open ? 'secondary' : 'tertiary'}
      size="small"
      leadingIcon={<Icon glyph={<CreationOutlineIcon />} />}
      aria-pressed={open}
      onClick={onToggle}
    >
      Ask
    </Button>
  );
}
