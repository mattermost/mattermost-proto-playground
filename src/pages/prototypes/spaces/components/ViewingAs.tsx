import { SegmentedControl } from '@mattermost/compass-ui/components/segmented-control';
import type { RollupView } from '../environments';
import styles from './ViewingAs.module.scss';

export interface ViewingAsProps {
  value: RollupView;
  onChange: (value: RollupView) => void;
}

/** Case B only: safe rollup versus one that leaks a hidden child's existence. */
export function ViewingAs({ value, onChange }: ViewingAsProps) {
  return (
    <div className={styles['viewing-as']}>
      <SegmentedControl
        role="radiogroup"
        size="small"
        aria-label="Viewing as"
        value={value}
        onChange={(key) => onChange(key as RollupView)}
        options={[
          { key: 'safe', label: 'Your access' },
          { key: 'leak', label: 'Show restricted' },
        ]}
      />
    </div>
  );
}
