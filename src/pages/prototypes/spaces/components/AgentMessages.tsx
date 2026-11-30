import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Message, messageStyles } from '@mattermost/compass-proto';
import type { AgentMessage, SpaceAgent } from '../spaceAgents';
import { PEOPLE } from '../spacesData';
import { AgentAvatar } from './AgentAvatar';
import styles from './AgentMessages.module.scss';

/** How long the agent "types" before its reply starts. */
const THINK_MS = 900;
/** Time between words while a reply streams in. */
const WORD_MS = 40;

/**
 * Messages that already played in. Kept outside React so a chat that is
 * opened again (in the panel, then on the Agents page) does not replay.
 */
const played = new WeakSet<AgentMessage>();

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * A chat between people and an agent, as channel messages. Messages sent in
 * this session play in like a chat: yours appears at once, the agent types,
 * then its reply streams in word by word.
 */
export function AgentMessages({
  messages,
  agents,
}: {
  messages: AgentMessage[];
  agents: SpaceAgent[];
}) {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const [words, setWords] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const agentOf = (id: string) => agents.find((a) => a.id === id);

  // The first agent reply that has not played yet. Everything before it
  // shows; it and anything after wait their turn.
  const cut = messages.findIndex(
    (message) => message.live && !played.has(message) && agentOf(message.by),
  );
  const pending = cut === -1 ? undefined : messages[cut];
  const visible = cut === -1 ? messages : messages.slice(0, cut);
  const tokens = pending ? pending.text.split(/(\s+)/) : [];

  useEffect(() => {
    if (!pending) return;
    const finish = () => {
      played.add(pending);
      setWords(null);
      rerender();
    };
    if (prefersReducedMotion()) {
      setWords(null);
      const timer = window.setTimeout(finish, THINK_MS);
      return () => window.clearTimeout(timer);
    }
    let interval = 0;
    setWords(null);
    const timer = window.setTimeout(() => {
      let count = 0;
      setWords(0);
      interval = window.setInterval(() => {
        count += 2; // a word and the space after it
        if (count >= tokens.length) {
          window.clearInterval(interval);
          finish();
        } else {
          setWords(count);
        }
      }, WORD_MS);
    }, THINK_MS);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
    };
    // Restart only when a different reply is up next.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  // Your own messages slide in once, not again when the chat is reopened.
  useEffect(() => {
    visible.forEach((message) => {
      if (message.live && !agentOf(message.by)) played.add(message);
    });
  });

  // Keep the newest line in view while a reply plays in.
  useLayoutEffect(() => {
    if (!messages.some((message) => message.live)) return;
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages, cut, words]);

  const renderMessage = (
    message: AgentMessage,
    key: string,
    body: ReactNode,
    entering: boolean,
  ) => {
    const agent = agentOf(message.by);
    const person = PEOPLE[message.by];
    return (
      <div
        key={key}
        className={
          entering
            ? `${styles['agent-messages__item']} ${styles['agent-messages__item--enter']}`
            : styles['agent-messages__item']
        }
      >
        <Message
          avatar={
            agent ? <AgentAvatar agent={agent} size="large" round /> : null
          }
          avatarSrc={person?.avatar}
          avatarAlt={agent?.name ?? person?.name ?? message.by}
          username={agent?.name ?? person?.name ?? message.by}
          timestamp={message.at}
          isBot={Boolean(agent)}
          botLabel="Agent"
          showMessageActions={false}
        >
          {body}
        </Message>
      </div>
    );
  };

  const pendingAgent = pending ? agentOf(pending.by) : undefined;

  return (
    <div className={styles['agent-messages']}>
      {visible.map((message, i) =>
        renderMessage(
          message,
          `${message.at}-${i}`,
          <p className={messageStyles['message__body-text']}>{message.text}</p>,
          Boolean(message.live) && !played.has(message),
        ),
      )}
      {pending && pendingAgent
        ? renderMessage(
            pending,
            `${pending.at}-${cut}`,
            words === null ? (
              <span
                className={styles['agent-messages__typing']}
                role="status"
                aria-label={`${pendingAgent.name} is typing`}
              >
                <span />
                <span />
                <span />
              </span>
            ) : (
              <p className={messageStyles['message__body-text']}>
                {tokens.slice(0, words + 1).join('')}
              </p>
            ),
            true,
          )
        : null}
      <div ref={endRef} />
    </div>
  );
}
