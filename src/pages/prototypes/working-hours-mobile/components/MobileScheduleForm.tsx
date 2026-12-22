import { useState } from 'react';
import { createPortal } from 'react-dom';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MobileBottomSheet, MobileMenuItem } from '@mattermost/compass-proto';
import {
  copyHours,
  customWorkingDays,
  DAYS,
  formatTime,
  rangeError,
  USER_TIME_ZONE,
  withDay,
  withMode,
  type DayId,
  type DaysMode,
  type ScheduleState,
  type TimeRange,
} from '@/pages/prototypes/working-hours/workingHoursData';
import { TimeRangeSelects } from './TimeRangeSelects';
import styles from '../WorkingHoursMobile.module.scss';

type Props = {
  schedule: ScheduleState;
  clock24: boolean;
  onChange: (next: ScheduleState) => void;
  /** Device frame element. Sheets and menus render here, above the modal. */
  portalContainer: HTMLElement | null;
};

const MODES: { value: DaysMode; label: string; description?: string }[] = [
  { value: 'every-day', label: 'Every day' },
  { value: 'weekdays', label: 'Weekdays', description: 'Monday – Friday' },
  { value: 'custom', label: 'Custom', description: 'Set hours for each day' },
];

/** `day` is null when editing the shared Every day / Weekdays range. */
type HoursDraft = {
  day: DayId | null;
  enabled: boolean;
  range: TimeRange;
  applyToAll: boolean;
};

const chevron = <Icon glyph={<ChevronRightIcon />} size="20" />;

/** Summary rows for the schedule. Each opens a bottom sheet to edit it. */
export function MobileScheduleForm({
  schedule,
  clock24,
  onChange,
  portalContainer,
}: Props) {
  const [sheet, setSheet] = useState<'days' | 'hours' | null>(null);
  const [draft, setDraft] = useState<HoursDraft>({
    day: null,
    enabled: true,
    range: schedule.range,
    applyToAll: false,
  });

  const formatRange = (r: TimeRange) =>
    `${formatTime(r.start, clock24)} – ${formatTime(r.end, clock24)}`;
  const close = () => setSheet(null);
  const editHours = (next: Omit<HoursDraft, 'applyToAll'>) => {
    setDraft({ ...next, applyToAll: false });
    setSheet('hours');
  };
  const saveHours = () => {
    const { day, enabled, range, applyToAll } = draft;
    if (day) {
      const next = withDay(schedule, day, { enabled, range });
      onChange(
        enabled && applyToAll ? copyHours(next, day, otherWorkingDays) : next,
      );
    } else {
      onChange({ ...schedule, range });
    }
    close();
  };

  const otherWorkingDays = customWorkingDays(schedule).filter(
    (d) => d !== draft.day,
  );

  const row = (label: string, value: string, onClick: () => void) => (
    <MobileMenuItem
      key={label}
      label={label}
      secondaryLabel={value}
      secondaryLabelPosition="inline"
      leadingElement={false}
      trailingElement
      trailingVisual={chevron}
      aria-haspopup="dialog"
      onClick={onClick}
    />
  );

  return (
    <div className={styles['mobile-form']}>
      {row(
        'Days of the week',
        MODES.find((m) => m.value === schedule.mode)?.label ?? '',
        () => setSheet('days'),
      )}
      {schedule.mode === 'custom' && (
        <div className={styles['mobile-menu__divider']} role="separator" />
      )}
      {schedule.mode === 'custom' ? (
        DAYS.map((d) => {
          const cfg = schedule.perDay[d.id];
          return row(
            d.label,
            cfg.enabled ? formatRange(cfg.range) : 'Off',
            () => editHours({ day: d.id, ...cfg }),
          );
        })
      ) : (
        <div className={styles['mobile-form__fields']}>
          <TimeRangeSelects
            idPrefix="ns-m-range"
            range={schedule.range}
            clock24={clock24}
            portalContainer={portalContainer}
            onChange={(range) => onChange({ ...schedule, range })}
          />
        </div>
      )}

      <p className={styles['mobile-form__time-zone']}>
        Your time zone: {USER_TIME_ZONE}
      </p>

      {portalContainer &&
        createPortal(
          <>
            <MobileBottomSheet
              open={sheet === 'days'}
              onClose={close}
              title="Days of the week"
            >
              <div role="radiogroup" aria-label="Days of the week">
                {MODES.map((m) => {
                  const selected = schedule.mode === m.value;
                  return (
                    <MobileMenuItem
                      key={m.value}
                      label={m.label}
                      secondaryLabel={m.description}
                      leadingElement={false}
                      trailingElement={selected}
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        onChange(withMode(schedule, m.value));
                        close();
                      }}
                    />
                  );
                })}
              </div>
            </MobileBottomSheet>
            <MobileBottomSheet
              open={sheet === 'hours'}
              onClose={close}
              title={DAYS.find((d) => d.id === draft.day)?.label ?? 'Hours'}
              footer={
                <Button
                  emphasis="primary"
                  size="large"
                  disabled={draft.enabled && !!rangeError(draft.range)}
                  onClick={saveHours}
                >
                  Save
                </Button>
              }
            >
              {draft.day && (
                <MobileMenuItem
                  label="Working day"
                  leadingElement={false}
                  checked={draft.enabled}
                  onCheckedChange={(enabled) => setDraft({ ...draft, enabled })}
                />
              )}
              {draft.enabled && (
                <div className={styles['mobile-form__fields']}>
                  <TimeRangeSelects
                    idPrefix="ns-m-hours"
                    range={draft.range}
                    clock24={clock24}
                    portalContainer={portalContainer}
                    onChange={(range) => setDraft({ ...draft, range })}
                  />
                </div>
              )}
              {draft.day && draft.enabled && otherWorkingDays.length > 0 && (
                <MobileMenuItem
                  label="Apply to all working days"
                  leadingElement={false}
                  checked={draft.applyToAll}
                  onCheckedChange={(applyToAll) =>
                    setDraft({ ...draft, applyToAll })
                  }
                />
              )}
            </MobileBottomSheet>
          </>,
          portalContainer,
        )}
    </div>
  );
}
