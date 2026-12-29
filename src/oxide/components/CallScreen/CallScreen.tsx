import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import AccountMultipleOutlineIcon from '@mattermost/compass-icons/components/account-multiple-outline';
import ArrowCollapseIcon from '@mattermost/compass-icons/components/arrow-collapse';
import EmoticonHappyOutlineIcon from '@mattermost/compass-icons/components/emoticon-happy-outline';
import HandRightIcon from '@mattermost/compass-icons/components/hand-right';
import HandRightOutlineOffIcon from '@mattermost/compass-icons/components/hand-right-outline-off';
import MessageTextOutlineIcon from '@mattermost/compass-icons/components/message-text-outline';
import MicrophoneIcon from '@mattermost/compass-icons/components/microphone';
import MicrophoneOffIcon from '@mattermost/compass-icons/components/microphone-off';
import PhoneHangupIcon from '@mattermost/compass-icons/components/phone-hangup';
import VolumeHighIcon from '@mattermost/compass-icons/components/volume-high';
import { useOverlayRoot } from '@mattermost/compass-proto';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { useExitAnimation } from '@/hooks/useExitAnimation';
import { oxideChannel, oxideUser } from '../../fixtures/oxideFixtures';
import {
  formatCallTimer,
  type OxideCurrentCall,
} from '../../hooks/useOxideCall';
import { cx } from '../../utils/cx';
import { CallParticipant } from '../CallParticipant';
import { OxideSheet } from '../OxideSheet';
import { OxideSheetAction } from '../OxideSheetAction';
import styles from './CallScreen.module.scss';

/** Matches `--duration-moderate`; the slide-down runs this long. */
const EXIT_MS = 300;
/** ParticipantGrid.kt: card 132 × 164. */
const CARD_WIDTH = 132;
const CARD_HEIGHT = 164;

/** Quick reactions in the React row (CallControls.kt `Reactions`). */
const QUICK_REACTIONS = ['👍', '👏', '😂', '❤️'];

export interface CallScreenProps {
  open: boolean;
  /** The call I am in (`useOxideCall().current`). */
  call: OxideCurrentCall | null;
  /** Epoch ms, ticking, for the timer. */
  now: number;
  /** Minimize: back to the app, the current call bar keeps the call. */
  onCollapse: () => void;
  onLeave: () => void;
  onToggleMute: () => void;
  onToggleHand: () => void;
  onReact: (emoji: string) => void;
  onToggleSpeaker: () => void;
  /** Opens the call's thread (its channel) and minimizes. */
  onThread: () => void;
}

interface RoundButtonProps {
  glyph: ReactNode;
  label: string;
  tone?: 'well' | 'filled' | 'leave';
  disabled?: boolean;
  pressed?: boolean;
  onClick: () => void;
}

function RoundButton({
  glyph,
  label,
  tone = 'well',
  disabled = false,
  pressed,
  onClick,
}: RoundButtonProps) {
  return (
    <div
      className={cx(
        styles['call-screen__round'],
        disabled && styles['call-screen__round--disabled'],
      )}
    >
      <button
        type="button"
        className={cx(
          styles['call-screen__round-button'],
          styles[`call-screen__round-button--${tone}`],
        )}
        aria-label={label}
        aria-pressed={pressed}
        disabled={disabled}
        onClick={onClick}
      >
        <Icon glyph={glyph} size="32" />
      </button>
      <span className={styles['call-screen__round-label']} aria-hidden>
        {label}
      </span>
    </div>
  );
}

/**
 * The full call screen (CallContent.kt): status and timer, the channel (or a
 * raised-hand pill) and Minimize; the participant grid; then the controls
 * panel with the big Mute button and Leave, Speaker, React, People and
 * Thread. React opens a row with Raise hand and four quick reactions.
 * Android and iOS draw the same screen.
 *
 * Render it anywhere inside `OxidePrototype`; it portals into the phone and
 * slides up over the app.
 */
