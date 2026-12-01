import type { ReactNode } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Tag, type TagType } from '@mattermost/compass-ui/components/tag';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import styles from './CompactHeader.module.scss';

export interface CompactHeaderProps {
  /** Shown once the full header has scrolled away. */
  visible: boolean;
  title: string;
  status?: { label: string; type: TagType };
  phase?: string;
  lead?: string;
  /** Actions at the right, e.g. Edit dashboard. */
  aside?: ReactNode;
  /** The scroll area. The bar sits over its top edge. */
  children: ReactNode;
}

/**
 * A one-line Space header that slides in over the top of the dashboard when
 * the full header scrolls out of view: title, status, current phase, lead.
 */
export function CompactHeader({
  visible,
  title,
  status,
  phase,
  lead,
  aside,
  children,
}: CompactHeaderProps) {
  return (
    <div className={styles['compact-header']}>
      <div
        className={`${styles['compact-header__bar']} ${
          visible ? styles['compact-header__bar--visible'] : ''
        }`}
        aria-hidden={!visible}
        inert={!visible}
      >
        <Icon glyph={<LayersOutlineIcon />} size="16" />
        <span className={styles['compact-header__title']}>{title}</span>
        {status ? (
          <Tag label={status.label} type={status.type} size="x-small" />
        ) : null}
        {phase ? (
          <span className={styles['compact-header__fact']}>
            Phase <strong>{phase}</strong>
          </span>
        ) : null}
        {lead ? (
          <span className={styles['compact-header__fact']}>
            Lead <strong>{lead}</strong>
          </span>
        ) : null}
        {aside ? (
          <span className={styles['compact-header__aside']}>{aside}</span>
        ) : null}
      </div>
      {children}
    </div>
  );
}
