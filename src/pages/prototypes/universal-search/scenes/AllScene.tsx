import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import MagnifyIcon from '@mattermost/compass-icons/components/magnify';
import { Icon } from '@mattermost/compass-ui/components/icon';
import PeopleCards from '../components/PeopleCards';
import {
  ChannelRows,
  FileRows,
  PersonRows,
  RecentSearchRows,
  SearchMenuItem,
  Section,
} from '../components/SearchListRows';
import type { SearchChip } from '../components/UniversalSearchModal';
import {
  allSearchMatches,
  matchesQuery,
  PEOPLE_FREQUENT,
  RECENT_FILES,
  RECENT_MESSAGE_SEARCHES,
  UNREAD_CHANNELS,
  type ChannelResult,
  type FileResult,
  type PersonResult,
  type SearchAgent,
} from '../universalSearchData';

const ENTITY_CAP = 3;

type AllSceneProps = {
  query: string;
  chips: SearchChip[];
  selectedAgent: SearchAgent;
  recentSearches: typeof RECENT_MESSAGE_SEARCHES;
  onSelectChannel: (channel: ChannelResult) => void;
  onSelectPerson: (person: PersonResult) => void;
  onSelectFile: (file: FileResult) => void;
  onRunSearch: (searchQuery: string) => void;
  onAskAgent: (searchQuery: string) => void;
  onRemoveSearch: (id: string) => void;
};

export default function AllScene({
  query,
  chips,
  selectedAgent,
  recentSearches,
  onSelectChannel,
  onSelectPerson,
  onSelectFile,
  onRunSearch,
  onAskAgent,
  onRemoveSearch,
}: AllSceneProps) {
  const trimmed = query.trim();

  if (!trimmed) {
    return (
      <>
        <Section label="Unread & recent channels">
          <ChannelRows channels={UNREAD_CHANNELS} onSelect={onSelectChannel} />
        </Section>
        <Section label="People">
          <PeopleCards
            people={PEOPLE_FREQUENT.slice(0, 6)}
            onSelect={onSelectPerson}
          />
        </Section>
        {recentSearches.length > 0 && (
          <Section label="Recent searches">
            <RecentSearchRows
              searches={recentSearches.slice(0, 3)}
              onSelect={onRunSearch}
              onRemove={onRemoveSearch}
            />
          </Section>
        )}
        <Section label="Recent files">
          <FileRows files={RECENT_FILES.slice(0, 2)} onSelect={onSelectFile} />
        </Section>
      </>
    );
  }

  const matches = allSearchMatches(trimmed);
  const hasExtChip = chips.some((chip) =>
    chip.label.toLowerCase().startsWith('ext:'),
  );
  const channels = hasExtChip ? [] : matches.channels;
  const people = hasExtChip ? [] : matches.people;
  const files = matches.files;

  const visibleChannels = channels.slice(0, ENTITY_CAP);
  const visiblePeople = people.slice(0, ENTITY_CAP);
  const visibleFiles = files.slice(0, ENTITY_CAP);
  const matchingRecents = recentSearches
    .filter((search) => matchesQuery(trimmed, [search.label]))
    .slice(0, 2);

  return (
    <>
      {visibleChannels.length > 0 && (
        <Section label="Channels">
          <ChannelRows channels={visibleChannels} onSelect={onSelectChannel} />
        </Section>
      )}
      {visiblePeople.length > 0 && (
        <Section label="People">
          <PersonRows people={visiblePeople} onSelect={onSelectPerson} />
        </Section>
      )}
      {visibleFiles.length > 0 && (
        <Section label="Files">
          <FileRows files={visibleFiles} onSelect={onSelectFile} />
        </Section>
      )}
      <Section label="Search & AI">
        <SearchMenuItem
          label={`Search messages & files for “${trimmed}”`}
          leadingVisual={<Icon glyph={<MagnifyIcon />} />}
          actionHint="Search messages & files"
          enterBadgeLabel="Search"
          onClick={() => onRunSearch(trimmed)}
        />
        <SearchMenuItem
          label={`Ask ${selectedAgent.name} about “${trimmed}”`}
          leadingVisual={<Icon glyph={<CreationOutlineIcon />} />}
          actionHint={`Ask ${selectedAgent.name}`}
          enterBadgeLabel="Ask"
          onClick={() => onAskAgent(trimmed)}
        />
      </Section>
      {matchingRecents.length > 0 && (
        <Section label="Recent searches">
          <RecentSearchRows
            searches={matchingRecents}
            onSelect={onRunSearch}
            onRemove={onRemoveSearch}
          />
        </Section>
      )}
    </>
  );
}
