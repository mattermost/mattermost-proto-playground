import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { Tag } from '@mattermost/compass-ui/components/tag';
import FileTextOutlineIcon from '@mattermost/compass-icons/components/file-text-outline';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import LinkVariantIcon from '@mattermost/compass-icons/components/link-variant';
import {
  FRESHNESS_LABEL,
  FRESHNESS_TAG,
  type SpaceFixture,
} from '../environments';
import headerStyles from '../components/SpaceHeader.module.scss';
import styles from '../Spaces.module.scss';

export interface StandingSpaceSceneProps {
  space: SpaceFixture;
  /** Spaces with an end that point at this one. */
  referencedBy: { space: SpaceFixture; version?: string }[];
  onOpenSpace: (spaceId: string) => void;
}

/**
 * A standing Space is the same object as an operation or a case, with no
 * phases and no end. It rolls up freshness instead of progress, and Spaces
 * with an end reference it rather than contain it.
 */
export default function StandingSpaceScene({
  space,
  referencedBy,
  onOpenSpace,
}: StandingSpaceSceneProps) {
  const freshness = space.freshness ?? 'current';
  const due = space.children.filter(
    (child) => child.freshness && child.freshness !== 'current',
  ).length;
  return (
    <>
      <Scrollbar className={styles['spaces__scroll']}>
        <header className={headerStyles['space-header']}>
          <div className={headerStyles['space-header__eyebrow']}>
            <Icon glyph={<LayersOutlineIcon />} size="16" />
            <span>Space · {space.vocabulary} · standing</span>
          </div>
          <div className={headerStyles['space-header__title-row']}>
            <h1 className={headerStyles['space-header__title']}>
              {space.name}
            </h1>
            <Tag
              label={FRESHNESS_LABEL[freshness]}
              type={FRESHNESS_TAG[freshness]}
              size="small"
            />
            <span className={headerStyles['space-header__because']}>
              {due > 0
                ? `${due} of ${space.children.length} pages need review`
                : 'Every page is current'}
            </span>
          </div>
          <p className={headerStyles['space-header__outcome']}>
            {space.summary}
          </p>
          <div className={headerStyles['space-header__meta']}>
            <span className={headerStyles['space-header__fact']}>
              End date <strong>None</strong>
            </span>
            <span className={headerStyles['space-header__fact']}>
              Rolls up <strong>Freshness, not progress</strong>
            </span>
            <span className={headerStyles['space-header__fact']}>
              Referenced by <strong>{referencedBy.length}</strong>
            </span>
          </div>
        </header>

        <div className={styles['spaces__body']}>
          <div className={styles['spaces__grid']}>
            <section
              className={styles['spaces__panel']}
              aria-labelledby="standing-pages"
            >
              <div className={styles['spaces__panel-header']}>
                <h2
                  id="standing-pages"
                  className={styles['spaces__panel-title']}
                >
                  Pages
                </h2>
                <span className={styles['spaces__panel-aside']}>
                  {space.children.length}
                </span>
              </div>
              <ul className={styles['spaces__list']}>
                {space.children.map((child) => {
                  const f = child.freshness ?? 'current';
                  return (
                    <li key={child.id} className={styles['spaces__row']}>
                      <Icon glyph={<FileTextOutlineIcon />} size="16" />
                      <div className={styles['spaces__row-main']}>
                        <span className={styles['spaces__row-title']}>
                          {child.name}
                        </span>
                        {child.note ? (
                          <span className={styles['spaces__row-meta']}>
                            {child.note}
                          </span>
                        ) : null}
                      </div>
                      <Tag
                        label={FRESHNESS_LABEL[f]}
                        type={FRESHNESS_TAG[f]}
                        size="x-small"
                      />
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className={styles['spaces__column']}>
              <section
                className={styles['spaces__panel']}
                aria-labelledby="referenced-by"
              >
                <div className={styles['spaces__panel-header']}>
                  <h2
                    id="referenced-by"
                    className={styles['spaces__panel-title']}
                  >
                    Referenced by
                  </h2>
                </div>
                <ul className={styles['spaces__list']}>
                  {referencedBy.map(({ space: other, version }) => (
                    <li key={other.id} className={styles['spaces__row']}>
                      <Icon glyph={<LinkVariantIcon />} size="16" />
                      <div className={styles['spaces__row-main']}>
                        <span className={styles['spaces__row-title']}>
                          {other.name}
                        </span>
                        <span className={styles['spaces__row-meta']}>
                          {other.vocabulary} ·{' '}
                          {version
                            ? `pinned at ${version}`
                            : 'follows the latest version'}
                        </span>
                      </div>
                      <Button
                        emphasis="tertiary"
                        size="x-small"
                        onClick={() => onOpenSpace(other.id)}
                      >
                        Open
                      </Button>
                    </li>
                  ))}
                </ul>
                <div className={styles['spaces__panel-body']}>
                  <p className={styles['spaces__note']}>
                    These Spaces point at this one. They don’t contain it, so it
                    stays when they close.
                  </p>
                </div>
              </section>

              <section
                className={styles['spaces__panel']}
                aria-labelledby="standing-type"
              >
                <div className={styles['spaces__panel-header']}>
                  <h2
                    id="standing-type"
                    className={styles['spaces__panel-title']}
                  >
                    {space.vocabulary} type
                  </h2>
                </div>
                <dl className={styles['spaces__facts']}>
                  <dt>Kind</dt>
                  <dd>Standing. No phases, no end</dd>
                  <dt>Nesting</dt>
                  <dd>{space.vocabulary} → Page</dd>
                  <dt>Widgets</dt>
                  <dd className={styles['spaces__tags']}>
                    <Tag label="Freshness" size="x-small" />
                    <Tag label="Referenced by" size="x-small" />
                  </dd>
                </dl>
                <div className={styles['spaces__panel-body']}>
                  <p className={styles['spaces__note']}>
                    Same object as an operation or a case. The type turns off
                    phases and close-out, and swaps progress for freshness.
                  </p>
                </div>
              </section>
            </div>
          </div>
        </div>
      </Scrollbar>
    </>
  );
}
