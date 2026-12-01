import { useState } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Select } from '@mattermost/compass-ui/components/select';
import { TextInput } from '@mattermost/compass-ui/components/text-input';
import {
  MEASURE_KINDS,
  type MeasureKind,
  type OrgMeasure,
} from '../spaceTemplates';
import styles from './NewMetricForm.module.scss';

const EXAMPLES: Record<
  MeasureKind,
  { definition: string; target: string; name: string }
> = {
  timing: { name: 'Time to contain', definition: '', target: '4 hours' },
  count: {
    name: 'Blocked tasks',
    definition: 'Tasks marked blocked, across every run',
    target: 'Under 3',
  },
  progress: {
    name: 'Tasks done',
    definition: 'Done out of all tasks',
    target: 'All',
  },
  freshness: {
    name: 'Status updates',
    definition: 'Time since the last status update',
    target: 'Every 2 hours',
  },
};

/**
 * Defines a new metric, like Chris's "New metric": a name, a type, what it
 * measures (two steps for elapsed time), a target and an optional label.
 */
export function NewMetricForm({
  onCancel,
  onCreate,
}: {
  onCancel: () => void;
  onCreate: (metric: OrgMeasure) => void;
}) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<MeasureKind>('timing');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [definition, setDefinition] = useState('');
  const [target, setTarget] = useState('');
  const [label, setLabel] = useState('');
  const example = EXAMPLES[kind];
  const timing = kind === 'timing';
  const ready =
    name.trim() &&
    target.trim() &&
    (timing ? from.trim() && to.trim() : definition.trim());

  const submit = () => {
    if (!ready) return;
    onCreate({
      id: `metric-${Date.now().toString(36)}`,
      name: name.trim(),
      kind,
      definition: timing ? `${from.trim()} → ${to.trim()}` : definition.trim(),
      target: target.trim(),
      label: label.trim() || undefined,
    });
  };

  return (
    <form
      className={styles['new-metric']}
      aria-label="New metric"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className={styles['new-metric__row']}>
        <TextInput
          className={styles['new-metric__field']}
          label="Name"
          placeholder={example.name}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Select
          className={styles['new-metric__field']}
          label="Type"
          value={kind}
          zIndex={40}
          onChange={(value) => setKind(value as MeasureKind)}
          options={(Object.keys(MEASURE_KINDS) as MeasureKind[]).map((key) => ({
            value: key,
            label: MEASURE_KINDS[key].label,
          }))}
        />
      </div>
      {timing ? (
        <div className={styles['new-metric__row']}>
          <TextInput
            className={styles['new-metric__field']}
            label="From step"
            placeholder="Run started"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
          <TextInput
            className={styles['new-metric__field']}
            label="To step"
            placeholder="Containment confirmed"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </div>
      ) : (
        <TextInput
          label={kind === 'freshness' ? 'Time since' : 'What it counts'}
          placeholder={example.definition}
          value={definition}
          onChange={(event) => setDefinition(event.target.value)}
        />
      )}
      <div className={styles['new-metric__row']}>
        <TextInput
          className={styles['new-metric__field']}
          label="Target"
          placeholder={example.target}
          value={target}
          onChange={(event) => setTarget(event.target.value)}
        />
        <TextInput
          className={styles['new-metric__field']}
          label="Label (optional)"
          placeholder="MTTC"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
        />
      </div>
      <p className={styles['new-metric__note']}>
        {timing ? 'Each playbook can bind its own two steps later. ' : ''}
        The metric goes into your organization’s metric library, so other Spaces
        can use it too.
      </p>
      <div className={styles['new-metric__actions']}>
        <Button emphasis="tertiary" size="small" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          emphasis="secondary"
          size="small"
          disabled={!ready}
        >
          Add metric
        </Button>
      </div>
    </form>
  );
}
