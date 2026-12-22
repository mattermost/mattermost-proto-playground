import { Select } from '@mattermost/compass-ui/components/select';
import {
  formatTime,
  rangeError,
  timeOptions,
  type TimeRange,
} from '@/pages/prototypes/working-hours/workingHoursData';
import styles from '../WorkingHoursMobile.module.scss';

type Props = {
  idPrefix: string;
  range: TimeRange;
  clock24: boolean;
  onChange: (next: TimeRange) => void;
  /** Keep the menus inside a device frame. */
  portalContainer?: HTMLElement | null;
};

/** Start / end Select pair. The host decides whether an invalid range can be saved. */
export function TimeRangeSelects({
  idPrefix,
  range,
  clock24,
  onChange,
  portalContainer,
}: Props) {
  const options = timeOptions(clock24);
  const error = rangeError(range);
  return (
    <div className={styles['time-range']}>
      <div className={styles['time-range__fields']}>
        <Select
          id={`${idPrefix}-start`}
          aria-label={`Start time, ${formatTime(range.start, clock24)}`}
          label="Start time"
          size="large"
          options={options}
          value={String(range.start)}
          invalid={!!error}
          portalContainer={portalContainer}
          onChange={(v) => onChange({ ...range, start: Number(v) })}
        />
        <Select
          id={`${idPrefix}-end`}
          aria-label={`End time, ${formatTime(range.end, clock24)}`}
          label="End time"
          size="large"
          options={options}
          value={String(range.end)}
          invalid={!!error}
          portalContainer={portalContainer}
          onChange={(v) => onChange({ ...range, end: Number(v) })}
        />
      </div>
      {error && (
        <p className={styles['time-range__error']} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
