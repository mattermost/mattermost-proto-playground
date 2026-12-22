import { Select } from '@mattermost/compass-ui/components/select';
import {
  formatTime,
  rangeError,
  timeOptions,
  type TimeRange,
} from '../workingHoursData';
import styles from '../WorkingHours.module.scss';

type Props = {
  idPrefix: string;
  range: TimeRange;
  clock24: boolean;
  onChange: (next: TimeRange) => void;
  /** Set for a custom schedule's rows: compact fields, named for screen readers only. */
  dayLabel?: string;
};

/** Start / end Select pair using half-hour steps and the user's clock display. */
export function TimeRangeSelects({
  idPrefix,
  range,
  clock24,
  onChange,
  dayLabel,
}: Props) {
  const options = timeOptions(clock24, true);
  const error = rangeError(range);
  const fieldProps = (name: string, minutes: number) =>
    dayLabel
      ? {
          size: 'medium' as const,
          'aria-label': `${dayLabel} ${name.toLowerCase()}, ${formatTime(minutes, clock24)}`,
        }
      : { size: 'medium' as const, label: name };
  return (
    <div
      className={[
        styles['time-range'],
        dayLabel && styles['time-range--compact'],
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={styles['time-range__fields']}>
        <Select
          id={`${idPrefix}-start`}
          {...fieldProps('Start time', range.start)}
          options={options}
          value={String(range.start)}
          invalid={!!error}
          onChange={(v) => onChange({ ...range, start: Number(v) })}
        />
        <span className={styles['time-range__to']}>to</span>
        <Select
          id={`${idPrefix}-end`}
          {...fieldProps('End time', range.end)}
          options={options}
          value={String(range.end)}
          invalid={!!error}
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
