import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import SceneSwitcher from '@/components/navigation/SceneSwitcher/SceneSwitcher';
import { usePrototypeChrome } from '@/contexts/PrototypeChromeContext';
import TeamConfigScene from './scenes/TeamConfigScene';
import TeamSettingsScene from './scenes/TeamSettingsScene';
import {
  TEAM_PERMISSION_POLICIES_SCENES,
  TEAM_PERMISSION_POLICIES_SWITCHER_SCENES,
  type TeamPermissionPoliciesSceneId,
} from './teamPermissionPoliciesScenes';

const SCENE_IDS = new Set(
  TEAM_PERMISSION_POLICIES_SCENES.map((scene) => scene.id),
);

function readScene(raw: string | null): TeamPermissionPoliciesSceneId {
  if (raw && SCENE_IDS.has(raw as TeamPermissionPoliciesSceneId)) {
    return raw as TeamPermissionPoliciesSceneId;
  }
  return 'policies-list';
}

/** Team Settings modal + System Console team configuration (MM-70743). */
export default function TeamPermissionPolicies() {
  const [params, setParams] = useSearchParams();
  const sceneId = readScene(params.get('scene'));
  const { setCenterSlot } = usePrototypeChrome();

  useEffect(() => {
    setCenterSlot(
      <SceneSwitcher
        scenes={[...TEAM_PERMISSION_POLICIES_SWITCHER_SCENES]}
        activeId={sceneId}
        onChange={(id) => {
          setParams({ scene: id }, { replace: true });
        }}
        ariaLabel="Team permission policies scenes"
      />,
    );
    return () => setCenterSlot(null);
  }, [sceneId, setCenterSlot, setParams]);

  if (sceneId === 'team-config') {
    return <TeamConfigScene />;
  }

  return <TeamSettingsScene sceneId={sceneId} />;
}
