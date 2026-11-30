import type { ReactNode } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import styles from './SpaceItemHeader.module.scss';

export interface SpaceItemHeaderProps {
  /** The object's glyph: run, board, page, agents. */
  glyph: ReactNode;
  title: string;
  /** The Space this object belongs to, shown beside the title. */
  spaceName: string;
  onOpenSpace: () => void;
  /** Tags and menus that sit right after the title. */
  children?: ReactNode;
  /** Actions at the right edge. */
  actions?: ReactNode;
}

/**
 * The header for every object in a Space that is not a channel: the same
 * 56px bar as the channel header, with the object's glyph,
 * its title, and its actions at the right.
 */
export function SpaceItemHeader({
  glyph,
  title,
  spaceName,
  onOpenSpace,
  children,
  actions,
}: SpaceItemHeaderProps) {
  return (
    <header className={styles['space-item-header']}>
      <Icon
        className={styles['space-item-header__glyph']}
        glyph={glyph}
        size="16"
      />
      <h1 className={styles['space-item-header__title']}>{title}</h1>
      {children}
      <Button
        className={styles['space-item-header__space']}
        emphasis="link"
        size="small"
        leadingIcon={<Icon glyph={<LayersOutlineIcon />} />}
        onClick={onOpenSpace}
      >
        {spaceName}
      </Button>
      {actions ? (
        <div className={styles['space-item-header__actions']}>{actions}</div>
      ) : null}
    </header>
  );
}
