import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import SceneSwitcher, {
  type SceneSwitcherScene,
} from '@/components/navigation/SceneSwitcher/SceneSwitcher';
import {
  OxidePhone,
  OxideProvider,
  registerOxideMedia,
  type OxideNetworkPosture,
  type OxidePlatform,
  type OxideSystemBarStyle,
} from '@mattermost/compass-proto';
import sampleImage from '@/assets/images/sample-image.jpg';
import { usePrototypeChrome } from '@/contexts/PrototypeChromeContext';
import { DARK_THEME_IDS, useTheme, type ThemeId } from '@/contexts/theme';
import styles from './OxidePrototype.module.scss';

// compass-proto doesn't bundle images: give the Oxide fixtures theirs.
registerOxideMedia({
  avatars: import.meta.glob('@/assets/avatars/*.png', {
    eager: true,
    import: 'default',
  }) as Record<string, string>,
  sampleImage,
});

/**
 * Themes whose sidebar header is light. Oxide flips Home chrome (tab bar,
 * glass) to its light scheme on these (`sidebarHeaderIsDark` in Theme.kt).
 */
const LIGHT_SIDEBAR_THEMES: ThemeId[] = ['quartz'];

const PLATFORMS: { id: OxidePlatform; label: string }[] = [
  { id: 'android', label: 'Android' },
  { id: 'ios', label: 'iOS' },
];

const ZOOMS: { id: OxideStageZoom; label: string }[] = [
  { id: 'fit', label: 'Fit' },
  { id: 'actual', label: '100%' },
];

/** `fit` shrinks the phone to the page; `actual` draws it at 1 CSS px per dp/pt. */
export type OxideStageZoom = 'fit' | 'actual';

/** Space kept around the phone when it is fitted to the page. */
const STAGE_GUTTER = 32;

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
  const { theme } = useTheme();
  const [platform, setPlatform] = useState<OxidePlatform>(defaultPlatform);
  const [posture, setPosture] = useState<OxideNetworkPosture>(defaultPosture);
  const [zoom, setZoom] = useState<OxideStageZoom>('fit');
  const viewportRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, width: 0, height: 0 });

  // Fit the phone to the page. Layout sizes (offset*, ResizeObserver) ignore
  // the transform, so measuring the scaled phone never feeds back.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const phone = phoneRef.current;
    if (!viewport || !phone) return undefined;
    const measure = () => {
      const width = phone.offsetWidth;
      const height = phone.offsetHeight;
      const scale =
        zoom === 'fit' && width > 0 && height > 0
          ? Math.min(
              1,
              (viewport.clientWidth - STAGE_GUTTER * 2) / width,
              (viewport.clientHeight - STAGE_GUTTER * 2) / height,
            )
          : 1;
      setFit({ scale: Math.max(scale, 0.25), width, height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(viewport);
    ro.observe(phone);
    return () => ro.disconnect();
  }, [zoom, platform]);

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
      appearance={
        (DARK_THEME_IDS as ThemeId[]).includes(theme) ? 'dark' : 'light'
      }
      sidebarAppearance={
        LIGHT_SIDEBAR_THEMES.includes(theme) ? 'light' : 'dark'
      }
    >
      <div className={styles['oxide-prototype']} ref={viewportRef}>
        <Scrollbar className={styles['oxide-prototype__scroll']}>
          <div className={styles['oxide-prototype__stage']}>
            <div
              className={styles['oxide-prototype__fit']}
              style={
                fit.width > 0
                  ? {
                      width: fit.width * fit.scale,
                      height: fit.height * fit.scale,
                    }
                  : undefined
              }
            >
              <div
                ref={phoneRef}
                className={styles['oxide-prototype__phone']}
                style={{ transform: `scale(${fit.scale})` }}
              >
                <OxidePhone
                  statusBarStyle={statusBarStyle}
                  navBarStyle={navBarStyle}
                >
                  {children}
                </OxidePhone>
              </div>
            </div>
          </div>
        </Scrollbar>
        <div className={styles['oxide-prototype__zoom']}>
          <SceneSwitcher
            scenes={ZOOMS}
            activeId={zoom}
            onChange={(id) => setZoom(id as OxideStageZoom)}
            ariaLabel="Phone size"
          />
          <span className={styles['oxide-prototype__zoom-value']}>
            {Math.round(fit.scale * 100)}%
          </span>
        </div>
      </div>
    </OxideProvider>
  );
}
