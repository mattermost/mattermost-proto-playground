import type { ComponentType } from 'react';
import ExternalCallParticipants from '@/pages/prototypes/external-call-participants/ExternalCallParticipants';
import MobileHomeChannel from '@/pages/prototypes/mobile-home-channel/MobileHomeChannel';
import WorkingHours from '@/pages/prototypes/working-hours/WorkingHours';
import WorkingHoursMobile from '@/pages/prototypes/working-hours-mobile/WorkingHoursMobile';
import OutboundCalls from '@/pages/prototypes/outbound-calls/OutboundCalls';
import UniversalSearch from '@/pages/prototypes/universal-search/UniversalSearch';
import VideoCalls from '@/pages/prototypes/video-calls/VideoCalls';
import Oxide from '@/pages/prototypes/oxide/Oxide';
import Conflux from '@/pages/prototypes/conflux/Conflux';
import Boards from '@/pages/prototypes/boards/Boards';

export type PrototypeEntry = {
  id: string;
  label: string;
  path: string;
  component: ComponentType;
};

export const PROTOTYPES: PrototypeEntry[] = [
  {
    id: 'external-call-participants',
    label: 'External Call Participants',
    path: '/prototypes/external-call-participants',
    component: ExternalCallParticipants,
  },
  {
    id: 'mobile-home-channel',
    label: 'Mobile sample',
    path: '/prototypes/mobile-home-channel',
    component: MobileHomeChannel,
  },
  {
    id: 'working-hours',
    label: 'Working Hours',
    path: '/prototypes/working-hours',
    component: WorkingHours,
  },
  {
    id: 'working-hours-mobile',
    label: 'Working Hours (mobile)',
    path: '/prototypes/working-hours-mobile',
    component: WorkingHoursMobile,
  },
  {
    id: 'outbound-calls',
    label: 'Outbound Calls',
    path: '/prototypes/outbound-calls',
    component: OutboundCalls,
  },
  {
    id: 'universal-search',
    label: 'Universal Search',
    path: '/prototypes/universal-search',
    component: UniversalSearch,
  },
  {
    id: 'video-calls',
    label: 'Video Calls',
    path: '/prototypes/video-calls',
    component: VideoCalls,
  },
  {
    id: 'oxide',
    label: 'Oxide sample',
    path: '/prototypes/oxide',
    component: Oxide,
  },
  {
    id: 'conflux',
    label: 'Conflux (Docs)',
    path: '/prototypes/conflux',
    component: Conflux,
  },
  {
    id: 'boards',
    label: 'Boards',
    path: '/prototypes/boards',
    component: Boards,
  },
];

export function getPrototypeByPath(
  pathname: string,
): PrototypeEntry | undefined {
  const normalized =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;
  return PROTOTYPES.find((p) => p.path === normalized);
}
