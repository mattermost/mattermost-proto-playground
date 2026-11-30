import { Tag } from '@mattermost/compass-ui/components/tag';
import { ProgressBar } from '@mattermost/compass-ui/components/progress-bar';
import {
  MEASURE_RESULT_LABEL,
  MEASURE_RESULT_TAG,
  type MeasureResult,
  type SpaceMeasure,
} from '../spaceConcepts';
import styles from './MetricStrip.module.scss';

const TONE: Record<MeasureResult, string> = {
  met: 'var(--color-success)',
  missed: 'var(--color-danger)',
  running: 'var(--button-bg)',
  'no-data': 'rgba(var(--center-channel-color-rgb), 0.48)',
};

/** A repeatable 0–1 series per metric, so the same metric always draws the same line. */
function series(id: string, result: MeasureResult, points = 14): number[] {
  let seed = 0;
  for (const char of id) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  // Missed metrics drift up past the target; met ones settle below it.
  const drift = result === 'missed' ? 0.5 : result === 'met' ? -0.2 : 0.2;
  return Array.from({ length: points }, (_, i) => {
    const base = 0.5 + drift * (i / (points - 1) - 0.5);
    return Math.min(0.95, Math.max(0.05, base + (next() - 0.5) * 0.35));
  });
}

function Sparkline({ id, result }: { id: string; result: MeasureResult }) {
  const width = 120;
  const height = 36;
  if (result === 'no-data') {
    return (
      <svg
        className={styles['metric-strip__spark']}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        aria-hidden
      >
        <line
          x1="0"
          x2={width}
          y1={height / 2}
          y2={height / 2}
          stroke={TONE['no-data']}
          strokeDasharray="3 4"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }
  const data = series(id, result);
  const step = width / (data.length - 1);
  const points = data.map(
    (value, i) =>
      `${(i * step).toFixed(1)},${((1 - value) * (height - 6) + 3).toFixed(1)}`,
  );
  return (
    <svg
      className={styles['metric-strip__spark']}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden
    >
      <polygon
        points={`0,${height} ${points.join(' ')} ${width},${height}`}
        fill={TONE[result]}
        opacity="0.12"
      />
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke={TONE[result]}
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The big number, and the line under it, for each kind of metric. */
function readout(measure: SpaceMeasure): {
  hero: string;
  note?: string;
  sub: string;
} {
  const kind = measure.kind ?? 'timing';
  if (kind === 'timing') {
    return {
      hero: measure.median ?? '—',
      sub: measure.median
        ? `${measure.p90 ? `p90 ${measure.p90} · ` : ''}target ${measure.target}`
        : `No finished runs · target ${measure.target}`,
    };
  }
  if (kind === 'progress') {
    return {
      hero: `${measure.progress ?? 0}%`,
      sub: `${measure.value ?? '—'} · target ${measure.target}`,
    };
  }
  if (kind === 'freshness') {
    const value = measure.value ?? '—';
    // "IFE update 11 min overdue": the 11 min is the number, the rest is the label.
    const found = value.match(/(\d+)\s*(min|hr|h|d)\b/);
    if (found) {
      // "overdue" reads with the number; the rest of the words go underneath.
      const note = /overdue/i.test(value) ? 'overdue' : undefined;
      const rest = value
        .replace(found[0], '')
        .replace(/overdue/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      return {
        hero: `${found[1]}${found[2]}`,
        note,
        sub: `${rest ? `${rest} · ` : ''}target ${measure.target}`,
      };
    }
    return {
      hero: value.replace(/^Updated /, ''),
      sub: `Updated · target ${measure.target}`,
    };
  }
  return { hero: measure.value ?? '0', sub: `Now · target ${measure.target}` };
}

export interface MetricStripProps {
  measures: SpaceMeasure[];
}

/**
 * The Space's metrics as the first thing in the header: a large number per
 * metric, with a trend line (or a bar for progress) and whether it meets its
 * target.
 */
export function MetricStrip({ measures }: MetricStripProps) {
  if (measures.length === 0) return null;
  return (
    <ul className={styles['metric-strip']} aria-label="Metrics">
      {measures.map((measure) => {
        const { hero, note, sub } = readout(measure);
        const kind = measure.kind ?? 'timing';
        return (
          <li key={measure.id} className={styles['metric-strip__tile']}>
            <div className={styles['metric-strip__top']}>
              <span className={styles['metric-strip__name']}>
                {measure.name}
              </span>
              <Tag
                label={MEASURE_RESULT_LABEL[measure.result]}
                type={MEASURE_RESULT_TAG[measure.result]}
                size="x-small"
              />
            </div>
            <div
              className={styles['metric-strip__hero']}
              style={{
                color: measure.result === 'missed' ? TONE.missed : undefined,
              }}
            >
              {hero}
              {note ? (
                <span className={styles['metric-strip__note']}>{note}</span>
              ) : null}
            </div>
            <div className={styles['metric-strip__sub']} title={sub}>
              {sub}
            </div>
            {kind === 'progress' ? (
              <div className={styles['metric-strip__progress']}>
                <ProgressBar
                  size="small"
                  value={measure.progress ?? 0}
                  aria-label={`${measure.name} progress`}
                />
              </div>
            ) : (
              <Sparkline id={measure.id} result={measure.result} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
