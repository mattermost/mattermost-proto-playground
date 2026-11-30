import type { ReactNode } from 'react';
import { SpaceItemHeader } from './SpaceItemHeader';
import styles from './SpaceChildHeader.module.scss';

export interface SpaceChildHeaderProps {
  spaceName: string;
  glyph: ReactNode;
  title: string;
  meta?: string;
  /** Actions at the right of the header. */
  aside?: ReactNode;
  onOpenSpace: () => void;
}

/**
 * The shared item header, then a line of detail. It
 * points back to the Space but does not repeat the Space's status or phases.
 */
export function SpaceChildHeader({
  spaceName,
  glyph,
  title,
  meta,
  aside,
  onOpenSpace,
}: SpaceChildHeaderProps) {
  return (
    <>
      <SpaceItemHeader
        glyph={glyph}
        title={title}
        spaceName={spaceName}
        onOpenSpace={onOpenSpace}
        actions={aside}
      />
      {meta ? (
        <p className={styles['space-child-header__meta']}>{meta}</p>
      ) : null}
    </>
  );
}
