import { useCallback, useEffect, useRef, useState } from 'react';
import type { OxidePost } from '../fixtures/oxideFixtures';
import { useOxide } from '../OxideProvider';

/** How long a send takes per posture (the "convoy" drains one at a time). */
const SEND_MS = { good: 700, congested: 2600 } as const;
/** Queued → Sending hand-off. */
const PICKUP_MS = 150;

/** Typing this in a message makes its send fail, to demo the Failed state. */
export const OXIDE_FAIL_KEYWORD = '#fail';

function clockTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export interface OxideOutbox {
  /** All posts: the initial ones plus everything sent here, oldest first. */
  posts: OxidePost[];
  /** Adds my post to the outbox. Works offline: it waits as Queued. */
  send: (channelId: string, body: string, rootId?: string) => void;
  /** Failed → Queued again ("Try again"). */
  retry: (postId: string) => void;
  /** Drops a post ("Delete" / "Cancel send"). */
  remove: (postId: string) => void;
  /** Toggles my reaction on a post. */
  react: (postId: string, emoji: string) => void;
  /** Posts still Queued or Sending. */
  pending: number;
  failed: number;
}

/**
 * The core's ordered outbox, simulated: my posts go Queued → Sending → Sent
 * one at a time, slower on a congested link, held while offline and drained
 * in order on reconnect. A message containing `#fail` fails, to show the
 * Failed state and retry.
 *
 * Call it once in the orchestrator so every screen sees the same posts.
 */
export function useOxideOutbox(initialPosts: OxidePost[]): OxideOutbox {
  const { posture } = useOxide();
  const [posts, setPosts] = useState(initialPosts);
  const counter = useRef(0);

  const update = useCallback(
    (id: string, patch: Partial<OxidePost>) =>
      setPosts((all) => all.map((p) => (p.id === id ? { ...p, ...patch } : p))),
    [],
  );

  // Drive the convoy: one post in flight at a time, in send order.
  useEffect(() => {
    const inFlight = posts.find((p) => p.delivery === 'sending');
    if (posture === 'offline') {
      if (inFlight) update(inFlight.id, { delivery: 'queued' });
      return;
    }
    if (inFlight) {
      const id = window.setTimeout(() => {
        update(inFlight.id, {
          delivery: inFlight.body.includes(OXIDE_FAIL_KEYWORD)
            ? 'failed'
            : 'sent',
        });
      }, SEND_MS[posture]);
      return () => window.clearTimeout(id);
    }
    const next = posts.find((p) => p.delivery === 'queued');
    if (!next) return;
    const id = window.setTimeout(
      () => update(next.id, { delivery: 'sending' }),
      PICKUP_MS,
    );
    return () => window.clearTimeout(id);
  }, [posts, posture, update]);

  const send = useCallback(
    (channelId: string, body: string, rootId?: string) => {
      counter.current += 1;
      setPosts((all) => [
        ...all,
        {
          id: `local-${counter.current}`,
          channelId,
          rootId,
          userId: 'me',
          body,
          time: clockTime(),
          delivery: 'queued',
        },
      ]);
    },
    [],
  );

  const retry = useCallback(
    (postId: string) =>
      setPosts((all) =>
        all.map((p) =>
          p.id === postId
            ? {
                ...p,
                delivery: 'queued',
                body: p.body.replace(OXIDE_FAIL_KEYWORD, '').trim(),
              }
            : p,
        ),
      ),
    [],
  );

  const remove = useCallback(
    (postId: string) => setPosts((all) => all.filter((p) => p.id !== postId)),
    [],
  );

  const react = useCallback(
    (postId: string, emoji: string) =>
      setPosts((all) =>
        all.map((p) => {
          if (p.id !== postId) return p;
          const reactions = [...(p.reactions ?? [])];
          const i = reactions.findIndex((r) => r.emoji === emoji);
          if (i === -1) {
            reactions.push({ emoji, count: 1, byMe: true });
          } else {
            const r = reactions[i];
            const count = r.count + (r.byMe ? -1 : 1);
            if (count === 0) reactions.splice(i, 1);
            else reactions[i] = { ...r, count, byMe: !r.byMe };
          }
          return { ...p, reactions };
        }),
      ),
    [],
  );

  return {
    posts,
    send,
    retry,
    remove,
    react,
    pending: posts.filter(
      (p) => p.delivery === 'queued' || p.delivery === 'sending',
    ).length,
    failed: posts.filter((p) => p.delivery === 'failed').length,
  };
}
