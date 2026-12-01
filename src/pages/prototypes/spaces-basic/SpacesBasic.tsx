import { useEffect, useState } from 'react';
import {
  BullseyeArrowIcon,
  ClipboardTextOutlineIcon,
  MessageProcessingOutlineIcon,
  ProductRail,
  ProductShell,
} from '@mattermost/compass-proto';
import { Select } from '@mattermost/compass-ui/components/select';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import { usePrototypeChrome } from '@/contexts/PrototypeChromeContext';
import { AddAgentModal } from '../spaces/components/AddAgentModal';
import { AskAgentPanel } from '../spaces/components/AskAgentPanel';
import AgentsScene from '../spaces/scenes/AgentsScene';
import {
  addAgent,
  nowLabel,
  sendChat,
  waitingOnYou,
  type SpaceAgents,
} from '../spaces/spaceAgents';
import {
  ASK_ABOUT_SUGGESTIONS,
  ASK_SUGGESTIONS,
  INITIAL_AGENTS,
  agentsFor,
} from './basicAgents';
import { AddItemsModal } from './components/AddItemsModal';
import { AgentFab } from './components/AgentFab';
import { BasicSidebar, type Route } from './components/BasicSidebar';
import {
  CreateSpaceModal,
  type NewSpaceInput,
} from './components/CreateSpaceModal';
import { EditStatusesModal } from './components/EditStatusesModal';
import { InviteModal, type InviteAccess } from './components/InviteModal';
import ItemScene from './scenes/ItemScene';
import OverviewScene, { type AskAbout } from './scenes/OverviewScene';
import {
  ATTENTION,
  DEFAULT_STATUSES,
  INITIAL_ACTIVITY,
  INITIAL_ITEMS,
  INITIAL_SPACES,
  VIEWERS,
  canOpenOverview,
  canSeeItem,
  inSidebar,
  person,
  type Activity,
  type Space,
  type SpaceItem,
  type StatusOption,
} from './spacesBasicData';
import { INITIAL_LAYOUTS, layoutFor, type SpaceLayout } from './spaceWidgets';
import styles from './SpacesBasic.module.scss';

/**
 * Basic Spaces: a Space is a container in the sidebar that groups channels,
 * page trees, boards and playbook runs, with a plain overview page. No
 * metrics, no status roll-up. Built from the Nov 30 Spaces conversation; see
 * docs/README.md.
 */
