import { useCallback, useState } from 'react';
import { OxidePrototype } from '@/oxide';
import { SCENES, type SceneId } from './oxide.scenes';
import AppScene, { type AppNav } from './scenes/app/AppScene';
import OnboardingScene from './scenes/onboarding/OnboardingScene';

/**
 * Oxide sample: first run and the signed-in app, built only from the Oxide
 * kit (`@/oxide`). Copy this folder to start a new Oxide prototype.
 *
 * The orchestrator keeps only what the scene switcher needs (signed in,
 * tab, screen, open channel / thread). App data lives in `AppScene`.
 */
export default function Oxide() {
  const [signedIn, setSignedIn] = useState(false);
  const [nav, setNav] = useState<AppNav>({
    tab: 'home',
    screen: 'tabs',
    channelId: 'incident-response',
    threadId: 'ir-1',
  });

  const activeScene: SceneId = !signedIn
    ? 'onboarding'
    : nav.screen === 'tabs'
      ? nav.tab
      : nav.screen;

  const changeNav = useCallback(
    (next: Partial<AppNav>) => setNav((n) => ({ ...n, ...next })),
    [],
  );

  const handleSceneChange = useCallback((id: string) => {
    const next = id as SceneId;
    if (next === 'onboarding') {
      setSignedIn(false);
      return;
    }
    setSignedIn(true);
    if (next === 'channel' || next === 'thread') {
      setNav((n) => ({
        ...n,
        screen: next,
        // The thread scene opens the sample thread in its channel.
        ...(next === 'thread'
          ? { threadId: 'ir-1', channelId: 'incident-response' }
          : {}),
      }));
      return;
    }
    setNav((n) => ({ ...n, tab: next, screen: 'tabs' }));
  }, []);

  return (
    <OxidePrototype
      scenes={SCENES}
      scene={activeScene}
      onSceneChange={handleSceneChange}
    >
      {signedIn ? (
        <AppScene
          nav={nav}
          onNavChange={changeNav}
          onLogOut={() => setSignedIn(false)}
        />
      ) : (
        <OnboardingScene onFinish={() => setSignedIn(true)} />
      )}
    </OxidePrototype>
  );
}
