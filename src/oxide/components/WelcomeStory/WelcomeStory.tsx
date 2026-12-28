import { useEffect, useRef, useState } from 'react';
import { OXIDE_WELCOME_PAGES, type WelcomePage } from './welcomePages';
import styles from './WelcomeStory.module.scss';

/** Dwell per page before the story moves on. */
const DWELL_MS = 7000;

export interface WelcomeStoryProps {
  /** Pages to show; defaults to Oxide's four. */
  pages?: WelcomePage[];
  /** Pauses auto-advance (e.g. while a sheet covers the screen). */
  paused?: boolean;
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Welcome story: one illustration, title and body per page, story segments
 * underneath that fill over the dwell, looping after the last page. Tapping
 * a segment jumps there and restarts the timer. No auto-advance under
 * reduced motion.
 */
export default function WelcomeStory({
  pages = OXIDE_WELCOME_PAGES,
  paused = false,
}: WelcomeStoryProps) {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const startRef = useRef(0);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    startRef.current = performance.now();
    setProgress(0);
  }, [index]);

  useEffect(() => {
    if (paused || reduced) return;
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - startRef.current) / DWELL_MS);
      setProgress(p);
      if (p >= 1) {
        setIndex((i) => (i + 1) % pages.length);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [index, pages.length, paused, reduced]);

  const page = pages[index];

  return (
    <div className={styles['welcome-story']}>
      <div
        className={styles['welcome-story__pages']}
        role="group"
        aria-roledescription="carousel"
        aria-label="About Oxide"
      >
        <div
          key={page.id}
          className={styles['welcome-story__page']}
          role="group"
          aria-roledescription="slide"
          aria-label={`Page ${index + 1} of ${pages.length}`}
        >
          <div className={styles['welcome-story__art']} aria-hidden>
            {page.illustration}
          </div>
          <h1 className={styles['welcome-story__title']}>{page.title}</h1>
          <p className={styles['welcome-story__body']}>{page.body}</p>
        </div>
      </div>
      <div className={styles['welcome-story__progress']}>
        {pages.map((p, i) => {
          const fill =
            i < index ? 1 : i === index ? (reduced ? 1 : progress) : 0;
          return (
            <button
              key={p.id}
              type="button"
              className={styles['welcome-story__segment']}
              onClick={() => setIndex(i)}
              aria-label={`Page ${i + 1} of ${pages.length}`}
              aria-current={i === index ? 'step' : undefined}
            >
              <span
                className={styles['welcome-story__segment-fill']}
                style={{ transform: `scaleX(${fill})` }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
