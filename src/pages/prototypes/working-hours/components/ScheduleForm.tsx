import { Checkbox } from '@mattermost/compass-ui/components/checkbox';
import { Select } from '@mattermost/compass-ui/components/select';
import {
  copyHours,
  customWorkingDays,
  DAYS,
  DAYS_MODE_OPTIONS,
  rangeError,
  USER_TIME_ZONE,
  withDay,
  withMode,
  type DaysMode,
  type ScheduleState,
} from '../workingHoursData';
import { CopyHoursButton } from './CopyHoursButton';
import { TimeRangeSelects } from './TimeRangeSelects';
import styles from '../WorkingHours.module.scss';

type Props = {
  schedule: ScheduleState;
  clock24: boolean;
  onChange: (next: ScheduleState) => void;
};

/**
 * Desktop configuration (Figma "Schedule"): a days Select, then one time range,
 * or — for Custom Schedule — a day checkbox and time range for every day.
 */
export function ScheduleForm({ schedule, clock24, onChange }: Props) {
  return (
    <div className={styles['schedule-form']} data-wt-focus="wh-schedule">
      <Select
        id="wh-days-mode"
        label="Days of the week"
        options={DAYS_MODE_OPTIONS}
        value={schedule.mode}
        onChange={(v) => onChange(withMode(schedule, v as DaysMode))}
      />

      <div className={styles['schedule-form__hours']}>
        {schedule.mode !== 'custom' ? (
          <TimeRangeSelects
            idPrefix="wh-range"
            range={schedule.range}
            clock24={clock24}
            onChange={(range) => onChange({ ...schedule, range })}
          />
        ) : (
          <ul
            className={styles['schedule-form__days']}
            aria-label="Working hours by day"
          >
            {DAYS.map((d) => {
              const cfg = schedule.perDay[d.id];
              return (
                <li key={d.id} className={styles['schedule-form__day']}>
                  <Checkbox
                    className={styles['schedule-form__day-check']}
                    checked={cfg.enabled}
                    onChange={(e) =>
                      onChange(
                        withDay(schedule, d.id, {
                          ...cfg,
                          enabled: e.target.checked,
                        }),
                      )
                    }
                  >
                    {d.short}
                  </Checkbox>
                  {cfg.enabled ? (
                    <>
                      <TimeRangeSelects
                        idPrefix={`wh-${d.id}`}
                        dayLabel={d.label}
                        range={cfg.range}
                        clock24={clock24}
                        onChange={(range) =>
                          onChange(withDay(schedule, d.id, { ...cfg, range }))
                        }
                      />
                      <CopyHoursButton
                        day={d.id}
                        workingDays={customWorkingDays(schedule)}
                        disabled={!!rangeError(cfg.range)}
                        onCopy={(to) => onChange(copyHours(schedule, d.id, to))}
                      />
                    </>
                  ) : (
                    <span className={styles['schedule-form__off']}>Off</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className={styles['schedule-form__time-zone']}>
          Your time zone: {USER_TIME_ZONE}
        </p>
      </div>
    </div>
  );
}
