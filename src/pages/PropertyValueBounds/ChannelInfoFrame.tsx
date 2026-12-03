import type { ReactNode } from 'react';
import ArchiveOutlineIcon from '@mattermost/compass-icons/components/archive-outline';
import ChannelHeader from '@/components/ui/ChannelHeader/ChannelHeader';
import ChannelShell from '@/components/ui/ChannelShell/ChannelShell';
import MessageInput from '@/components/ui/MessageInput';
import Scrollbars from '@/components/ui/Scrollbars/Scrollbars';
import RightSidebar, { RightSidebarHeader } from '@/components/ui/RightSidebar';
import Icon from '@/components/ui/Icon/Icon';
import shellStyles from '@/components/ui/ChannelShell/ChannelShell.module.scss';
import ChannelClassificationBanner from '@/pages/AttributeHubTeamSettings/ChannelClassificationBanner';
import bannerStyles from '@/pages/AttributeHubTeamSettings/MissingValuesBanner.module.scss';
import ChannelAttributeHeaderStack from '@/pages/AttributeHubTeamSettings/ChannelAttributeHeaderStack';
import headerStackStyles from '@/pages/AttributeHubTeamSettings/ChannelAttributeHeaderStack.module.scss';
import archivedStyles from '@/pages/AttributeHubTeamSettings/UnarchiveChannelView.module.scss';
import avatarLeonard from '@/assets/avatars/Leonard Riley.png';
import { pillId, type Level } from './valueBoundsModel';
import styles from './ChannelInfoFrame.module.scss';

export interface ChannelInfoFrameProps {
  channelName: string;
  memberCount: number;
  pinnedCount: number;
  /** The channel's classification; shown in the channel banner under the header. */
  level: Level;
  /** The server's level; shown in the global banner at the top of the app. */
  serverLevel: Level;
  rhsOpen: boolean;
  onRhsOpenChange: (open: boolean) => void;
  /** Red dot on the header info button, as for missing attributes. */
  infoBadgeLabel?: string;
  /** Strip pinned over the messages (missing-attributes style). */
  centerStrip?: ReactNode;
  /** Info sidebar body (usually ChannelInfoSidebar). */
  sidebar: ReactNode;
  messages: ReactNode;
  archived?: boolean;
  /** Dialogs, rendered over the frame. */
  overlays?: ReactNode;
}

/**
 * Channel view with the Info sidebar on the right, where channel attribute
 * values are viewed and changed. The top banner is the server's level; the
 * channel's own level sits in the channel banner under the header, as in
 * Channel Attributes › Channel view. Shared by the value-limits channel scenes.
 */
export default function ChannelInfoFrame({
  channelName,
  memberCount,
  pinnedCount,
  level,
  serverLevel,
  rhsOpen,
  onRhsOpenChange,
  infoBadgeLabel,
  centerStrip,
  sidebar,
  messages,
  archived = false,
  overlays,
}: ChannelInfoFrameProps) {
  return (
    <div className={styles['frame']}>
      <ChannelShell
        topBanner={<ChannelClassificationBanner valueId={pillId(serverLevel)} label={serverLevel} />}
        teamName="Operations"
        userAvatarSrc={avatarLeonard}
        userAvatarAlt="Leonard Riley"
        channelHeader={
          <ChannelAttributeHeaderStack
            layout="inline"
            titleBar={
              <ChannelHeader
                type="Channel"
                name={channelName}
                memberCount={memberCount}
                pinnedCount={pinnedCount}
                onInfoClick={() => onRhsOpenChange(!rhsOpen)}
                infoToggled={rhsOpen}
                infoBadge={
                  infoBadgeLabel ? (
                    <span
                      className={headerStackStyles['missing-info__badge']}
                      aria-label={infoBadgeLabel}
                    />
                  ) : undefined
                }
              />
            }
            banner={<ChannelClassificationBanner valueId={pillId(level)} label={level} />}
          />
        }
        trailing={
          rhsOpen ? (
            <RightSidebar
              alignBody="start"
              className={shellStyles['channel-shell__right-sidebar']}
              header={
                <RightSidebarHeader
                  title="Info"
                  secondaryTitle={channelName}
                  onExpand={() => {}}
                  onClose={() => onRhsOpenChange(false)}
                />
              }
            >
              {sidebar}
            </RightSidebar>
          ) : undefined
        }
      >
        <>
          <div
            className={[
              bannerStyles['center-messages'],
              rhsOpen ? bannerStyles['center-messages--rhs'] : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {centerStrip}
            <div className={shellStyles['channel-shell__messages']}>
              <Scrollbars>
                <div className={shellStyles['channel-shell__messages-list']}>{messages}</div>
              </Scrollbars>
            </div>
          </div>
          <div className={shellStyles['channel-shell__message-input']}>
            {archived ? (
              <div className={archivedStyles['unarchive-view__banner']}>
                <Icon size="16" glyph={<ArchiveOutlineIcon />} />
                <span>This channel is archived.</span>
              </div>
            ) : (
              <MessageInput placeholder={`Write to ${channelName}`} />
            )}
          </div>
        </>
      </ChannelShell>
      {overlays}
    </div>
  );
}
