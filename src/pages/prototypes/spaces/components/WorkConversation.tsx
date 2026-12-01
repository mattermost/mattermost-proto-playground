import type { ReactNode } from 'react';
import { Message, messageStyles } from '@mattermost/compass-proto';
import { Button } from '@mattermost/compass-ui/components/button';
import type { AgentWorkItem, SpaceAgent } from '../spaceAgents';
import { PEOPLE } from '../spacesData';
import { AgentAvatar } from './AgentAvatar';
import { AgentMessages } from './AgentMessages';
import { TaskTracker } from './TaskTracker';
import styles from './WorkConversation.module.scss';

function AgentSays({
  agent,
  at,
  children,
}: {
  agent?: SpaceAgent;
  at: string;
  children: ReactNode;
}) {
  return (
    <Message
      avatar={agent ? <AgentAvatar agent={agent} size="large" round /> : null}
      avatarAlt={agent?.name ?? 'Agent'}
      username={agent?.name ?? 'Agent'}
      timestamp={at}
      isBot
      botLabel="Agent"
      showMessageActions={false}
    >
      {children}
    </Message>
  );
}

function Text({ children }: { children: ReactNode }) {
  return <p className={messageStyles['message__body-text']}>{children}</p>;
}

/**
 * One piece of agent work as a chat with the agent: what it picked up, the
 * tasks it is tracking (a disclosure in the thread), the question it needs
 * answered with replies you can tap, what it produced, and any questions
 * people asked about it.
 */
export function WorkConversation({
  item,
  agents,
  onAnswer,
  onApprove,
}: {
  item: AgentWorkItem;
  agents: SpaceAgent[];
  onAnswer: (option: string) => void;
  onApprove: () => void;
}) {
  const agent = agents.find((a) => a.id === item.agentId);
  const handedBy = item.handedBy
    ? agents.find((a) => a.id === item.handedBy)
    : undefined;
  const asker = item.answered ? PEOPLE[item.answered.by] : undefined;
  const working = item.state === 'working';
  const doneTasks = item.steps.filter((step) => step.done);

  return (
    <div className={styles['work-conversation']}>
      {handedBy ? (
        <AgentSays agent={handedBy} at={item.updated}>
          <Text>
            Handing this to {agent?.name ?? 'an agent'}: {item.title}.
          </Text>
        </AgentSays>
      ) : null}

      <AgentSays agent={agent} at={item.updated}>
        <Text>
          {doneTasks.length
            ? `I picked this up and have finished ${doneTasks.length} of ${item.steps.length} tasks. Here is what I am tracking.`
            : 'I picked this up. Here is what I am tracking.'}
        </Text>
        <TaskTracker
          tasks={item.steps}
          working={working}
          defaultOpen={item.state !== 'done'}
        />
      </AgentSays>

      {item.question ? (
        <AgentSays agent={agent} at={item.updated}>
          <Text>{item.question.text}</Text>
          <div className={styles['work-conversation__replies']}>
            {item.question.options.map((option) => (
              <Button
                key={option}
                emphasis="tertiary"
                size="small"
                onClick={() => onAnswer(option)}
              >
                {option}
              </Button>
            ))}
          </div>
        </AgentSays>
      ) : null}

      {item.answered ? (
        <>
          <Message
            avatarSrc={asker?.avatar}
            avatarAlt={asker?.name ?? item.answered.by}
            username={asker?.name ?? item.answered.by}
            timestamp={item.updated}
            showMessageActions={false}
          >
            <Text>{item.answered.option}</Text>
          </Message>
          <AgentSays agent={agent} at={item.updated}>
            <Text>Got it. I am setting that up now.</Text>
          </AgentSays>
        </>
      ) : null}

      {item.result ? (
        <AgentSays agent={agent} at={item.updated}>
          <Text>
            {item.state === 'done' ? 'Posted.' : 'Here is a draft for you.'}
          </Text>
          <div className={styles['work-conversation__result']}>
            <p className={styles['work-conversation__result-text']}>
              {item.result.text}
            </p>
            {item.state === 'ready' ? (
              <div className={styles['work-conversation__replies']}>
                <Button emphasis="primary" size="small" onClick={onApprove}>
                  {item.result.approve}
                </Button>
              </div>
            ) : null}
          </div>
          {item.state === 'done' && item.outcome ? (
            <Text>{item.outcome}</Text>
          ) : null}
        </AgentSays>
      ) : item.state === 'done' && item.outcome ? (
        <AgentSays agent={agent} at={item.updated}>
          <Text>{item.outcome}</Text>
        </AgentSays>
      ) : null}

      {item.messages?.length ? (
        <AgentMessages messages={item.messages} agents={agents} />
      ) : null}
    </div>
  );
}
