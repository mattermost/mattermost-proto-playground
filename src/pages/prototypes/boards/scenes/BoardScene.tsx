import { useMemo } from 'react';
import FileTextOutlineIcon from '@mattermost/compass-icons/components/file-text-outline';
import ProductBoardsIcon from '@mattermost/compass-icons/components/product-boards';
import ProductChannelsIcon from '@mattermost/compass-icons/components/product-channels';
import { EmptyState } from '@mattermost/compass-ui/components/empty-state';
import { Icon } from '@mattermost/compass-ui/components/icon';
import {
  BOARDS_ME,
  BOARDS_PEOPLE,
  BOARDS_TODAY,
  BoardsBoardView,
  BoardsCardSidebar,
  ChannelHeader,
  ChannelsSidebar,
  ChannelsSidebarAddButton,
  createAvatarRegistry,
  ProductRail,
  ProductRailTeamButton,
  ProductShell,
  type ChannelsSidebarModel,
  type ProductRailItemData,
  type ProductRailTeam,
  useBoardsAttributes,
} from '@mattermost/compass-proto';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import { BOARDS_PROTOTYPE_BOARD } from '../boardsData';
import styles from '../Boards.module.scss';

/** Products in the rail; only Boards is built in this prototype. */
export type BoardsProduct = 'channels' | 'boards' | 'docs';

// The webapp rail: product glyphs at 20px in a 36px tile.
const PRODUCTS: (ProductRailItemData & { id: BoardsProduct })[] = [
  {
    id: 'channels',
    label: 'Channels',
    icon: <ProductChannelsIcon size={20} />,
  },
  { id: 'boards', label: 'Boards', icon: <ProductBoardsIcon size={20} /> },
  { id: 'docs', label: 'Docs', icon: <FileTextOutlineIcon size={20} /> },
];

// Two teams, so the rail's team button shows the stacked card behind the current team.
const TEAMS: ProductRailTeam[] = [
  { id: 'mattermost', name: 'Mattermost', initials: 'MA' },
  { id: 'design', name: 'Design', initials: 'DE' },
];

// compass-proto doesn't bundle images: map the fixture people to their photos.
const AVATARS = createAvatarRegistry(
  import.meta.glob('@/assets/avatars/*.png', {
    eager: true,
    import: 'default',
  }) as Record<string, string>,
);

type Props = {
  product: BoardsProduct;
  onProductChange: (product: BoardsProduct) => void;
  viewId: string;
  onViewChange: (viewId: string) => void;
  /** The open card; `null` for none. */
  openCardId: string | null;
  onOpenCardChange: (cardId: string | null) => void;
  /** The card in the right-hand sidebar; `null` for none. */
  sidebarCardId: string | null;
  onSidebarCardChange: (cardId: string | null) => void;
};

/**
 * The desktop webapp with Boards selected in the product rail: the sidebar
 * lists the team's boards, and the centre channel shows the board under its
 * channel header.
 */
export function BoardScene({
  product,
  onProductChange,
  viewId,
  onViewChange,
  openCardId,
  onOpenCardChange,
  sidebarCardId,
  onSidebarCardChange,
}: Props) {
  // One instance for the modal and the sidebar, so an attribute added in one
  // shows in the other. Added attributes last until the page reloads.
  const { board, addAttribute, renameAttribute } = useBoardsAttributes(
    BOARDS_PROTOTYPE_BOARD,
  );

  const sidebarModel = useMemo<ChannelsSidebarModel>(
    () => ({
      topGroupItems: [{ name: 'Threads', leadingVisual: 'threads' }],
      groups: [
        {
          key: 'boards',
          category: { label: 'BOARDS', showChevron: true },
          items: [
            {
              name: board.name,
              active: true,
              customLeadingVisual: <Icon glyph={<ProductBoardsIcon />} />,
            },
          ],
          footer: <ChannelsSidebarAddButton label="Add Boards" />,
        },
      ],
    }),
    [board.name],
  );

  const isBoards = product === 'boards';
  const sidebarCard = isBoards
    ? board.cards.find((card) => card.id === sidebarCardId)
    : undefined;

  return (
    <ProductShell
      // The webapp keeps the Channels header (search, mentions, saved) in every product.
      product="channels"
      userAvatarSrc={avatarLeonard}
      userAvatarAlt="Leonard Riley"
      globalHeaderProps={{ siteName: 'Mattermost' }}
      productRail={
        <ProductRail
          header={
            <ProductRailTeamButton teams={TEAMS} activeTeamId="mattermost" />
          }
          items={PRODUCTS}
          activeId={product}
          onSelect={(id) => onProductChange(id as BoardsProduct)}
        />
      }
      trailing={
        sidebarCard && (
          <BoardsCardSidebar
            card={sidebarCard}
            boardName={board.name}
            fields={board.fields}
            people={BOARDS_PEOPLE}
            me={BOARDS_ME}
            avatars={AVATARS}
            onClose={() => onSidebarCardChange(null)}
            onOpenInModal={() => {
              onSidebarCardChange(null);
              onOpenCardChange(sidebarCard.id);
            }}
            onAddAttribute={addAttribute}
            onRenameAttribute={renameAttribute}
          />
        )
      }
      sidebar={
        isBoards ? (
          <ChannelsSidebar
            teamName="Mattermost"
            showFilter
            filterPlaceholder="Find board"
            model={sidebarModel}
          />
        ) : undefined
      }
    >
      {isBoards ? (
        <div className={styles['boards__center']}>
          <ChannelHeader
            type="channel"
            name={board.name}
            memberCount={1}
            // A board channel has no call button in the plugin; `false`
            // suppresses the default one (`null` would fall back to it).
            callButton={false}
            className={styles['boards__header']}
            onPopoutClick={() => {}}
          />
          <div className={styles['boards__content']}>
            <BoardsBoardView
              board={board}
              activeViewId={viewId}
              onViewChange={onViewChange}
              openCardId={openCardId}
              onOpenCardChange={onOpenCardChange}
              onOpenCardInSidebar={onSidebarCardChange}
              onAddAttribute={addAttribute}
              onRenameAttribute={renameAttribute}
              // Full screen covers the playground's own top bar; the prototype leaves it out.
              canFullScreen={false}
              today={BOARDS_TODAY}
              people={BOARDS_PEOPLE}
              me={BOARDS_ME}
              avatars={AVATARS}
            />
          </div>
        </div>
      ) : (
        <div className={styles['boards__placeholder']}>
          <EmptyState
            title="Only Boards is part of this prototype"
            description="Select Boards in the product rail to open the Project Tasks board."
          />
        </div>
      )}
    </ProductShell>
  );
}
