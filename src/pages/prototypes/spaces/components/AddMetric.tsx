import {
  MEASURE_KINDS,
  MEASURE_LIBRARY,
  type OrgMeasure,
} from '../spaceTemplates';
import { InlinePick } from './InlinePick';
import { NewMetricForm } from './NewMetricForm';

/**
 * "Add a metric" under a Metrics widget: pick one from the organization's
 * metric library, or define a new one that every Space can then use.
 */
export function AddMetric({
  taken,
  added = [],
  onAdd,
  onCreate,
}: {
  /** Ids or names already on this Space. */
  taken: readonly string[];
  /** Metrics people defined with New metric, in any Space. */
  added?: readonly OrgMeasure[];
  onAdd: (id: string) => void;
  onCreate: (metric: OrgMeasure) => void;
}) {
  return (
    <InlinePick
      action="Add a metric"
      hint="From your organization’s metric library, so every Space counts them the same way."
      create={{
        label: 'New metric',
        detail: 'Define one that isn’t in the library yet',
        render: (close) => (
          <NewMetricForm
            onCancel={close}
            onCreate={(metric) => {
              onCreate(metric);
              close();
            }}
          />
        ),
      }}
      options={[...MEASURE_LIBRARY, ...added]
        .filter(
          (measure) =>
            !taken.includes(measure.id) && !taken.includes(measure.name),
        )
        .map((measure) => ({
          value: measure.id,
          label: measure.name,
          secondaryLabel: `${MEASURE_KINDS[measure.kind].label} · ${measure.definition} · target ${measure.target.toLowerCase()}${measure.label ? ` · ${measure.label}` : ''}`,
        }))}
      onPick={onAdd}
    />
  );
}
