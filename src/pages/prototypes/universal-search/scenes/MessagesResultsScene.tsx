import { useState } from 'react';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import FileGenericOutlineIcon from '@mattermost/compass-icons/components/file-generic-outline';
import FilePdfOutlineIcon from '@mattermost/compass-icons/components/file-pdf-outline';
import FileWordOutlineIcon from '@mattermost/compass-icons/components/file-word-outline';
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import LockIcon from '@mattermost/compass-icons/components/lock';
import MagnifyIcon from '@mattermost/compass-icons/components/magnify';
import { Button } from '@mattermost/compass-ui/components/button';
import { Chip } from '@mattermost/compass-ui/components/chip';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import { RightSidebarHeader } from '@mattermost/compass-ui/components/right-sidebar-header';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { Tabs } from '@mattermost/compass-ui/components/tabs';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import { Message, RightSidebar } from '@mattermost/compass-proto';
import AiOverview from '../components/AiOverview';
import SearchEmptyState from '../components/SearchEmptyState';
import type { SearchChip } from '../components/UniversalSearchModal';
import {
  allSearchMatches,
  matchesMessageQuery,
  MESSAGE_HITS,
  RECENT_FILES,
  shouldAutoSummarize,
  type ChannelResult,
  type FileResult,
  type PersonResult,
  type SearchAgent,
} from '../universalSearchData';
import styles from './MessagesResultsScene.module.scss';

type ResultsTab = 'messages' | 'files';

type MessagesResultsSceneProps = {
  query: string;
  chips: SearchChip[];
  teamLabel: string;
  selectedAgent: SearchAgent;
  onEditSearch: () => void;
  onSelectChannel: (channel: ChannelResult) => void;
  onSelectPerson: (person: PersonResult) => void;
  onClose: () => void;
  onGoDeeper: () => void;
};

function fileGlyph(kind: FileResult['kind']) {
  if (kind === 'pdf') return <Icon glyph={<FilePdfOutlineIcon />} />;
  if (kind === 'word') return <Icon glyph={<FileWordOutlineIcon />} />;
  return <Icon glyph={<FileGenericOutlineIcon />} />;
}

