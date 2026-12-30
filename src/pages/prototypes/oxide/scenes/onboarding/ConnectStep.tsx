import { useEffect, useState } from 'react';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import Server from '@mattermost/compass-ui/illustrations/server';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Radio } from '@mattermost/compass-ui/components/radio';
import {
  BrandLoader,
  OnboardingButton,
  OnboardingField,
  OnboardingScreen,
  type OnboardingMotion,
} from '@mattermost/compass-proto';
import styles from './OnboardingSteps.module.scss';

type Lookup =
  | { state: 'idle' }
  | { state: 'looking' }
  | { state: 'found'; siteName: string }
  | { state: 'failed'; error: string };

type ConnectStepProps = {
  motion: OnboardingMotion;
  onBack: () => void;
  onConnected: (server: { name: string; host: string }) => void;
};

/** `localhost`, an IPv4 address, or a domain with a 2+ letter TLD, optional port. */
function looksComplete(url: string) {
  const host = url.replace(/^https?:\/\//, '').split('/')[0];
  return /^(localhost|\d{1,3}(\.\d{1,3}){3}|([\w-]+\.)+[a-z]{2,})(:\d+)?$/i.test(
    host,
  );
}

function hostOf(url: string) {
  return url.replace(/^https?:\/\//, '').split('/')[0];
}

/**
 * Connect to your server (onboarding.md §3). The lookup is simulated: any
 * complete address is found after a moment, unless it contains "offline"
 * (can't reach) or "example.org" (not a Mattermost server).
 */
export default function ConnectStep({
  motion,
  onBack,
  onConnected,
}: ConnectStepProps) {
  const [url, setUrl] = useState('');
  const [lookup, setLookup] = useState<Lookup>({ state: 'idle' });
  const [advanced, setAdvanced] = useState(false);
  const [storage, setStorage] = useState<'persistent' | 'ephemeral'>(
    'persistent',
  );
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (!looksComplete(url)) {
      setLookup({ state: 'idle' });
      return;
    }
    setLookup({ state: 'looking' });
    const id = window.setTimeout(() => {
      if (url.includes('offline')) {
        setLookup({
          state: 'failed',
          error: "Can't reach this server. Check the URL and your connection.",
        });
      } else if (url.includes('example.org')) {
        setLookup({
          state: 'failed',
          error: "This doesn't look like a Mattermost server.",
        });
      } else {
        setLookup({ state: 'found', siteName: 'Ops Command' });
      }
    }, 1150);
    return () => window.clearTimeout(id);
  }, [url]);

  useEffect(() => {
    if (!connecting) return;
    const id = window.setTimeout(() => {
      onConnected({
        name: lookup.state === 'found' ? lookup.siteName : hostOf(url),
        host: hostOf(url),
      });
    }, 1400);
    return () => window.clearTimeout(id);
  }, [connecting, lookup, onConnected, url]);

  const connect = () => {
    if (!looksComplete(url)) {
      setLookup({
        state: 'failed',
        error: 'Enter a valid server URL, like https://mattermost.example.com',
      });
      return;
    }
    // Only a server the lookup found can be connected to.
    if (lookup.state !== 'found') return;
    setConnecting(true);
  };

  if (connecting) {
    return (
      <BrandLoader
        message={`Connecting to ${hostOf(url)}…`}
        onCancel={() => setConnecting(false)}
      />
    );
  }

  return (
    <OnboardingScreen
      motion={motion}
      centered
      onBack={onBack}
      illustration={
        <span className={styles['onboarding-steps__art']}>
          <Server />
        </span>
      }
      title="Connect to your server"
      description="Connect to your organization’s own Mattermost server, running on infrastructure you control."
    >
      <OnboardingField
        label="Server URL"
        type="url"
        inputMode="url"
        value={url}
        onChange={setUrl}
        onKeyDown={(event) => {
          if (event.key === 'Enter') connect();
        }}
        error={lookup.state === 'failed' ? lookup.error : undefined}
        helper={
          lookup.state === 'looking'
            ? 'Looking for your server…'
            : lookup.state === 'found'
              ? `Found ${lookup.siteName}`
              : undefined
        }
        helperTone={
          lookup.state === 'looking'
            ? 'busy'
            : lookup.state === 'found'
              ? 'found'
              : 'default'
        }
      />
      <div className={styles['onboarding-steps__advanced']}>
        <button
          type="button"
          className={styles['onboarding-steps__disclosure']}
          aria-expanded={advanced}
          onClick={() => setAdvanced((a) => !a)}
        >
          Advanced options
          <Icon
            className={[
              styles['onboarding-steps__chevron'],
              advanced && styles['onboarding-steps__chevron--open'],
            ]
              .filter(Boolean)
              .join(' ')}
            glyph={<ChevronDownIcon />}
            size="16"
          />
        </button>
        <div
          className={[
            styles['onboarding-steps__collapse'],
            advanced && styles['onboarding-steps__collapse--open'],
          ]
            .filter(Boolean)
            .join(' ')}
          aria-hidden={!advanced}
        >
          <div className={styles['onboarding-steps__collapse-inner']}>
            <fieldset className={styles['onboarding-steps__storage']}>
              <legend className={styles['onboarding-steps__legend']}>
                Storage
              </legend>
              <Radio
                name="storage"
                checked={storage === 'persistent'}
                onChange={() => setStorage('persistent')}
                tabIndex={advanced ? undefined : -1}
              >
                Persistent
              </Radio>
              <Radio
                name="storage"
                checked={storage === 'ephemeral'}
                onChange={() => setStorage('ephemeral')}
                tabIndex={advanced ? undefined : -1}
              >
                Ephemeral
              </Radio>
              <p className={styles['onboarding-steps__hint']}>
                {storage === 'persistent'
                  ? 'Persistent: history stored on device, available offline.'
                  : 'Ephemeral: nothing stored on device; content is cleared each launch.'}
              </p>
            </fieldset>
          </div>
        </div>
      </div>
      {/* AddServerContent.kt: Connect follows the form, centred with it. */}
      <div className={styles['onboarding-steps__connect']}>
        <OnboardingButton
          disabled={
            url.trim() === '' ||
            lookup.state === 'looking' ||
            lookup.state === 'failed'
          }
          onClick={connect}
        >
          Connect
        </OnboardingButton>
      </div>
    </OnboardingScreen>
  );
}
