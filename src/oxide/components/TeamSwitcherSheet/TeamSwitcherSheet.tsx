import CheckIcon from '@mattermost/compass-icons/components/check';
import DockLeftIcon from '@mattermost/compass-icons/components/dock-left';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MentionBadge } from '@mattermost/compass-ui/components/mention-badge';
import { TeamAvatar } from '@mattermost/compass-ui/components/team-avatar';
import { cx } from '../../utils/cx';
import { OxideSheet } from '../OxideSheet';
import styles from './TeamSwitcherSheet.module.scss';

export interface TeamSwitcherTeam {
  id: string;
  name: string;
  initials: string;
  mentions?: number;
  unread?: boolean;
}

export interface TeamSwitcherSheetProps {
  open: boolean;
  onClose: () => void;
  teams: TeamSwitcherTeam[];
  activeId: string;
  onSelect: (id: string) => void;
  /** "+" in the title bar: join another team. */
  onJoin?: () => void;
  /** Footer toggle; omit to hide it. */
  teamRailShown?: boolean;
  onTeamRailToggle?: () => void;
}

/**
 * Switch team sheet (TeamSwitcherSheetContent.kt) on sidebar colours: team
 * rows with a check, mention jewel or unread dot centred in one 24 slot, and
 * the Show / Hide team sidebar footer.
 */
export default function TeamSwitcherSheet({
  open,
  onClose,
  teams,
  activeId,
  onSelect,
  onJoin,
  teamRailShown,
  onTeamRailToggle,
}: TeamSwitcherSheetProps) {
  return (
    <OxideSheet
      open={open}
      onClose={onClose}
      label="Switch team"
      tone="sidebar"
      action={onJoin ? { label: 'Join', onClick: onJoin } : undefined}
      showTitle
    >
      {teams.map((team) => {
        const active = team.id === activeId;
        return (
          <button
            key={team.id}
            type="button"
            className={cx(
              styles['team-switcher-sheet__row'],
              active && styles['team-switcher-sheet__row--active'],
            )}
            aria-current={active ? 'true' : undefined}
            onClick={() => onSelect(team.id)}
          >
            <TeamAvatar size="32" initials={team.initials} alt="" />
            <span className={styles['team-switcher-sheet__name']}>
              {team.name}
            </span>
            <span className={styles['team-switcher-sheet__slot']}>
              {active ? (
                <Icon
                  className={styles['team-switcher-sheet__check']}
                  glyph={<CheckIcon />}
                  size="20"
                />
              ) : team.mentions ? (
                <MentionBadge count={team.mentions} />
              ) : team.unread ? (
                <span
                  className={styles['team-switcher-sheet__dot']}
                  aria-label="Unread"
                />
              ) : null}
            </span>
          </button>
        );
      })}
      {onTeamRailToggle ? (
        <button
          type="button"
          className={cx(
            styles['team-switcher-sheet__row'],
            styles['team-switcher-sheet__row--footer'],
          )}
          onClick={onTeamRailToggle}
        >
          <Icon glyph={<DockLeftIcon />} size="20" />
          <span className={styles['team-switcher-sheet__name']}>
            {teamRailShown ? 'Hide team sidebar' : 'Show team sidebar'}
          </span>
        </button>
      ) : null}
    </OxideSheet>
  );
}
