import { useSearchParams } from 'react-router-dom';
import AttributeHubSimplified from '@/pages/AttributeHubSimplified/AttributeHubSimplified';
import ChannelConfigurationPage from './ChannelConfigurationPage';

/**
 * Channel-attributes aligned hub with the "Changing the value" rule moved out
 * of Definition and onto each resource inside Applies to. Scoping the rule to
 * the binding removes the "applies to X, Y, Z" explainer the attribute-level
 * version needed, so the copy shortens to a self-describing option list.
 */
export default function AttributeHubChannelAlignedPerResource() {
  const [params] = useSearchParams();
  const screen = params.get('screen');

  if (screen === 'channel-settings') {
    return (
      <ChannelConfigurationPage
        channelName={params.get('channel') ?? 'off-topic'}
        adminName={params.get('admin') ?? 'Channel admin'}
        missingAttributeId={params.get('attr') ?? undefined}
        archived={params.get('archived') === '1'}
        role={params.get('role') === 'delegated' ? 'delegated' : undefined}
        result={params.get('result') === 'error' ? 'error' : undefined}
        initialPrivacy={params.get('privacy') === 'private' ? 'private' : 'public'}
        prefillMissing={params.get('filled') === '1'}
        onBack={() => {
          const next = new URLSearchParams(params);
          next.delete('screen');
          next.delete('channel');
          next.delete('admin');
          next.delete('archived');
          next.delete('role');
          next.delete('result');
          next.delete('privacy');
          next.delete('filled');
          const qs = next.toString();
          window.location.href = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
        }}
      />
    );
  }

  return (
    <AttributeHubSimplified
      appliesToRowSummary="inline"
      channelAlignment
      perResourceEditability
    />
  );
}
