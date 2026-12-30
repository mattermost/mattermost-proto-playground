import { useCallback, useRef, useState } from 'react';
import {
  OnboardingSurface,
  type OnboardingMotion,
} from '@mattermost/compass-proto';
import ConnectStep from './ConnectStep';
import LoginStep from './LoginStep';
import NoticeStep from './NoticeStep';
import ServersStep from './ServersStep';
import TeamStep from './TeamStep';
import WelcomeStep from './WelcomeStep';

export type OnboardingStepId =
  'notice' | 'welcome' | 'servers' | 'connect' | 'login' | 'team';

/** Order used to pick push (forward) vs pop (back) motion. */
const ORDER: OnboardingStepId[] = [
  'notice',
  'welcome',
  'servers',
  'connect',
  'login',
  'team',
];

type OnboardingSceneProps = {
  /** First screen. `servers` is the signed-out return after Log out. */
  initialStep?: OnboardingStepId;
  /** Called with the picked team: the app opens on Home in that team. */
  onFinish: (teamId: string) => void;
};

/**
 * First run on the Denim brand surface (onboarding.md): Notice → Welcome →
 * Connect → Log in → Choose a team. The surface stays put; each step slides
 * over it.
 */
export default function OnboardingScene({
  initialStep = 'notice',
  onFinish,
}: OnboardingSceneProps) {
  const [step, setStep] = useState<OnboardingStepId>(initialStep);
  const [motion, setMotion] = useState<OnboardingMotion>('none');
  const [server, setServer] = useState({
    name: 'Ops Command',
    host: 'chat.opscommand.example',
  });
  const backTo = useRef<OnboardingStepId>('welcome');

  const go = useCallback(
    (next: OnboardingStepId) => {
      setMotion(ORDER.indexOf(next) < ORDER.indexOf(step) ? 'back' : 'forward');
      setStep(next);
    },
    [step],
  );

  const handleConnected = useCallback(
    (found: { name: string; host: string }) => {
      setServer(found);
      go('login');
    },
    [go],
  );

  return (
    <OnboardingSurface>
      {step === 'notice' && (
        <NoticeStep
          key="notice"
          motion={motion}
          onContinue={() => go('welcome')}
        />
      )}
      {step === 'welcome' && (
        <WelcomeStep
          key="welcome"
          motion={motion}
          onGetStarted={() => {
            backTo.current = 'welcome';
            go('connect');
          }}
        />
      )}
      {step === 'servers' && (
        <ServersStep
          key="servers"
          motion={motion}
          onOpen={() => {
            backTo.current = 'servers';
            go('login');
          }}
          onAdd={() => {
            backTo.current = 'servers';
            go('connect');
          }}
        />
      )}
      {step === 'connect' && (
        <ConnectStep
          key="connect"
          motion={motion}
          onBack={() => go(backTo.current)}
          onConnected={handleConnected}
        />
      )}
      {step === 'login' && (
        <LoginStep
          key="login"
          motion={motion}
          server={server}
          onChangeServer={() =>
            go(backTo.current === 'servers' ? 'servers' : 'connect')
          }
          onSignedIn={() => go('team')}
        />
      )}
      {step === 'team' && (
        <TeamStep
          key="team"
          motion={motion}
          onBack={() => go('login')}
          onPick={onFinish}
        />
      )}
    </OnboardingSurface>
  );
}
