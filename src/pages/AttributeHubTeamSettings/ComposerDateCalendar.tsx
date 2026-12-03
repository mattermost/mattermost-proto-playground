import { useMemo, useState } from 'react';
import ChevronLeftIcon from '@mattermost/compass-icons/components/chevron-left';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import Button from '@/components/ui/Button/Button';
import Icon from '@/components/ui/Icon/Icon';
import IconButton from '@/components/ui/IconButton/IconButton';
import styles from './ComposerDateCalendar.module.scss';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function toIso(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseIso(iso: string): { year: number; month: number } | null {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(iso);
  if (!match) return null;
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11) return null;
  return { year: Number(match[1]), month };
}

export interface ComposerDateCalendarProps {
  value: string;
  onChange: (iso: string) => void;
}

/**
 * Single-date calendar for a composer chip. Today recenters the month;
 * choosing a day commits that date.
 */
export default function ComposerDateCalendar({
  value,
  onChange,
}: ComposerDateCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const todayIso = toIso(today.getFullYear(), today.getMonth(), today.getDate());
  const initial = parseIso(value);

  const [displayYear, setDisplayYear] = useState(
    initial?.year ?? today.getFullYear(),
  );
  const [displayMonth, setDisplayMonth] = useState(
    initial?.month ?? today.getMonth(),
  );

  const daysInMonth = new Date(displayYear, displayMonth + 1, 0).getDate();
  const firstDay = new Date(displayYear, displayMonth, 1).getDay();
  const cells: Array<number | null> = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const shiftMonth = (delta: number) => {
    const next = new Date(displayYear, displayMonth + delta, 1);
    setDisplayYear(next.getFullYear());
    setDisplayMonth(next.getMonth());
  };

  return (
    <div className={styles.calendar} role="group" aria-label="Choose a date">
      <div className={styles.calendar__header}>
        <span className={styles.calendar__month}>
          {MONTHS[displayMonth]} {displayYear}
        </span>
        <div className={styles.calendar__nav}>
          <Button
            emphasis="Quaternary"
            size="Small"
            type="button"
            onClick={() => {
              setDisplayYear(today.getFullYear());
              setDisplayMonth(today.getMonth());
            }}
          >
            Today
          </Button>
          <IconButton
            size="Small"
            padding="Compact"
            type="button"
            aria-label="Previous month"
            icon={<Icon size="16" glyph={<ChevronLeftIcon />} />}
            onClick={() => shiftMonth(-1)}
          />
          <IconButton
            size="Small"
            padding="Compact"
            type="button"
            aria-label="Next month"
            icon={<Icon size="16" glyph={<ChevronRightIcon />} />}
            onClick={() => shiftMonth(1)}
          />
        </div>
      </div>
      <div className={styles.calendar__weekdays}>
        {WEEKDAYS.map((day) => (
          <span key={day} className={styles.calendar__weekday}>
            {day}
          </span>
        ))}
      </div>
      <div className={styles.calendar__grid}>
        {cells.map((day, index) => {
          if (day == null) {
            return <span key={index} className={styles.calendar__empty} />;
          }
          const iso = toIso(displayYear, displayMonth, day);
          const selected = iso === value;
          const isToday = iso === todayIso;
          return (
            <button
              key={iso}
              type="button"
              className={[
                styles.calendar__day,
                selected ? styles['calendar__day--selected'] : '',
                isToday && !selected ? styles['calendar__day--today'] : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-pressed={selected}
              aria-label={iso}
              onClick={() => onChange(iso)}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
