import aikoTan from '@/assets/avatars/Aiko Tan.png';
import danielleOkoro from '@/assets/avatars/Danielle Okoro.png';
import leonardRiley from '@/assets/avatars/Leonard Riley.png';
import marcoRinaldi from '@/assets/avatars/Marco Rinaldi.png';
import sofiaBauer from '@/assets/avatars/Sofia Bauer.png';

/** Person that can be assigned on a post from the composer. */
export interface ComposerAssignee {
  id: string;
  name: string;
  username: string;
  avatar: string;
}

/** Channel members available in the assignee picker. */
export const COMPOSER_ASSIGNEES: ComposerAssignee[] = [
  {
    id: 'aiko-tan',
    name: 'Aiko Tan',
    username: 'aiko.tan',
    avatar: aikoTan,
  },
  {
    id: 'leonard-riley',
    name: 'Leonard Riley',
    username: 'leonard.riley',
    avatar: leonardRiley,
  },
  {
    id: 'sofia-bauer',
    name: 'Sofia Bauer',
    username: 'sofia.bauer',
    avatar: sofiaBauer,
  },
  {
    id: 'marco-rinaldi',
    name: 'Marco Rinaldi',
    username: 'marco.rinaldi',
    avatar: marcoRinaldi,
  },
  {
    id: 'danielle-okoro',
    name: 'Danielle Okoro',
    username: 'danielle.okoro',
    avatar: danielleOkoro,
  },
];

export function composerAssigneeById(id: string): ComposerAssignee | undefined {
  return COMPOSER_ASSIGNEES.find((person) => person.id === id);
}
