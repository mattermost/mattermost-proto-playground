import { useCallback, useEffect, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Tooltip } from '@mattermost/compass-ui/components/tooltip';
import {
  UserAvatarGroup,
  type UserAvatarGroupProps,
} from '@mattermost/compass-ui/components/user-avatar-group';
import styles from './PortalAvatarGroup.module.scss';

const ITEM = "[class*='user-avatar-group__item']";

interface ActiveTip {
  label: string;
  x: number;
  y: number;
}

/**
 * Compass `UserAvatarGroup` with its hover tooltips moved to `document.body`.
 * The group draws each tooltip inside its own avatar, so any ancestor with
 * `overflow: hidden` (the call widget frame) clips it. The group's own tooltip
 * layer is hidden and the host renders the same `Tooltip` in a portal instead,
 * positioned from the hovered avatar.
 */
export function PortalAvatarGroup(props: UserAvatarGroupProps) {
  const { avatars, max = 3 } = props;
  const [tip, setTip] = useState<ActiveTip | null>(null);

  const onOver = useCallback(
    (e: PointerEvent) => {
      const item = (e.target as Element).closest(ITEM);
      if (!item?.parentElement) return;
      const index = Array.from(item.parentElement.children).indexOf(item);
      const hidden = avatars.slice(max);
      const label =
        index < max
          ? avatars[index]?.name
          : hidden.length <= 3
            ? hidden.map((a) => a.name).join(', ')
            : `${hidden
                .slice(0, 2)
                .map((a) => a.name)
                .join(', ')}, +${hidden.length - 2} more`;
      if (!label) return;
      const r = item.getBoundingClientRect();
      setTip({ label, x: r.left + r.width / 2, y: r.top });
    },
    [avatars, max],
  );

  // Escape dismisses the tooltip without moving the pointer.
  useEffect(() => {
    if (!tip) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTip(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [tip]);

  return (
    <span
      className={styles['portal-avatar-group']}
      onPointerOver={onOver}
      onPointerLeave={() => setTip(null)}
    >
      <UserAvatarGroup {...props} />
      {tip &&
        createPortal(
          <div
            className={styles['portal-avatar-group__tip']}
            style={{ left: tip.x, top: tip.y }}
            role="presentation"
          >
            <Tooltip arrow="bottom" label={tip.label} />
          </div>,
          document.body,
        )}
    </span>
  );
}
