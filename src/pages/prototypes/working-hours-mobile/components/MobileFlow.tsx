import { useEffect, useId, useState } from 'react';
import AccountOutlineIcon from '@mattermost/compass-icons/components/account-outline';
import BellOutlineIcon from '@mattermost/compass-icons/components/bell-outline';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import CogOutlineIcon from '@mattermost/compass-icons/components/cog-outline';
import ClockOutlineIcon from '@mattermost/compass-icons/components/clock-outline';
import EmoticonHappyOutlineIcon from '@mattermost/compass-icons/components/emoticon-happy-outline';
import ExitToAppIcon from '@mattermost/compass-icons/components/exit-to-app';
import InformationOutlineIcon from '@mattermost/compass-icons/components/information-outline';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { StatusBadge } from '@mattermost/compass-ui/components/status-badge';
import { MessageSeparator } from '@mattermost/compass-ui/components/message-separator';
import {
  MobileBottomSheet,
  MobileMenuItem,
  MobileMessage,
  MobileMessageInput,
  MobileModal,
  MobileModalStage,
  MobileNavStack,
  MobileNavigationBar,
  MobileProfile,
  MobileTabBar,
  mobileMessageStyles,
} from '@mattermost/compass-proto';
import avatarAiko from '@/assets/avatars/Aiko Tan.png';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import { CustomStatusFields } from '@/pages/prototypes/working-hours/components/CustomStatusFields';
import { LateHoursNotice } from './LateHoursNotice';
import { MobileScheduleForm } from './MobileScheduleForm';
import {
  activeWindows,
  formatTime,
  isWithinRange,
  rangeError,
  MANUAL_STATUS_LABEL,
  statusInvalid,
  TEAMMATE,
  type EffectiveStatus,
  scheduleSummary,
  type ManualStatus,
  type ScheduleState,
} from '@/pages/prototypes/working-hours/workingHoursData';
import styles from '../WorkingHoursMobile.module.scss';

export type MobilePage =
  'profile' | 'settings' | 'availability' | 'schedule' | 'dm';

/** Settings drill-in order inside the modal (`MobileNavStack` infers push/pop from it). */
const MODAL_STACK = ['settings', 'availability', 'schedule'];

const bodyTextClass = mobileMessageStyles['mobile-message__body-text'];

type Props = {
  page: MobilePage;
  onPageChange: (p: MobilePage) => void;
  schedule: ScheduleState;
  onScheduleChange: (next: ScheduleState) => void;
  clock24: boolean;
  status: EffectiveStatus;
  dndUntil: string | null;
  /** Custom status auto-set outside working hours. */
  customStatus: { emoji: string; text: string } | null;
  /** The DM partner's simulated local time, in minutes from midnight. */
  teammateLocalTime: number;
  onPickStatus: (s: ManualStatus) => void;
};

const chevron = <Icon glyph={<ChevronRightIcon />} size="20" />;

