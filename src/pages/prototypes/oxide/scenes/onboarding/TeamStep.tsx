import RefreshIcon from '@mattermost/compass-icons/components/refresh';
import { Icon } from '@mattermost/compass-ui/components/icon';
import {
  OXIDE_TEAMS,
  OnboardingRow,
  OnboardingScreen,
  type OnboardingMotion,
} from '@mattermost/compass-proto';
import styles from './OnboardingSteps.module.scss';

type TeamStepProps = {
  motion: OnboardingMotion;
  onBack: () => void;
  onPick: (teamId: string) => void;
};

/** Choose a team (onboarding.md §6): flat rows, Open for joined teams. */
export default function TeamStep({ motion, onBack, onPick }: TeamStepProps) {
  return (
    <OnboardingScreen
      motion={motion}
      onBack={onBack}
      topTrailing={
        <button
          type="button"
          className={styles['onboarding-steps__icon-button']}
          aria-label="Refresh teams"
        >
          <Icon glyph={<RefreshIcon />} size="24" />
        </button>
      }
      title="Choose a team"
    >
      <div className={styles['onboarding-steps__rows']}>
        {OXIDE_TEAMS.map((team) => (
          <OnboardingRow
            key={team.id}
            title={team.name}
            subtitle={team.description}
            initials={team.initials}
            trailing={team.joined === false ? 'Join' : 'Open'}
            trailingIsAction
            onClick={() => onPick(team.id)}
          />
        ))}
      </div>
    </OnboardingScreen>
  );
}
