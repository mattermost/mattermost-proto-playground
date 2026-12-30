import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
 * orchestrator keeps the navigation state (product, open page, expanded pages)
 * so it survives moving between pages and the space's home page.
 */
export default function Conflux() {
  const { setCenterSlot } = usePrototypeChrome();
  const navigate = useNavigate();
  const [product, setProduct] = useState<DocsProduct>('docs');
  const [openId, setOpenId] = useState<string | undefined>(undefined);
  const [expandedIds, setExpandedIds] = useState<string[]>(INITIAL_EXPANDED);
  const [spaceOpen, setSpaceOpen] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);

  /**
   * Opening a page shows it in the tree: the space and every row above it.
   * The home page opens as the space itself, as the plugin's space row does.
   */
  const openPage = useCallback((id: string | undefined) => {
    const target = id === HOME_PAGE_ID ? undefined : id;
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
  }, []);

  // Boards is its own prototype, so the rail opens its URL. Channels has none
  // and stays here with an empty state.
  const changeProduct = useCallback(
    (next: DocsProduct) => {
      if (next === 'boards') navigate('/prototypes/boards');
      else setProduct(next);
    },
    [navigate],
  );

  const togglePage = useCallback((id: string) => {
    setExpandedIds((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );
  }, []);

  const scene = useMemo<SceneId | undefined>(() => {
    if (shareOpen) return 'share';
    if (!openId) return 'space-home';
    return (Object.keys(SCENE_PAGE) as SceneId[]).find(
      (id) => id !== 'share' && SCENE_PAGE[id] === openId,
    );
  }, [openId, shareOpen]);

  const selectScene = useCallback(
    (id: SceneId) => {
      openPage(SCENE_PAGE[id]);
      if (id === 'share') setShareOpen(true);
    },
    [openPage],
  );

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
        onProductChange={changeProduct}
        openId={openId}
        onOpen={openPage}
        expandedIds={expandedIds}
        onTogglePage={togglePage}
        spaceOpen={spaceOpen}
        onToggleSpace={() => setSpaceOpen((open) => !open)}
        shareOpen={shareOpen}
        onShareOpenChange={setShareOpen}
      />
    </div>
  );
}
