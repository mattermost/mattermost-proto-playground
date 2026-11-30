import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BullseyeArrowIcon,
  ChannelHeader,
  ClipboardTextOutlineIcon,
  MessageProcessingOutlineIcon,
  ProductRail,
  ProductShell,
} from '@mattermost/compass-proto';
import { Chip } from '@mattermost/compass-ui/components/chip';
import LayersOutlineIcon from '@mattermost/compass-icons/components/layers-outline';
import { Select } from '@mattermost/compass-ui/components/select';
import SceneSwitcher from '@/components/navigation/SceneSwitcher/SceneSwitcher';
import { usePrototypeChrome } from '@/contexts/PrototypeChromeContext';
import { AddAgentModal } from './components/AddAgentModal';
import { AgentChatBox } from './components/AgentChatBox';
import { AskAgentButton, AskAgentPanel } from './components/AskAgentPanel';
import { EditDashboardButton } from './components/Dashboard';
import {
  defaultOverviewBoard,
  type OverviewBoard,
} from './components/dashboardLayout';
import { NewSpaceModal } from './components/NewSpaceModal';
import { SpaceChannel } from './components/SpaceChannel';
import AssignedScene from './scenes/AssignedScene';
import PageScene from './scenes/PageScene';
import { homeAttentionFor } from './homeAttention';
import { myTasksFor } from './myTasks';
import { docFor } from './spaceDocs';
import { SpaceChildHeader } from './components/SpaceChildHeader';
import { SpaceHeader } from './components/SpaceHeader';
import { SpacesSidebar, type SidebarChild } from './components/SpacesSidebar';
import { ViewingAs } from './components/ViewingAs';
import {
  ENVIRONMENTS,
  environmentById,
  type RollupNode,
  type RollupView,
  type SpaceFixture,
  type UseCaseId,
} from './environments';
import AgentsScene from './scenes/AgentsScene';
import BoardScene from './scenes/BoardScene';
import MissionBoard from './scenes/MissionBoard';
import CloseScene from './scenes/CloseScene';
import CreatedSpaceScene from './scenes/CreatedSpaceScene';
import DayScene from './scenes/DayScene';
import DecisionScene from './scenes/DecisionScene';
import OverviewScene from './scenes/OverviewScene';
import RunScene from './scenes/RunScene';
import StandingSpaceScene from './scenes/StandingSpaceScene';
import {
  rollupHealth,
  spaceConcept,
  type PhaseOverride,
} from './spaceConcepts';
import { newRunDetail, runDetail } from './runDetails';
import {
  addAgent,
  initialAgents,
  nowLabel,
  sendChat,
  waitingOnYou,
  type SpaceAgents,
} from './spaceAgents';
import type { CreatedSpace } from './spaceTemplates';
import { SHOWCASE_SPACES } from './showcaseSpaces';
import { spacePack } from './spacePacks';
import { HEALTH_LABEL, HEALTH_TAG, ME, PEOPLE } from './spacesData';
import { presetFor, type StoryState } from './spacesStory';
import styles from './Spaces.module.scss';

type ScreenId =
  | 'home'
  | 'assigned'
  | 'space'
  | 'agents'
  | 'channel'
  | 'board'
  | 'run'
  | 'page'
  | 'decision'
  | 'close';

// Home is Matt's surface. Flip to false to hide the Home tab and sidebar row.
const SHOW_HOME = true;

// Agents isn't listed: it opens from the Agents row under each Space in the
// sidebar, and the switcher is already as wide as the top bar allows.
const ALL_SCREENS: { id: ScreenId | 'new'; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'space', label: 'Space' },
  { id: 'channel', label: 'Channel' },
  { id: 'board', label: 'Board' },
  { id: 'run', label: 'Playbook Run' },
  { id: 'decision', label: 'Decision' },
  { id: 'close', label: 'Close' },
  { id: 'new', label: 'New Space' },
];

const SCREENS = SHOW_HOME
  ? ALL_SCREENS
  : ALL_SCREENS.filter((item) => item.id !== 'home');

type AgentStore = Record<string, SpaceAgents>;

/** A Space's agents: what changed in this session, or where they started. */
function agentsFor(
  store: AgentStore,
  useCase: UseCaseId,
  spaceId: string,
  isCreated: boolean,
): SpaceAgents {
  return (
    store[`${useCase}:${spaceId}`] ??
    (isCreated
      ? initialAgents({ spaceId })
      : initialAgents({ useCase, pack: spacePack(useCase) }))
  );
}