export default function SpacesBasic() {
  const { setStartSlot } = usePrototypeChrome();
  const [viewer, setViewer] = useState(VIEWERS[0]!.id);
  const [spaces, setSpaces] = useState<Space[]>(INITIAL_SPACES);
  const [items, setItems] = useState<SpaceItem[]>(INITIAL_ITEMS);
  const [activity, setActivity] = useState<Activity[]>(INITIAL_ACTIVITY);
  const [route, setRoute] = useState<Route>({ type: 'space', id: 'spray' });
  const [creating, setCreating] = useState(false);
  const [adding, setAdding] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [editingStatuses, setEditingStatuses] = useState(false);
  // Agents per Space, as they change in this session.
  const [agentStore, setAgentStore] =
    useState<Record<string, SpaceAgents>>(INITIAL_AGENTS);
  const [agentFocus, setAgentFocus] = useState<string | null>(null);
  const [addingAgent, setAddingAgent] = useState(false);
  const [asking, setAsking] = useState(false);
  const [askChatId, setAskChatId] = useState<string | null>(null);
  // A question started from a row in Needs your attention.
  const [askContext, setAskContext] = useState<AskAbout | null>(null);
  // Each Space's widgets, as people arrange them in this session.
  const [layouts, setLayouts] =
    useState<Record<string, SpaceLayout>>(INITIAL_LAYOUTS);

  // Switching who you view as keeps you where you are when they can see it,
  // and otherwise falls back to the Space the item belongs to, then the
  // first Space in their sidebar.
  const changeViewer = (next: string) => {
    setViewer(next);
    setAsking(false);
    setAskChatId(null);
    const visible = spaces.filter(
      (space) => !space.archived && inSidebar(space, items, next),
    );
    const fallback: Route = { type: 'space', id: visible[0]?.id ?? 'spray' };
    if (route.type === 'item') {
      const item = items.find((entry) => entry.id === route.id);
      if (item && canSeeItem(item, next)) return;
      const parent = spaces.find((space) => space.id === item?.spaceId);
      setRoute(
        parent && inSidebar(parent, items, next)
          ? { type: 'space', id: parent.id }
          : fallback,
      );
      return;
    }
    const space = spaces.find((entry) => entry.id === route.id);
    if (!space || !inSidebar(space, items, next)) setRoute(fallback);
    // Agents belong to the overview: non-members land on the locked overview.
    else if (route.type === 'agents' && !canOpenOverview(space, next))
      setRoute({ type: 'space', id: space.id });
  };

  useEffect(() => {
    setStartSlot(
      <Select
        size="small"
        className={styles['spaces-basic__viewer']}
        aria-label="Viewing as"
        value={viewer}
        zIndex={40}
        onChange={changeViewer}
        options={VIEWERS.map(({ id, note }) => {
          const who = person(id);
          return {
            value: id,
            label: `Viewing as ${who.name}`,
            secondaryLabel: note,
            leadingVisual: <UserAvatar src={who.avatar} alt="" size="20" />,
          };
        })}
      />,
    );
    return () => setStartSlot(null);
    // changeViewer reads the latest state each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewer, spaces, items, route, setStartSlot]);

  const updateSpace = (id: string, patch: Partial<Space>) =>
    setSpaces((prev) =>
      prev.map((space) => (space.id === id ? { ...space, ...patch } : space)),
    );

  const space =
    route.type === 'space'
      ? spaces.find((entry) => entry.id === route.id)
      : undefined;
  // The Space whose agents are in reach: its overview, its Agents page, or
  // anything inside it.
  const agentSpaceId =
    route.type === 'space' || route.type === 'agents'
      ? route.id
      : items.find((entry) => entry.id === route.id)?.spaceId;
  const agentSpace = spaces.find((entry) => entry.id === agentSpaceId);
  const agentAccess = Boolean(
    agentSpace && !agentSpace.archived && canOpenOverview(agentSpace, viewer),
  );
  const spaceAgents = agentsFor(agentStore, agentSpace?.id ?? '');
  const leadAgent = agentAccess
    ? spaceAgents.agents.find((agent) => agent.lead)
    : undefined;
  const askChat = askChatId
    ? spaceAgents.chats.find((chat) => chat.id === askChatId)
    : undefined;
  const updateAgents = (next: SpaceAgents) => {
    if (!agentSpace) return;
    setAgentStore((prev) => ({ ...prev, [agentSpace.id]: next }));
  };
  const openAgents = (spaceId: string, focus: string | null = null) => {
    setAgentFocus(focus);
    setRoute({ type: 'agents', id: spaceId });
  };
  const item =
    route.type === 'item'
      ? items.find((entry) => entry.id === route.id)
      : undefined;
  const itemSpace = item?.spaceId
    ? spaces.find((entry) => entry.id === item.spaceId)
    : undefined;
  const me = person(viewer);

  const addItems = (ids: string[]) => {
    if (!space) return;
    setItems((prev) =>
      prev.map((entry) =>
        ids.includes(entry.id) ? { ...entry, spaceId: space.id } : entry,
      ),
    );
    setActivity((prev) => [
      ...ids.map((id, index) => ({
        id: `added-${id}-${Date.now()}-${index}`,
        itemId: id,
        by: viewer,
        text: '',
        added: true,
        at: 'Just now',
      })),
      ...prev,
    ]);
    setAdding(false);
  };

  const invite = (ids: string[], access: InviteAccess) => {
    if (!space) return;
    updateSpace(space.id, {
      memberIds: [
        ...space.memberIds,
        ...ids.filter((id) => !space.memberIds.includes(id)),
      ],
    });
    if (access === 'everything') {
      setItems((prev) =>
        prev.map((entry) =>
          entry.spaceId === space.id
            ? {
                ...entry,
                access: [
                  ...entry.access,
                  ...ids.filter((id) => !entry.access.includes(id)),
                ],
              }
            : entry,
        ),
      );
    }
    setInviting(false);
  };

  const create = (input: NewSpaceInput) => {
    const id = `space-${Date.now()}`;
    setSpaces((prev) => [
      ...prev.filter((entry) => !entry.archived),
      {
        id,
        ...input,
        ownerId: viewer,
        created: 'Today',
        memberIds: [viewer],
        statuses: DEFAULT_STATUSES,
      },
      ...prev.filter((entry) => entry.archived),
    ]);
    setRoute({ type: 'space', id });
    setCreating(false);
  };

  const rail = (
    <ProductRail
      activeId="spaces"
      navLabel="Products"
      items={[
        {
          id: 'spaces',
          label: 'Spaces',
          icon: <LayersOutlineIcon size={24} />,
        },
        {
          id: 'channels',
          label: 'Channels',
          icon: <MessageProcessingOutlineIcon size={24} />,
        },
        {
          id: 'boards',
          label: 'Boards',
          icon: <BullseyeArrowIcon size={24} />,
        },
        {
          id: 'playbooks',
          label: 'Playbooks',
          icon: <ClipboardTextOutlineIcon size={24} />,
        },
      ]}
    />
  );

  return (
    <div className={styles['spaces-basic__stage']}>
      <div className={styles['spaces-basic__frame']}>
        <ProductShell
          productRail={rail}
          sidebar={
            <BasicSidebar
              spaces={spaces}
              items={items}
              viewer={viewer}
              route={route}
              onNewSpace={() => setCreating(true)}
              onOpenSpace={(id) => setRoute({ type: 'space', id })}
              onOpenItem={(id) => setRoute({ type: 'item', id })}
              agentsWaiting={(spaceId) => {
                const agents = agentsFor(agentStore, spaceId);
                return agents.agents.length ? waitingOnYou(agents) : 0;
              }}
              onOpenAgents={(spaceId) => openAgents(spaceId)}
            />
          }
          userAvatarSrc={me.avatar}
          userAvatarAlt={me.name}
        >
          <div className={styles['spaces-basic']}>
            {space ? (
              <OverviewScene
                key={`${space.id}-${viewer}`}
                space={space}
                items={items}
                activity={activity}
                attention={ATTENTION}
                viewer={viewer}
                spaces={spaces}
                onOpenSpace={(id) => setRoute({ type: 'space', id })}
                layout={layoutFor(layouts, space.id)}
                onLayoutChange={(next) =>
                  setLayouts((prev) => ({ ...prev, [space.id]: next }))
                }
                agentWork={
                  agentAccess
                    ? spaceAgents.work
                        .filter(
                          (work) =>
                            work.state === 'needs-input' ||
                            work.state === 'ready',
                        )
                        .map((work) => ({
                          id: work.id,
                          title: work.title,
                          agent:
                            spaceAgents.agents.find(
                              (agent) => agent.id === work.agentId,
                            )?.name ?? 'Agent',
                          ask: work.state === 'needs-input',
                          at: work.updated,
                          detail: work.question?.text ?? work.result?.text,
                        }))
                    : []
                }
                onOpenAgentWork={(id) => openAgents(space.id, id)}
                onAskAbout={
                  leadAgent
                    ? (about) => {
                        setAskChatId(null);
                        setAskContext(about);
                        setAsking(true);
                      }
                    : undefined
                }
                onOpenItem={(id) => setRoute({ type: 'item', id })}
                onAdd={() => setAdding(true)}
                onInvite={() => setInviting(true)}
                onStatus={(statusId) => updateSpace(space.id, { statusId })}
                onEditStatuses={() => setEditingStatuses(true)}
                onArchive={() => updateSpace(space.id, { archived: true })}
                onRestore={() => updateSpace(space.id, { archived: false })}
              />
            ) : route.type === 'agents' && agentSpace ? (
              <AgentsScene
                key={agentSpace.id}
                grouped
                spaceName={agentSpace.name}
                agents={spaceAgents}
                onChange={updateAgents}
                focusId={agentFocus}
                onFocus={setAgentFocus}
                onAddAgent={() => setAddingAgent(true)}
                onOpenSpace={() =>
                  setRoute({ type: 'space', id: agentSpace.id })
                }
              />
            ) : item ? (
              <ItemScene
                item={item}
                space={itemSpace}
                activity={activity}
                onOpenSpace={(id) => setRoute({ type: 'space', id })}
              />
            ) : null}
            {leadAgent && agentSpace ? (
              <AgentFab
                open={asking}
                onToggle={() => {
                  // The round button always opens the general chat.
                  setAskContext(null);
                  setAsking((on) => !on);
                }}
                onClose={() => setAsking(false)}
                agentName={leadAgent.name}
              >
                <AskAgentPanel
                  spaceName={agentSpace.name}
                  agent={leadAgent}
                  agents={spaceAgents.agents}
                  chat={askChat}
                  context={
                    askContext && !askChat
                      ? { title: askContext.title, detail: askContext.detail }
                      : undefined
                  }
                  suggestions={
                    askContext
                      ? ASK_ABOUT_SUGGESTIONS[askContext.kind]
                      : ASK_SUGGESTIONS
                  }
                  onSend={(text) => {
                    const { next, chatId } = sendChat(
                      spaceAgents,
                      askChat
                        ? { chatId: askChat.id }
                        : { agentId: leadAgent.id },
                      text,
                      viewer,
                      nowLabel(),
                      // The first answer in a chat about a row is about it.
                      askContext && !askChat ? askContext.answer : undefined,
                    );
                    updateAgents(next);
                    setAskChatId(chatId);
                    setAskContext(null);
                  }}
                  recent={spaceAgents.chats.filter(
                    (chat) => chat.agentId === leadAgent.id,
                  )}
                  onOpenChat={setAskChatId}
                  onBack={() => {
                    setAskChatId(null);
                    setAskContext(null);
                  }}
                  onClose={() => setAsking(false)}
                />
              </AgentFab>
            ) : null}
          </div>
        </ProductShell>
      </div>
      {space ? (
        <>
          <AddItemsModal
            open={adding}
            space={space}
            spaces={spaces}
            items={items}
            viewer={viewer}
            onClose={() => setAdding(false)}
            onAdd={addItems}
          />
          <EditStatusesModal
            open={editingStatuses}
            spaceName={space.name}
            statuses={space.statuses}
            onClose={() => setEditingStatuses(false)}
            onSave={(statuses: StatusOption[]) => {
              // A removed status clears the Space's status.
              updateSpace(space.id, {
                statuses,
                statusId: statuses.some(
                  (status) => status.id === space.statusId,
                )
                  ? space.statusId
                  : null,
              });
              setEditingStatuses(false);
            }}
          />
          <InviteModal
            open={inviting}
            space={space}
            items={items}
            onClose={() => setInviting(false)}
            onInvite={invite}
          />
        </>
      ) : null}
      {agentSpace ? (
        <AddAgentModal
          open={addingAgent}
          spaceName={agentSpace.name}
          lead={spaceAgents.agents.find((agent) => agent.lead)}
          onClose={() => setAddingAgent(false)}
          onAdd={(input) => {
            const { next, workId } = addAgent(spaceAgents, input, viewer);
            updateAgents(next);
            setAddingAgent(false);
            openAgents(agentSpace.id, workId);
          }}
        />
      ) : null}
      <CreateSpaceModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreate={create}
      />
    </div>
  );
}
