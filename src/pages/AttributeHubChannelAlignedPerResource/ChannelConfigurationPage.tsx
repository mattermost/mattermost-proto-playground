import { useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import ConsoleSidebar from '@/components/ui/ConsoleSidebar/ConsoleSidebar';
import sidebarStyles from '@/components/ui/ConsoleSidebar/ConsoleSidebar.module.scss';
import ConsolePageHeader from '@/components/ui/ConsolePageHeader/ConsolePageHeader';
import AdminPanelFooter from '@/components/ui/AdminPanelFooter/AdminPanelFooter';
import Scrollbars from '@/components/ui/Scrollbars/Scrollbars';
import Button from '@/components/ui/Button/Button';
import Select from '@/components/ui/Select/Select';
import SectionNotice from '@/components/ui/SectionNotice/SectionNotice';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import {
  HUB_SIDEBAR_CATEGORIES,
} from '@/pages/AttributeManagementHub/hubSidebar';
import {
  HUB_ATTRIBUTES,
  assignableValuesForResource,
  takesValueList,
  type HubAttribute,
  type ResourceConfig,
} from '@/pages/AttributeManagementHub/hubData';
import styles from './ChannelConfigurationPage.module.scss';

type ChannelPrivacy = 'public' | 'private';

type PageOutcome =
  | { kind: 'success'; title: string }
  | { kind: 'danger'; title: string };

export interface ChannelConfigurationPageProps {
  channelName: string;
  adminName: string;
  /** Attribute that has no value yet. Its field starts empty. */
  missingAttributeId?: string;
  /** ?archived=1. The page starts archived until a successful unarchive. */
  archived?: boolean;
  /** ?role=delegated. The missing attribute cannot be set by this admin. */
  role?: 'delegated';
  /** ?result=error. The next privacy change or unarchive fails. */
  result?: 'error';
  /** ?privacy=private. Draft only — saved privacy stays public until save. */
  initialPrivacy?: ChannelPrivacy;
  /** ?filled=1. Starts the missing attribute on its first assignable value. */
  prefillMissing?: boolean;
  onBack: () => void;
}

function channelBinding(attribute: HubAttribute): ResourceConfig | undefined {
  return attribute.appliesTo.find((cfg) => cfg.resource === 'Channels');
}

function initialValues(
  attributes: HubAttribute[],
  missingAttributeId: string | undefined,
  prefillMissing: boolean,
  lockMissing: boolean,
): Record<string, string> {
  return Object.fromEntries(
    attributes.map((attribute) => {
      const config = channelBinding(attribute);
      const options = config ? assignableValuesForResource(attribute, config) : [];
      const leaveEmpty =
        attribute.id === missingAttributeId && (!prefillMissing || lockMissing);
      const valueId = leaveEmpty
        ? ''
        : (config?.defaultValueId ?? options[0]?.id ?? '');
      return [attribute.id, valueId];
    }),
  );
}

function isEmpty(values: Record<string, string>, id: string): boolean {
  return !(values[id] ?? '').trim();
}

export default function ChannelConfigurationPage({
  channelName,
  adminName,
  missingAttributeId,
  archived = false,
  role,
  result,
  initialPrivacy = 'public',
  prefillMissing = false,
  onBack,
}: ChannelConfigurationPageProps) {
  const channelAttributes = useMemo(
    () =>
      HUB_ATTRIBUTES.filter((attribute) => {
        const config = channelBinding(attribute);
        return config != null && takesValueList(attribute);
      }).sort((a, b) => a.name.localeCompare(b.name)),
    [],
  );

  const lockMissing = role === 'delegated';
  const [savedValues, setSavedValues] = useState(() =>
    initialValues(channelAttributes, missingAttributeId, prefillMissing, lockMissing),
  );
  const [channelValues, setChannelValues] = useState(savedValues);
  const [savedPrivacy, setSavedPrivacy] = useState<ChannelPrivacy>('public');
  const [privacy, setPrivacy] = useState<ChannelPrivacy>(initialPrivacy);
  const [archivedNow, setArchivedNow] = useState(archived);
  const [outcome, setOutcome] = useState<PageOutcome | null>(null);

  const missingAttribute = missingAttributeId
    ? channelAttributes.find((attribute) => attribute.id === missingAttributeId)
    : undefined;
  const lockedAttribute = lockMissing ? missingAttribute : undefined;
  const settableMissingStillEmpty = Boolean(
    missingAttribute &&
      missingAttribute.id !== lockedAttribute?.id &&
      isEmpty(channelValues, missingAttribute.id),
  );
  const makingPrivate = privacy === 'private' && savedPrivacy !== 'private';
  const dirty =
    privacy !== savedPrivacy ||
    JSON.stringify(channelValues) !== JSON.stringify(savedValues);
  const actionBlocked = settableMissingStillEmpty;
  const saveDisabled = archivedNow ? actionBlocked : !dirty || actionBlocked;

  const warning = archivedNow && actionBlocked
    ? 'Set every required attribute to unarchive this channel.'
    : makingPrivate && actionBlocked
      ? 'Set every required attribute to make this channel private.'
      : null;

  const flaggedStillEmpty = Boolean(
    lockedAttribute && isEmpty(channelValues, lockedAttribute.id),
  );

  const clearOutcome = () => setOutcome(null);

  const commit = () => {
    if (saveDisabled) {
      return;
    }

    if (archivedNow) {
      if (result === 'error') {
        setOutcome({
          kind: 'danger',
          title: "Couldn't unarchive this channel. It is still archived.",
        });
        return;
      }
      setSavedValues(channelValues);
      setSavedPrivacy(privacy);
      setArchivedNow(false);
      setOutcome({
        kind: 'success',
        title: flaggedStillEmpty && lockedAttribute
          ? `Channel restored. ${lockedAttribute.name} is still empty, so the channel is flagged.`
          : 'Channel restored.',
      });
      return;
    }

    if (makingPrivate && result === 'error') {
      setPrivacy(savedPrivacy);
      setOutcome({
        kind: 'danger',
        title: "Couldn't make this channel private. It is still public.",
      });
      return;
    }

    if (makingPrivate) {
      setSavedValues(channelValues);
      setSavedPrivacy(privacy);
      setOutcome({
        kind: 'success',
        title: flaggedStillEmpty && lockedAttribute
          ? `Channel is private. ${lockedAttribute.name} is still empty, so the channel is flagged.`
          : 'Channel is private.',
      });
      return;
    }

    setSavedValues(channelValues);
    onBack();
  };

  return (
    <div className={styles['channel-config']}>
      <ConsoleSidebar
        className={sidebarStyles['console-sidebar--product']}
        avatarSrc={avatarLeonard}
        avatarAlt="Leonard Riley"
        username="asaad"
        categories={HUB_SIDEBAR_CATEGORIES}
        activeItemId="channels"
      />
      <div className={styles['channel-config__center']}>
        <ConsolePageHeader
          title="Channel Configuration"
          backButton
          onBack={onBack}
        />
        <div className={styles['channel-config__scroll']}>
          <Scrollbars>
            <div className={styles['channel-config__content']}>
              <section className={styles['card']}>
                <div className={styles['card__body']}>
                  {outcome?.kind === 'danger' && (
                    <div role="alert">
                      <SectionNotice type="Danger" title={outcome.title} />
                    </div>
                  )}
                  {outcome?.kind === 'success' && (
                    <div role="status">
                      <SectionNotice type="Success" title={outcome.title} />
                    </div>
                  )}
                  <h2 className={styles['card__title']}>Channel Profile</h2>
                  <p className={styles['card__subtitle']}>
                    Summary of the channel, including the channel name.
                  </p>
                  <dl className={styles['profile']}>
                    <div className={styles['profile__row']}>
                      <dt>Name</dt>
                      <dd>{channelName}</dd>
                    </div>
                    <div className={styles['profile__row']}>
                      <dt>Team</dt>
                      <dd>Mattermost</dd>
                    </div>
                    <div className={styles['profile__row']}>
                      <dt>Channel Admin</dt>
                      <dd>{adminName}</dd>
                    </div>
                    <div className={styles['profile__row']}>
                      <dt className={styles['profile__term']}>Privacy</dt>
                      <dd className={styles['profile__control']}>
                        <Select
                          size="Medium"
                          width="fit"
                          aria-label="Privacy"
                          value={privacy}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            setPrivacy(event.target.value === 'private' ? 'private' : 'public');
                            clearOutcome();
                          }}
                        >
                          <option value="public">Public</option>
                          <option value="private">Private</option>
                        </Select>
                      </dd>
                    </div>
                  </dl>
                  <div className={styles['attributes']}>
                    <h3 className={styles['attributes__title']}>Channel attributes</h3>
                    {warning && (
                      <SectionNotice type="Warning" title={warning} />
                    )}
                    <div className={styles['attributes__grid']}>
                      {channelAttributes.map((attribute) => {
                        const config = channelBinding(attribute);
                        const options = config
                          ? assignableValuesForResource(attribute, config)
                          : [];
                        const locked = attribute.id === lockedAttribute?.id;
                        const value = channelValues[attribute.id] ?? '';
                        const showMissingHint =
                          attribute.id === missingAttributeId &&
                          !locked &&
                          !value.trim();
                        return (
                          <label
                            key={attribute.id}
                            className={styles['attributes__field']}
                          >
                            <span className={styles['attributes__label']}>
                              {attribute.name}
                              {attribute.id === missingAttributeId ? ' *' : ''}
                            </span>
                            <Select
                              size="Medium"
                              readOnly={locked}
                              value={value}
                              onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                                if (locked) {
                                  return;
                                }
                                setChannelValues((current) => ({
                                  ...current,
                                  [attribute.id]: event.target.value,
                                }));
                                clearOutcome();
                              }}
                            >
                              {(showMissingHint || (locked && !value.trim())) && (
                                <option value="">
                                  {locked ? 'No value' : 'Select a value'}
                                </option>
                              )}
                              {options.map((option) => (
                                <option key={option.id} value={option.id}>
                                  {option.label}
                                </option>
                              ))}
                            </Select>
                            {showMissingHint && (
                              <span className={styles['attributes__missing']}>
                                {attribute.name} has no value.
                              </span>
                            )}
                            {locked && (
                              <span className={styles['attributes__flagged']}>
                                You can't set {attribute.name}. This channel will be flagged for it.
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div className={styles['card__footer']}>
                  {archivedNow ? (
                    <Button
                      type="button"
                      emphasis="Secondary"
                      disabled={actionBlocked}
                      onClick={commit}
                    >
                      Unarchive Channel
                    </Button>
                  ) : (
                    <Button type="button" emphasis="Secondary" destructive>
                      Archive Channel
                    </Button>
                  )}
                </div>
              </section>
            </div>
          </Scrollbars>
        </div>
        <AdminPanelFooter
          saveLabel={archivedNow ? 'Unarchive' : 'Save'}
          saveDisabled={saveDisabled}
          onSave={commit}
          onCancel={onBack}
        />
      </div>
    </div>
  );
}
