import { useState } from 'react';
import { Checkbox } from '@mattermost/compass-ui/components/checkbox';
import {
  MattermostLockup,
  OnboardingButton,
  OnboardingScreen,
  type OnboardingMotion,
} from '@mattermost/compass-proto';
import styles from './OnboardingSteps.module.scss';

type NoticeStepProps = {
  motion: OnboardingMotion;
  onContinue: () => void;
};

/** One-time launch gate (onboarding.md §0). Not a route; Continue replaces it. */
export default function NoticeStep({ motion, onContinue }: NoticeStepProps) {
  const [understood, setUnderstood] = useState(false);

  return (
    <OnboardingScreen
      motion={motion}
      header={<MattermostLockup variant="title" />}
      title="Before you start"
      bottom={
        <>
          <Checkbox
            className={styles['onboarding-steps__checkbox']}
            checked={understood}
            onChange={(event) => setUnderstood(event.target.checked)}
          >
            I understand
          </Checkbox>
          <OnboardingButton disabled={!understood} onClick={onContinue}>
            Continue
          </OnboardingButton>
        </>
      }
    >
      <div className={styles['onboarding-steps__prose']}>
        <p>
          Mattermost Oxide is an early, experimental build, rebuilt to bring
          better reliability and a smoother user experience than the current
          app. We’re sharing it so you can try it and tell us what works and
          what doesn’t.
        </p>
        <p>
          This build is not production-ready. We ship updates frequently, so
          expect bugs, incomplete features, and changes between releases. We aim
          for compatibility with your existing Mattermost setup, but can’t
          guarantee upgrade paths or backward compatibility yet. Don’t rely on
          it for anything important: data loss, downtime, and security issues
          are possible.
        </p>
        <p>
          Mattermost Oxide is provided as-is, without warranty or support
          commitments. Use it at your own risk. We may collect diagnostic data
          to help improve Mattermost Oxide. See our{' '}
          <a
            href="https://mattermost.com/privacy-policy/"
            target="_blank"
            rel="noreferrer"
          >
            privacy policy
          </a>{' '}
          for details.
        </p>
        <p>
          By continuing, you confirm you’ve read this and accept these terms.
        </p>
      </div>
    </OnboardingScreen>
  );
}
