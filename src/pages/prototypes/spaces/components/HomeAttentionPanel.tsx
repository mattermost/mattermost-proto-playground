import type { ReactNode } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Tag } from '@mattermost/compass-ui/components/tag';
import AlertOutlineIcon from '@mattermost/compass-icons/components/alert-outline';
import AtIcon from '@mattermost/compass-icons/components/at';
import CheckboxMarkedCircleOutlineIcon from '@mattermost/compass-icons/components/checkbox-marked-circle-outline';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import type { AttentionKind, HomeAttentionItem } from '../homeAttention';
import shared from '../Spaces.module.scss';
import styles from './HomeAttentionPanel.module.scss';

const KIND: Record<
  AttentionKind,
  { glyph: ReactNode; tile: 'danger' | 'info' | 'warning' }
> = {
  'off-track': { glyph: <AlertOutlineIcon />, tile: 'danger' },
  mention: { glyph: <AtIcon />, tile: 'info' },
  assigned: { glyph: <CheckboxMarkedCircleOutlineIcon />, tile: 'warning' },
  agent: { glyph: <CreationOutlineIcon />, tile: 'info' },
};

/**
 * The few things that most need the person's attention, pulled from across
 * the workspace: urgent mentions, new assignments, an operation off track.
 */
export function HomeAttentionPanel({
  items,
  onOpen,
}: {
  items: HomeAttentionItem[];
  onOpen: (item: HomeAttentionItem) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section
      className={shared['spaces__panel']}
      aria-labelledby="home-attention-title"
    >
      <div className={shared['spaces__panel-header']}>
        <h2 id="home-attention-title" className={shared['spaces__panel-title']}>
          Needs your attention
        </h2>
        <Tag label={String(items.length)} type="danger" size="x-small" />
        <span className={shared['spaces__panel-aside']}>
          Across the workspace
        </span>
      </div>
      <ul className={shared['spaces__list']}>
        {items.map((item) => (
          <li key={item.id} className={shared['spaces__row']}>
            <span
              className={`${shared['spaces__icon-tile']} ${shared[`spaces__icon-tile--${KIND[item.kind].tile}`]}`}
              aria-hidden
            >
              <Icon glyph={KIND[item.kind].glyph} size="20" />
            </span>
            <div className={shared['spaces__row-main']}>
              <span
                className={`${shared['spaces__row-title']} ${styles['home-attention__title']}`}
                title={item.title}
              >
                {item.title}
              </span>
              <span className={shared['spaces__row-meta']}>{item.detail}</span>
              <span className={shared['spaces__row-meta']}>{item.source}</span>
            </div>
            <div className={shared['spaces__row-end']}>
              <Button
                emphasis="tertiary"
                size="small"
                onClick={() => onOpen(item)}
              >
                {item.action}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
