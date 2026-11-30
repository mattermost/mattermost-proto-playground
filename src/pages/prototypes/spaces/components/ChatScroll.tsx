import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import styles from './ChatScroll.module.scss';

/**
 * A chat room's scroll area: content sits at the bottom when there is little
 * of it, and the view stays on the newest line. `watch` changes whenever new
 * content arrives.
 */
export function ChatScroll({
  children,
  className,
  bodyClassName,
  watch,
}: {
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  watch?: unknown;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [watch]);
  return (
    <Scrollbar className={className}>
      <div className={`${styles['chat-scroll__body']} ${bodyClassName ?? ''}`}>
        {children}
        <div ref={endRef} />
      </div>
    </Scrollbar>
  );
}
