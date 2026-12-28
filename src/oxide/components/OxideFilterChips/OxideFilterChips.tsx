import { cx } from '../../utils/cx';
import styles from './OxideFilterChips.module.scss';

export interface OxideFilterChipOption<T extends string> {
  id: T;
  label: string;
  /** Count jewel after the label. */
  count?: number;
}

export interface OxideFilterChipsProps<T extends string> {
  options: OxideFilterChipOption<T>[];
  value: T;
  onChange: (id: T) => void;
  /** Accessible name of the group. */
  label: string;
}

/**
 * The one in-page filter pattern (OxideFilterChip): 32 high capsules, 16/8
 * row inset, 8 gap. Selected = primary fill; idle = 16% outline. The
 * semibold width is reserved so selecting never shifts the row.
 */
export default function OxideFilterChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: OxideFilterChipsProps<T>) {
  return (
    <div
      className={styles['oxide-filter-chips']}
      role="radiogroup"
      aria-label={label}
    >
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            className={cx(
              styles['oxide-filter-chips__chip'],
              selected && styles['oxide-filter-chips__chip--selected'],
            )}
            onClick={() => onChange(option.id)}
          >
            <span
              className={styles['oxide-filter-chips__label']}
              data-label={option.label}
            >
              {option.label}
            </span>
            {option.count ? (
              <span className={styles['oxide-filter-chips__count']}>
                {option.count > 99 ? '99+' : option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
