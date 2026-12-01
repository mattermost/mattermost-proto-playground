import { useMemo, useState } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import { Modal, ModalOverlay } from '@mattermost/compass-ui/components/modal';
import { SearchInput } from '@mattermost/compass-ui/components/search-input';
import {
  KIND_LABEL,
  canSeeItem,
  type Space,
  type SpaceItem,
} from '../spacesBasicData';
import { ItemGlyph } from './itemGlyph';
import styles from './BasicModals.module.scss';

export interface AddItemsModalProps {
  open: boolean;
  space: Space;
  spaces: Space[];
  items: SpaceItem[];
  viewer: string;
  onClose: () => void;
  onAdd: (ids: string[]) => void;
}

/**
 * Pick channels, page trees, boards and runs to put in a Space. You can only
 * add what you can open, and an item can sit in one Space at a time.
 */
export function AddItemsModal({
  open,
  space,
  spaces,
  items,
  viewer,
  onClose,
  onAdd,
}: AddItemsModalProps) {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string[]>([]);

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (
      items
        .filter((item) => item.spaceId !== space.id)
        .filter((item) => !term || item.name.toLowerCase().includes(term))
        .map((item) => {
          const parent = item.spaceId
            ? spaces.find((other) => other.id === item.spaceId)
            : undefined;
          const reason = !canSeeItem(item, viewer)
            ? "You can't open this, so you can't add it"
            : parent
              ? `Already in ${parent.name}`
              : undefined;
          return { item, reason };
        })
        // What you can add comes first.
        .sort((a, b) => Number(Boolean(a.reason)) - Number(Boolean(b.reason)))
    );
  }, [items, spaces, space.id, viewer, query]);

  const toggle = (id: string) =>
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((other) => other !== id) : [...prev, id],
    );

  const reset = () => {
    setQuery('');
    setPicked([]);
  };

  return (
    <ModalOverlay open={open} onClose={onClose} onExited={reset}>
      <Modal
        title={`Add to ${space.name}`}
        onClose={onClose}
        scrollable
        footer={
          <>
            <Button emphasis="tertiary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              emphasis="primary"
              disabled={picked.length === 0}
              onClick={() => onAdd(picked)}
            >
              {picked.length > 1 ? `Add ${picked.length} items` : 'Add'}
            </Button>
          </>
        }
      >
        <div className={styles['basic-modal']}>
          <p className={styles['basic-modal__intro']}>
            Adding something doesn’t change who can open it. People in this
            Space who can’t open an item won’t see it here.
          </p>
          <SearchInput
            aria-label="Find channels, pages, boards and runs"
            placeholder="Find channels, pages, boards and runs"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onClear={() => setQuery('')}
          />
          <div
            className={styles['basic-modal__list']}
            role="group"
            aria-label="Items you can add"
          >
            {rows.length === 0 ? (
              <p className={styles['basic-modal__empty']}>
                Nothing matches “{query}”
              </p>
            ) : (
              rows.map(({ item, reason }) => {
                const on = picked.includes(item.id);
                return (
                  <MenuItem
                    key={item.id}
                    label={item.name}
                    secondaryLabel={
                      reason ?? `${KIND_LABEL[item.kind].one} · ${item.detail}`
                    }
                    secondaryLabelPosition="below"
                    leadingVisual={<ItemGlyph item={item} />}
                    trailingElement={on}
                    aria-pressed={on}
                    disabled={Boolean(reason)}
                    onClick={() => toggle(item.id)}
                  />
                );
              })
            )}
          </div>
        </div>
      </Modal>
    </ModalOverlay>
  );
}