/** In-frame mobile navigation: Profile → Settings → Availability → Working hours, plus a DM. */
export function MobileFlow({
  page,
  onPageChange,
  schedule,
  onScheduleChange,
  clock24,
  status,
  dndUntil,
  customStatus,
  teammateLocalTime,
  onPickStatus,
}: Props) {
  // Keep Select menus inside the device frame.
  const hoursId = useId();
  const [frameEl, setFrameEl] = useState<HTMLDivElement | null>(null);
  const [statusSheetOpen, setStatusSheetOpen] = useState(false);
  const [directSchedule, setDirectSchedule] = useState(false);
  const isModalPage = (p: MobilePage) =>
    p === 'settings' || p === 'availability' || p === 'schedule';
  const [lastModalPage, setLastModalPage] = useState<
    'settings' | 'availability' | 'schedule'
  >('settings');
  useEffect(() => {
    if (isModalPage(page)) {
      setLastModalPage(page as 'settings' | 'availability' | 'schedule');
    }
  }, [page]);
  // In-modal drill-ins slide horizontally via MobileNavStack; opening/closing
  // the modal itself is animated by MobileModalStage (slide up/down).
  const dnd = status === 'do-not-disturb';

  // Mobile has no Save step, so a custom schedule with every day off stays here as
  // editable state and is only applied once at least one day is selected.
  const [draft, setDraft] = useState(schedule);
  useEffect(() => setDraft(schedule), [schedule, page]);
  const changeSchedule = (next: ScheduleState) => {
    // An unset schedule stays unset until Enable is turned on. Edits before
    // that stay in the draft. Off keeps a saved setup and pauses every effect.
    if (!next.enabled && !schedule.configured) {
      setDraft({ ...next, configured: false, enabled: false });
      return;
    }
    const saved = { ...next, configured: true };
    setDraft(saved);
    // An invalid range (end before start) stays in the draft until it is fixed.
    const windows = Object.values(activeWindows(saved));
    const valid =
      windows.length > 0 &&
      windows.every((w) => !!w && rangeError(w) === null) &&
      !statusInvalid(saved);
    if (!saved.enabled || valid) onScheduleChange(saved);
  };

  const renderPage = (current: MobilePage) => {
    if (current === 'profile') {
      const statusLabel = dnd ? 'Do Not Disturb' : MANUAL_STATUS_LABEL[status];
      return (
        <>
          <MobileProfile
            avatarSrc={avatarLeonard}
            avatarAlt="Leonard Riley"
            displayName="Leonard Riley"
            username="@leonard.riley"
            status={status === 'online'}
          >
            <Scrollbar>
              <div className={styles['mobile-menu']}>
                <MobileMenuItem
                  label={statusLabel}
                  secondaryLabel={dnd ? (dndUntil ?? undefined) : undefined}
                  leadingVisual={<StatusBadge size="medium" status={status} />}
                  onClick={() => setStatusSheetOpen(true)}
                />
                <MobileMenuItem
                  label={customStatus?.text ?? 'Set a Custom Status'}
                  leadingVisual={
                    customStatus ? (
                      <span
                        className={styles['mobile-menu__status-emoji']}
                        aria-hidden
                      >
                        {customStatus.emoji}
                      </span>
                    ) : (
                      <Icon size="20" glyph={<EmoticonHappyOutlineIcon />} />
                    )
                  }
                />
                <div
                  className={styles['mobile-menu__divider']}
                  role="separator"
                />
                <MobileMenuItem
                  label="Your Profile"
                  leadingVisual={
                    <Icon size="20" glyph={<AccountOutlineIcon />} />
                  }
                />
                <MobileMenuItem
                  label="Settings"
                  leadingVisual={<Icon size="20" glyph={<CogOutlineIcon />} />}
                  onClick={() => {
                    setDirectSchedule(false);
                    onPageChange('settings');
                  }}
                />
                <div
                  className={styles['mobile-menu__divider']}
                  role="separator"
                />
                <MobileMenuItem
                  label="Log out"
                  secondaryLabel="Log out of Community Server"
                  destructive
                  leadingVisual={<Icon size="20" glyph={<ExitToAppIcon />} />}
                />
              </div>
            </Scrollbar>
          </MobileProfile>
          <MobileTabBar
            activeTab="profile"
            profileSrc={avatarLeonard}
            profileAlt="Leonard Riley"
          />
          <MobileBottomSheet
            open={statusSheetOpen}
            onClose={() => setStatusSheetOpen(false)}
            title="Set status"
          >
            {(['online', 'away'] as const).map((s) => (
              <MobileMenuItem
                key={s}
                label={MANUAL_STATUS_LABEL[s]}
                leadingVisual={<StatusBadge size="medium" status={s} />}
                trailingElement={status === s}
                onClick={() => {
                  onPickStatus(s);
                  setStatusSheetOpen(false);
                }}
              />
            ))}
            <MobileMenuItem
              label="Do Not Disturb"
              secondaryLabel={dnd ? (dndUntil ?? undefined) : undefined}
              leadingVisual={
                <StatusBadge size="medium" status="do-not-disturb" />
              }
              trailingElement={dnd}
              active={dnd}
            />
            <MobileMenuItem
              label="Offline"
              leadingVisual={<StatusBadge size="medium" status="offline" />}
              trailingElement={status === 'offline'}
              onClick={() => {
                onPickStatus('offline');
                setStatusSheetOpen(false);
              }}
            />
            <div className={styles['mobile-menu__divider']} role="separator" />
            <MobileMenuItem
              label="Working hours"
              secondaryLabel={scheduleSummary(schedule, clock24)}
              leadingVisual={<Icon size="20" glyph={<ClockOutlineIcon />} />}
              onClick={() => {
                setStatusSheetOpen(false);
                setDirectSchedule(true);
                onPageChange('schedule');
              }}
            />
          </MobileBottomSheet>
        </>
      );
    } else if (current === 'settings') {
      return (
        <MobileModal
          title="Settings"
          variant="parent"
          onCloseClick={() => onPageChange('profile')}
        >
          <div className={styles['mobile-modal-body']}>
            <div className={styles['mobile-modal-body__group']}>
              <MobileMenuItem
                label="Notifications"
                divider
                leadingVisual={<Icon size="20" glyph={<BellOutlineIcon />} />}
                trailingElement
                trailingVisual={chevron}
              />
              <MobileMenuItem
                label="Availability"
                divider
                leadingVisual={<Icon size="20" glyph={<ClockOutlineIcon />} />}
                trailingElement
                trailingVisual={chevron}
                onClick={() => onPageChange('availability')}
              />
              <MobileMenuItem
                label="Display"
                divider
                leadingVisual={<Icon size="20" glyph={<LayersOutlineIcon />} />}
                trailingElement
                trailingVisual={chevron}
              />
              <MobileMenuItem
                label="Advanced settings"
                divider
                leadingVisual={<Icon size="20" glyph={<CogOutlineIcon />} />}
                trailingElement
                trailingVisual={chevron}
              />
              <MobileMenuItem
                label="About Mattermost"
                divider
                leadingVisual={
                  <Icon size="20" glyph={<InformationOutlineIcon />} />
                }
                trailingElement
                trailingVisual={chevron}
              />
            </div>
            <div className={styles['mobile-modal-body__group']}>
              <button
                type="button"
                className={styles['mobile-modal-body__link']}
              >
                Help
              </button>
            </div>
          </div>
        </MobileModal>
      );
    } else if (current === 'availability') {
      return (
        <MobileModal
          title="Availability"
          variant="child"
          onBackClick={() => onPageChange('settings')}
        >
          <div className={styles['mobile-modal-body']}>
            <MobileMenuItem
              label="Working hours"
              secondaryLabel={scheduleSummary(schedule, clock24)}
              divider
              leadingElement={false}
              trailingElement
              trailingVisual={chevron}
              onClick={() => {
                setDirectSchedule(false);
                onPageChange('schedule');
              }}
            />
            <MobileMenuItem
              label="Out of office"
              secondaryLabel="Automatic direct message replies are off"
              divider
              leadingElement={false}
              trailingElement
              trailingVisual={chevron}
            />
            <MobileMenuItem
              label="Share last active time"
              secondaryLabel="On"
              divider
              leadingElement={false}
              trailingElement
              trailingVisual={chevron}
            />
          </div>
        </MobileModal>
      );
    } else if (current === 'dm') {
      const late = !isWithinRange(teammateLocalTime, TEAMMATE.hours);
      return (
        <div className={styles['mobile-dm']}>
          <MobileNavigationBar
            variant="dm"
            name={TEAMMATE.name}
            onBackClick={() => onPageChange('profile')}
          />
          <div className={styles['mobile-dm__body']}>
            <Scrollbar>
              <div className={styles['mobile-dm__messages']}>
                <MessageSeparator type="date" label="Today" />
                <MobileMessage
                  avatarSrc={avatarAiko}
                  avatarAlt={TEAMMATE.name}
                  username={TEAMMATE.name}
                  timestamp="9:12 AM"
                >
                  <p className={bodyTextClass}>
                    Pushed the new settings layouts to Figma. Feedback welcome.
                  </p>
                </MobileMessage>
                <MobileMessage
                  avatarSrc={avatarLeonard}
                  avatarAlt="Leonard Riley"
                  username="Leonard Riley"
                  timestamp="9:40 AM"
                >
                  <p className={bodyTextClass}>
                    Thanks Aiko, I will take a look after the stand-up.
                  </p>
                </MobileMessage>
              </div>
            </Scrollbar>
          </div>
          <div className={styles['mobile-dm__composer']}>
            {late && (
              <LateHoursNotice
                name={TEAMMATE.name}
                time={formatTime(teammateLocalTime, clock24)}
              />
            )}
            <MobileMessageInput placeholder={`Message ${TEAMMATE.name}`} />
          </div>
        </div>
      );
    } else {
      return (
        <MobileModal
          title="Working hours"
          variant={directSchedule ? 'parent' : 'child'}
          onCloseClick={
            directSchedule ? () => onPageChange('profile') : undefined
          }
          onBackClick={
            directSchedule ? undefined : () => onPageChange('availability')
          }
        >
          <div className={styles['mobile-modal-body']}>
            <MobileMenuItem
              label="Enable working hours"
              secondaryLabel="Set your weekly schedule and control when you receive notifications."
              leadingElement={false}
              checked={draft.enabled}
              onCheckedChange={(enabled) =>
                changeSchedule({ ...draft, enabled })
              }
              divider
              aria-expanded={draft.enabled}
              aria-controls={hoursId}
            />
            <div
              id={hoursId}
              className={[
                styles['mobile-form__details'],
                draft.enabled && styles['mobile-form__details--expanded'],
              ]
                .filter(Boolean)
                .join(' ')}
              inert={!draft.enabled}
              aria-hidden={!draft.enabled}
            >
              <div className={styles['mobile-form__details-inner']}>
                <MobileScheduleForm
                  schedule={draft}
                  clock24={clock24}
                  onChange={changeSchedule}
                  portalContainer={frameEl}
                />
                {Object.keys(activeWindows(draft)).length === 0 && (
                  <p className={styles['mobile-form__error']} role="alert">
                    Select at least one day.
                  </p>
                )}
                <div className={styles['mobile-form__options']}>
                  <p className={styles['mobile-form__heading']}>
                    When you’re not working
                  </p>
                  <MobileMenuItem
                    label="Do not disturb"
                    secondaryLabel="Pause notifications"
                    leadingElement={false}
                    checked={draft.dndOutside}
                    onCheckedChange={(dndOutside) =>
                      changeSchedule({ ...draft, dndOutside })
                    }
                  />
                  <MobileMenuItem
                    label="Custom status"
                    secondaryLabel="Let others know you’re off work"
                    leadingElement={false}
                    checked={draft.statusOutside}
                    onCheckedChange={(statusOutside) =>
                      changeSchedule({ ...draft, statusOutside })
                    }
                  />
                  <div className={styles['mobile-form__status']}>
                    <CustomStatusFields
                      size="large"
                      mobileContainer={frameEl}
                      open={draft.statusOutside}
                      emoji={draft.statusEmoji}
                      text={draft.statusText}
                      onChange={({ emoji, text }) =>
                        changeSchedule({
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
            <div className={styles['mobile-form__safe']} />
          </div>
        </MobileModal>
      );
    }
  };

  const modalOpen = isModalPage(page);
  const activeModalPage = isModalPage(page) ? page : lastModalPage;

  return (
    <div className={styles['mobile-flow']} ref={setFrameEl}>
      <MobileModalStage
        open={modalOpen}
        modal={
          <MobileNavStack
            key={modalOpen ? 'open' : 'closed'}
            screen={activeModalPage}
            order={MODAL_STACK}
          >
            {(current) => renderPage(current as typeof activeModalPage)}
          </MobileNavStack>
        }
      >
        {renderPage(page === 'dm' ? 'dm' : 'profile')}
      </MobileModalStage>
    </div>
  );
}
