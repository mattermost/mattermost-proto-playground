import { createPortal } from 'react-dom';
import CheckIcon from '@mattermost/compass-icons/components/check';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import ServerVariantIcon from '@mattermost/compass-icons/components/server-variant';
import { useOverlayRoot } from '@mattermost/compass-proto';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { cx } from '../../utils/cx';
import { useOverlaySurface } from '../../utils/useOverlaySurface';
import styles from './ServersDrawer.module.scss';

export interface ServersDrawerServer {
  id: string;
  name: string;
  host: string;
  signedIn?: boolean;
}

export interface ServersDrawerProps {
  open: boolean;
  onClose: () => void;
  servers: ServersDrawerServer[];
  currentId: string;
  onSelect?: (id: string) => void;
  /** Shows the "Add a server" footer (hidden when MDM locks servers). */
  onAdd?: () => void;
}

/**
 * "Your servers" left drawer (ServerSwitcherDrawerSheet.kt): 320 wide on the
 * sidebar colour, covering the tab bar, with a Done pill, server rows and an
 * "Add a server" footer. Never a bottom sheet.
 */
export default function ServersDrawer({
  open,
  onClose,
  servers,
  currentId,
  onSelect,
  onAdd,
}: ServersDrawerProps) {
  const root = useOverlayRoot();
  const { rendered, exiting, surfaceRef } = useOverlaySurface(open, onClose);

  if (!rendered || !root) return null;

  return createPortal(
    <div
      className={cx(
        styles['servers-drawer'],
        exiting && styles['servers-drawer--exiting'],
      )}
    >
      <div
        className={styles['servers-drawer__scrim']}
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={surfaceRef}
        className={styles['servers-drawer__panel']}
        role="dialog"
        aria-modal="true"
        aria-label="Your servers"
        tabIndex={-1}
      >
        <div className={styles['servers-drawer__header']}>
          <button
            type="button"
            className={styles['servers-drawer__done']}
            onClick={onClose}
          >
            Done
          </button>
          <h2 className={styles['servers-drawer__title']}>Your servers</h2>
        </div>
        <Scrollbar
          className={styles['servers-drawer__scroll']}
          color="--sidebar-text-rgb"
        >
          {servers.map((server) => {
            const current = server.id === currentId;
            return (
              <button
                key={server.id}
                type="button"
                className={styles['servers-drawer__row']}
                aria-current={current ? 'true' : undefined}
                onClick={() => onSelect?.(server.id)}
              >
                <span className={styles['servers-drawer__tile']}>
                  <Icon glyph={<ServerVariantIcon />} size="20" />
                </span>
                <span className={styles['servers-drawer__text']}>
                  <span className={styles['servers-drawer__name']}>
                    {server.name}
                  </span>
                  <span className={styles['servers-drawer__host']}>
                    {server.host}
                    {server.signedIn === false ? ' · Signed out' : ''}
                  </span>
                </span>
                {current ? (
                  <Icon
                    className={styles['servers-drawer__check']}
                    glyph={<CheckIcon />}
                    size="16"
                  />
                ) : null}
              </button>
            );
          })}
          {onAdd ? (
            <button
              type="button"
              className={styles['servers-drawer__add']}
              onClick={onAdd}
            >
              <Icon glyph={<PlusIcon />} size="20" />
              Add a server
            </button>
          ) : null}
        </Scrollbar>
      </div>
    </div>,
    root,
  );
}
