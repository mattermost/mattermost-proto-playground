import CallSheet from './CallSheet';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import HandRightIcon from '@mattermost/compass-icons/components/hand-right';
import HandRightOutlineIcon from '@mattermost/compass-icons/components/hand-right-outline';
import { REACTIONS } from '../../mobileVideoCallsData';
import styles from './ReactionsSheet.module.scss';

interface ReactionsSheetProps {
  open: boolean;
  formFactor?: 'phone' | 'tablet';
  handRaised: boolean;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onToggleHand: () => void;
}

export default function ReactionsSheet({
  open,
  formFactor,
  handRaised,
  onClose,
  onReact,
  onToggleHand,
}: ReactionsSheetProps) {
  return (
    <CallSheet
      open={open}
      onClose={onClose}
      title="Reactions"
      formFactor={formFactor}
    >
      <div className={styles['reactions']}>
        <div className={styles['reactions__emoji-row']}>
          {REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className={styles['reactions__emoji-btn']}
              aria-label={emoji}
              onClick={() => {
                onReact(emoji);
                onClose();
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
        <div className={styles['reactions__hand']}>
          <Button
            emphasis={handRaised ? 'primary' : 'tertiary'}
            size="medium"
            leadingIcon={
              <Icon
                glyph={
                  handRaised ? <HandRightIcon /> : <HandRightOutlineIcon />
                }
                size="20"
              />
            }
            onClick={() => {
              onToggleHand();
              onClose();
            }}
          >
            {handRaised ? 'Lower hand' : 'Raise hand'}
          </Button>
        </div>
      </div>
    </CallSheet>
  );
}
