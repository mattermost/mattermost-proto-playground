import { useMemo } from 'react';
import BookOutlineIcon from '@mattermost/compass-icons/components/book-outline';
import FileTextOutlineIcon from '@mattermost/compass-icons/components/file-text-outline';
import ProductBoardsIcon from '@mattermost/compass-icons/components/product-boards';
import ProductChannelsIcon from '@mattermost/compass-icons/components/product-channels';
import { EmptyState } from '@mattermost/compass-ui/components/empty-state';
import { Icon } from '@mattermost/compass-ui/components/icon';
import {
  ChannelHeader,
  ChannelsSidebar,
  ChannelsSidebarAddButton,
  CONFLUX_PAGES,
  CONFLUX_SPACE,
  ConfluxPageTree,
  CONFLUX_PEOPLE,
  ConfluxPageView,
  ConfluxShareModal,
  ConfluxSpaceToggle,
  confluxPageById,
  confluxSpacePages,
  createAvatarRegistry,
  ProductRail,
  ProductRailTeamButton,
  ProductShell,
  type ChannelsSidebarModel,
  type ProductRailItemData,
  type ProductRailTeam,
} from '@mattermost/compass-proto';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import { HOME_PAGE_ID } from '../conflux.scenes';
import styles from '../Conflux.module.scss';

/** Products in the rail; only Docs is built in this prototype. */
export type DocsProduct = 'channels' | 'boards' | 'docs';

// The webapp rail: product glyphs at 20px in a 36px tile.
const PRODUCTS: (ProductRailItemData & { id: DocsProduct })[] = [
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

const TREE_ID = 'conflux-space-tree';

/** The space with its home page set, as "Set as space home" leaves it. */
const SPACE = { ...CONFLUX_SPACE, homePageId: HOME_PAGE_ID };
const HOME_PAGE = confluxPageById(CONFLUX_PAGES, HOME_PAGE_ID)!;
// The home page leaves the tree and its sub-pages move up, as in the plugin.
const TREE_PAGES = confluxSpacePages(CONFLUX_PAGES, HOME_PAGE_ID);

// compass-proto doesn't bundle images: map the fixture people to their photos.
const AVATARS = createAvatarRegistry(
  import.meta.glob('@/assets/avatars/*.png', {
    eager: true,
    import: 'default',
  }) as Record<string, string>,
);

type Props = {
  product: DocsProduct;
  onProductChange: (product: DocsProduct) => void;
  /** The open page; `undefined` shows the space's home page. */
  openId: string | undefined;
  onOpen: (id: string | undefined) => void;
  expandedIds: string[];
  onTogglePage: (id: string) => void;
  /** The space's page tree is shown under its row. */
  spaceOpen: boolean;
  onToggleSpace: () => void;
  /** The open page's share modal. */
  shareOpen: boolean;
  onShareOpenChange: (open: boolean) => void;
};

/**
 * The desktop webapp with Docs selected in the product rail: the sidebar lists
 * the team's spaces with the open space's page tree, and the centre channel
 * shows the space home or the open page under the space's channel header.
 */
export function DocsScene({
  product,
  onProductChange,
  openId,
  onOpen,
  expandedIds,
  onTogglePage,
  spaceOpen,
  onToggleSpace,
  shareOpen,
  onShareOpenChange,
}: Props) {
  const page = confluxPageById(CONFLUX_PAGES, openId);
  // The page the share modal acts on: the open page, or the home page.
  const shownPage = page ?? HOME_PAGE;

  const sidebarModel = useMemo<ChannelsSidebarModel>(
    () => ({
      topGroupItems: [{ name: 'Threads', leadingVisual: 'threads' }],
      groups: [
        {
          key: 'spaces',
          category: { label: 'SPACES', showChevron: true },
          items: [
            {
              name: CONFLUX_SPACE.name,
              active: !page,
              customLeadingVisual: <Icon glyph={<BookOutlineIcon />} />,
              actions: (
                <ConfluxSpaceToggle
                  name={CONFLUX_SPACE.name}
                  expanded={spaceOpen}
                  controlsId={TREE_ID}
                  onToggle={onToggleSpace}
                />
              ),
              actionsReveal: 'always',
              onClick: () => onOpen(undefined),
              // Stays mounted so the collapse animates; collapsed, it is hidden
              // from assistive technology and out of the tab order.
              children: (
                <div
                  id={TREE_ID}
                  className={`${styles['conflux__space-tree']}${
                    spaceOpen
                      ? ` ${styles['conflux__space-tree--expanded']}`
                      : ''
                  }`}
                  aria-hidden={!spaceOpen}
                  inert={!spaceOpen}
                >
                  <div className={styles['conflux__space-tree-inner']}>
                    <ConfluxPageTree
                      label={CONFLUX_SPACE.name}
                      pages={TREE_PAGES}
                      activeId={page?.id}
                      expandedIds={expandedIds}
                      onToggle={onTogglePage}
                      onOpen={onOpen}
                    />
                  </div>
                </div>
              ),
            },
          ],
          footer: <ChannelsSidebarAddButton label="Add Spaces" />,
        },
      ],
    }),
    [page, spaceOpen, expandedIds, onOpen, onTogglePage, onToggleSpace],
  );

  const isDocs = product === 'docs';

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
          onSelect={(id) => onProductChange(id as DocsProduct)}
        />
      }
      // Rendered in the shell so its scrim stays inside the app frame.
      overlay={
        <ConfluxShareModal
          open={shareOpen}
          pageTitle={shownPage.title}
          people={CONFLUX_PEOPLE}
          avatars={AVATARS}
          onClose={() => onShareOpenChange(false)}
        />
      }
      sidebar={
        isDocs ? (
          <ChannelsSidebar
            teamName="Mattermost"
            showFilter
            model={sidebarModel}
          />
        ) : undefined
      }
    >
      {isDocs ? (
        <div className={styles['conflux__center']}>
          <ChannelHeader
            type="channel"
            name={CONFLUX_SPACE.name}
            memberCount={CONFLUX_SPACE.memberCount}
            // A space channel has no call button in the plugin; `false`
            // suppresses the default one (`null` would fall back to it).
            callButton={false}
            // Core shows these for a space channel with no header text.
            headerPlaceholder
            onPopoutClick={() => {}}
          />
          <div className={styles['conflux__content']}>
            {page ? (
              <ConfluxPageView
                key={page.id}
                page={page}
                pages={CONFLUX_PAGES}
                space={SPACE}
                onHome={() => onOpen(undefined)}
                onOpen={onOpen}
                onShare={() => onShareOpenChange(true)}
              />
            ) : (
              // The space's home page: the space's hero over the page, under
              // the page bar. Shared "Can view" like the user's live spaces,
              // so it has no formatting toolbar.
              <ConfluxPageView
                key={HOME_PAGE.id}
                page={HOME_PAGE}
                pages={CONFLUX_PAGES}
                space={SPACE}
                home
                canEdit={false}
                onHome={() => onOpen(undefined)}
                onOpen={onOpen}
                onShare={() => onShareOpenChange(true)}
              />
            )}
          </div>
        </div>
      ) : (
        <div className={styles['conflux__placeholder']}>
          <EmptyState
            title="Only Docs is part of this prototype"
            description="Select Docs in the product rail to open the Product Handbook space."
          />
        </div>
      )}
    </ProductShell>
  );
}
