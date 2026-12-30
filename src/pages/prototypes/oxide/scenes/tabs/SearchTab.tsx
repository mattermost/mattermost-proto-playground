import { useState } from 'react';
import FileImageOutlineIcon from '@mattermost/compass-icons/components/file-image-outline';
import FileSearchOutlineIcon from '@mattermost/compass-icons/components/file-search-outline';
import LinkVariantOffIcon from '@mattermost/compass-icons/components/link-variant-off';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import { Icon } from '@mattermost/compass-ui/components/icon';
import {
  FeedRow,
  OXIDE_CHANNELS,
  OxideEmptyState,
  OxideFilterChips,
  OxideScreen,
  SearchHeader,
  mentionText,
  OXIDE_TEAMS,
  oxideChannel,
  oxideUser,
  useOxide,
  type OxidePost,
} from '@mattermost/compass-proto';
import styles from './SearchTab.module.scss';

const OPTIONS = [
  { insert: 'from:', label: 'From:', hint: 'a specific user' },
  { insert: 'in:', label: 'In:', hint: 'a specific channel' },
  { insert: '-', label: '-', hint: 'exclude search terms' },
  { insert: '""', label: '""', hint: 'messages with phrases' },
];

/** Runs a query over the fixture posts: words, `in:channel`, `from:user`, `-word`. */
function runSearch(posts: OxidePost[], query: string) {
  // A quoted phrase ("red alert", or -"red alert" to exclude) stays one token.
  const tokens = query.toLowerCase().match(/-?"[^"]*"?|\S+/g) ?? [];
  return posts
    .filter((post) => {
      if (post.system) return false;
      const body = post.body.toLowerCase();
      return tokens.every((token) => {
        if (token.startsWith('in:')) {
          const name = token.slice(3).replace(/^~/, '');
          const channel = OXIDE_CHANNELS[post.channelId];
          return (
            !name ||
            post.channelId === name ||
            channel?.name.toLowerCase().includes(name)
          );
        }
        if (token.startsWith('from:')) {
          const name = token.slice(5).replace(/^@/, '');
          return !name || oxideUser(post.userId).username.includes(name);
        }
        if (token.startsWith('-')) {
          const excluded = token.slice(1).replace(/"/g, '');
          return !excluded || !body.includes(excluded);
        }
        return body.includes(token.replace(/"/g, ''));
      });
    })
    .reverse();
}

type SearchTabProps = {
  posts: OxidePost[];
  query: string;
  onQueryChange: (query: string) => void;
  /**
   * The last submitted search. Kept apart from `query` in AppScene so results
   * survive tab changes but a prefilled query does not run on its own.
   */
  submitted: string;
  onSubmittedChange: (submitted: string) => void;
  onOpen: (post: OxidePost) => void;
  onConnectionClick: () => void;
};

/**
 * Search tab (SearchScreen): denim header, Search options before a search,
 * Messages / Files results after. Gated on a slow link.
 */
export default function SearchTab({
  posts,
  query,
  onQueryChange,
  submitted,
  onSubmittedChange,
  onOpen,
  onConnectionClick,
}: SearchTabProps) {
  const { gates } = useOxide();
  const [scope, setScope] = useState<'messages' | 'files'>('messages');

  const hits = submitted ? runSearch(posts, submitted) : [];
  const shown = scope === 'files' ? hits.filter((p) => p.image) : hits;

  const changeQuery = (value: string) => {
    onQueryChange(value);
    if (!value) onSubmittedChange('');
  };

  let body;
  if (!gates.searchEnabled) {
    body = (
      <OxideEmptyState
        glyph={<LinkVariantOffIcon />}
        title="Search unavailable"
        subtitle="Search is paused on a slow network. Switch to Full mode or wait for a better link."
      />
    );
  } else if (!submitted) {
    body = (
      <section
        className={styles['search-tab__options']}
        aria-labelledby="oxide-search-options"
      >
        <h2 id="oxide-search-options" className={styles['search-tab__heading']}>
          Search options
        </h2>
        {OPTIONS.map((option) => (
          <button
            key={option.insert}
            type="button"
            className={styles['search-tab__option']}
            onClick={() =>
              changeQuery(
                `${query}${query && !query.endsWith(' ') ? ' ' : ''}${option.insert}`,
              )
            }
          >
            <span className={styles['search-tab__plus']} aria-hidden>
              <Icon glyph={<PlusIcon />} size="16" />
            </span>
            <span>
              <strong>{option.label}</strong> {option.hint}
            </span>
          </button>
        ))}
      </section>
    );
  } else {
    body = (
      <>
        <OxideFilterChips
          label="Result type"
          value={scope}
          onChange={setScope}
          options={[
            { id: 'messages', label: 'Messages' },
            { id: 'files', label: 'Files' },
          ]}
        />
        {shown.length ? (
          shown.map((post) => {
            const author = oxideUser(post.userId);
            return scope === 'files' && post.image ? (
              <button
                key={post.id}
                type="button"
                className={styles['search-tab__file']}
                onClick={() => onOpen(post)}
              >
                <Icon glyph={<FileImageOutlineIcon />} size="24" />
                <span className={styles['search-tab__file-text']}>
                  <span className={styles['search-tab__file-name']}>
                    {post.image.name}
                  </span>
                  <span className={styles['search-tab__file-meta']}>
                    {post.image.size} · {author.name} ·{' '}
                    {oxideChannel(post.channelId).name}
                  </span>
                </span>
              </button>
            ) : (
              <FeedRow
                key={post.id}
                list="search"
                name={author.name}
                avatarSrc={author.avatar}
                time={post.time}
                // Search spans teams, so hits name the team (searchPlaceLine).
                context={`${oxideChannel(post.channelId).name} · ${OXIDE_TEAMS[0].name}`}
                body={mentionText(post.body)}
                onClick={() => onOpen(post)}
              />
            );
          })
        ) : (
          <OxideEmptyState
            glyph={<FileSearchOutlineIcon />}
            title="No results"
            subtitle={
              scope === 'files'
                ? `No files matched “${submitted}”.`
                : `No messages matched “${submitted}”. Try fewer words or a different spelling.`
            }
          />
        )}
      </>
    );
  }

  return (
    <OxideScreen
      surface="header"
      header={
        <SearchHeader
          value={query}
          onChange={changeQuery}
          onSubmit={(value) => onSubmittedChange(value.trim())}
          disabled={!gates.searchEnabled}
          onConnectionClick={onConnectionClick}
        />
      }
    >
      {body}
    </OxideScreen>
  );
}
