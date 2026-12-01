import {
  ChannelHeader,
  Message,
  messageStyles,
} from '@mattermost/compass-proto';
import { EmptyState } from '@mattermost/compass-ui/components/empty-state';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import FileTextOutlineIcon from '@mattermost/compass-icons/components/file-text-outline';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import { ItemGlyph } from '../components/itemGlyph';
import {
  KIND_LABEL,
  person,
  type Activity,
  type Space,
  type SpaceItem,
} from '../spacesBasicData';
import styles from './ItemScene.module.scss';

const PRODUCT: Record<SpaceItem['kind'], string> = {
  channel: 'Channels',
  pages: 'Pages',
  board: 'Boards',
  run: 'Playbooks',
};

export interface ItemSceneProps {
  item: SpaceItem;
  space?: Space;
  activity: Activity[];
  onOpenSpace: (id: string) => void;
}

/**
 * Something inside a Space, opened from the sidebar or the overview. A strip
 * on top says which Space it belongs to. The item itself is a stand-in: the
 * real one opens in its own product.
 */
export default function ItemScene({
  item,
  space,
  activity,
  onOpenSpace,
}: ItemSceneProps) {
  const strip = space ? (
    <div className={styles['item-scene__strip']}>
      <Icon glyph={<LayersOutlineIcon />} size="16" />
      <span>Part of</span>
      <button
        type="button"
        className={styles['item-scene__space-link']}
        onClick={() => onOpenSpace(space.id)}
      >
        {space.name}
      </button>
    </div>
  ) : null;

  if (item.kind === 'channel') {
    const posts = activity.filter((entry) => entry.itemId === item.id);
    return (
      <div className={styles['item-scene']}>
        <ChannelHeader
          type="channel"
          name={item.name}
          description={space ? `Part of ${space.name}` : undefined}
          memberCount={item.access.length}
        />
        {strip}
        <Scrollbar className={styles['item-scene__scroll']}>
          <div className={styles['item-scene__posts']}>
            {posts.length === 0 ? (
              <p className={styles['item-scene__quiet']}>
                No new messages in this stand-in channel.
              </p>
            ) : (
              posts.map((entry) => {
                const who = person(entry.by);
                return (
                  <Message
                    key={entry.id}
                    avatarSrc={who.avatar}
                    avatarAlt={who.name}
                    username={who.name}
                    timestamp={entry.at}
                    showMessageActions={false}
                  >
                    <p className={messageStyles['message__body-text']}>
                      {sentence(entry.text)}
                    </p>
                  </Message>
                );
              })
            )}
          </div>
        </Scrollbar>
      </div>
    );
  }

  return (
    <div className={styles['item-scene']}>
      <div className={styles['item-scene__header']}>
        <ItemGlyph item={item} />
        <h1 className={styles['item-scene__title']}>{item.name}</h1>
        <span className={styles['item-scene__kind']}>
          {KIND_LABEL[item.kind].one} · {item.detail}
        </span>
      </div>
      {strip}
      <Scrollbar className={styles['item-scene__scroll']}>
        {item.kind === 'pages' && item.pages ? (
          <div className={styles['item-scene__pages']}>
            <nav
              className={styles['item-scene__tree']}
              aria-label={`${item.name} pages`}
            >
              {item.pages.map((page, index) => (
                <MenuItem
                  key={page}
                  className={
                    page.startsWith('  ')
                      ? styles['item-scene__page--nested']
                      : undefined
                  }
                  label={page.trim()}
                  leadingVisual={<Icon glyph={<FileTextOutlineIcon />} />}
                  active={index === 0}
                />
              ))}
            </nav>
            <article className={styles['item-scene__page']}>
              <h2 className={styles['item-scene__page-title']}>
                {item.pages[0]!.trim()}
              </h2>
              <p className={styles['item-scene__quiet']}>
                Stand-in page. In the product, this page tree is what Docs calls
                a space today. Inside a Space it’s one item, with its own
                access.
              </p>
            </article>
          </div>
        ) : (
          <EmptyState
            className={styles['item-scene__empty']}
            title={`${item.name} opens in ${PRODUCT[item.kind]}`}
            titleLevel={2}
            description="This prototype stops at the Space. The item keeps its own page, people and access."
          />
        )}
      </Scrollbar>
    </div>
  );
}

const sentence = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1) + '.';
