import type { ReactNode } from 'react';
import AccountOutlineIcon from '@mattermost/compass-icons/components/account-outline';
import BellOutlineIcon from '@mattermost/compass-icons/components/bell-outline';
import BookmarkOutlineIcon from '@mattermost/compass-icons/components/bookmark-outline';
import HomeVariantOutlineIcon from '@mattermost/compass-icons/components/home-variant-outline';
import MagnifyIcon from '@mattermost/compass-icons/components/magnify';

/** The five Home tabs, in order (HomeTab.kt). */
export type OxideHomeTab = 'home' | 'search' | 'activity' | 'saved' | 'you';

export const OXIDE_HOME_TABS: {
  id: OxideHomeTab;
  label: string;
  glyph: ReactNode;
}[] = [
  { id: 'home', label: 'Home', glyph: <HomeVariantOutlineIcon /> },
  { id: 'search', label: 'Search', glyph: <MagnifyIcon /> },
  { id: 'activity', label: 'Activity', glyph: <BellOutlineIcon /> },
  { id: 'saved', label: 'Saved', glyph: <BookmarkOutlineIcon /> },
  { id: 'you', label: 'You', glyph: <AccountOutlineIcon /> },
];
