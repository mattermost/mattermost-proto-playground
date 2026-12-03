import { useSearchParams } from 'react-router-dom';
import AttributeHubSimplified from '@/pages/AttributeHubSimplified/AttributeHubSimplified';
import { ValueBoundsProvider } from './ValueBoundsContext';
import ChannelUserScene from './ChannelUserScene';
import ChannelInfoScene, { type ChannelInfoMode } from './ChannelInfoScene';
import { CLASSIFICATION_DEFAULT_RULES, type RulesState } from './valueBoundsModel';

/** Changing an existing channel's value happens in its Info sidebar. */
const INFO_SCREENS: Record<string, ChannelInfoMode> = {
  'settings-raise': 'raise',
  'settings-locked': 'locked',
  'settings-posts': 'posts',
};

/**
 * Property Value Bounds — the UI that the bounds + mutability work
 * (tech spec ICT 5051449375; PRs #39793, #39854) needs. Built on the
 * channel-aligned Attribute hub. On each binding, "Inherit from …" becomes
 * Limit, and "Changing the value" is rebuilt on bounds + mutability.
 *
 * Decisions (2026-12-01/02, after the 2026-11-12 design call and the
 * value-restrictions thread):
 *   - Attributes start with no limit. Classification is the exception: both
 *     limits start on, and removing one shows a warning.
 *   - Save is blocked while channels sit above the level (#39856).
 *   - Lowering a channel below its posts is refused (§4.2, #39856).
 *   - Rules use the combined layout: one "Changing the value" menu holds
 *     raise-only / lower-only / locked.
 *   - Locked channels above the limit: make the value changeable, lower,
 *     lock again. Archiving doesn't count.
 *
 * Deep links:
 *   ?attr=classification                      rule setup (limits on)
 *   &draft=no-limit                            Channels limit removed, warning
 *   &draft=limit                               limit off, turning it back on: dry run
 *   &demo=locked                               channel value locked once set
 *   &demo=license                              Enterprise Advanced lapsed
 *   &demo=no-level                             server has no level
 *   &worklist=1                                open the channels-above list
 *   ?markings=classification                   server level on Markings
 *   ?screen=create | settings-raise | settings-locked | settings-posts
 */
export default function PropertyValueBounds() {
  const [params] = useSearchParams();
  const screen = params.get('screen');

  if (screen && INFO_SCREENS[screen]) {
    return <ChannelInfoScene key={params.toString()} mode={INFO_SCREENS[screen]} />;
  }
  if (screen === 'create') {
    return <ChannelUserScene key={params.toString()} />;
  }

  const demo = params.get('demo');
  const draft = params.get('draft');
  // &draft=limit starts from a saved state with the limits removed, so turning
  // the Channels limit back on runs the dry run against channels above it.
  const limitsOff = draft === 'limit';
  const rules: RulesState = {
    Channels: {
      limit: limitsOff ? 'none' : CLASSIFICATION_DEFAULT_RULES.Channels.limit,
      after: demo === 'locked' || demo === 'license' ? 'write-once' : 'mutable',
    },
    Posts: {
      ...CLASSIFICATION_DEFAULT_RULES.Posts,
      limit: limitsOff ? 'none' : CLASSIFICATION_DEFAULT_RULES.Posts.limit,
    },
  };
  let initialDraft;
  if (draft === 'limit') initialDraft = { Channels: { limit: 'at-or-below-parent' as const } };
  if (draft === 'no-limit') initialDraft = { Channels: { limit: 'none' as const } };

  return (
    <ValueBoundsProvider
      key={params.toString()}
      initialServerLevel={demo === 'no-level' ? null : 'SECRET'}
      initialRules={rules}
      licenseLapsed={demo === 'license'}
      initialWorklistOpen={params.get('worklist') === '1'}
      initialDraft={initialDraft}
    >
      <AttributeHubSimplified
        appliesToRowSummary="inline"
        channelAlignment
        perResourceEditability
      />
    </ValueBoundsProvider>
  );
}
