import { useEffect, useRef, useState, type ReactNode } from 'react';
import AlertCircleOutlineIcon from '@mattermost/compass-icons/components/alert-circle-outline';
import CheckIcon from '@mattermost/compass-icons/components/check';
import ClockOutlineIcon from '@mattermost/compass-icons/components/clock-outline';
// Compass has no wifi-off glyph; link-variant-off stands in for M3 WifiOff.
import LinkVariantOffIcon from '@mattermost/compass-icons/components/link-variant-off';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { useOxide } from '../../OxideProvider';
import { cx } from '../../utils/cx';
import styles from './ConnectionBanner.module.scss';

type BannerMode = 'offline' | 'offline-queued' | 'congested' | 'drained';

const FLASH_MS = 2500;

export interface ConnectionBannerProps {
  /** Posts waiting in the outbox ("Offline — 2 queued, sending on reconnect"). */
  queued?: number;
  /**
   * Keep the banner up instead of flashing it for ~2.5 s on each change
   * (handy for screenshots and walkthroughs).
   */
  persistent?: boolean;
}

/**
 * Connection banner above the timeline (ConnectionBanner.kt). Flashes when
 * the shown state changes, then hides. Offline is a dark pill (with the
 * queued count); a congested link is a full-bleed strip with a red accent;
 * once a queued outbox drains it says "Sent — all caught up".
 */
export default function ConnectionBanner({
  queued = 0,
  persistent = false,
}: ConnectionBannerProps) {
  const { shownPosture } = useOxide();
  const [drained, setDrained] = useState(false);
  const wasOfflineWithQueue = useRef(false);

  // "Sent — all caught up" after reconnecting drains the outbox.
  useEffect(() => {
    if (shownPosture === 'offline') {
      if (queued > 0) wasOfflineWithQueue.current = true;
      setDrained(false);
      return;
    }
    if (wasOfflineWithQueue.current && queued === 0) {
      wasOfflineWithQueue.current = false;
      setDrained(true);
    }
  }, [shownPosture, queued]);

  const mode: BannerMode | null =
    shownPosture === 'offline'
      ? queued > 0
        ? 'offline-queued'
        : 'offline'
      : drained
        ? 'drained'
        : shownPosture === 'congested'
          ? 'congested'
          : null;

  const [visible, setVisible] = useState(mode !== null);
  const key = `${mode}-${queued}`;
  useEffect(() => {
    if (mode === null) {
      setVisible(false);
      return;
    }
    setVisible(true);
    if (persistent) return;
    const id = window.setTimeout(() => {
      setVisible(false);
      if (mode === 'drained') setDrained(false);
    }, FLASH_MS);
    return () => window.clearTimeout(id);
  }, [key, mode, persistent]);

  if (!mode || !visible) return null;

  const content: Record<BannerMode, { text: string; glyph: ReactNode }> = {
    offline: { text: 'Offline', glyph: <AlertCircleOutlineIcon /> },
    'offline-queued': {
      text: `Offline — ${queued} queued, sending on reconnect`,
      glyph: <ClockOutlineIcon />,
    },
    congested: {
      text: 'Slow network — images load on tap',
      glyph: <LinkVariantOffIcon />,
    },
    drained: { text: 'Sent — all caught up', glyph: <CheckIcon /> },
  };

  const chrome = mode === 'congested';
  return (
    <div
      className={cx(
        styles['connection-banner'],
        chrome
          ? styles['connection-banner--chrome']
          : styles['connection-banner--pill'],
        styles[`connection-banner--${mode}`],
      )}
      role="status"
    >
      <span className={styles['connection-banner__body']}>
        {chrome ? (
          <span className={styles['connection-banner__accent']} />
        ) : null}
        <Icon glyph={content[mode].glyph} size="16" />
        {content[mode].text}
      </span>
    </div>
  );
}
