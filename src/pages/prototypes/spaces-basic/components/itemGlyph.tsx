import {
  BookOpenVariantOutlineIcon,
  BullseyeArrowIcon,
} from '@mattermost/compass-proto';
import { Icon, type IconSize } from '@mattermost/compass-ui/components/icon';
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import LockIcon from '@mattermost/compass-icons/components/lock';
import PlayOutlineIcon from '@mattermost/compass-icons/components/play-outline';
import type { SpaceItem } from '../spacesBasicData';

/** The glyph for an item, wrapped in Icon. Channels use public / private. */
export function ItemGlyph({
  item,
  size,
}: {
  item: SpaceItem;
  size?: IconSize;
}) {
  switch (item.kind) {
    case 'channel':
      return (
        <Icon glyph={item.private ? <LockIcon /> : <GlobeIcon />} size={size} />
      );
    case 'pages':
      return <Icon glyph={<BookOpenVariantOutlineIcon />} size={size} />;
    case 'board':
      return <Icon glyph={<BullseyeArrowIcon />} size={size} />;
    case 'run':
      // Playbooks marks runs with a play glyph in its sidebar.
      return <Icon glyph={<PlayOutlineIcon />} size={size} />;
  }
}
