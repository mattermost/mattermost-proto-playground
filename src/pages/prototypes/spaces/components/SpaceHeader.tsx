import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import {
  PopoverMenu,
  PopoverMenuDivider,
  PopoverMenuTitle,
} from '@mattermost/compass-ui/components/popover-menu';
import { Tag } from '@mattermost/compass-ui/components/tag';
import { UserAvatarGroup } from '@mattermost/compass-ui/components/user-avatar-group';
import CheckIcon from '@mattermost/compass-icons/components/check';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import PencilOutlineIcon from '@mattermost/compass-icons/components/pencil-outline';
import { useOutsideClose } from '@/hooks/useOutsideClose';
import { PhaseEditor } from './PhaseEditor';
import type { PhaseOverride, SpacePhases } from '../spaceConcepts';
import {
  HEALTH_LABEL,
  HEALTH_TAG,
  PEOPLE,
  SPACE,
  type Health,
} from '../spacesData';
import styles from './SpaceHeader.module.scss';

export interface SpaceProfile {
  name: string;
  type: string;
  outcome: string;
  leadId: string;
  sponsorId: string;
  targetEnd: string;
  lifecycle: readonly string[];
  memberIds: string[];
  /** Template the Space was opened from, e.g. "Ransomware case". */
  template?: string;
}

export interface SpaceHeaderProps {
  health: Health;
  /** Names of the visible groups that set the health. */
  healthBecause?: string[];
  /** Note shown when the roll-up only counts what the viewer can see. */
  healthScope?: string;
  lifecycle: string;
  /** Shown at the right of the title row (e.g. viewing-as chip). */
  aside?: ReactNode;
  profile?: SpaceProfile;
  /** Automatic phase, lead override, skipped phases. */
  phases?: SpacePhases;
  override?: PhaseOverride | null;
  /** `null` resets the phase to automatic. */
  onOverride?: (phase: string | null) => void;
  /** Adds Edit phases to the Set phase menu. */
  onPhasesChange?: (phases: string[]) => void;
}

const MEMBERS = [
  'jthomas',
  'ataylor',
  'kchegg',
  'mcruz',
  'hanas',
  'hstevens',
  'admin',
  'aarthur',
  'rhull',
  'areid',
  'wdaniel',
  'amccall',
];

type StepState = 'past' | 'skipped' | 'current' | 'started' | 'upcoming';

