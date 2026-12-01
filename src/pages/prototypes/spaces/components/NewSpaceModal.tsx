import { useMemo, useState, type ReactNode } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { CardButton } from '@mattermost/compass-ui/components/card-button';
import { Checkbox } from '@mattermost/compass-ui/components/checkbox';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Modal, ModalOverlay } from '@mattermost/compass-ui/components/modal';
import { Select } from '@mattermost/compass-ui/components/select';
import { Tag } from '@mattermost/compass-ui/components/tag';
import { TextInput } from '@mattermost/compass-ui/components/text-input';
import AccountMultipleOutlineIcon from '@mattermost/compass-icons/components/account-multiple-outline';
import AirplaneIcon from '@mattermost/compass-icons/components/airplane';
import BookOutlineIcon from '@mattermost/compass-icons/components/book-outline';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import ChartLineIcon from '@mattermost/compass-icons/components/chart-line';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import RefreshIcon from '@mattermost/compass-icons/components/refresh';
import ShieldAlertOutlineIcon from '@mattermost/compass-icons/components/shield-alert-outline';
import SourceBranchIcon from '@mattermost/compass-icons/components/source-branch';
import { ME, PEOPLE } from '../spacesData';
import { PhaseEditor } from './PhaseEditor';
import {
  DEFAULT_PHASES,
  MEASURE_KINDS,
  MEASURE_LIBRARY,
  SPACE_TEMPLATES,
  STATUS_KINDS,
  slugify,
  startingComponents,
  startingSections,
  type CreatedSpace,
  type MeasureKind,
  type SpaceTemplateDef,
  type StatusKind,
} from '../spaceTemplates';
import styles from './NewSpaceModal.module.scss';

const TEMPLATE_GLYPH: Record<string, ReactNode> = {
  'air-operation': <AirplaneIcon />,
  'incident-case': <ShieldAlertOutlineIcon />,
  'security-project': <SourceBranchIcon />,
  'customer-onboarding': <AccountMultipleOutlineIcon />,
  'reference-library': <BookOutlineIcon />,
  blank: <LayersOutlineIcon />,
};

const STATUS_GLYPH: Record<StatusKind, ReactNode> = {
  health: <ChartLineIcon />,
  freshness: <RefreshIcon />,
  none: <LayersOutlineIcon />,
};

const STEPS = [
  'Choose a template',
  'Set it up',
  'Attach work',
  'Status, phases and metrics',
] as const;

const HAND = 'by-hand';

type Picks = Record<string, boolean>;

function defaults(template: SpaceTemplateDef) {
  return {
    playbooks: Object.fromEntries(
      template.playbooks.map((playbook) => [playbook.id, playbook.on]),
    ) as Picks,
    channels: Object.fromEntries(
      template.channels.map((channel) => [channel.name, channel.on]),
    ) as Picks,
    existingRuns: {} as Picks,
    existingChannels: {} as Picks,
    status: template.status,
    phasesOn: Boolean(template.phases),
    phases: template.phases ?? DEFAULT_PHASES,
    measures: Object.fromEntries(
      template.measures.map((id) => [id, true]),
    ) as Picks,
  };
}

export interface NewSpaceModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (space: CreatedSpace) => void;
}

/**
 * Open a Space from a template. The template sets the word, the status
 * kind, the runs and channels attached by default, and the measures. Every
 * default can be changed before the Space exists.
 */
