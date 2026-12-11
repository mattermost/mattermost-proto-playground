import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import { Icon } from '@mattermost/compass-ui/components/icon';
import {
  RecentSearchRows,
  SearchMenuItem,
  Section,
} from '../components/SearchListRows';
import {
  AGENT_SUGGESTED_PROMPTS,
  matchesQuery,
  type RecentSearch,
} from '../universalSearchData';

type AgentsSceneProps = {
  query: string;
  searches: RecentSearch[];
  onSelectPrompt: (prompt: string) => void;
  onRemoveSearch: (id: string) => void;
};

export default function AgentsScene({
  query,
  searches,
  onSelectPrompt,
  onRemoveSearch,
}: AgentsSceneProps) {
  const needle = query.trim();
  const visiblePrompts = needle
    ? AGENT_SUGGESTED_PROMPTS.filter((prompt) =>
        matchesQuery(needle, [prompt.label]),
      )
    : AGENT_SUGGESTED_PROMPTS;
  const visibleSearches = needle
    ? searches.filter((search) => matchesQuery(needle, [search.label]))
    : searches;

  if (visiblePrompts.length === 0 && visibleSearches.length === 0) return null;

  return (
    <>
      {visiblePrompts.length > 0 && (
        <Section label="Suggested prompts">
          {visiblePrompts.map((prompt) => (
            <SearchMenuItem
              key={prompt.id}
              label={prompt.label}
              leadingVisual={<Icon glyph={<CreationOutlineIcon />} />}
              onClick={() => onSelectPrompt(prompt.label)}
            />
          ))}
        </Section>
      )}
      {visibleSearches.length > 0 && (
        <Section label="Recent searches">
          <RecentSearchRows
            searches={visibleSearches}
            onSelect={onSelectPrompt}
            onRemove={onRemoveSearch}
          />
        </Section>
      )}
    </>
  );
}
