import { MobileTimePicker } from '@mattermost/compass-proto';
import {
  rangeError,
  type TimeRange,
} from '@/pages/prototypes/working-hours/workingHoursData';

type Props = {
  idPrefix: string;
  range: TimeRange;
  clock24: boolean;
  onChange: (next: TimeRange) => void;
  /** Kept for caller compatibility; the wheel picker renders inline. */
  portalContainer?: HTMLElement | null;
};

/** Start/end iOS time picker (compass-proto) with working-hours range validation. */
export function TimeRangeSelects({
  idPrefix,
  range,
  clock24,
  onChange,
}: Props) {
  return (
    <MobileTimePicker
      idPrefix={idPrefix}
      range={range}
      onChange={onChange}
      clock24={clock24}
      error={rangeError(range)}
    />
  );
}
