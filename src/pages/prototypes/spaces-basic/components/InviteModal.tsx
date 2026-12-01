import { useState } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import { Modal, ModalOverlay } from '@mattermost/compass-ui/components/modal';
import { Radio } from '@mattermost/compass-ui/components/radio';
import { SectionNotice } from '@mattermost/compass-ui/components/section-notice';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import {
  INVITABLE,
  KIND_LABEL,
  canOpenOverview,
  canSeeItem,
  itemsIn,
  person,
  type Space,
  type SpaceItem,
} from '../spacesBasicData';
import { ItemGlyph } from './itemGlyph';
import styles from './BasicModals.module.scss';

export type InviteAccess = 'everything' | 'overview';

export interface InviteModalProps {
  open: boolean;
  space: Space;
  items: SpaceItem[];
  onClose: () => void;
  onInvite: (ids: string[], access: InviteAccess) => void;
}

/**
 * Invite people to a Space's overview. Before anyone is added, it shows what
 * they can't open yet and asks whether to give them access to it or keep it
 * hidden from them.
 */
export function InviteModal({
  open,
  space,
  items,
  onClose,
  onInvite,
}: InviteModalProps) {
  const [step, setStep] = useState<'pick' | 'confirm'>('pick');
  const [picked, setPicked] = useState<string[]>([]);
  const [access, setAccess] = useState<InviteAccess>('everything');

  const candidates = INVITABLE.filter((id) => !canOpenOverview(space, id));
  const contents = itemsIn(items, space.id);
  // What each picked person can't open yet.
  const missing = contents.filter((item) =>
    picked.some((id) => !canSeeItem(item, id)),
  );
  const privateCount = missing.filter(
    (item) => item.kind === 'channel' && item.private,
  ).length;
  const names = picked.map((id) => person(id).name.split(' ')[0]);
  const who =
    names.length <= 2
      ? names.join(' and ')
      : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

  const toggle = (id: string) =>
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((other) => other !== id) : [...prev, id],
    );

  const reset = () => {
    setStep('pick');
    setPicked([]);
    setAccess('everything');
  };

  const confirm = () =>
    onInvite(picked, missing.length === 0 ? 'overview' : access);

  return (
    <ModalOverlay open={open} onClose={onClose} onExited={reset}>
      <Modal
        title={`Invite to ${space.name}`}
        subtitle={step === 'confirm' ? 'Check what they can open' : undefined}
        onClose={onClose}
        showBackButton={step === 'confirm'}
        onBack={() => setStep('pick')}
        scrollable
        footer={
          step === 'pick' ? (
            <>
              <Button emphasis="tertiary" onClick={onClose}>
                Cancel
              </Button>
              <Button
                emphasis="primary"
                disabled={picked.length === 0}
                onClick={() => setStep('confirm')}
              >
                Next
              </Button>
            </>
          ) : (
            <>
              <Button emphasis="tertiary" onClick={() => setStep('pick')}>
                Back
              </Button>
              <Button emphasis="primary" onClick={confirm}>
                {missing.length > 0 && access === 'everything'
                  ? 'Invite and give access'
                  : 'Invite'}
              </Button>
            </>
          )
        }
      >
        {step === 'pick' ? (
          <div className={styles['basic-modal']}>
            <p className={styles['basic-modal__intro']}>
              People you invite can open this Space’s overview. You’ll choose
              what else they can open next.
            </p>
            <div
              className={styles['basic-modal__list']}
              role="group"
              aria-label="People"
            >
              {candidates.map((id) => {
                const who = person(id);
                const on = picked.includes(id);
                return (
                  <MenuItem
                    key={id}
                    label={who.name}
                    secondaryLabel={who.role}
                    leadingVisual={
                      <UserAvatar src={who.avatar} alt="" size="24" />
                    }
                    trailingElement={on}
                    aria-pressed={on}
                    onClick={() => toggle(id)}
                  />
                );
              })}
            </div>
          </div>
        ) : missing.length === 0 ? (
          <div className={styles['basic-modal']}>
            <p className={styles['basic-modal__intro']}>
              {who} can already open everything in this Space. Inviting them
              only adds the overview.
            </p>
          </div>
        ) : (
          <div className={styles['basic-modal']}>
            <p className={styles['basic-modal__intro']}>
              {who} can’t open {missing.length}{' '}
              {missing.length === 1 ? 'item' : 'items'} in this Space yet.
            </p>
            <div
              className={styles['basic-modal__choices']}
              role="radiogroup"
              aria-label="What they can open"
            >
              <Radio
                name="invite-access"
                checked={access === 'everything'}
                onChange={() => setAccess('everything')}
              >
                <span className={styles['basic-modal__choice']}>
                  <span className={styles['basic-modal__choice-title']}>
                    Give access to everything in this Space
                  </span>
                  <span className={styles['basic-modal__choice-detail']}>
                    They’re added to each item below.
                  </span>
                </span>
              </Radio>
              <Radio
                name="invite-access"
                checked={access === 'overview'}
                onChange={() => setAccess('overview')}
              >
                <span className={styles['basic-modal__choice']}>
                  <span className={styles['basic-modal__choice-title']}>
                    Only what they can already open
                  </span>
                  <span className={styles['basic-modal__choice-detail']}>
                    The overview hides the items below from them.
                  </span>
                </span>
              </Radio>
            </div>
            {access === 'everything' && privateCount > 0 ? (
              <SectionNotice
                type="warning"
                title={`This adds them to ${privateCount} private ${
                  privateCount === 1 ? 'channel' : 'channels'
                }`}
                description="They’ll see the full history of each one."
              />
            ) : null}
            <div
              className={styles['basic-modal__list']}
              role="list"
              aria-label={
                access === 'everything'
                  ? 'They get access to'
                  : 'Hidden from them'
              }
            >
              <p className={styles['basic-modal__subhead']}>
                {access === 'everything'
                  ? 'They get access to'
                  : 'Hidden from them'}
              </p>
              {missing.map((item) => (
                <div
                  key={item.id}
                  role="listitem"
                  className={styles['basic-modal__item']}
                >
                  <ItemGlyph item={item} size="16" />
                  <span className={styles['basic-modal__item-name']}>
                    {item.name}
                  </span>
                  <span className={styles['basic-modal__item-kind']}>
                    {item.kind === 'channel' && item.private
                      ? 'Private channel'
                      : KIND_LABEL[item.kind].one}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </ModalOverlay>
  );
}
