import { useEffect, useState, type ReactNode } from 'react';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import SceneSwitcher, {
  type SceneSwitcherScene,
} from '@/components/navigation/SceneSwitcher/SceneSwitcher';
import { usePrototypeChrome } from '@/contexts/PrototypeChromeContext';
import {
  OxideProvider,
  type OxideNetworkPosture,
  type OxidePlatform,
} from '../OxideProvider';
import { OxidePhone, type OxideSystemBarStyle } from '../components/OxidePhone';
import styles from './OxidePrototype.module.scss';

const PLATFORMS: { id: OxidePlatform; label: string }[] = [
  { id: 'android', label: 'Android' },
  { id: 'ios', label: 'iOS' },
];

const POSTURES: { id: OxideNetworkPosture; label: string }[] = [
  { id: 'good', label: 'Online' },
  { id: 'congested', label: 'Congested' },
  { id: 'offline', label: 'Offline' },
];

export interface OxidePrototypeProps {
  /**
   * Scene-switcher entries. Declare them at module level (not inline): a new
   * array every render re-runs the top-nav effect. Omit for one screen.
   */
  scenes?: SceneSwitcherScene[];
  /** Active scene id (controlled). */
  scene?: string;
  onSceneChange?: (id: string) => void;
  /** Starting platform. Default `android`. */
  defaultPlatform?: OxidePlatform;
  /** Starting network posture. Default `good`. */
  defaultPosture?: OxideNetworkPosture;
  /** Hides the Network switcher for flows where the network doesn't matter. */
  hideNetworkControl?: boolean;
  /** Status bar icons over the current screen's top edge. */
  statusBarStyle?: OxideSystemBarStyle;
  /** Android gesture handle over the current screen's bottom edge. */
  navBarStyle?: OxideSystemBarStyle;
  /** The app: screens built from kit components. */
  children?: ReactNode;
}

/**
 * Everything an Oxide prototype needs around its screens: the provider, the
 * Platform / Scene / Network switchers in the top nav, the page stage and the
 * phone. Start every Oxide prototype with it.
 *
 * ```tsx
 * <OxidePrototype scenes={SCENES} scene={scene} onSceneChange={setScene}>
 *   {scene === 'home' ? <MyHome /> : <MyChannel />}
 * </OxidePrototype>
 * ```
 */
export default function OxidePrototype({
  scenes,
  scene,
  onSceneChange,
  defaultPlatform = 'android',
  defaultPosture = 'good',
  hideNetworkControl = false,
  statusBarStyle,
  navBarStyle,
  children,
}: OxidePrototypeProps) {
  const { setCenterSlot } = usePrototypeChrome();
  const [platform, setPlatform] = useState<OxidePlatform>(defaultPlatform);
  const [posture, setPosture] = useState<OxideNetworkPosture>(defaultPosture);

  useEffect(() => {
    setCenterSlot(
      <div className={styles['oxide-prototype__controls']}>
        <SceneSwitcher
          scenes={PLATFORMS}
          activeId={platform}
          onChange={(id) => setPlatform(id as OxidePlatform)}
          ariaLabel="Platform"
        />
        {scenes && scene && onSceneChange ? (
          <SceneSwitcher
            scenes={scenes}
            activeId={scene}
            onChange={onSceneChange}
            ariaLabel="Prototype entry points"
          />
        ) : null}
        {hideNetworkControl ? null : (
          <SceneSwitcher
            scenes={POSTURES}
            activeId={posture}
            onChange={(id) => setPosture(id as OxideNetworkPosture)}
            ariaLabel="Network"
          />
        )}
      </div>,
    );
    return () => setCenterSlot(null);
  }, [
    hideNetworkControl,
    onSceneChange,
    platform,
    posture,
    scene,
    scenes,
    setCenterSlot,
  ]);

  return (
    <OxideProvider
      platform={platform}
      posture={posture}
      onPostureChange={setPosture}
    >
      <Scrollbar className={styles['oxide-prototype']}>
        <div className={styles['oxide-prototype__stage']}>
          <OxidePhone statusBarStyle={statusBarStyle} navBarStyle={navBarStyle}>
            {children}
          </OxidePhone>
        </div>
      </Scrollbar>
    </OxideProvider>
  );
}
