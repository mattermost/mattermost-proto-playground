import { useCallback, useState } from 'react';
import { OxidePrototype } from '@/components/layout/OxidePrototype';
import { SCENES, type SceneId } from './oxide.scenes';
import AppScene, { type AppNav } from './scenes/app/AppScene';
import OnboardingScene from './scenes/onboarding/OnboardingScene';

/**
 * Oxide sample: first run and the signed-in app, built only from the Oxide
 * kit (in `@mattermost/compass-proto`). Copy this folder to start a new Oxide prototype.
 *
 * The orchestrator keeps only what the scene switcher needs (signed in,
 * tab, screen, open channel / thread). App data lives in `AppScene`.
 */
export default function Oxide() {
  const [signedIn, setSignedIn] = useState(false);
  // After Log out, onboarding reopens on Servers, not the first-run Notice.
  const [loggedOut, setLoggedOut] = useState(false);
  const [teamId, setTeamId] = useState('ops');
  const [nav, setNav] = useState<AppNav>({
    tab: 'home',
    screen: 'tabs',
    channelId: 'incident-response',
    threadId: 'ir-1',
    call: false,
  });

  const activeScene: SceneId = !signedIn
    ? 'onboarding'
    : nav.call
      ? 'call'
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
      // The switcher entry is the first run.
      setLoggedOut(false);
      setSignedIn(false);
      return;
    }
    setSignedIn(true);
    if (next === 'call') {
      // Joins the call running in Logistics.
      setNav((n) => ({
        ...n,
        tab: 'home',
        screen: 'channel',
        channelId: 'logistics',
        call: true,
      }));
      return;
    }
    if (next === 'channel' || next === 'thread') {
      setNav((n) => ({
        ...n,
        // Opened from Home; iOS shows the tab bar under the conversation.
        tab: 'home',
        call: false,
        screen: next,
        // The thread scene opens the sample thread in its channel.
        ...(next === 'thread'
          ? { threadId: 'ir-1', channelId: 'incident-response' }
          : {}),
      }));
      return;
    }
    setNav((n) => ({ ...n, tab: next, screen: 'tabs', call: false }));
  }, []);

  return (
    <OxidePrototype
      scenes={SCENES}
      scene={activeScene}
      onSceneChange={handleSceneChange}
      // Onboarding is the denim brand surface in every theme.
      statusBarStyle={signedIn ? undefined : 'light'}
    >
      {signedIn ? (
        <AppScene
          nav={nav}
          initialTeamId={teamId}
          onNavChange={changeNav}
          onLogOut={() => {
            setLoggedOut(true);
            setSignedIn(false);
          }}
        />
      ) : (
        <OnboardingScene
          initialStep={loggedOut ? 'servers' : 'notice'}
          onFinish={(picked) => {
            // Signing in opens Home in the picked team, whatever was open before.
            setTeamId(picked);
            setNav((n) => ({ ...n, tab: 'home', screen: 'tabs', call: false }));
            setSignedIn(true);
          }}
        />
      )}
    </OxidePrototype>
  );
}
