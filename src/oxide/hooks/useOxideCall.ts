import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  OXIDE_RUNNING_CALLS,
  oxideChannel,
  type OxideCallParticipant,
} from '../fixtures/oxideFixtures';
import { useOxide } from '../OxideProvider';

/** Connecting → Connected after this long (the join handshake). */
const CONNECT_MS = 1200;
/** How often the active speaker changes. */
const SPEAKER_MS = 3200;
/** How long a reaction stays on a tile and in the reaction stream. */
const REACTION_MS = 4000;
/** After I start a call, someone picks up after this long. */
const PICKUP_MS = 3500;

/** Where the call stands (core `CallPhaseUi`). Offline reads as Reconnecting. */
export type OxideCallPhase = 'connecting' | 'connected' | 'reconnecting';

/** A call running in a channel (core `ChannelCallUi`). */
export interface OxideChannelCall {
  channelId: string;
  /** Epoch ms. */
  startedAt: number;
  hostId: string;
  participants: OxideCallParticipant[];
}

/** The call I am in (core `CallUi`). `participants` includes me (`me`). */
export interface OxideCurrentCall extends OxideChannelCall {
  phase: OxideCallPhase;
  /** Who is talking now, or null. */
  speakerId: string | null;
  /** Audio goes to the loudspeaker instead of the earpiece. */
  speakerOn: boolean;
  /** Recent reactions, newest last, for the reaction stream. */
  reactions: { emoji: string; count: number }[];
}

export interface OxideCalls {
  /** The call I am in, or null. */
  current: OxideCurrentCall | null;
  /** The call running in a channel, if any (drives the Join banner). */
  runningIn: (channelId: string) => OxideChannelCall | undefined;
  /** Starts a call in a channel, or joins the one running there. */
  join: (channelId: string) => void;
  leave: () => void;
  toggleMute: () => void;
  toggleHand: () => void;
  react: (emoji: string) => void;
  toggleSpeaker: () => void;
  /** Epoch ms, ticking every second, for call timers. */
  now: number;
}

function seedCalls(): Record<string, OxideChannelCall> {
  const now = Date.now();
  return Object.fromEntries(
    OXIDE_RUNNING_CALLS.map((call) => [
      call.channelId,
      {
        channelId: call.channelId,
        startedAt: now - call.startedMinutesAgo * 60_000,
        hostId: call.hostId,
        participants: call.participants,
      },
    ]),
  );
}

/** First person who picks up a call I start: the DM partner, else Aiko. */
function firstPickup(channelId: string) {
  const channel = oxideChannel(channelId);
  return channel.userId ?? channel.memberIds?.[0] ?? 'aiko';
}

/**
 * Oxide Calls, simulated (core `CallViewModel`). Join a running call or start
 * one; the timer runs, the speaker changes, reactions fade, and an offline
 * link shows Reconnecting… until the network returns. Join muted, like the
 * shells.
 *
 * Call it once in the orchestrator and pass it down, so the channel header,
 * banners, current call bar and call screen share one call.
 */
