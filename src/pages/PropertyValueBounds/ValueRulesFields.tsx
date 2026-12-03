import Select from '@/components/ui/Select/Select';
import SectionNotice from '@/components/ui/SectionNotice/SectionNotice';
import { Field } from '@/pages/AttributeManagementHub/_components/AppliesToEditor/ResourceConfigPanel';
import type { HubAttribute, ResourceKind } from '@/pages/AttributeManagementHub/hubData';
import { comparesRank, displayType } from '@/pages/AttributeHubSimplified/_components/simplifiedModel';
import { useValueBounds } from './ValueBoundsContext';
import {
  MARKINGS_ATTRIBUTE_ID,
  afterHint,
  afterOptions,
  limitOptions,
  plural,
  type AfterRule,
  type LimitRule,
  type RulesResource,
} from './valueBoundsModel';
import styles from './ValueRulesFields.module.scss';

export interface ValueRulesFieldsProps {
  attribute: HubAttribute;
  resource: ResourceKind;
  onOpenMarkings?: (attributeId: string) => void;
}

/**
 * Two per-binding rows. "Limit" replaces "Inherit from …"; "Changing the
 * value" keeps its shipped label but is rebuilt on the new model:
 *   Limit              — bounds × parent (what the value may be)
 *   Changing the value — mutability + bounds × self (when it may change)
 */
export default function ValueRulesFields({
  attribute,
  resource,
  onOpenMarkings,
}: ValueRulesFieldsProps) {
  const vb = useValueBounds();
  if (resource !== 'Channels' && resource !== 'Posts') return null;
  const res = resource as RulesResource;
  const ranked = comparesRank(displayType(attribute));
  const attrRules = vb.rulesFor(attribute.id);
  const rules = attrRules[res];
  const hasServerLevel = attribute.id === MARKINGS_ATTRIBUTE_ID;
  const appliesToChannels = attribute.appliesTo.some((c) => c.resource === 'Channels');
  const showLimit = ranked && (res === 'Channels' ? hasServerLevel : appliesToChannels);
  const locked = vb.licenseLapsed;
  const licenseHint = 'Changing this needs an Enterprise Advanced license.';
  const hint = locked ? licenseHint : afterHint(res, rules.after);

  // Posts fall back to the server only when this attribute has a server level
  // and its channel values are themselves capped by it (spec §2.6).
  const fallsBackToServer = hasServerLevel && attrRules.Channels.limit === 'at-or-below-parent';
  const attrName = attribute.name.toLowerCase();

  let limitHint: React.ReactNode = null;
  let limitNotice: React.ReactNode = null;
  if (res === 'Channels' && rules.limit === 'at-or-below-parent') {
    if (!vb.serverDraft) {
      limitNotice = (
        <SectionNotice
          type="Warning"
          title="This server has no classification level"
          description={
            <>
              The limit has nothing to compare against, so any level can be picked. Set
              the global classification level on{' '}
              {onOpenMarkings ? (
                <button
                  type="button"
                  className={styles['rules__link']}
                  onClick={() => onOpenMarkings(attribute.id)}
                >
                  Classification Markings
                </button>
              ) : (
                'Classification Markings'
              )}
              .
            </>
          }
        />
      );
    } else if (vb.blocking.length > 0) {
      const n = vb.blocking.length;
      limitNotice = (
        <SectionNotice
          type="Warning"
          title={`${plural(n, 'channel is', 'channels are')} above ${vb.serverDraft}`}
          description={`This limit can't be saved until ${
            n === 1 ? 'it is' : 'they are'
          } lowered to ${vb.serverDraft} or below.`}
          primaryButtonLabel="Review channels"
          onPrimaryAction={vb.openWorklist}
        />
      );
    } else {
      limitHint = (
        <>
          This server&apos;s level is <strong>{vb.serverDraft}</strong>, set on
          Classification Markings. Higher levels aren&apos;t offered when a channel is
          created or edited.
        </>
      );
    }
  }
  if (res === 'Posts' && rules.limit === 'at-or-below-parent') {
    limitHint = fallsBackToServer
      ? `Higher values aren't offered when posting. In a channel with no ${attrName}, posts can't be higher than the server.`
      : `Higher values aren't offered when posting. In a channel with no ${attrName}, posts have no limit.`;
  }

  // Classification's limits start on. Removing one is allowed, with a warning.
  if (hasServerLevel && rules.limit === 'none' && !locked) {
    limitNotice =
      res === 'Channels' ? (
        <SectionNotice
          type="Warning"
          title="Channels can be marked above the server level"
          description={`Without this limit, a channel can be marked higher than ${
            vb.serverDraft ?? 'the server level'
          }, the highest level set for this server on Classification Markings.`}
        />
      ) : (
        <SectionNotice
          type="Warning"
          title="Posts can be marked above their channel"
          description="Without this limit, a post can be marked higher than its channel, and every member of the channel can still read it."
        />
      );
  }

  return (
    <>

      {showLimit && (
        <Field
          layout="simplified"
          label="Limit"
          focusId={`${res.toLowerCase()}-limit`}
          hint={locked ? licenseHint : limitHint}
          footer={limitNotice ? <div className={styles['rules__notice']}>{limitNotice}</div> : undefined}
        >
          <Select
            size="Medium"
            width="fit"
            aria-label={`${res} limit`}
            value={rules.limit}
            disabled={locked}
            onChange={(e) => vb.setRule(attribute.id, res, { limit: e.target.value as LimitRule })}
          >
            {limitOptions(res).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <Field
        layout="simplified"
        label="Changing the value"
        focusId={`${res.toLowerCase()}-value-editability`}
        hint={hint}
      >
        <Select
          size="Medium"
          width="fit"
          aria-label={`${res}: changing the value`}
          value={rules.after}
          disabled={locked}
          onChange={(e) => vb.setRule(attribute.id, res, { after: e.target.value as AfterRule })}
        >
          {afterOptions(res, ranked).map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </Select>
      </Field>
    </>
  );
}