export function NewSpaceModal({ open, onClose, onCreate }: NewSpaceModalProps) {
  const [step, setStep] = useState(0);
  const [templateId, setTemplateId] = useState(SPACE_TEMPLATES[0]!.id);
  const template =
    SPACE_TEMPLATES.find((item) => item.id === templateId) ??
    SPACE_TEMPLATES[0]!;
  const [name, setName] = useState('');
  const [leadId, setLeadId] = useState(ME.id);
  const [seed, setSeed] = useState(HAND);
  const [picks, setPicks] = useState(() => defaults(template));

  const chooseTemplate = (next: SpaceTemplateDef) => {
    setTemplateId(next.id);
    setPicks(defaults(next));
    setSeed(next.seed?.options[0] ?? HAND);
  };

  const finalName = name.trim() || template.placeholder;
  const slug = slugify(finalName);
  const channelName = (pattern: string) => pattern.replace('{slug}', slug);

  const toggle = (
    group:
      | 'playbooks'
      | 'channels'
      | 'existingRuns'
      | 'existingChannels'
      | 'measures',
    key: string,
  ) =>
    setPicks((prev) => ({
      ...prev,
      [group]: { ...prev[group], [key]: !prev[group][key] },
    }));

  const measuresByKind = useMemo(() => {
    const kinds = Object.keys(MEASURE_KINDS) as MeasureKind[];
    return kinds.map((kind) => ({
      kind,
      measures: MEASURE_LIBRARY.filter((measure) => measure.kind === kind),
    }));
  }, []);

  // Metric types people opened or closed. Untouched ones open when they
  // hold a pick, so the template's defaults are in view.
  const [openKinds, setOpenKinds] = useState<
    Partial<Record<MeasureKind, boolean>>
  >({});

  const reset = () => {
    setStep(0);
    setOpenKinds({});
    setName('');
    setLeadId(ME.id);
    setTemplateId(SPACE_TEMPLATES[0]!.id);
    setPicks(defaults(SPACE_TEMPLATES[0]!));
    setSeed(SPACE_TEMPLATES[0]!.seed?.options[0] ?? HAND);
  };

  const close = () => {
    onClose();
  };

  const create = () => {
    const id = `new-${slug}-${Date.now().toString(36)}`;
    const space: Omit<CreatedSpace, 'components' | 'sections'> = {
      id,
      name: finalName,
      templateId: template.id,
      templateName: template.name,
      word: template.word,
      tenure: template.tenure,
      leadId,
      seed: seed === HAND ? undefined : seed,
      status: picks.status,
      phases: picks.phasesOn
        ? picks.phases.map((phase) => phase.trim()).filter(Boolean)
        : undefined,
      currentPhase: picks.phasesOn ? 0 : undefined,
      runs: [
        ...template.playbooks
          .filter((playbook) => picks.playbooks[playbook.id])
          .map((playbook) => ({
            id: `${id}-${playbook.id}`,
            name: playbook.name,
            playbook: playbook.name,
            tasks: playbook.tasks,
          })),
        ...template.existing.runs
          .filter((run) => picks.existingRuns[run.id])
          .map((run) => ({
            id: `${id}-${run.id}`,
            name: run.name,
            playbook: 'Attached run',
            tasks: [],
          })),
      ],
      channels: [
        ...template.channels
          .filter((channel) => picks.channels[channel.name])
          .map((channel) => channelName(channel.name)),
        ...template.existing.channels.filter(
          (channel) => picks.existingChannels[channel],
        ),
      ],
      measures: Object.keys(picks.measures).filter(
        (measureId) => picks.measures[measureId],
      ),
      pages: (template.pages ?? []).map((title, i) => ({
        id: `${id}-page-${i}`,
        title,
        updated: 'Just now',
      })),
    };
    const components = startingComponents(space);
    onCreate({
      ...space,
      components,
      sections: startingSections(components),
    });
  };

  const last = step === STEPS.length - 1;
  const nothingToAttach =
    template.playbooks.length === 0 &&
    template.channels.length === 0 &&
    template.existing.runs.length === 0 &&
    template.existing.channels.length === 0;

  return (
    <ModalOverlay open={open} onClose={close} onExited={reset}>
      <Modal
        size="large"
        title={step === 0 ? 'New Space' : `New ${template.word.toLowerCase()}`}
        subtitle={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}
        onClose={close}
        showBackButton={step > 0}
        onBack={() => setStep((current) => current - 1)}
        scrollable
        footer={
          <>
            <Button
              emphasis="tertiary"
              onClick={
                step === 0 ? close : () => setStep((current) => current - 1)
              }
            >
              {step === 0 ? 'Cancel' : 'Back'}
            </Button>
            <Button
              emphasis="primary"
              onClick={last ? create : () => setStep((current) => current + 1)}
            >
              {last ? `Create ${template.word.toLowerCase()}` : 'Next'}
            </Button>
          </>
        }
      >
        <div className={styles['new-space']}>
          {step === 0 ? (
            <>
              <p className={styles['new-space__intro']}>
                A template sets what this kind of Space is called, whether it
                has a status, and what’s attached to start with. You can change
                any of it in the next steps.
              </p>
              <div
                className={styles['new-space__templates']}
                role="radiogroup"
                aria-label="Template"
              >
                {SPACE_TEMPLATES.map((item) => (
                  <CardButton
                    key={item.id}
                    role="radio"
                    aria-checked={item.id === template.id}
                    selected={item.id === template.id}
                    icon={<Icon glyph={TEMPLATE_GLYPH[item.id]} />}
                    title={item.name}
                    description={
                      <span className={styles['new-space__card-text']}>
                        <span>{item.description}</span>
                        <span className={styles['new-space__card-tags']}>
                          <Tag label={item.word} size="x-small" />
                          <Tag
                            label={
                              item.tenure === 'standing'
                                ? 'Standing'
                                : 'Has an end'
                            }
                            size="x-small"
                          />
                          <Tag
                            label={STATUS_KINDS[item.status].label}
                            size="x-small"
                            type={item.status === 'none' ? 'default' : 'info'}
                          />
                          {item.phases ? (
                            <Tag label="Phases" size="x-small" type="info" />
                          ) : null}
                        </span>
                      </span>
                    }
                    onClick={() => chooseTemplate(item)}
                  />
                ))}
              </div>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <TextInput
                label={`${template.word} name`}
                placeholder={template.placeholder}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <Select
                label="Lead"
                value={leadId}
                onChange={setLeadId}
                zIndex={1100}
                options={Object.values(PEOPLE)
                  .filter((person) => !person.isBot)
                  .map((person) => ({
                    value: person.id,
                    label: person.name,
                    secondaryLabel: person.role,
                  }))}
              />
              {template.seed ? (
                <Select
                  label="Build from"
                  value={seed}
                  onChange={setSeed}
                  zIndex={1100}
                  message={`The ${template.seed.label} creates the structure. It stays attached as a record.`}
                  options={[
                    ...template.seed.options.map((option) => ({
                      value: option,
                      label: option,
                    })),
                    { value: HAND, label: 'Set up by hand' },
                  ]}
                />
              ) : null}
              <p className={styles['new-space__note']}>
                {template.tenure === 'standing'
                  ? `A ${template.word.toLowerCase()} is standing. It has no end date and other Spaces reference it.`
                  : `A ${template.word.toLowerCase()} has an end. When it closes, everything in it archives together.`}
              </p>
            </>
          ) : null}

          {step === 2 ? (
            nothingToAttach ? (
              <p className={styles['new-space__intro']}>
                This template attaches nothing. You can add runs and channels
                once the Space exists.
              </p>
            ) : (
              <>
                {template.playbooks.length ? (
                  <Group
                    legend="Start runs"
                    hint="Each one starts a run from its playbook when the Space opens."
                  >
                    {template.playbooks.map((playbook) => (
                      <Option
                        key={playbook.id}
                        checked={Boolean(picks.playbooks[playbook.id])}
                        onChange={() => toggle('playbooks', playbook.id)}
                        title={playbook.name}
                        detail={`${playbook.tasks.length} tasks`}
                        isDefault={playbook.on}
                      />
                    ))}
                  </Group>
                ) : null}
                {template.existing.runs.length ? (
                  <Group
                    legend="Attach runs already in progress"
                    hint="Linked, not moved. The run keeps its own channel and owner."
                  >
                    {template.existing.runs.map((run) => (
                      <Option
                        key={run.id}
                        checked={Boolean(picks.existingRuns[run.id])}
                        onChange={() => toggle('existingRuns', run.id)}
                        title={run.name}
                      />
                    ))}
                  </Group>
                ) : null}
                {template.channels.length ? (
                  <Group legend="Create channels">
                    {template.channels.map((channel) => (
                      <Option
                        key={channel.name}
                        checked={Boolean(picks.channels[channel.name])}
                        onChange={() => toggle('channels', channel.name)}
                        title={`~${channelName(channel.name)}`}
                        detail={channel.purpose}
                        isDefault={channel.on}
                      />
                    ))}
                  </Group>
                ) : null}
                {template.existing.channels.length ? (
                  <Group
                    legend="Link existing channels"
                    hint="Only people who can already read a channel see it in the Space."
                  >
                    {template.existing.channels.map((channel) => (
                      <Option
                        key={channel}
                        checked={Boolean(picks.existingChannels[channel])}
                        onChange={() => toggle('existingChannels', channel)}
                        title={`~${channel}`}
                      />
                    ))}
                  </Group>
                ) : null}
              </>
            )
          ) : null}

          {step === 3 ? (
            <div className={styles['new-space__sections']}>
              <Group legend="Status">
                <div
                  className={styles['new-space__statuses']}
                  role="radiogroup"
                  aria-label="Status"
                >
                  {(Object.keys(STATUS_KINDS) as StatusKind[]).map((kind) => (
                    <CardButton
                      key={kind}
                      role="radio"
                      aria-checked={picks.status === kind}
                      selected={picks.status === kind}
                      icon={<Icon glyph={STATUS_GLYPH[kind]} />}
                      title={
                        <span className={styles['new-space__status-title']}>
                          {STATUS_KINDS[kind].label}
                          {template.status === kind ? (
                            <Tag label="Template default" size="x-small" />
                          ) : null}
                        </span>
                      }
                      description={STATUS_KINDS[kind].detail}
                      onClick={() =>
                        setPicks((prev) => ({ ...prev, status: kind }))
                      }
                    />
                  ))}
                </div>
              </Group>
              <Group
                legend="Phases"
                hint="Optional, and separate from status. The lead moves the Space from one phase to the next."
              >
                <Option
                  checked={picks.phasesOn}
                  onChange={() =>
                    setPicks((prev) => ({ ...prev, phasesOn: !prev.phasesOn }))
                  }
                  title="Track phases"
                  isDefault={Boolean(template.phases)}
                />
                {picks.phasesOn ? (
                  <PhaseEditor
                    phases={picks.phases}
                    onChange={(phases) =>
                      setPicks((prev) => ({ ...prev, phases }))
                    }
                  />
                ) : null}
              </Group>
              <Group
                legend="Metrics"
                hint="Defined once for the whole org, so numbers compare across Spaces and playbooks. Open a type to pick from it."
              >
                <div className={styles['new-space__accordions']}>
                  {measuresByKind.map(({ kind, measures }) => {
                    const picked = measures.filter(
                      (measure) => picks.measures[measure.id],
                    ).length;
                    return (
                      <Accordion
                        key={kind}
                        id={`metric-kind-${kind}`}
                        title={MEASURE_KINDS[kind].label}
                        hint={MEASURE_KINDS[kind].detail}
                        count={picked}
                        expanded={openKinds[kind] ?? picked > 0}
                        onToggle={() =>
                          setOpenKinds((prev) => ({
                            ...prev,
                            [kind]: !(prev[kind] ?? picked > 0),
                          }))
                        }
                      >
                        {measures.map((measure) => (
                          <Option
                            key={measure.id}
                            checked={Boolean(picks.measures[measure.id])}
                            onChange={() => toggle('measures', measure.id)}
                            title={measure.name}
                            label={measure.label}
                            detail={`${measure.definition} · target ${measure.target.toLowerCase()}`}
                            isDefault={template.measures.includes(measure.id)}
                          />
                        ))}
                      </Accordion>
                    );
                  })}
                </div>
              </Group>
            </div>
          ) : null}
        </div>
      </Modal>
    </ModalOverlay>
  );
}

