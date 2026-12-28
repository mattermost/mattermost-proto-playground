import type { ReactNode } from 'react';
import BotAccounts from '@mattermost/compass-ui/illustrations/bot-accounts';
import Calls from '@mattermost/compass-ui/illustrations/calls';
import Server from '@mattermost/compass-ui/illustrations/server';
import SiteError from '@mattermost/compass-ui/illustrations/site-error';

export interface WelcomePage {
  id: string;
  illustration: ReactNode;
  title: ReactNode;
  body: ReactNode;
}

/**
 * The shipped Welcome story (onboarding.md §1). Titles never say "chat".
 * "mission-critical work" is Marigold and kept together on one line.
 */
export const OXIDE_WELCOME_PAGES: WelcomePage[] = [
  {
    id: 'platform',
    illustration: <Server />,
    title: (
      <>
        Built for <mark>mission&#8209;critical&nbsp;work</mark>
      </>
    ),
    body: 'Secure messaging, calls, and agents for the teams that keep critical operations running.',
  },
  {
    id: 'agents',
    illustration: <BotAccounts />,
    title: 'Work alongside agents',
    body: 'Ask an agent to summarize a channel, find an answer, or get work done. Right from your phone.',
  },
  {
    id: 'calls',
    illustration: <Calls />,
    title: 'Secure calls',
    body: 'Move from a conversation to a secure audio call in a single tap.',
  },
  {
    id: 'field',
    illustration: <SiteError />,
    title: 'Designed for the field',
    body: 'Stay connected when the network is limited, degraded, or contested.',
  },
];
