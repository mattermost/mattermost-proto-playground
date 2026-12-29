/**
 * Oxide kit — building blocks for prototypes of Mattermost Oxide, the
 * Android / iOS client built for contested networks. Start a prototype with
 * `OxidePrototype`; see `src/oxide/README.md`.
 */

// Setup
export * from './OxidePrototype';
export * from './OxideProvider';
export * from './components/OxidePhone';
export * from './components/AndroidFrame';
export * from './types';
export * from './utils/mentionText';

// Onboarding (brand surface)
export * from './components/OnboardingSurface';
export * from './components/OnboardingScreen';
export * from './components/OnboardingField';
export * from './components/OnboardingButton';
export * from './components/OnboardingRow';
export * from './components/MattermostLockup';
export * from './components/BrandLoader';
export * from './components/WelcomeStory';

// App shell
export * from './components/OxideTabScaffold';
export * from './components/OxideTabBar';
export * from './components/OxideScreen';
export * from './components/OxideTopBar';
export * from './components/OxideIconButton';
export * from './components/OxideOverflowMenu';
export * from './components/ConnectionDot';
export * from './components/OxideEmptyState';

// Home (channel list)
export * from './components/ChannelListHeader';
export * from './components/FindChannelsRow';
export * from './components/ShortcutTiles';
export * from './components/SidebarCategory';
export * from './components/ChannelRow';

// Tabs (Search, Activity, Saved, You)
export * from './components/SearchHeader';
export * from './components/OxideFilterChips';
export * from './components/FeedRow';
export * from './components/YouHub';

// Channel and thread
export * from './components/ConversationHeader';
export * from './components/ThreadFollowChip';
export * from './components/PostRow';
export * from './components/PostList';
export * from './components/GatedImage';
export * from './components/ComposeBar';

// Calls
export * from './components/JoinCallBanner';
export * from './components/CurrentCallBar';
export * from './components/CallParticipant';
export * from './components/CallScreen';
export * from './hooks/useOxideCall';

// Overlays
export * from './components/OxideSheet';
export * from './components/OxideSheetAction';
export * from './components/OxideAlertDialog';
export * from './components/ServersDrawer';
export * from './components/TeamSwitcherSheet';

// Network (DDIL)
export * from './components/NetworkModeSheet';
export * from './components/NetworkStatusSheet';
export * from './components/ConnectionBanner';
export * from './hooks/useOxideOutbox';

// Demo data
export * from './fixtures/oxideFixtures';