function Group({
  legend,
  hint,
  children,
}: {
  legend: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className={styles['new-space__group']}>
      <legend className={styles['new-space__legend']}>{legend}</legend>
      {hint ? <p className={styles['new-space__hint']}>{hint}</p> : null}
      {children}
    </fieldset>
  );
}

/** A metric type that opens to show its metrics, with how many are picked. */
function Accordion({
  id,
  title,
  hint,
  count,
  expanded,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  hint: string;
  count: number;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className={styles['new-space__accordion']}>
      <button
        type="button"
        className={styles['new-space__accordion-trigger']}
        aria-expanded={expanded}
        aria-controls={id}
        onClick={onToggle}
      >
        <span
          className={`${styles['new-space__accordion-chevron']} ${
            expanded ? styles['new-space__accordion-chevron--open'] : ''
          }`}
          aria-hidden
        >
          <Icon glyph={<ChevronRightIcon />} size="16" />
        </span>
        <span className={styles['new-space__accordion-text']}>
          <span className={styles['new-space__accordion-title']}>{title}</span>
          <span className={styles['new-space__accordion-hint']}>{hint}</span>
        </span>
        {count > 0 ? (
          <Tag label={`${count} selected`} type="info" size="x-small" />
        ) : null}
      </button>
      <div
        id={id}
        className={`${styles['new-space__accordion-panel']} ${
          expanded ? styles['new-space__accordion-panel--expanded'] : ''
        }`}
        aria-hidden={!expanded}
        inert={!expanded}
      >
        <div className={styles['new-space__accordion-inner']}>
          <div className={styles['new-space__accordion-body']}>{children}</div>
        </div>
      </div>
    </div>
  );
}

function Option({
  checked,
  onChange,
  title,
  label,
  detail,
  isDefault,
}: {
  checked: boolean;
  onChange: () => void;
  title: string;
  label?: string;
  detail?: string;
  isDefault?: boolean;
}) {
  return (
    <Checkbox
      className={styles['new-space__option']}
      checked={checked}
      onChange={onChange}
    >
      <span className={styles['new-space__option-text']}>
        <span className={styles['new-space__option-title']}>
          {title}
          {label ? <Tag label={label} size="x-small" /> : null}
          {isDefault ? (
            <Tag label="Template default" size="x-small" type="info-dim" />
          ) : null}
        </span>
        {detail ? (
          <span className={styles['new-space__option-detail']}>{detail}</span>
        ) : null}
      </span>
    </Checkbox>
  );
}
