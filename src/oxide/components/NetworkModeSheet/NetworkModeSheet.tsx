import CheckIcon from '@mattermost/compass-icons/components/check';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { useOxide, type OxideNetworkMode } from '../../OxideProvider';
import { OxideSheet } from '../OxideSheet';
import { OxideSheetAction } from '../OxideSheetAction';
import styles from './NetworkModeSheet.module.scss';

const MODES: { id: OxideNetworkMode; title: string; description: string }[] = [
  {
    id: 'auto',
    title: 'Auto',
    description:
      'Measure the link and adapt features automatically. Recommended for most use.',
  },
  {
    id: 'full',
    title: 'Full',
    description:
      'Always behave as if the link is good — auto-load images, typing, search, previews, and prefetch.',
  },
  {
    id: 'conservative',
    title: 'Conservative',
    description:
      'Cap usage like a fair link — smaller backfill, limited parallel downloads, no channel prefetch.',
  },
  {
    id: 'minimal',
    title: 'Minimal',
    description:
      'Congested-link gates — no auto images, typing, search, or previews; smallest backfill.',
  },
];

export interface NetworkModeSheetProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Network mode picker (NetworkModePickerContent.kt), opened from Home `…` →
 * Network mode. Sets the provider's mode, so every gated component follows.
 */
export default function NetworkModeSheet({
  open,
  onClose,
}: NetworkModeSheetProps) {
  const { mode, setMode } = useOxide();
  return (
    <OxideSheet open={open} onClose={onClose} label="Network mode" showTitle>
      <p className={styles['network-mode-sheet__intro']}>
        Controls how Oxide spends bandwidth on contested or degraded links.
      </p>
      {MODES.map((option) => (
        <OxideSheetAction
          key={option.id}
          label={option.title}
          detail={option.description}
          selected={option.id === mode}
          trailing={
            option.id === mode ? (
              <Icon glyph={<CheckIcon />} size="20" />
            ) : undefined
          }
          onClick={() => {
            setMode(option.id);
            onClose();
          }}
        />
      ))}
    </OxideSheet>
  );
}
