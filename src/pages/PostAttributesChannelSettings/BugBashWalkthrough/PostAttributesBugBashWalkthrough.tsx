import { useMemo, useState } from 'react';
import ChevronLeftIcon from '@mattermost/compass-icons/components/chevron-left';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import OpenInNewIcon from '@mattermost/compass-icons/components/open-in-new';
import RefreshIcon from '@mattermost/compass-icons/components/refresh';

import Button from '@/components/ui/Button/Button';
import Icon from '@/components/ui/Icon/Icon';
import tourStyles from '@/pages/AttributeHubMVPNext/Walkthrough/AttributeManagementWalkthrough.module.scss';

import {
  BUG_BASH_SECTION_LABELS,
  BUG_BASH_STEPS,
  type BugBashSection,
} from './bugBashWalkthroughSteps';
import styles from './PostAttributesBugBashWalkthrough.module.scss';

function previewSrc(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path}`;
}

/**
 * Guided tour of the changes made to the Post Attributes prototype after the
 * 2026-11-30 bug bash: one step per ticket, each opening the exact state with
 * the changed element highlighted.
 */
export default function PostAttributesBugBashWalkthrough() {
  const [stepIndex, setStepIndex] = useState(0);
  const [replay, setReplay] = useState(0);
  const [variantIndex, setVariantIndex] = useState(0);
  const step = BUG_BASH_STEPS[stepIndex];
  const variant = step.variants?.[variantIndex];
  const iframeSrc = previewSrc(variant?.previewPath ?? step.previewPath);

  const sections = useMemo(() => {
    const order: BugBashSection[] = [];
    BUG_BASH_STEPS.forEach((item) => {
      if (!order.includes(item.section)) order.push(item.section);
    });
    return order;
  }, []);

  const goTo = (index: number) => {
    setStepIndex(Math.max(0, Math.min(index, BUG_BASH_STEPS.length - 1)));
    setVariantIndex(0);
  };

  return (
    <div className={tourStyles['attr-tour']}>
      <header className={tourStyles['attr-tour__header']}>
        <div>
          <p className={tourStyles['attr-tour__eyebrow']}>
            Bug bash follow-up · 1 Dec 2026
          </p>
          <h1 className={tourStyles['attr-tour__title']}>
            Post Attributes: what changed
          </h1>
          <p className={tourStyles['attr-tour__subtitle']}>
            Each step covers one finding from the bug bash: what the tester ran
            into, what the prototype does now, and why. The preview opens the
            exact screen state with the changed part highlighted.
          </p>
        </div>
        <p className={tourStyles['attr-tour__progress']}>
          Step {stepIndex + 1} of {BUG_BASH_STEPS.length}
        </p>
      </header>

      <div className={tourStyles['attr-tour__layout']}>
        <aside className={tourStyles['attr-tour__rail']}>
          <p className={tourStyles['attr-tour__rail-label']}>Jump to a finding</p>
          {sections.map((section) => (
            <div key={section} className={tourStyles['attr-tour__section']}>
              <p className={tourStyles['attr-tour__section-title']}>
                {BUG_BASH_SECTION_LABELS[section]}
              </p>
              <ul className={tourStyles['attr-tour__section-list']}>
                {BUG_BASH_STEPS.map((item, index) => {
                  if (item.section !== section) return null;
                  const active = index === stepIndex;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={[
                          tourStyles['attr-tour__step-btn'],
                          active ? tourStyles['attr-tour__step-btn--active'] : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        aria-current={active ? 'step' : undefined}
                        onClick={() => goTo(index)}
                      >
                        {item.tickets[0] && (
                          <span className={styles['bug-bash__rail-key']}>
                            {item.tickets[0].key}
                          </span>
                        )}
                        {item.title}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </aside>

        <section className={tourStyles['attr-tour__panel']}>
          <p className={tourStyles['attr-tour__section-tag']}>
            {BUG_BASH_SECTION_LABELS[step.section]}
          </p>
          <h2 className={tourStyles['attr-tour__step-title']}>{step.title}</h2>

          {step.tickets.length > 0 && (
            <div className={styles['bug-bash__tickets']}>
              {step.tickets.map((ticket) => (
                <a
                  key={ticket.key}
                  className={styles['bug-bash__ticket']}
                  href={ticket.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {ticket.key}
                  <Icon size="12" glyph={<OpenInNewIcon />} />
                </a>
              ))}
            </div>
          )}

          {step.reported != null && (
            <div className={styles['bug-bash__block']}>
              <p className={styles['bug-bash__label']}>Reported</p>
              <p className={styles['bug-bash__reported']}>{step.reported}</p>
            </div>
          )}

          <div className={styles['bug-bash__block']}>
            <p className={styles['bug-bash__label']}>
              {step.section === 'unchanged' ? 'Status' : 'What changed'}
            </p>
            <ul className={tourStyles['attr-tour__bullets']}>
              {step.changes.map((change) => (
                <li key={change}>{change}</li>
              ))}
            </ul>
          </div>

          {step.why != null && (
            <p className={tourStyles['attr-tour__callout']}>{step.why}</p>
          )}

          {step.tryIt.length > 0 && (
            <div className={tourStyles['attr-tour__look-for']}>
              <p className={tourStyles['attr-tour__look-for-label']}>Try it</p>
              <ul className={tourStyles['attr-tour__look-for-list']}>
                {step.tryIt.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {step.verify != null && step.verify.length > 0 && (
            <div className={styles['bug-bash__verify']}>
              <p className={styles['bug-bash__verify-label']}>
                [VERIFY WITH PM]
              </p>
              <ul className={styles['bug-bash__verify-list']}>
                {step.verify.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className={tourStyles['attr-tour__nav']}>
            <Button
              emphasis="Tertiary"
              size="Small"
              leadingIcon={<Icon size="16" glyph={<ChevronLeftIcon />} />}
              disabled={stepIndex === 0}
              onClick={() => goTo(stepIndex - 1)}
            >
              Back
            </Button>
            <Button
              emphasis="Primary"
              size="Small"
              trailingIcon={<Icon size="16" glyph={<ChevronRightIcon />} />}
              disabled={stepIndex === BUG_BASH_STEPS.length - 1}
              onClick={() => goTo(stepIndex + 1)}
            >
              Next
            </Button>
          </div>
        </section>

        <section className={tourStyles['attr-tour__preview']}>
          <div className={tourStyles['attr-tour__preview-head']}>
            <p className={tourStyles['attr-tour__preview-label']}>Live prototype</p>
            {step.variants && step.variants.length > 1 && (
              <span
                className={styles['bug-bash__variants']}
                role="group"
                aria-label="Preview state"
              >
                {step.variants.map((item, index) => (
                  <button
                    key={item.label}
                    type="button"
                    className={[
                      styles['bug-bash__variant'],
                      index === variantIndex
                        ? styles['bug-bash__variant--active']
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-pressed={index === variantIndex}
                    onClick={() => setVariantIndex(index)}
                  >
                    {item.label}
                  </button>
                ))}
              </span>
            )}
            <span className={styles['bug-bash__preview-actions']}>
              <button
                type="button"
                className={styles['bug-bash__replay']}
                onClick={() => setReplay((count) => count + 1)}
              >
                <Icon size="16" glyph={<RefreshIcon />} />
                Replay
              </button>
              <a
                className={tourStyles['attr-tour__preview-link']}
                href={iframeSrc}
                target="_blank"
                rel="noreferrer"
              >
                Open in new tab
                <Icon size="16" glyph={<OpenInNewIcon />} />
              </a>
            </span>
          </div>

          <div className={tourStyles['attr-tour__preview-frame']}>
            <iframe
              key={`${iframeSrc}-${replay}`}
              className={tourStyles['attr-tour__iframe']}
              title={`Prototype preview: ${step.title}`}
              src={iframeSrc}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
