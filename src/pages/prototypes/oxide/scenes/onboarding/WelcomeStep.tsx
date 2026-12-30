import {
  MattermostLockup,
  OnboardingButton,
  OnboardingScreen,
  WelcomeStory,
  type OnboardingMotion,
} from '@mattermost/compass-proto';
import styles from './OnboardingSteps.module.scss';

type WelcomeStepProps = {
  motion: OnboardingMotion;
  onGetStarted: () => void;
};

/** Empty server list (onboarding.md §1): lockup, the story, Get started. */
export default function WelcomeStep({
  motion,
  onGetStarted,
}: WelcomeStepProps) {
  return (
    <OnboardingScreen
      motion={motion}
      centered
      header={
        <div className={styles['onboarding-steps__lockup']}>
          <MattermostLockup />
        </div>
      }
      bottom={
        <>
          <OnboardingButton onClick={onGetStarted}>
            Get started
          </OnboardingButton>
          <p className={styles['onboarding-steps__version']}>
            App version 0.9.0 (412)
          </p>
        </>
      }
    >
      <WelcomeStory />
    </OnboardingScreen>
  );
}
