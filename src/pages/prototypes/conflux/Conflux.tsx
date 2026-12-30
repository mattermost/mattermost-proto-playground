import { useCallback, useEffect, useMemo, useState } from 'react';
import { CONFLUX_PAGES, confluxAncestorIds } from '@mattermost/compass-proto';
import SceneSwitcher from '@/components/navigation/SceneSwitcher/SceneSwitcher';
import { usePrototypeChrome } from '@/contexts/PrototypeChromeContext';
import {
  HOME_PAGE_ID,
  SCENE_PAGE,
  SCENES,
  type SceneId,
} from './conflux.scenes';
import { DocsScene, type DocsProduct } from './scenes/DocsScene';
import styles from './Conflux.module.scss';

/** Pages open in the tree at the start: the sections that hold the scene pages. */
const INITIAL_EXPANDED = ['engineering'];

/**
 * Conflux (Docs) prototype: a documentation space in the desktop webapp. The
 * orchestrator keeps the navigation state (product, open page, expanded pages,
 * whether the space has a home page) so it survives moving between pages and
 * the space's home.
 */
export default function Conflux() {
  const { setCenterSlot } = usePrototypeChrome();
  const [product, setProduct] = useState<DocsProduct>('docs');
  const [openId, setOpenId] = useState<string | undefined>(undefined);
  const [expandedIds, setExpandedIds] = useState<string[]>(INITIAL_EXPANDED);
  const [spaceOpen, setSpaceOpen] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [hasHome, setHasHome] = useState(true);

  /**
   * Opening a page shows it in the tree: the space and every row above it.
   * The home page opens as the space itself, as the plugin's space row does.
   */
  const openPage = useCallback(
    (id: string | undefined) => {
      const target = hasHome && id === HOME_PAGE_ID ? undefined : id;
      setOpenId(target);
      setProduct('docs');
      setShareOpen(false);
      if (!target) return;
      setSpaceOpen(true);
      const ancestors = confluxAncestorIds(CONFLUX_PAGES, target);
      setExpandedIds((ids) => [
        ...ids,
        ...ancestors.filter((ancestor) => !ids.includes(ancestor)),
      ]);
    },
    [hasHome],
  );

  const togglePage = useCallback((id: string) => {
    setExpandedIds((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );
  }, []);

  const scene = useMemo<SceneId | undefined>(() => {
    if (shareOpen) return 'share';
    if (!openId) return hasHome ? 'space-home' : 'no-home';
    return (Object.keys(SCENE_PAGE) as SceneId[]).find(
      (id) => id !== 'share' && SCENE_PAGE[id] === openId,
    );
  }, [openId, shareOpen, hasHome]);

  const selectScene = useCallback((id: SceneId) => {
    // Every scene but "No home page" shows the space with its home page.
    const home = id !== 'no-home';
    setHasHome(home);
    setOpenId(SCENE_PAGE[id]);
    setProduct('docs');
    setShareOpen(id === 'share');
    const target = SCENE_PAGE[id];
    if (!target) return;
    setSpaceOpen(true);
    const ancestors = confluxAncestorIds(CONFLUX_PAGES, target);
    setExpandedIds((ids) => [
      ...ids,
      ...ancestors.filter((ancestor) => !ids.includes(ancestor)),
    ]);
  }, []);

  useEffect(() => {
    setCenterSlot(
      <SceneSwitcher
        scenes={SCENES}
        activeId={scene ?? ''}
        onChange={(id) => selectScene(id as SceneId)}
        ariaLabel="Conflux entry points"
      />,
    );
    return () => setCenterSlot(null);
  }, [scene, selectScene, setCenterSlot]);

  return (
    <div className={styles['conflux']}>
      <DocsScene
        product={product}
        onProductChange={setProduct}
        openId={openId}
        onOpen={openPage}
        expandedIds={expandedIds}
        onTogglePage={togglePage}
        spaceOpen={spaceOpen}
        onToggleSpace={() => setSpaceOpen((open) => !open)}
        shareOpen={shareOpen}
        onShareOpenChange={setShareOpen}
        homePageId={hasHome ? HOME_PAGE_ID : undefined}
      />
    </div>
  );
}