export default function MessagesResultsScene({
  query,
  chips,
  teamLabel,
  selectedAgent,
  onEditSearch,
  onSelectChannel,
  onSelectPerson,
  onClose,
  onGoDeeper,
}: MessagesResultsSceneProps) {
  const [resultsTab, setResultsTab] = useState<ResultsTab>('messages');
  const [manualSummarizeFor, setManualSummarizeFor] = useState<string | null>(
    null,
  );

  const trimmed = query.trim();
  const fromFilter = chips
    .find((chip) => chip.label.toLowerCase().startsWith('from:'))
    ?.label.replace(/^from:\s*/i, '')
    .trim()
    .toLowerCase();

  const hits = MESSAGE_HITS.filter((hit) => {
    if (fromFilter && !hit.username.toLowerCase().includes(fromFilter)) {
      return false;
    }
    if (!trimmed) return true;
    return matchesMessageQuery(trimmed, [
      hit.body,
      hit.username,
      hit.channelName,
    ]);
  });

  const fileHits = RECENT_FILES.filter((file) => {
    if (!trimmed) return true;
    return matchesMessageQuery(trimmed, [file.name, file.secondaryLabel]);
  });

  const entityMatches = trimmed
    ? allSearchMatches(trimmed)
    : { channels: [], people: [], files: [] };
  const matchingChannels = entityMatches.channels.slice(0, 2);
  const matchingPeople = entityMatches.people.slice(
    0,
    Math.max(0, 4 - matchingChannels.length),
  );
  const hasEntityStrip =
    matchingChannels.length > 0 || matchingPeople.length > 0;

  const autoSummarize = shouldAutoSummarize(trimmed);
  const showAiOverview = autoSummarize || manualSummarizeFor === trimmed;
  const noMatchesAtAll = hits.length === 0 && fileHits.length === 0;

  return (
    <RightSidebar
      header={<RightSidebarHeader title="Search results" onClose={onClose} />}
    >
      <div className={styles['messages-results']}>
        <div className={styles['messages-results__header']}>
          <div className={styles['messages-results__query-bar']}>
            <Icon glyph={<MagnifyIcon />} size="16" />
            <span className={styles['messages-results__query-text']}>
              {trimmed ? `“${trimmed}”` : 'Filtered search'}
            </span>
            <span className={styles['messages-results__team']}>
              {teamLabel}
            </span>
            <Button
              emphasis="link"
              size="x-small"
              type="button"
              onClick={onEditSearch}
            >
              Edit
            </Button>
          </div>
          {chips.length > 0 && (
            <div className={styles['messages-results__chips']}>
              {chips.map((chip) => (
                <Chip key={chip.id} size="small">
                  {chip.label}
                </Chip>
              ))}
            </div>
          )}
        </div>

        <Scrollbar className={styles['messages-results__scroll']}>
          {noMatchesAtAll ? (
            <div className={styles['messages-results__rescue']}>
              <SearchEmptyState />
              <div className={styles['messages-results__rescue-card']}>
                <p className={styles['messages-results__rescue-text']}>
                  No exact keyword matches. Try semantic search across channels
                  you can access.
                </p>
                <Button
                  emphasis="primary"
                  size="small"
                  type="button"
                  leadingIcon={
                    <Icon glyph={<CreationOutlineIcon />} size="16" />
                  }
                  onClick={onGoDeeper}
                >
                  Ask {selectedAgent.name} about “{trimmed}”
                </Button>
              </div>
            </div>
          ) : (
            <>
              {hits.length > 0 &&
                (showAiOverview ? (
                  <AiOverview
                    query={trimmed || chips.map((c) => c.label).join(' ')}
                    hits={hits}
                    onGoDeeper={onGoDeeper}
                  />
                ) : (
                  <div className={styles['messages-results__summarize']}>
                    <Button
                      emphasis="dim"
                      size="small"
                      type="button"
                      leadingIcon={
                        <Icon glyph={<CreationOutlineIcon />} size="16" />
                      }
                      onClick={() => setManualSummarizeFor(trimmed)}
                    >
                      Summarize with AI
                    </Button>
                  </div>
                ))}

              {hasEntityStrip && (
                <div className={styles['messages-results__entities']}>
                  <p className={styles['messages-results__section-label']}>
                    Matching channels &amp; people
                  </p>
                  <div className={styles['messages-results__entity-pills']}>
                    {matchingChannels.map((channel) => (
                      <button
                        key={channel.id}
                        type="button"
                        className={styles['messages-results__entity-pill']}
                        onClick={() => onSelectChannel(channel)}
                      >
                        <Icon
                          glyph={
                            channel.leadingVisual === 'private' ? (
                              <LockIcon />
                            ) : (
                              <GlobeIcon />
                            )
                          }
                          size="12"
                        />
                        <span>{channel.name}</span>
                      </button>
                    ))}
                    {matchingPeople.map((person) => (
                      <button
                        key={person.id}
                        type="button"
                        className={styles['messages-results__entity-pill']}
                        onClick={() => onSelectPerson(person)}
                      >
                        <UserAvatar src={person.avatarSrc} alt="" size="16" />
                        <span>{person.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className={styles['messages-results__tabs']}>
                <Tabs
                  appearance="underlined"
                  activeKey={resultsTab}
                  onChange={(key) => setResultsTab(key as ResultsTab)}
                  tabs={[
                    {
                      key: 'messages',
                      label: 'Messages',
                      countBadge: hits.length,
                    },
                    {
                      key: 'files',
                      label: 'Files',
                      countBadge: fileHits.length,
                    },
                  ]}
                />
              </div>

              {resultsTab === 'messages' ? (
                hits.length === 0 ? (
                  <SearchEmptyState />
                ) : (
                  <div className={styles['messages-results__list']}>
                    {hits.map((hit) => (
                      <div
                        key={hit.id}
                        className={styles['messages-results__hit']}
                      >
                        <p className={styles['messages-results__meta']}>
                          in ~{hit.channelName}
                        </p>
                        <Message
                          avatarSrc={hit.avatarSrc}
                          avatarAlt={hit.username}
                          username={hit.username}
                          timestamp={hit.timestamp}
                        >
                          <p>{hit.body}</p>
                        </Message>
                      </div>
                    ))}
                  </div>
                )
              ) : fileHits.length === 0 ? (
                <SearchEmptyState />
              ) : (
                <div className={styles['messages-results__files']}>
                  {fileHits.map((file) => (
                    <MenuItem
                      key={file.id}
                      label={file.name}
                      secondaryLabel={file.secondaryLabel}
                      leadingVisual={fileGlyph(file.kind)}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </Scrollbar>
      </div>
    </RightSidebar>
  );
}
