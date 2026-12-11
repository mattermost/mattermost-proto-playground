import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSeparator } from '@mattermost/compass-ui/components/message-separator';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import {
  ChannelHeader,
  ChannelShell,
  Message,
  MessageInput,
  shellStyles,
} from '@mattermost/compass-proto';
import avatarMarco from '@/assets/avatars/Marco Rinaldi.png';
import avatarSofia from '@/assets/avatars/Sofia Bauer.png';
import { universalSearchChannelsSidebarModel } from './channelsSidebar.model';
import UniversalSearchModal, {
  type SearchChip,
} from './components/UniversalSearchModal';
import type { SearchTip } from './components/SearchTipBar';
import AllScene from './scenes/AllScene';
import AgentsScene from './scenes/AgentsScene';
import ChannelsScene from './scenes/ChannelsScene';
import FilesScene from './scenes/FilesScene';
import MessagesModifiersScene from './scenes/MessagesModifiersScene';
import MessagesResultsScene from './scenes/MessagesResultsScene';
import MessagesScene from './scenes/MessagesScene';
import AgentsSearchScene from './scenes/AgentsSearchScene';
import PeopleScene from './scenes/PeopleScene';
import {
  ACTIVE_CHANNEL_NAME,
  ALL_MODIFIERS,
  FILE_MODIFIERS,
  getAllSceneDefaultIndex,
  MESSAGE_MODIFIERS,
  RECENT_AGENT_SEARCHES,
  RECENT_FILE_SEARCHES,
  RECENT_MESSAGE_SEARCHES,
  SEARCH_AGENTS,
  SEARCH_TEAMS,
  type ChannelResult,
  type PersonResult,
} from './universalSearchData';
import {
  isModalOpen,
  tabForScene,
  type SceneId,
  type SearchTab,
} from './universalSearchScenes';
import styles from './UniversalSearch.module.scss';

const PLACEHOLDERS: Record<SearchTab, string> = {
  all: 'Search anything — channels, messages, files, people, or ask AI',
  channels: 'Search channels or direct messages',
  messages: 'Search messages',
  files: 'Search files',
  people: 'Search people',
  copilot: 'Search',
};

function findChannelsRow(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const match = target.closest<HTMLElement>(
    '[class*="channels-sidebar__find-channels"]',
  );
  if (!match) return null;
  const className = match.getAttribute('class') ?? '';
  if (
    className.includes('find-channels-icon') ||
    className.includes('find-channels-label')
  ) {
    return findChannelsRow(match.parentElement);
  }
  return match;
}

function sceneFromTab(tab: SearchTab): SceneId {
  switch (tab) {
    case 'all':
      return 'all';
    case 'messages':
      return 'messages';
    case 'files':
      return 'files';
    case 'people':
      return 'people';
    case 'copilot':
      return 'copilot';
    default:
      return 'channels';
  }
}