/** The Agents row each Space starts its sidebar list with. */
function agentsNode(spaceId: string, agents: SpaceAgents): RollupNode {
  const waiting = waitingOnYou(agents);
  return {
    id: `agents:${spaceId}`,
    name: 'Agents',
    kind: 'Agents',
    mentions: waiting || undefined,
  };
}

// Rows left out of the sidebar. They still open from the overview panels.
const HIDDEN_IN_SIDEBAR = new Set([
  'MSN-104 ISR Orbit',
  'Intercept',
  'channel:msn-101-tanker',
]);

export default function Spaces() {
  const { setCenterSlot, setStartSlot } = usePrototypeChrome();
  const [useCase, setUseCase] = useState<UseCaseId>('a');
  const [rollup, setRollup] = useState<RollupView>('safe');
  const [screen, setScreen] = useState<ScreenId>(SHOW_HOME ? 'home' : 'space');
  const [spaceId, setSpaceId] = useState<string | null>(null);
  const [childId, setChildId] = useState<string | null>(null);
  const [pageTitle, setPageTitle] = useState<string | null>(null);
  const [channelName, setChannelName] = useState<string | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [story, setStory] = useState<StoryState>(() => presetFor('day'));
  const [creating, setCreating] = useState(false);
  // Agents per Space, once anything about them changes in this session.
  const [agentStore, setAgentStore] = useState<AgentStore>({});
  const [agentFocus, setAgentFocus] = useState<string | null>(null);
  const [addingAgent, setAddingAgent] = useState(false);
  const [asking, setAsking] = useState(false);
  const [askChatId, setAskChatId] = useState<string | null>(null);
  // Each use case's overview keeps its own arrangement while you click around.
  const [boards, setBoards] = useState<
    Partial<Record<UseCaseId, OverviewBoard>>
  >({});
  const [arranging, setArranging] = useState(false);
  const [revealId, setRevealId] = useState<string | undefined>();
  // Starts with the showcase Spaces; the New Space flow adds more.
  const [createdByUseCase, setCreatedByUseCase] =
    useState<Partial<Record<UseCaseId, CreatedSpace[]>>>(SHOWCASE_SPACES);
  // Phases people renamed, reordered, added or removed, per use case.
  const [phaseEdits, setPhaseEdits] = useState<
    Partial<Record<UseCaseId, { lifecycle: string[]; auto: string }>>
  >({});
  const [override, setOverride] = useState<PhaseOverride | null>(
    () => spaceConcept('a').phases.override ?? null,
  );

  const baseEnvironment = environmentById(useCase);
  const created = useMemo(
    () => createdByUseCase[useCase] ?? [],
    [createdByUseCase, useCase],
  );
  // Spaces made with the New Space flow join the sidebar next to the fixtures.
  const environment = useMemo(
    () => ({
      ...baseEnvironment,
      spaces: [
        ...baseEnvironment.spaces,
        ...created.map((space): SpaceFixture => ({
          id: space.id,
          name: space.name,
          vocabulary: space.word,
          tenure: space.tenure,
          summary: '',
          children: [
            agentsNode(
              space.id,
              agentsFor(agentStore, baseEnvironment.id, space.id, true),
            ),
            ...space.runs.map((run) => ({
              id: run.id,
              name: run.name,
              kind: 'Run',
            })),
            ...space.channels.map((channel) => ({
              id: `channel:${channel}`,
              name: channel,
              kind: 'Channel',
            })),
            ...space.pages.map((page) => ({
              id: page.id,
              name: page.title,
              kind: 'Page',
            })),
          ],
        })),
      ],
    }),
    [baseEnvironment, created, agentStore],
  );
  // Metrics people defined with New metric join the org library for every Space.
  const addedMetrics = useMemo(
    () => [
      ...Object.values(createdByUseCase).flatMap((spaces) =>
        (spaces ?? []).flatMap((space) => space.newMeasures ?? []),
      ),
      ...Object.values(boards).flatMap((board) => board?.newMetrics ?? []),
    ],
    [createdByUseCase, boards],
  );
  const pack = spacePack(useCase);
  const baseConcept = spaceConcept(useCase);
  const phaseView = phaseEdits[useCase] ?? {
    lifecycle: [...(baseConcept.phases.lifecycle ?? pack.lifecycle)],
    auto: baseConcept.phases.auto,
  };
  const concept = {
    ...baseConcept,
    phases: {
      ...baseConcept.phases,
      lifecycle: phaseView.lifecycle,
      auto: phaseView.auto,
      skipped: baseConcept.phases.skipped?.filter((item) =>
        phaseView.lifecycle.includes(item.phase),
      ),
    },
  };

  /** A renamed or removed phase carries the automatic phase and override with it. */
  const changePhases = (next: string[]) => {
    const prev = phaseView.lifecycle;
    const follow = (name: string) => {
      if (next.includes(name)) return name;
      const at = prev.indexOf(name);
      return next[Math.min(Math.max(at, 0), next.length - 1)] ?? next[0]!;
    };
    setPhaseEdits((edits) => ({
      ...edits,
      [useCase]: { lifecycle: next, auto: follow(phaseView.auto) },
    }));
    setOverride((current) =>
      current ? { ...current, phase: follow(current.phase) } : current,
    );
  };
  const showRestricted = Boolean(
    environment.compareRollup && rollup === 'leak',
  );
  const leak = showRestricted;

  const visible = useMemo(() => {
    const keep = <T extends { restricted?: boolean }>(items: T[]) =>
      showRestricted ? items : items.filter((item) => !item.restricted);
    const runs = keep(pack.runs);
    const runIds = new Set(runs.map((run) => run.id));
    return {
      runs,
      workstreams: keep(pack.workstreams),
      tasks: pack.tasks.filter((task) => runIds.has(task.runId)),
    };
  }, [pack, showRestricted]);

  // Status combines the same way at every level, and only counts what the
  // viewer can see. In the safe view a hidden critical cell can't turn the
  // Space red, because that would reveal it exists.
  const healthRollup = useMemo(
    () =>
      rollupHealth(
        visible.runs.map((run) => ({ label: run.title, health: run.health })),
      ),
    [visible.runs],
  );
  const spaceHealth = healthRollup.health;
  const temporarySpace = environment.spaces.find(
    (item) => item.tenure === 'temporary',
  );
  const standingSpace =
    screen === 'space' && spaceId
      ? environment.spaces.find(
          (item) => item.id === spaceId && item.tenure === 'standing',
        )
      : undefined;

  // The agents shown belong to the open Space: a created one, or the
  // use case's operation.
  const agentSpaceCreated = Boolean(
    spaceId && created.some((item) => item.id === spaceId),
  );
  const agentSpaceId =
    agentSpaceCreated && spaceId ? spaceId : (temporarySpace?.id ?? '');
  const agentSpaceName = agentSpaceCreated
    ? (created.find((item) => item.id === spaceId)?.name ?? '')
    : pack.name;
  const spaceAgents = agentsFor(
    agentStore,
    useCase,
    agentSpaceId,
    agentSpaceCreated,
  );
  const leadAgent = spaceAgents.agents.find((agent) => agent.lead);
  const updateAgents = (next: SpaceAgents) =>
    setAgentStore((prev) => ({
      ...prev,
      [`${useCase}:${agentSpaceId}`]: next,
    }));
  const openAgents = (focus: string | null = null) => {
    setArranging(false);
    setChildId(`agents:${agentSpaceId}`);
    setAgentFocus(focus);
    setScreen('agents');
  };
  const askChat = askChatId
    ? spaceAgents.chats.find((chat) => chat.id === askChatId)
    : undefined;
  // Sends a message to the lead agent and opens the chat in the Ask panel.
  const askAgent = leadAgent
    ? (text: string) => {
        const { next, chatId } = sendChat(
          spaceAgents,
          { agentId: leadAgent.id },
          text,
          ME.id,
          nowLabel(),
        );
        updateAgents(next);
        setAskChatId(chatId);
        setAsking(true);
      }
    : undefined;
  const askBox =
    leadAgent && askAgent ? (
      <div className={styles['spaces__ask-box']}>
        <AgentChatBox
          placeholder={`Ask ${agentSpaceCreated ? agentSpaceName : pack.name} agent`}
          label={`Ask ${agentSpaceCreated ? agentSpaceName : pack.name} agent`}
          compact
          onSend={askAgent}
        />
      </div>
    ) : null;
  const askButton = leadAgent ? (
    <AskAgentButton open={asking} onToggle={() => setAsking((on) => !on)} />
  ) : null;

  const changePhase = useCallback((phase: string | null) => {
    setOverride(
      phase === null
        ? null
        : { phase, byId: ME.id, at: 'just now', reason: '' },
    );
  }, []);

  const selectUseCase = useCallback((id: UseCaseId) => {
    setUseCase(id);
    setOverride(spaceConcept(id).phases.override ?? null);
    setSpaceId(null);
    setRollup('safe');
    setChildId(null);
    setChannelName(null);
    setRunId(null);
    setAsking(false);
    setAskChatId(null);
    setAgentFocus(null);
  }, []);

  const updateStory = useCallback((update: Partial<StoryState>) => {
    setStory((current) => ({ ...current, ...update }));
  }, []);

  const jumpTo = useCallback((id: ScreenId) => {
    setArranging(false);
    setScreen(id);
    setChildId(null);
    if (id !== 'space') setSpaceId(null);
    if (id === 'decision') setStory(presetFor('decision'));
    if (id === 'close') setStory(presetFor('close'));
  }, []);

  const openSpace = useCallback((id: string) => {
    setArranging(false);
    setSpaceId(id);
    setChildId(null);
    setScreen('space');
  }, []);

  const openChild = useCallback((child: SidebarChild) => {
    setSpaceId(child.spaceId || null);
    setChildId(child.id);
    const kind = child.kind.toLowerCase();
    if (kind === 'channel') {
      setChannelName(child.name);
      setScreen('channel');
      return;
    }
    if (kind === 'board') {
      setScreen('board');
      return;
    }
    if (kind === 'page') {
      setPageTitle(child.name);
      setScreen('page');
      return;
    }
    if (kind === 'run') {
      setRunId(child.id);
      setScreen('run');
      return;
    }
    if (kind === 'agents') {
      setAgentFocus(null);
      setScreen('agents');
      return;
    }
    setScreen('space');
  }, []);

  // BLUE HARBOR tracks missions; other Spaces keep a plain board.
  const boardName = useCase === 'a' ? 'Mission tracking board' : 'Board';

  // The open temporary Space lists what it holds: agents, its board, runs,
  // channels and pages, in that order.
  const linked = useMemo(() => {
    const space = environment.spaces.find(
      (item) => item.tenure === 'temporary',
    );
    if (!space) return undefined;
    const channels = showRestricted
      ? pack.channels
      : pack.channels.filter((channel) => !channel.restricted);
    const nodes: RollupNode[] = [
      agentsNode(space.id, agentsFor(agentStore, useCase, space.id, false)),
      { id: 'board', name: boardName, kind: 'Board' },
      ...visible.runs.map((run) => ({
        id: run.id,
        name: run.title,
        kind: 'Run',
      })),
      ...channels.map((channel) => ({
        id: `channel:${channel.name}`,
        name: channel.name,
        kind: 'Channel',
        private: channel.type === 'private',
      })),
      ...pack.pages.map((page) => ({
        id: `page:${page.title}`,
        name: page.title,
        kind: 'Page',
      })),
    ].filter(
      (node) =>
        !HIDDEN_IN_SIDEBAR.has(node.name) && !HIDDEN_IN_SIDEBAR.has(node.id),
    );
    return { spaceId: space.id, nodes };
  }, [
    boardName,
    environment.spaces,
    visible.runs,
    pack,
    showRestricted,
    agentStore,
    useCase,
  ]);

  useEffect(() => {
    setStartSlot(
      <div className={styles['spaces__chrome']}>
        <Select
          size="small"
          className={styles['spaces__use-case']}
          aria-label="Use case"
          value={useCase}
          zIndex={40}
          onChange={(id) => selectUseCase(id as UseCaseId)}
          options={ENVIRONMENTS.map((item) => ({
            value: item.id,
            label: item.switchLabel,
          }))}
        />
        {environment.compareRollup ? (
          <ViewingAs value={rollup} onChange={setRollup} />
        ) : null}
      </div>,
    );
    setCenterSlot(
      <SceneSwitcher
        scenes={SCREENS}
        activeId={screen}
        onChange={(id) =>
          id === 'new' ? setCreating(true) : jumpTo(id as ScreenId)
        }
        ariaLabel="Screen"
      />,
    );
    return () => {
      setStartSlot(null);
      setCenterSlot(null);
    };
  }, [
    useCase,
    rollup,
    screen,
    environment.compareRollup,
    selectUseCase,
    jumpTo,
    setCenterSlot,
    setStartSlot,
  ]);

  const openRun =
    visible.runs.find((run) => run.id === runId) ??
    visible.runs.find((run) => run.id === pack.playbookRunId) ??
    visible.runs[0];

  const createdSpace =
    screen === 'space' && spaceId
      ? created.find((item) => item.id === spaceId)
      : undefined;
  const createdRun =
    screen === 'run' && runId
      ? created
          .flatMap((space) => space.runs.map((run) => ({ space, run })))
          .find((item) => item.run.id === runId)
      : undefined;
  const channelSpace =
    screen === 'channel' && spaceId
      ? created.find((item) => item.id === spaceId)
      : undefined;

  const createSpace = (space: CreatedSpace) => {
    setCreatedByUseCase((prev) => ({
      ...prev,
      [useCase]: [...(prev[useCase] ?? []), space],
    }));
    setCreating(false);
    setRevealId(space.id);
    openSpace(space.id);
  };

  const sidebar = (
    <SpacesSidebar
      key={environment.id}
      environment={environment}
      leak={leak}
      active={
        screen === 'agents'
          ? `child:agents:${agentSpaceId}`
          : createdRun
            ? `child:${createdRun.run.id}`
            : screen === 'run' && openRun
              ? `child:${openRun.id}`
              : screen === 'board'
                ? 'child:board'
                : childId
                  ? `child:${childId}`
                  : screen === 'home'
                    ? 'home'
                    : screen === 'assigned'
                      ? 'assigned'
                      : spaceId
                        ? `space:${spaceId}`
                        : 'space:open'
      }
      healthById={{
        [temporarySpace?.id ?? '']: spaceHealth,
        ...Object.fromEntries(
          created.map((space) => [
            space.id,
            space.status === 'none' ? null : 'nominal',
          ]),
        ),
      }}
      revealId={revealId}
      onNewSpace={() => setCreating(true)}
      linked={linked}
      onHome={SHOW_HOME ? () => jumpTo('home') : undefined}
      onAssigned={SHOW_HOME ? () => jumpTo('assigned') : undefined}
      onOpenSpace={openSpace}
      onOpenChild={openChild}
    />
  );

  const profile = {
    name: pack.name,
    type: pack.type,
    outcome: pack.outcome,
    leadId: pack.leadId,
    sponsorId: pack.sponsorId,
    targetEnd: pack.targetEnd,
    lifecycle: pack.lifecycle,
    memberIds: pack.memberIds,
    template: concept.template.name,
  };
  const catalog = {
    runs: visible.runs,
    tasks: visible.tasks,
    workstreams: visible.workstreams,
  };

  let body;
  if (screen === 'home') {
    body = (
      <DayScene
        environment={environment}
        rollup={environment.compareRollup ? rollup : 'safe'}
        onOpenSpace={openSpace}
        myTasks={myTasksFor(useCase)}
        onViewMyTasks={() => jumpTo('assigned')}
        attention={homeAttentionFor(useCase)}
        onOpenAttention={(item) => {
          if (item.target.type === 'assigned') jumpTo('assigned');
          else if (item.target.type === 'channel')
            openChild({
              spaceId: temporarySpace?.id ?? '',
              id: `channel:${item.target.name}`,
              name: item.target.name,
              kind: 'Channel',
            });
          else if (temporarySpace) openSpace(temporarySpace.id);
        }}
      />
    );
  } else if (screen === 'assigned') {
    body = <AssignedScene tasks={myTasksFor(useCase)} />;
  } else if (screen === 'channel') {
    body = null;
  } else if (screen === 'page' && pageTitle) {
    const pageFixture = pack.pages.find((item) => item.title === pageTitle);
    body = (
      <PageScene
        key={`${spaceId ?? ''}:${pageTitle}`}
        title={pageTitle}
        doc={docFor(pageTitle, pack.name, pageFixture?.by ?? 'ataylor')}
        updated={pageFixture?.updated ?? 'today'}
        spaceName={pack.name}
        onOpenSpace={() => jumpTo('space')}
      />
    );
  } else if (screen === 'agents') {
    body = (
      <AgentsScene
        key={`${useCase}:${agentSpaceId}`}
        spaceName={agentSpaceName}
        agents={spaceAgents}
        onChange={updateAgents}
        focusId={agentFocus}
        onFocus={setAgentFocus}
        onAddAgent={() => setAddingAgent(true)}
        onOpenSpace={() =>
          agentSpaceCreated ? openSpace(agentSpaceId) : jumpTo('space')
        }
      />
    );
  } else if (createdSpace) {
    body = (
      <CreatedSpaceScene
        key={createdSpace.id}
        space={createdSpace}
        addedMetrics={addedMetrics}
        headerActions={askButton}
        linkableChannels={[
          ...pack.channels.map((channel) => ({
            name: channel.name,
            private: channel.type === 'private',
          })),
          ...baseEnvironment.floors.command,
          ...baseEnvironment.floors.currentOps,
          ...baseEnvironment.floors.support,
        ].filter(
          (channel, i, all) =>
            all.findIndex((c) => c.name === channel.name) === i,
        )}
        linkableRuns={visible.runs.map((run) => ({
          id: run.id,
          name: run.title,
          playbook: run.playbook ?? run.title,
          kind: run.kind ?? 'Run',
        }))}
        onChange={(next) =>
          setCreatedByUseCase((prev) => ({
            ...prev,
            [useCase]: (prev[useCase] ?? []).map((item) =>
              item.id === next.id ? next : item,
            ),
          }))
        }
        onOpenRun={(id) => {
          setRunId(id);
          setChildId(id);
          setScreen('run');
        }}
        onOpenChannel={(name) => {
          setChannelName(name);
          setChildId(`channel:${name}`);
          setScreen('channel');
        }}
      />
    );
  } else if (createdRun) {
    body = (
      <RunScene
        key={createdRun.run.id}
        run={{
          id: createdRun.run.id,
          title: createdRun.run.name,
          source: createdRun.run.playbook,
          phase: '',
          done: 0,
          total: createdRun.run.tasks.length,
          health: 'nominal',
          ownerId: createdRun.space.leadId,
          workstream: '',
        }}
        detail={newRunDetail(createdRun.run, createdRun.space)}
        spaceName={createdRun.space.name}
        onOpenSpace={() => openSpace(createdRun.space.id)}
      />
    );
  } else if (standingSpace) {
    body = (
      <StandingSpaceScene
        space={standingSpace}
        referencedBy={environment.spaces.flatMap((other) => {
          const ref = other.references?.find(
            (item) => item.spaceId === standingSpace.id,
          );
          return ref ? [{ space: other, version: ref.version }] : [];
        })}
        onOpenSpace={openSpace}
      />
    );
  } else if (screen === 'run' && openRun) {
    body = (
      <RunScene
        key={openRun.id}
        run={openRun}
        detail={runDetail(openRun, visible.tasks)}
        spaceName={pack.name}
        onOpenSpace={() => jumpTo('space')}
      />
    );
  } else {
    const spaceHeader = (
      <SpaceHeader
        health={spaceHealth}
        healthBecause={healthRollup.because}
        healthScope={
          environment.compareRollup && !showRestricted
            ? 'Counts only what you can see.'
            : undefined
        }
        lifecycle={pack.lifecycleCurrent}
        profile={profile}
        phases={concept.phases}
        override={override}
        onOverride={changePhase}
        onPhasesChange={changePhases}
        aside={
          screen === 'decision' ? (
            <Chip size="small">Viewing as Alex Reid</Chip>
          ) : screen === 'space' ? (
            askBox
          ) : null
        }
      />
    );
    body = (
      <>
        {screen === 'board' ? (
          <SpaceChildHeader
            spaceName={pack.name}
            glyph={<BullseyeArrowIcon />}
            title={boardName}
            onOpenSpace={() => jumpTo('space')}
          />
        ) : screen === 'space' ? null : (
          spaceHeader
        )}
        {screen === 'space' ? (
          <OverviewScene
            story={story}
            onStoryChange={updateStory}
            onOpenDecision={() => jumpTo('decision')}
            onOpenBoard={() => jumpTo('board')}
            pack={pack}
            concept={concept}
            showRestricted={showRestricted}
            board={boards[useCase] ?? defaultOverviewBoard()}
            addedMetrics={addedMetrics}
            agents={spaceAgents}
            onOpenAgents={openAgents}
            onAddAgent={() => setAddingAgent(true)}
            onOpenChannel={(name) =>
              openChild({
                spaceId: spaceId ?? '',
                id: `channel:${name}`,
                name,
                kind: 'Channel',
              })
            }
            header={spaceHeader}
            compact={{
              title: pack.name,
              status: {
                label: HEALTH_LABEL[spaceHealth],
                type: HEALTH_TAG[spaceHealth],
              },
              phase: override?.phase ?? concept.phases.auto,
              lead: PEOPLE[pack.leadId]?.name,
              aside: (
                <>
                  {askButton}
                  <EditDashboardButton
                    arranging={arranging}
                    onToggle={() => setArranging((on) => !on)}
                  />
                </>
              ),
            }}
            onBoardChange={(next) =>
              setBoards((prev) => ({ ...prev, [useCase]: next }))
            }
            arranging={arranging}
          />
        ) : null}
        {screen === 'board' && pack.groupPlaybook === 'Mission' ? (
          <MissionBoard
            missions={visible.workstreams}
            stages={pack.lifecycle}
          />
        ) : null}
        {screen === 'board' && pack.groupPlaybook !== 'Mission' ? (
          <BoardScene
            story={story}
            onStoryChange={updateStory}
            catalog={catalog}
          />
        ) : null}
        {screen === 'decision' ? (
          <DecisionScene story={story} onStoryChange={updateStory} />
        ) : null}
        {screen === 'close' ? (
          <CloseScene story={story} onStoryChange={updateStory} />
        ) : null}
      </>
    );
  }

  const user = screen === 'decision' ? PEOPLE.areid! : ME;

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
    <div className={styles['spaces__stage']}>
      <div className={styles['spaces__frame']}>
        <ProductShell
          productRail={rail}
          sidebar={sidebar}
          userAvatarSrc={user.avatar}
          userAvatarAlt={user.name}
          trailing={
            asking &&
            leadAgent &&
            (screen === 'space' || screen === 'agents') ? (
              <AskAgentPanel
                spaceName={agentSpaceCreated ? agentSpaceName : pack.shortName}
                agent={leadAgent}
                agents={spaceAgents.agents}
                chat={askChat}
                onSend={(text) => {
                  const { next, chatId } = sendChat(
                    spaceAgents,
                    askChat
                      ? { chatId: askChat.id }
                      : { agentId: leadAgent.id },
                    text,
                    ME.id,
                    nowLabel(),
                  );
                  updateAgents(next);
                  setAskChatId(chatId);
                }}
                recent={spaceAgents.chats.filter(
                  (item) => item.agentId === leadAgent.id,
                )}
                onOpenChat={setAskChatId}
                onBack={() => setAskChatId(null)}
                onClose={() => setAsking(false)}
              />
            ) : undefined
          }
        >
          {screen === 'channel' ? (
            <div className={styles['spaces__channel']}>
              <ChannelHeader
                type="channel"
                name={channelName ?? pack.primaryChannel}
                description={channelSpace?.name ?? pack.name}
                memberCount={channelSpace ? 1 : pack.memberIds.length}
              />
              {channelSpace ? (
                <SpaceChannel
                  name={channelSpace.name}
                  channel={channelName ?? undefined}
                  posts={[]}
                />
              ) : (
                <SpaceChannel
                  name={pack.shortName}
                  channel={channelName ?? pack.primaryChannel}
                  posts={pack.posts}
                />
              )}
            </div>
          ) : (
            <div className={styles['spaces']}>{body}</div>
          )}
        </ProductShell>
      </div>
      <AddAgentModal
        open={addingAgent}
        spaceName={agentSpaceName}
        runWord={agentSpaceCreated ? 'run' : (pack.groupPlaybook ?? 'run')}
        lead={leadAgent}
        onClose={() => setAddingAgent(false)}
        onAdd={(input) => {
          const { next, workId } = addAgent(spaceAgents, input, ME.id);
          updateAgents(next);
          setAddingAgent(false);
          openAgents(workId);
        }}
      />
      <NewSpaceModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreate={createSpace}
      />
    </div>
  );
}
