import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SceneSwitcher from '@/components/navigation/SceneSwitcher/SceneSwitcher';
import { usePrototypeChrome } from '@/contexts/PrototypeChromeContext';
import {
  SCENE_CARD_ID,
  SCENE_VIEW,
  SCENES,
  type SceneId,
} from './boards.scenes';
import { BoardScene, type BoardsProduct } from './scenes/BoardScene';
import styles from './Boards.module.scss';

/**
 * Boards prototype: the Project Tasks board in the desktop webapp. The
 * orchestrator keeps the product, the open view and the open card, so the
 * scene switcher and the board's own tabs and cards stay in step.
 */
export default function Boards() {
  const { setCenterSlot } = usePrototypeChrome();
  const navigate = useNavigate();
  const [product, setProduct] = useState<BoardsProduct>('boards');
  const [viewId, setViewId] = useState(SCENE_VIEW.kanban);
  const [openCardId, setOpenCardId] = useState<string | null>(null);
  // The card shown in the right-hand sidebar ("Open in sidebar"); `null` for none.
  const [sidebarCardId, setSidebarCardId] = useState<string | null>(null);

  const scene = useMemo<SceneId | undefined>(() => {
    if (openCardId) return 'card';
    if (sidebarCardId) return 'sidebar';
    return (Object.keys(SCENE_VIEW) as SceneId[]).find(
      (id) => id !== 'card' && id !== 'sidebar' && SCENE_VIEW[id] === viewId,
    );
  }, [viewId, openCardId, sidebarCardId]);

  // Docs is its own prototype (Conflux), so the rail opens its URL. Channels has
  // none and stays here with an empty state.
  const changeProduct = useCallback(
    (next: BoardsProduct) => {
      if (next === 'docs') navigate('/prototypes/conflux');
      else setProduct(next);
    },
    [navigate],
  );

  const selectScene = useCallback((id: SceneId) => {
    setProduct('boards');
    setViewId(SCENE_VIEW[id]);
    setOpenCardId(id === 'card' ? SCENE_CARD_ID : null);
    setSidebarCardId(id === 'sidebar' ? SCENE_CARD_ID : null);
  }, []);

  useEffect(() => {
    setCenterSlot(
      <SceneSwitcher
        scenes={SCENES}
        activeId={scene ?? ''}
        onChange={(id) => selectScene(id as SceneId)}
        ariaLabel="Boards entry points"
      />,
    );
    return () => setCenterSlot(null);
  }, [scene, selectScene, setCenterSlot]);

  return (
    <div className={styles['boards']}>
      <BoardScene
        product={product}
        onProductChange={changeProduct}
        viewId={viewId}
        onViewChange={setViewId}
        openCardId={openCardId}
        onOpenCardChange={setOpenCardId}
        sidebarCardId={sidebarCardId}
        onSidebarCardChange={setSidebarCardId}
      />
    </div>
  );
}
