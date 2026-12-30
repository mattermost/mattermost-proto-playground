import { useEffect, useState } from 'react';
import {
  BrandLoader,
  OnboardingButton,
  OnboardingField,
  OnboardingScreen,
  type OnboardingMotion,
} from '@mattermost/compass-proto';
import styles from './OnboardingSteps.module.scss';

type LoginStepProps = {
  motion: OnboardingMotion;
  server: { name: string; host: string };
  onChangeServer: () => void;
  onSignedIn: () => void;
};

/**
 * Log in (onboarding.md §4). Any email and password sign in, except a
 * password of "wrong", which shows the credentials error.
 */
export default function LoginStep({
  motion,
  server,
  onChangeServer,
  onSignedIn,
}: LoginStepProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (!signingIn) return;
    const id = window.setTimeout(() => {
      if (password === 'wrong') {
        setSigningIn(false);
        setError('The email or password is incorrect.');
      } else {
        onSignedIn();
      }
    }, 1200);
    return () => window.clearTimeout(id);
  }, [signingIn, password, onSignedIn]);

  const canSubmit = email.trim() !== '' && password !== '';

  if (signingIn) return <BrandLoader message="Signing in…" />;

  return (
    <OnboardingScreen
      motion={motion}
      onBack={onChangeServer}
      eyebrow={
        <span className={styles['onboarding-steps__eyebrow']}>
          <span>
            {server.name} · {server.host}
          </span>
          <OnboardingButton variant="link" onClick={onChangeServer}>
            Change
          </OnboardingButton>
        </span>
      }
      title="Log in to your account"
      description="Enter your login details below."
      bottom={
        <OnboardingButton
          disabled={!canSubmit}
          onClick={() => setSigningIn(true)}
        >
          Log in
        </OnboardingButton>
      }
    >
      <form
        className={styles['onboarding-steps__form']}
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) setSigningIn(true);
        }}
      >
        <OnboardingField
          label="Email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(value) => {
            setEmail(value);
            setError(undefined);
          }}
        />
        <OnboardingField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(value) => {
            setPassword(value);
            setError(undefined);
          }}
          error={error}
        />
        {/* Lets Enter submit from either field. */}
        <button type="submit" hidden />
      </form>
      <div className={styles['onboarding-steps__forgot']}>
        <OnboardingButton variant="link">
          Forgot your password?
        </OnboardingButton>
      </div>
    </OnboardingScreen>
  );
}
