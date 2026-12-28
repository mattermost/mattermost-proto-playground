import { useEffect, useState } from 'react';
import ImageOutlineIcon from '@mattermost/compass-icons/components/image-outline';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Spinner } from '@mattermost/compass-ui/components/spinner';
import { useOxide } from '../../OxideProvider';
import styles from './GatedImage.module.scss';

export interface GatedImageProps {
  src?: string;
  /** File name, used as alt text. */
  name: string;
  /** "2.4 MB": shown on the tap-to-load placeholder. */
  size?: string;
}

/**
 * Image attachment that obeys the `autoLoadImages` gate (adaptive-network):
 * on a good link it loads straight away; on a congested link, in Minimal
 * mode or offline it shows "Tap to load" until tapped (offline it can't
 * load at all).
 */
export default function GatedImage({ src, name, size }: GatedImageProps) {
  const { gates, posture } = useOxide();
  const [state, setState] = useState<'idle' | 'loading' | 'loaded'>(
    gates.autoLoadImages ? 'loaded' : 'idle',
  );

  useEffect(() => {
    if (gates.autoLoadImages) setState('loaded');
  }, [gates.autoLoadImages]);

  useEffect(() => {
    if (state !== 'loading') return;
    const id = window.setTimeout(() => setState('loaded'), 1400);
    return () => window.clearTimeout(id);
  }, [state]);

  if (state === 'loaded' && src) {
    return <img className={styles['gated-image']} src={src} alt={name} />;
  }

  const offline = posture === 'offline';
  return (
    <button
      type="button"
      className={styles['gated-image']}
      disabled={offline || state === 'loading'}
      onClick={() => setState('loading')}
      aria-label={
        offline ? `${name}, available when back online` : `Tap to load ${name}`
      }
    >
      {state === 'loading' ? (
        <Spinner size="24" />
      ) : (
        <>
          <Icon glyph={<ImageOutlineIcon />} size="28" />
          <span className={styles['gated-image__label']}>
            {offline ? 'Available when back online' : 'Tap to load'}
          </span>
          {size ? (
            <span className={styles['gated-image__size']}>{size}</span>
          ) : null}
        </>
      )}
    </button>
  );
}