export function SpaceHeader({
  health,
  healthBecause = [],
  healthScope,
  lifecycle,
  aside,
  profile,
  phases,
  override,
  onOverride,
  onPhasesChange,
}: SpaceHeaderProps) {
  const space = profile ?? {
    name: SPACE.name,
    type: SPACE.type,
    outcome: SPACE.outcome,
    leadId: SPACE.leadId,
    sponsorId: SPACE.sponsorId,
    targetEnd: SPACE.targetEnd,
    lifecycle: SPACE.lifecycle,
    memberIds: MEMBERS,
  };
  const steps = phases?.lifecycle ?? space.lifecycle;
  const currentPhase = override?.phase ?? phases?.auto ?? lifecycle;
  const current = steps.indexOf(currentPhase);
  const autoIndex = phases ? steps.indexOf(phases.auto) : -1;
  const skipped = new Map(
    (phases?.skipped ?? []).map((item) => [item.phase, item]),
  );

  const stepState = (i: number, step: string): StepState => {
    if (i === current) return 'current';
    if (i < current) return skipped.has(step) ? 'skipped' : 'past';
    if (i === autoIndex) return 'started';
    return 'upcoming';
  };

  const [menuOpen, setMenuOpen] = useState(false);
  const [editingPhases, setEditingPhases] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useOutsideClose(menuRef, menuOpen, closeMenu);

  const pick = (phase: string) => {
    setMenuOpen(false);
    onOverride?.(phases && phase === phases.auto ? null : phase);
  };

  const skippedList = [...skipped.values()];

  return (
    <header className={styles['space-header']}>
      <div className={styles['space-header__eyebrow']}>
        <Icon glyph={<LayersOutlineIcon />} size="16" />
        <span>
          Space · {space.type}
          {space.template ? ` · from the ${space.template} template` : ''}
        </span>
      </div>
      <div className={styles['space-header__title-row']}>
        <h1 className={styles['space-header__title']}>{space.name}</h1>
        <Tag
          label={HEALTH_LABEL[health]}
          type={HEALTH_TAG[health]}
          size="small"
        />
        {healthBecause.length > 0 || healthScope ? (
          <span className={styles['space-header__because']}>
            {healthBecause.length > 0
              ? `Because of ${healthBecause.join(', ')}`
              : null}
            {healthBecause.length > 0 && healthScope ? '. ' : null}
            {healthScope}
          </span>
        ) : null}
        <div className={styles['space-header__aside']}>{aside}</div>
      </div>
      <p className={styles['space-header__outcome']}>{space.outcome}</p>
      <div className={styles['space-header__phase-row']}>
        <ol className={styles['space-header__lifecycle']} aria-label="Phases">
          {steps.map((step, i) => {
            const state = stepState(i, step);
            return (
              <li
                key={step}
                className={`${styles['space-header__step']} ${
                  styles[`space-header__step--${state}`]
                }`}
                aria-current={state === 'current' ? 'step' : undefined}
              >
                <span className={styles['space-header__marker']} aria-hidden>
                  {state === 'past' ? (
                    <Icon glyph={<CheckIcon />} size="12" />
                  ) : (
                    i + 1
                  )}
                </span>
                <span className={styles['space-header__step-text']}>
                  <span className={styles['space-header__step-label']}>
                    {step}
                  </span>
                  {state === 'skipped' ? (
                    <span className={styles['space-header__step-note']}>
                      Skipped
                    </span>
                  ) : null}
                  {state === 'started' ? (
                    <span className={styles['space-header__step-note']}>
                      Work started
                    </span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ol>
        {phases && onOverride ? (
          <div className={styles['space-header__phase-menu']} ref={menuRef}>
            <Button
              emphasis="tertiary"
              size="small"
              trailingIcon={<Icon glyph={<ChevronDownIcon />} />}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              Set phase
            </Button>
            <div className={styles['space-header__menu']}>
              <PopoverMenu open={menuOpen} role="menu" aria-label="Set phase">
                <PopoverMenuTitle>Set the phase</PopoverMenuTitle>
                <PopoverMenuDivider />
                {steps.map((step) => (
                  <MenuItem
                    key={step}
                    role="menuitemradio"
                    aria-checked={step === currentPhase}
                    label={step}
                    secondaryLabel={
                      step === phases.auto
                        ? 'Automatic: furthest started work'
                        : undefined
                    }
                    leadingElement={false}
                    trailingElement={step === currentPhase}
                    onClick={() => pick(step)}
                  />
                ))}
                {onPhasesChange ? (
                  <>
                    <PopoverMenuDivider />
                    <MenuItem
                      role="menuitem"
                      label="Edit phases"
                      leadingVisual={<Icon glyph={<PencilOutlineIcon />} />}
                      onClick={() => {
                        setMenuOpen(false);
                        setEditingPhases(true);
                      }}
                    />
                  </>
                ) : null}
              </PopoverMenu>
            </div>
          </div>
        ) : null}
      </div>
      {editingPhases && onPhasesChange ? (
        <div
          className={styles['space-header__phase-editor']}
          role="group"
          aria-label="Edit phases"
        >
          <PhaseEditor phases={steps} onChange={onPhasesChange} />
          <div className={styles['space-header__phase-editor-actions']}>
            <Button
              emphasis="secondary"
              size="small"
              onClick={() => setEditingPhases(false)}
            >
              Done
            </Button>
          </div>
        </div>
      ) : null}
      {phases ? (
        <div className={styles['space-header__phase-note']} aria-live="polite">
          {override ? (
            <span>
              Set by <strong>{PEOPLE[override.byId]!.name}</strong>{' '}
              {override.at}
              {override.reason ? `: “${override.reason}”` : '.'} Automatic phase
              is {phases.auto}.{' '}
              <Button
                emphasis="link"
                size="x-small"
                onClick={() => onOverride?.(null)}
              >
                Use automatic
              </Button>
            </span>
          ) : (
            <span>
              Automatic: the furthest phase where work has started. The lead can
              override it.
            </span>
          )}
          {skippedList.map((item) => (
            <span key={item.phase}>
              {item.phase} was skipped by {PEOPLE[item.byId]!.name}:{' '}
              {item.reason} It closed, but it doesn’t count as done.
            </span>
          ))}
        </div>
      ) : null}
      <div className={styles['space-header__meta']}>
        <span className={styles['space-header__fact']}>
          Lead <strong>{PEOPLE[space.leadId]!.name}</strong>
        </span>
        <span className={styles['space-header__fact']}>
          Sponsor <strong>{PEOPLE[space.sponsorId]!.name}</strong>
        </span>
        <span className={styles['space-header__fact']}>
          Target end <strong>{space.targetEnd}</strong>
        </span>
        <UserAvatarGroup
          size="24"
          max={5}
          avatars={space.memberIds.map((id) => ({
            key: id,
            src: PEOPLE[id]!.avatar,
            name: PEOPLE[id]!.name,
          }))}
        />
      </div>
    </header>
  );
}