export function useOxideCall(): OxideCalls {
  const { posture } = useOxide();
  const [calls, setCalls] = useState(seedCalls);
  const [mine, setMine] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [speakerId, setSpeakerId] = useState<string | null>(null);
  const [speakerOn, setSpeakerOn] = useState(false);
  const [reactions, setReactions] = useState<{ id: number; emoji: string }[]>(
    [],
  );
  const [now, setNow] = useState(() => Date.now());
  const reactionId = useRef(0);

  const patchMe = useCallback(
    (patch: Partial<OxideCallParticipant>) => {
      if (!mine) return;
      setCalls((all) => {
        const call = all[mine];
        if (!call) return all;
        return {
          ...all,
          [mine]: {
            ...call,
            participants: call.participants.map((p) =>
              p.userId === 'me' ? { ...p, ...patch } : p,
            ),
          },
        };
      });
    },
    [mine],
  );

  // Clock for timers.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Join handshake.
  useEffect(() => {
    if (!mine || connected) return undefined;
    const id = window.setTimeout(() => setConnected(true), CONNECT_MS);
    return () => window.clearTimeout(id);
  }, [mine, connected]);

  // Someone picks up a call I started alone.
  const alone = mine ? calls[mine]?.participants.length === 1 : false;
  useEffect(() => {
    if (!mine || !alone || !connected) return undefined;
    const id = window.setTimeout(() => {
      setCalls((all) => {
        const call = all[mine];
        if (!call || call.participants.length > 1) return all;
        return {
          ...all,
          [mine]: {
            ...call,
            participants: [
              ...call.participants,
              { userId: firstPickup(mine), muted: false },
            ],
          },
        };
      });
    }, PICKUP_MS);
    return () => window.clearTimeout(id);
  }, [mine, alone, connected]);

  // Rotate the active speaker among unmuted people.
  const live = mine
    ? (calls[mine]?.participants ?? [])
        .filter((p) => !p.muted)
        .map((p) => p.userId)
        .join(',')
    : '';
  useEffect(() => {
    if (!live || !connected || posture === 'offline') {
      setSpeakerId(null);
      return undefined;
    }
    const pool = live.split(',');
    let turn = 0;
    setSpeakerId(pool[0]);
    const id = window.setInterval(() => {
      turn += 1;
      // Every third turn nobody talks.
      setSpeakerId(turn % 3 === 2 ? null : pool[turn % pool.length]);
    }, SPEAKER_MS);
    return () => window.clearInterval(id);
  }, [live, connected, posture]);

  const join = useCallback(
    (channelId: string) => {
      if (mine === channelId) return;
      setCalls((all) => {
        const next = { ...all };
        // Leaving a call I was alone in ends it.
        if (mine && next[mine]) {
          const rest = next[mine].participants.filter((p) => p.userId !== 'me');
          if (rest.length === 0) delete next[mine];
          else next[mine] = { ...next[mine], participants: rest };
        }
        const running = next[channelId];
        // Already in it (a repeated join): nothing to add.
        if (running?.participants.some((p) => p.userId === 'me')) return all;
        next[channelId] = running
          ? {
              ...running,
              participants: [
                ...running.participants,
                { userId: 'me', muted: true },
              ],
            }
          : {
              channelId,
              startedAt: Date.now(),
              hostId: 'me',
              participants: [{ userId: 'me', muted: true }],
            };
        return next;
      });
      setMine(channelId);
      setConnected(false);
      setSpeakerOn(false);
      setReactions([]);
    },
    [mine],
  );

  const leave = useCallback(() => {
    if (!mine) return;
    setCalls((all) => {
      const call = all[mine];
      if (!call) return all;
      const rest = call.participants.filter((p) => p.userId !== 'me');
      const next = { ...all };
      if (rest.length === 0) delete next[mine];
      else next[mine] = { ...call, participants: rest };
      return next;
    });
    setMine(null);
    setConnected(false);
    setReactions([]);
  }, [mine]);

  const me = mine
    ? calls[mine]?.participants.find((p) => p.userId === 'me')
    : undefined;

  const toggleMute = useCallback(
    () => patchMe({ muted: !me?.muted }),
    [me?.muted, patchMe],
  );
  const toggleHand = useCallback(
    () => patchMe({ raisedHandAt: me?.raisedHandAt ? undefined : Date.now() }),
    [me?.raisedHandAt, patchMe],
  );
  const react = useCallback(
    (emoji: string) => {
      reactionId.current += 1;
      const id = reactionId.current;
      setReactions((list) => [...list, { id, emoji }]);
      patchMe({ reaction: emoji });
      window.setTimeout(() => {
        setReactions((list) => list.filter((r) => r.id !== id));
        setCalls((all) => {
          if (!mine || !all[mine]) return all;
          return {
            ...all,
            [mine]: {
              ...all[mine],
              participants: all[mine].participants.map((p) =>
                p.userId === 'me' && p.reaction === emoji
                  ? { ...p, reaction: undefined }
                  : p,
              ),
            },
          };
        });
      }, REACTION_MS);
    },
    [mine, patchMe],
  );
  const toggleSpeaker = useCallback(() => setSpeakerOn((on) => !on), []);

  const current = useMemo<OxideCurrentCall | null>(() => {
    const call = mine ? calls[mine] : undefined;
    if (!call) return null;
    const counts = new Map<string, number>();
    reactions.forEach((r) =>
      counts.set(r.emoji, (counts.get(r.emoji) ?? 0) + 1),
    );
    return {
      ...call,
      phase: !connected
        ? 'connecting'
        : posture === 'offline'
          ? 'reconnecting'
          : 'connected',
      speakerId,
      speakerOn,
      reactions: [...counts].map(([emoji, count]) => ({ emoji, count })),
    };
  }, [calls, connected, mine, posture, reactions, speakerId, speakerOn]);

  const runningIn = useCallback(
    (channelId: string) => calls[channelId],
    [calls],
  );

  return {
    current,
    runningIn,
    join,
    leave,
    toggleMute,
    toggleHand,
    react,
    toggleSpeaker,
    now,
  };
}

/** `mm:ss`, or `h:mm:ss` past an hour (CallFormat.kt `formatCallTimer`). */
export function formatCallTimer(now: number, startedAt: number) {
  const total = Math.max(0, Math.floor((now - startedAt) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
