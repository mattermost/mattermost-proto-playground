import {
  MattermostLockup,
  OXIDE_SERVERS,
  OnboardingButton,
  OnboardingRow,
  OnboardingScreen,
  type OnboardingMotion,
} from '@mattermost/compass-proto';
import styles from './OnboardingSteps.module.scss';

type ServersStepProps = {
  motion: OnboardingMotion;
  onOpen: (serverId: string) => void;
  onAdd: () => void;
};

/** Your servers (onboarding.md §2): shown once at least one server is saved. */
export default function ServersStep({
  motion,
  onOpen,
  onAdd,
}: ServersStepProps) {
  return (
    <OnboardingScreen
      motion={motion}
      header={
        <div className={styles['onboarding-steps__lockup']}>
          <MattermostLockup />
        </div>
      }
      title="Your servers"
      description="Pick a server to continue."
      bottom={
        <OnboardingButton variant="secondary" onClick={onAdd}>
          Add a server
        </OnboardingButton>
      }
    >
      <div className={styles['onboarding-steps__rows']}>
        {OXIDE_SERVERS.map((server) => (
          <OnboardingRow
            key={server.id}
            title={server.name}
            subtitle={server.host}
            initials={server.initials}
            trailing={server.signedIn ? 'Signed in' : 'Log in'}
            trailingIsAction={!server.signedIn}
            onClick={() => onOpen(server.id)}
          />
        ))}
      </div>
    </OnboardingScreen>
  );
}
