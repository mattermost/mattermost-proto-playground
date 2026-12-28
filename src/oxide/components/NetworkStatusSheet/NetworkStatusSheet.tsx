import { useOxide, type OxideNetworkMode } from '../../OxideProvider';
import { OxideSheet } from '../OxideSheet';
import styles from './NetworkStatusSheet.module.scss';

const MODE_LABEL: Record<OxideNetworkMode, string> = {
  auto: 'Auto',
  full: 'Full',
  conservative: 'Conservative',
  minimal: 'Minimal',
};

export interface NetworkStatusSheetProps {
  open: boolean;
  onClose: () => void;
  /** About variant: adds the version row and titles the sheet "About Mattermost". */
  about?: boolean;
  /** Posts waiting in the outbox. */
  queued?: number;
  failed?: number;
}

/**
 * Connection details (NetworkStatusSheetContent.kt): status, round-trip,
 * mode, socket, then which adaptive features are on. Opened from the
 * connection dot, or from Home `…` → About Mattermost with `about`.
 */
export default function NetworkStatusSheet({
  open,
  onClose,
  about = false,
  queued = 0,
  failed = 0,
}: NetworkStatusSheetProps) {
  const { posture, mode, gates } = useOxide();
  const manual = mode !== 'auto';
  const status =
    posture === 'offline'
      ? 'Offline'
      : manual
        ? `${MODE_LABEL[mode]} (manual)`
        : posture === 'congested'
          ? 'Poor'
          : 'Good';
  const onOff = (on: boolean) => (on ? 'On' : 'Limited');

  const sections: { title?: string; rows: [string, string][] }[] = [
    ...(about
      ? [{ rows: [['Version', '0.9.0 (412)']] as [string, string][] }]
      : []),
    {
      title: about ? 'Connection' : undefined,
      rows: [
        ['Status', status],
        [
          'Round-trip',
          posture === 'offline'
            ? '—'
            : posture === 'congested'
              ? '1,840 ms'
              : '86 ms',
        ],
        ['Mode', MODE_LABEL[mode]],
        ['Socket', posture === 'offline' ? 'Disconnected' : 'Connected'],
      ],
    },
    {
      title: 'Adaptive features',
      rows: [
        ['Images auto-load', onOff(gates.autoLoadImages)],
        ['Typing indicators', onOff(gates.emitTyping)],
        ['Search', onOff(gates.searchEnabled)],
        ['Link previews', onOff(gates.linkPreviews)],
      ],
    },
    {
      title: 'Link budget',
      rows: [
        ['Images', gates.autoLoadImages ? 'Auto' : 'Tap to load'],
        ['Queued / failed', `${queued} / ${failed}`],
      ],
    },
  ];

  return (
    <OxideSheet
      open={open}
      onClose={onClose}
      label={about ? 'About Mattermost' : 'Connection'}
      showTitle
    >
      <div className={styles['network-status-sheet']}>
        {sections.map((section, i) => (
          <section
            key={section.title ?? i}
            className={styles['network-status-sheet__section']}
          >
            {section.title ? (
              <h3 className={styles['network-status-sheet__heading']}>
                {section.title}
              </h3>
            ) : null}
            <dl className={styles['network-status-sheet__rows']}>
              {section.rows.map(([label, value]) => (
                <div
                  key={label}
                  className={styles['network-status-sheet__row']}
                >
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </OxideSheet>
  );
}
