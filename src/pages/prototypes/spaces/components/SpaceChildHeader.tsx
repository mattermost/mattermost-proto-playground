import type { ReactNode } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import styles from './SpaceChildHeader.module.scss';

export interface SpaceChildHeaderProps {
  spaceName: string;
  /** Board, Playbook run… */
  kind: string;
  title: string;
  meta?: string;
  /** Actions at the right of the title. */
  aside?: ReactNode;
  onOpenSpace: () => void;
}

/**
 * Header for an object that belongs to a Space (a board, a run). It points
 * back to the Space but does not repeat the Space's status or phases: those
 * describe the Space, not this object.
 */
export function SpaceChildHeader({
  spaceName,
  kind,
  title,
  meta,
  aside,
  onOpenSpace,
}: SpaceChildHeaderProps) {
  return (
    <header className={styles['space-child-header']}>
      <nav
        className={styles['space-child-header__crumbs']}
        aria-label="Breadcrumb"
      >
        <Button
          emphasis="link"
          size="small"
          leadingIcon={<Icon glyph={<LayersOutlineIcon />} />}
          onClick={onOpenSpace}
        >
          {spaceName}
        </Button>
        <Icon glyph={<ChevronRightIcon />} size="12" />
        <span className={styles['space-child-header__kind']}>{kind}</span>
      </nav>
      <div className={styles['space-child-header__title-row']}>
        <h1 className={styles['space-child-header__title']}>{title}</h1>
        {aside ? (
          <div className={styles['space-child-header__aside']}>{aside}</div>
        ) : null}
      </div>
      {meta ? (
        <p className={styles['space-child-header__meta']}>{meta}</p>
      ) : null}
    </header>
  );
}
