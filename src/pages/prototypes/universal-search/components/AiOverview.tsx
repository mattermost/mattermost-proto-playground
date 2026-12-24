import { useId, useState } from 'react';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import CreationIcon from '@mattermost/compass-icons/components/creation-outline';
import ArrowRightIcon from '@mattermost/compass-icons/components/arrow-right';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { SectionNotice } from '@mattermost/compass-ui/components/section-notice';
import type { MessageHit } from '../universalSearchData';
import styles from './AiOverview.module.scss';

type AiOverviewProps = {
  query: string;
  hits: MessageHit[];
  onGoDeeper: () => void;
  onDismiss?: () => void;
};

function buildSummary(query: string, hits: MessageHit[]) {
  const channels = Array.from(new Set(hits.map((hit) => hit.channelName)));
  const [top] = hits;
  const where =
    channels.length === 1
      ? `in ~${channels[0]}`
      : `across ${channels.map((name) => `~${name}`).join(' and ')}`;
  return `${hits.length} ${hits.length === 1 ? 'message mentions' : 'messages mention'} “${query}” ${where}. The most relevant is from ${top.username} (${top.timestamp}): ${top.body}`;
}

export default function AiOverview({
  query,
  hits,
  onGoDeeper,
  onDismiss,
}: AiOverviewProps) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const [top, ...rest] = hits;
  const summary = buildSummary(query, hits);

  return (
    <div className={styles['ai-overview']}>
      <SectionNotice
        type="info"
        icon={<Icon glyph={<CreationIcon />} />}
        title="AI overview"
        onDismiss={onDismiss}
        dismissLabel="Dismiss AI overview"
        description={
          <div className={styles['ai-overview__body']}>
            <p
              className={`${styles['ai-overview__summary']} ${
                expanded ? styles['ai-overview__summary--expanded'] : ''
              }`}
            >
              {summary}
            </p>

            <div
              id={detailsId}
              className={`${styles['ai-overview__details']} ${
                expanded ? styles['ai-overview__details--expanded'] : ''
              }`}
              aria-hidden={!expanded}
            >
              <div className={styles['ai-overview__details-inner']}>
                {rest.length > 0 && (
                  <>
                    <p className={styles['ai-overview__label']}>
                      Also relevant
                    </p>
                    <ul className={styles['ai-overview__list']}>
                      {rest.map((hit) => (
                        <li key={hit.id}>
                          <strong>{hit.username}</strong> in ~{hit.channelName}{' '}
                          ({hit.timestamp}): {hit.body}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <p className={styles['ai-overview__sources']}>
                  Based on {hits.length}{' '}
                  {hits.length === 1 ? 'message' : 'messages'} you can access,
                  starting with {top.username}’s.
                </p>
              </div>
            </div>

            <div className={styles['ai-overview__actions']}>
              <button
                type="button"
                className={styles['ai-overview__toggle']}
                aria-expanded={expanded}
                aria-controls={detailsId}
                onClick={() => setExpanded((value) => !value)}
              >
                {expanded ? 'Show less' : 'Show more'}
                <span
                  className={`${styles['ai-overview__chevron']} ${
                    expanded ? styles['ai-overview__chevron--expanded'] : ''
                  }`}
                >
                  <Icon glyph={<ChevronDownIcon />} size="16" />
                </span>
              </button>
              <Button
                emphasis="link"
                size="small"
                trailingIcon={<Icon glyph={<ArrowRightIcon />} size="16" />}
                onClick={onGoDeeper}
              >
                Go deeper with AI chat
              </Button>
            </div>
          </div>
        }
      />
    </div>
  );
}
