import { useId } from 'react';
import { Switch } from '@mattermost/compass-ui/components/switch';
import { SettingsSection } from '@mattermost/compass-proto';
import { CustomStatusFields } from './CustomStatusFields';
import { ScheduleForm } from './ScheduleForm';
import { scheduleSummary, type ScheduleState } from '../workingHoursData';
import styles from './NotificationsSettings.module.scss';
import formStyles from '../WorkingHours.module.scss';

/** Shown for context only; Working hours is the section that is built. */
const STATIC_AFTER = [
  {
    title: 'Out of office',
    description: 'Automatic direct message replies are off',
  },
  { title: 'Share last active time', description: 'On' },
];

type Props = {
  /** The saved schedule (drives the summary). */
  schedule: ScheduleState;
  /** Unsaved edits shown in the open panel. */
  draft: ScheduleState;
  onDraftChange: (next: ScheduleState) => void;
  clock24: boolean;
  expanded: boolean;
  showNewBadge?: boolean;
  /** Save is disabled and a hint shown when this is true. */
  invalid: boolean;
  noDays: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
};

export default function NotificationsSettings({
  schedule,
  draft,
  onDraftChange,
  clock24,
  expanded,
  showNewBadge = true,
  invalid,
  noDays,
  onEdit,
  onSave,
  onCancel,
}: Props) {
  const uid = useId();

  return (
    <section
      className={styles['notifications-settings']}
      aria-labelledby={`${uid}-title`}
    >
      <h2
        className={styles['notifications-settings__title']}
        id={`${uid}-title`}
      >
        Availability
      </h2>
      <div className={styles['notifications-settings__list']}>
        <SettingsSection
          title="Working hours"
          newBadge={showNewBadge}
          description={scheduleSummary(schedule, clock24)}
          expanded={expanded}
          editable
          onEdit={onEdit}
          onSave={onSave}
          onCancel={onCancel}
          saveDisabled={invalid}
          data-testid="working-hours-section"
          data-wt-focus="wh-row"
        >
          <div className={styles['notifications-settings__editor']}>
            <Switch
              size="medium"
              checked={draft.enabled}
              aria-expanded={draft.enabled}
              aria-controls={`${uid}-hours`}
              onChange={(e) =>
                onDraftChange({
                  ...draft,
                  enabled: e.target.checked,
                })
              }
              secondaryLabel="Set your weekly schedule and control when you receive notifications."
            >
              Enable working hours
            </Switch>
            <div
              id={`${uid}-hours`}
              className={[
                styles['notifications-settings__details'],
                draft.enabled &&
                  styles['notifications-settings__details--expanded'],
              ]
                .filter(Boolean)
                .join(' ')}
              inert={!draft.enabled}
              aria-hidden={!draft.enabled}
            >
              <div className={styles['notifications-settings__details-inner']}>
                <div
                  className={styles['notifications-settings__details-content']}
                >
                  <ScheduleForm
                    schedule={draft}
                    clock24={clock24}
                    onChange={onDraftChange}
                  />
                  {noDays && (
                    <p className={formStyles['time-range__error']} role="alert">
                      Select at least one day.
                    </p>
                  )}
                  <div
                    className={styles['notifications-settings__options']}
                    data-wt-focus="wh-outside"
                  >
                    <Switch
                      size="medium"
                      checked={draft.dndOutside}
                      onChange={(e) =>
                        onDraftChange({
                          ...draft,
                          dndOutside: e.target.checked,
                        })
                      }
                    >
                      Set status to “Do not disturb” outside working hours
                    </Switch>
                    <div
                      className={[
                        styles['notifications-settings__status-option'],
                        draft.statusOutside &&
                          styles['notifications-settings__status-option--open'],
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <Switch
                        size="medium"
                        checked={draft.statusOutside}
                        onChange={(e) =>
                          onDraftChange({
                            ...draft,
                            statusOutside: e.target.checked,
                          })
                        }
                      >
                        Set a custom status outside working hours
                      </Switch>
                      <CustomStatusFields
                        open={draft.statusOutside}
                        emoji={draft.statusEmoji}
                        text={draft.statusText}
                        onChange={({ emoji, text }) =>
                          onDraftChange({
                            ...draft,
                            statusEmoji: emoji,
                            statusText: text,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SettingsSection>

        {STATIC_AFTER.map((s) => (
          <SettingsSection
            key={s.title}
            title={s.title}
            description={s.description}
          />
        ))}
      </div>
    </section>
  );
}