export default function CallScreen({
  open,
  call,
  now,
  onCollapse,
  onLeave,
  onToggleMute,
  onToggleHand,
  onReact,
  onToggleSpeaker,
  onThread,
}: CallScreenProps) {
  const root = useOverlayRoot();
  const { rendered, exiting } = useExitAnimation(open && !!call, EXIT_MS);
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  // Keep the last call while the screen slides away after Leave.
  const lastCall = useRef(call);
  if (call) lastCall.current = call;
  const shown = call ?? lastCall.current;
  const count = shown?.participants.length ?? 0;

  // ParticipantGrid.kt: 72 avatars once the cards overflow the viewport.
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return undefined;
    const measure = () => {
      const perRow = Math.max(1, Math.floor(grid.clientWidth / CARD_WIDTH));
      const rows = Math.ceil(count / perRow);
      setCompact(rows * CARD_HEIGHT > grid.clientHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(grid);
    return () => ro.disconnect();
  }, [count, rendered]);

  if (!rendered || !root || !shown) return null;

  const channel = oxideChannel(shown.channelId);
  const isDirect = channel.kind === 'direct';
  const me = shown.participants.find((p) => p.userId === 'me');
  const muted = me?.muted ?? true;
  const handRaised = !!me?.raisedHandAt;
  const enabled = shown.phase === 'connected';

  const hands = shown.participants
    .filter((p) => p.raisedHandAt)
    .sort((a, b) => (a.raisedHandAt ?? 0) - (b.raisedHandAt ?? 0));
  const firstHand = hands[0];
  const handName =
    firstHand?.userId === 'me'
      ? 'You'
      : firstHand && oxideUser(firstHand.userId).name;

  return createPortal(
    <section
      className={cx(
        styles['call-screen'],
        exiting && styles['call-screen--exiting'],
      )}
      aria-label={`Call in ${channel.name}`}
    >
      <header className={styles['call-screen__header']}>
        <span className={styles['call-screen__status']}>
          {shown.phase === 'connected' ? (
            <span className={styles['call-screen__clock']}>
              {formatCallTimer(now, shown.startedAt)}
            </span>
          ) : (
            <span className={styles['call-screen__connecting']}>
              {shown.phase === 'reconnecting' ? 'Reconnecting…' : 'Connecting…'}
            </span>
          )}
        </span>
        <span className={styles['call-screen__title']}>
          {firstHand ? (
            <span className={styles['call-screen__hands']}>
              {hands.length > 1
                ? `${handName} +${hands.length - 1} more raised a hand`
                : `${handName} raised a hand`}
            </span>
          ) : (
            <span className={styles['call-screen__channel']}>
              {channel.name}
            </span>
          )}
        </span>
        <button
          type="button"
          className={styles['call-screen__collapse']}
          aria-label="Minimize call"
          onClick={onCollapse}
        >
          <Icon glyph={<ArrowCollapseIcon />} size="28" />
        </button>
      </header>

      <div className={styles['call-screen__grid']} ref={gridRef}>
        <Scrollbar
          className={styles['call-screen__grid-scroll']}
          color="--sidebar-text-rgb"
        >
          <div className={styles['call-screen__cards']} role="list">
            {shown.participants.map((p) => (
              <CallParticipant
                key={p.userId}
                participant={p}
                speaking={shown.speakerId === p.userId}
                host={!isDirect && shown.hostId === p.userId}
                compact={compact}
              />
            ))}
          </div>
        </Scrollbar>
      </div>

      {shown.reactions.length > 0 ? (
        <div className={styles['call-screen__stream']} aria-live="polite">
          {shown.reactions.map((r) => (
            <span key={r.emoji} className={styles['call-screen__stream-chip']}>
              <span className={styles['call-screen__stream-emoji']}>
                {r.emoji}
              </span>
              {r.count}
            </span>
          ))}
        </div>
      ) : null}

      <div className={styles['call-screen__controls']}>
        {reactionsOpen ? (
          <div
            className={cx(
              styles['call-screen__reactions'],
              !enabled && styles['call-screen__reactions--disabled'],
            )}
          >
            <button
              type="button"
              className={styles['call-screen__hand']}
              disabled={!enabled}
              onClick={onToggleHand}
            >
              <span
                className={cx(
                  styles['call-screen__hand-glyph'],
                  handRaised && styles['call-screen__hand-glyph--raised'],
                )}
              >
                <Icon
                  glyph={
                    handRaised ? <HandRightOutlineOffIcon /> : <HandRightIcon />
                  }
                  size="20"
                />
              </span>
              {handRaised ? 'Lower hand' : 'Raise hand'}
            </button>
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className={styles['call-screen__emoji']}
                aria-label={`React ${emoji}`}
                disabled={!enabled}
                onClick={() => onReact(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
        ) : null}

        <button
          type="button"
          className={cx(
            styles['call-screen__mute'],
            !muted && styles['call-screen__mute--live'],
          )}
          disabled={!enabled}
          onClick={onToggleMute}
        >
          <Icon
            glyph={muted ? <MicrophoneOffIcon /> : <MicrophoneIcon />}
            size="28"
          />
          {muted ? 'Unmute' : 'Mute'}
        </button>

        <div className={styles['call-screen__buttons']}>
          <RoundButton
            glyph={<PhoneHangupIcon />}
            label="Leave call"
            tone="leave"
            onClick={onLeave}
          />
          <RoundButton
            glyph={<VolumeHighIcon />}
            label="Speaker"
            tone={shown.speakerOn ? 'filled' : 'well'}
            pressed={shown.speakerOn}
            disabled={!enabled}
            onClick={onToggleSpeaker}
          />
          <RoundButton
            glyph={<EmoticonHappyOutlineIcon />}
            label="React"
            tone={reactionsOpen ? 'filled' : 'well'}
            pressed={reactionsOpen}
            disabled={!enabled}
            onClick={() => setReactionsOpen((o) => !o)}
          />
          {isDirect ? null : (
            <RoundButton
              glyph={<AccountMultipleOutlineIcon />}
              label="People"
              disabled={!enabled}
              onClick={() => setPeopleOpen(true)}
            />
          )}
          <RoundButton
            glyph={<MessageTextOutlineIcon />}
            label="Thread"
            disabled={!enabled}
            onClick={onThread}
          />
        </div>
      </div>

      <OxideSheet
        open={peopleOpen}
        onClose={() => setPeopleOpen(false)}
        label={`People (${shown.participants.length})`}
        showTitle
      >
        {shown.participants.map((p) => {
          const user = oxideUser(p.userId);
          const speaking = shown.speakerId === p.userId;
          return (
            <OxideSheetAction
              key={p.userId}
              avatar={
                <UserAvatar
                  size="24"
                  src={user.avatar}
                  alt=""
                  name={user.name}
                />
              }
              label={p.userId === 'me' ? `${user.name} (you)` : user.name}
              detail={
                [
                  !isDirect && shown.hostId === p.userId ? 'Host' : null,
                  speaking ? 'Talking' : null,
                  p.raisedHandAt ? 'Hand raised' : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || undefined
              }
              trailing={
                <Icon
                  glyph={p.muted ? <MicrophoneOffIcon /> : <MicrophoneIcon />}
                  size="20"
                />
              }
            />
          );
        })}
      </OxideSheet>
    </section>,
    root,
  );
}