export default function UniversalSearch() {
  const frameRef = useRef<HTMLDivElement>(null);
  const [frameEl, setFrameEl] = useState<HTMLElement | null>(null);
  const [scene, setScene] = useState<SceneId>('all');
  const [dismissed, setDismissed] = useState(false);
  const [query, setQuery] = useState('');
  const [chips, setChips] = useState<SearchChip[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState(SEARCH_TEAMS[0].id);
  const [activeChannelName, setActiveChannelName] =
    useState(ACTIVE_CHANNEL_NAME);
  const [recentMessageSearches, setRecentMessageSearches] = useState(
    RECENT_MESSAGE_SEARCHES,
  );
  const [recentFileSearches, setRecentFileSearches] =
    useState(RECENT_FILE_SEARCHES);
  const [recentAgentSearches, setRecentAgentSearches] = useState(
    RECENT_AGENT_SEARCHES,
  );
  const [selectedAgentId, setSelectedAgentId] = useState(SEARCH_AGENTS[0].id);
  const [agentsMenuOpen, setAgentsMenuOpen] = useState(false);
  const [chatOrigin, setChatOrigin] = useState<SceneId>('copilot');
  const [resultsOrigin, setResultsOrigin] = useState<'all' | 'messages'>('all');
  const [modifierOrigin, setModifierOrigin] = useState<'all' | 'messages'>(
    'messages',
  );
  const [activeActionHint, setActiveActionHint] = useState<string | undefined>(
    undefined,
  );

  const activeTab: SearchTab =
    scene === 'messages-modifiers' ? modifierOrigin : tabForScene(scene);
  const modalOpen = isModalOpen(scene);
  const selectedAgent =
    SEARCH_AGENTS.find((agent) => agent.id === selectedAgentId) ??
    SEARCH_AGENTS[0];
  const selectedTeam =
    SEARCH_TEAMS.find((team) => team.id === selectedTeamId) ?? SEARCH_TEAMS[0];

  useEffect(() => {
    setFrameEl(frameRef.current);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.shiftKey) return;
      if (!event.metaKey && !event.ctrlKey) return;
      const key = event.key.toLowerCase();
      if (key !== 'k' && key !== 'f') return;
      event.preventDefault();
      setDismissed(false);
      setQuery('');
      setChips([]);
      setScene(key === 'k' ? 'channels' : 'all');
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  // The shell's Find channels row is a static label. This prototype turns
  // that row into the control that opens channel search.
  useEffect(() => {
    const row = findChannelsRow(
      frameRef.current?.querySelector(
        '[class*="channels-sidebar__find-channels"]',
      ) ?? null,
    );
    if (!row) return;
    const openChannelsSearch = () => {
      setDismissed(false);
      setQuery('');
      setChips([]);
      setScene('channels');
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      openChannelsSearch();
    };
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.addEventListener('click', openChannelsSearch);
    row.addEventListener('keydown', onKeyDown);
    return () => {
      row.removeEventListener('click', openChannelsSearch);
      row.removeEventListener('keydown', onKeyDown);
      row.removeAttribute('role');
      row.removeAttribute('tabindex');
    };
  }, [frameEl]);

  const applyModifierClick = (modifier: string, origin: 'all' | 'messages') => {
    setModifierOrigin(origin);
    if (modifier.toLowerCase() === 'from:') {
      setQuery('');
      setScene('messages-modifiers');
      setChips((current) => [
        ...current.filter((chip) => chip.id !== 'from-pending'),
        { id: 'from-pending', label: 'From:' },
      ]);
      return;
    }
    setChips((current) => [
      ...current.filter((chip) => chip.id !== `mod-${modifier}`),
      { id: `mod-${modifier}`, label: modifier },
    ]);
  };

  const tip: SearchTip = useMemo(() => {
    if (activeTab === 'all') {
      if (query.trim().length > 0) {
        return {
          kind: 'action-hint',
          actionLabel: activeActionHint ?? 'Search messages & files',
        };
      }
      return {
        kind: 'modifiers',
        modifiers: ALL_MODIFIERS,
        suffix: 'or ~channels, @people',
        onModifierClick: (modifier) => applyModifierClick(modifier, 'all'),
      };
    }
    if (activeTab === 'channels') {
      return { kind: 'browse-channels' };
    }
    if (
      activeTab === 'messages' &&
      (query.trim().length > 0 || chips.length > 0)
    ) {
      return { kind: 'enter-search' };
    }
    if (activeTab === 'messages') {
      return {
        kind: 'modifiers',
        modifiers: MESSAGE_MODIFIERS,
        onModifierClick: (modifier) => applyModifierClick(modifier, 'messages'),
      };
    }
    if (activeTab === 'files') {
      return {
        kind: 'modifiers',
        modifiers: FILE_MODIFIERS,
      };
    }
    if (activeTab === 'copilot') {
      return {
        kind: 'agents',
        agents: SEARCH_AGENTS,
        selectedId: selectedAgentId,
        onSelect: setSelectedAgentId,
        onMenuOpenChange: setAgentsMenuOpen,
      };
    }
    return { kind: 'people' };
  }, [activeActionHint, activeTab, chips.length, query, selectedAgentId]);

  const handleTabChange = (tab: SearchTab) => {
    setScene(sceneFromTab(tab));
  };

  const handleQueryChange = (value: string) => {
    if (activeTab === 'all' && query === '') {
      if (value === '~') {
        setQuery('');
        setScene('channels');
        return;
      }
      if (value === '@') {
        setQuery('');
        setScene('people');
        return;
      }
    }

    setQuery(value);

    if (activeTab !== 'messages' && activeTab !== 'all') return;
    const fromFilter = value.trim().toLowerCase().startsWith('from:');
    if (fromFilter && scene !== 'messages-modifiers') {
      setModifierOrigin(activeTab === 'all' ? 'all' : 'messages');
      setScene('messages-modifiers');
    }
    if (!fromFilter && scene === 'messages-modifiers') {
      setScene(modifierOrigin);
    }
  };

  const runResultsSearch = (
    searchQuery: string,
    origin: 'all' | 'messages',
  ) => {
    setQuery(searchQuery);
    setResultsOrigin(origin);
    setScene('messages-results');
  };

  const runAgentSearch = (searchQuery: string, origin: SceneId) => {
    setQuery(searchQuery);
    setChatOrigin(origin);
    setScene('copilot-results');
  };

  const handleSelectChannel = (channel: ChannelResult) => {
    setActiveChannelName(channel.name);
    setDismissed(true);
  };

  const handleSelectPerson = (person: PersonResult) => {
    setActiveChannelName(person.name);
    setDismissed(true);
  };

  const handleSelectFile = () => {
    setDismissed(true);
  };

  const handleSubmitQuery = () => {
    if (activeTab === 'all' && (query.trim() || chips.length > 0)) {
      runResultsSearch(query, 'all');
      return;
    }
    if (activeTab === 'messages' && (query.trim() || chips.length > 0)) {
      runResultsSearch(query, 'messages');
      return;
    }
    if (activeTab === 'copilot' && query.trim()) {
      runAgentSearch(query, 'copilot');
    }
  };

  const defaultActiveIndex =
    scene === 'all' ? getAllSceneDefaultIndex(query, chips) : 0;

  const modalBody = (() => {
    switch (scene) {
      case 'all':
        return (
          <AllScene
            query={query}
            chips={chips}
            selectedAgent={selectedAgent}
            recentSearches={recentMessageSearches}
            onSelectTab={handleTabChange}
            onSelectChannel={handleSelectChannel}
            onSelectPerson={handleSelectPerson}
            onSelectFile={handleSelectFile}
            onRunSearch={(searchQuery) => runResultsSearch(searchQuery, 'all')}
            onAskAgent={(searchQuery) => runAgentSearch(searchQuery, 'all')}
            onRemoveSearch={(id) =>
              setRecentMessageSearches((current) =>
                current.filter((item) => item.id !== id),
              )
            }
          />
        );
      case 'channels':
        return <ChannelsScene query={query} />;
      case 'messages':
        return (
          <MessagesScene
            query={query}
            searches={recentMessageSearches}
            onRemoveSearch={(id) =>
              setRecentMessageSearches((current) =>
                current.filter((item) => item.id !== id),
              )
            }
          />
        );
      case 'messages-modifiers':
        return (
          <MessagesModifiersScene
            query={query}
            onSelect={(id, label) => {
              setChips((current) => [
                ...current.filter((chip) => chip.id !== 'from-pending'),
                { id: `from-${id}`, label: `From: ${label}` },
              ]);
              setQuery('');
              setScene(modifierOrigin);
            }}
          />
        );
      case 'files':
        return (
          <FilesScene
            query={query}
            searches={recentFileSearches}
            onRemoveSearch={(id) =>
              setRecentFileSearches((current) =>
                current.filter((item) => item.id !== id),
              )
            }
          />
        );
      case 'people':
        return <PeopleScene query={query} />;
      case 'copilot':
        return (
          <AgentsScene
            query={query}
            searches={recentAgentSearches}
            onSelectPrompt={(prompt) => runAgentSearch(prompt, 'copilot')}
            onRemoveSearch={(id) =>
              setRecentAgentSearches((current) =>
                current.filter((item) => item.id !== id),
              )
            }
          />
        );
      default:
        return null;
    }
  })();

  return (
    <div className={styles['universal-search']}>
      <div ref={frameRef} className={styles['universal-search__frame']}>
        <ChannelShell
          channelsSidebarModel={universalSearchChannelsSidebarModel}
          globalHeaderProps={{
            onSearchClick: () => {
              setDismissed(false);
              setQuery('');
              setChips([]);
              setScene('all');
            },
          }}
          channelHeader={
            <ChannelHeader
              type="channel"
              name={activeChannelName}
              description="Design reviews and ongoing work."
              memberCount={24}
              pinnedCount={2}
            />
          }
          trailing={
            scene === 'messages-results' ? (
              <MessagesResultsScene
                query={query}
                chips={chips}
                teamLabel={selectedTeam.label}
                selectedAgent={selectedAgent}
                onEditSearch={() => {
                  setDismissed(false);
                  setScene(resultsOrigin);
                }}
                onSelectChannel={(channel) => {
                  setActiveChannelName(channel.name);
                  setScene(resultsOrigin);
                  setDismissed(true);
                }}
                onSelectPerson={(person) => {
                  setActiveChannelName(person.name);
                  setScene(resultsOrigin);
                  setDismissed(true);
                }}
                onClose={() => {
                  setScene(resultsOrigin);
                  setDismissed(true);
                }}
                onGoDeeper={() => {
                  setChatOrigin('messages-results');
                  setScene('copilot-results');
                }}
              />
            ) : scene === 'copilot-results' ? (
              <AgentsSearchScene
                query={query}
                agentId={selectedAgentId}
                onClose={() => {
                  setScene(chatOrigin);
                  setChatOrigin('copilot');
                }}
              />
            ) : undefined
          }
        >
          <div className={shellStyles['channel-shell__messages']}>
            <Scrollbar>
              <div className={shellStyles['channel-shell__messages-list']}>
                <MessageSeparator type="date" label="Today" />
                <Message
                  avatarSrc={avatarSofia}
                  avatarAlt="Sofia Bauer"
                  username="Sofia Bauer"
                  timestamp="9:02 AM"
                >
                  <p className={shellStyles['channel-shell__post-text']}>
                    Dropping the launch checklist here so we can find it later
                    from search.
                  </p>
                </Message>
                <Message
                  avatarSrc={avatarMarco}
                  avatarAlt="Marco Rinaldi"
                  username="Marco Rinaldi"
                  timestamp="9:18 AM"
                >
                  <p className={shellStyles['channel-shell__post-text']}>
                    Perfect — I&apos;ll also look for related files in the Files
                    tab.
                  </p>
                </Message>
              </div>
            </Scrollbar>
          </div>
          <div className={shellStyles['channel-shell__message-input']}>
            <MessageInput placeholder={`Write to ${activeChannelName}`} />
          </div>
        </ChannelShell>

        <UniversalSearchModal
          open={modalOpen && !dismissed}
          container={frameEl}
          overlayClassName={styles['universal-search__overlay']}
          activeTab={activeTab}
          query={query}
          placeholder={PLACEHOLDERS[activeTab]}
          chips={chips}
          tip={tip}
          teams={SEARCH_TEAMS}
          selectedTeamId={selectedTeamId}
          onTeamChange={setSelectedTeamId}
          defaultActiveIndex={defaultActiveIndex}
          modifierPickerOpen={scene === 'messages-modifiers'}
          agentsMenuOpen={agentsMenuOpen}
          onClose={() => setDismissed(true)}
          onTabChange={handleTabChange}
          onQueryChange={handleQueryChange}
          onClearQuery={() => handleQueryChange('')}
          onChipRemove={(id) =>
            setChips((current) => current.filter((chip) => chip.id !== id))
          }
          onSubmitQuery={handleSubmitQuery}
          onActiveHintChange={setActiveActionHint}
        >
          {modalBody}
        </UniversalSearchModal>
      </div>
    </div>
  );
}
