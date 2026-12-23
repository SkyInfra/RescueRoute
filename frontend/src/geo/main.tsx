import {
  cloneElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type ReactElement,
} from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  CarFront,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Code2,
  Crosshair,
  Flag,
  GitCompareArrows,
  GitFork,
  HeartPulse,
  Layers3,
  MapPin,
  Maximize,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Route as RouteIcon,
  Shield,
  Siren,
  Square,
  SquarePen,
  TriangleAlert,
  X,
} from 'lucide-react';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import { GeoMap, type MapPick, type MapView } from './GeoMap';
import {
  algorithmDescription,
  algorithmName,
  algorithms,
  categories,
  distance,
  duration,
  file,
  geoApi as api,
  GeoRequestError,
  label,
  metric,
  tools,
  type Algorithm,
  type Allocation,
  type Category,
  type Emergency,
  type Equipment,
  type Event,
  type Inference,
  type MapData,
  type MapTool,
  type Mission,
  type Objective,
  type Optimization,
  type Report,
  type Route,
  type Scenario,
  type UnitKind,
  type Vehicle,
  type Workspace,
} from './model';
import { CountryOverview, DatasetManager, RegionSelector } from './RegionTools';
import { CandidateTable, ChromosomeEvent, ExecutionHistory, Measurements, RunOutput } from './Execution';
import type {
  Camera,
  Catalog,
  City,
  HistoryRow,
  HospitalMatch,
  LocationMatch,
  MapMode,
  Position,
  Road,
  RunData,
} from './model';
import { MissionOutcome, outcomeName } from './Outcomes';
import {
  AutonomousPanel,
  AutonomousReportArchive,
  activeComparison,
  activeStage,
  autonomousActive,
  useAutonomous,
  watchedResponder,
  type LocationValidation,
  type RoadSnap,
  type RoutingGeometry,
} from './Autonomous';
import { routeColors, routeGroups } from './AutonomousRoutes';
import { DispatchPresentation, usePresentation } from './DispatchPresentation';
import { useAutonomousExploration } from './AutonomousExploration';
import './geo.css';

const tabs = [
  ['autonomous', 'Autonomous', Siren],
  ['operations', 'Operations', Radio],
  ['search', 'Search Lab', RouteIcon],
  ['compare', 'Compare', GitCompareArrows],
  ['optimize', 'Optimization', Activity],
  ['allocation', 'Allocation', CarFront],
  ['reason', 'Reasoning', GitFork],
  ['builder', 'Scenario Builder', SquarePen],
  ['reports', 'Reports', Layers3],
] as const;
const guides: { title: string; text: string; workspace: Workspace }[] = [
  {
    title: 'Orient on the map',
    text: 'Find COMSATS University, Park Road and nearby hospitals. Select a mapped hospital and inspect its road access.',
    workspace: 'operations',
  },
  {
    title: 'Reason about the accident',
    text: 'Execute the Python knowledge base eligibility query. Check the bindings, then run forward and backward chaining.',
    workspace: 'reason',
  },
  {
    title: 'Allocate a rescue vehicle',
    text: 'Run CSP. Step through the rejected assignments and see which compatible vehicle is selected.',
    workspace: 'allocation',
  },
  {
    title: 'Watch A* explore',
    text: 'Run A* and pause on an expansion. Compare g, h and f, then open the Python source.',
    workspace: 'search',
  },
  {
    title: 'Dispatch and disrupt',
    text: 'Prepare and dispatch the simulated vehicle. Use Close road on a blue segment ahead, or choose a segment from the route list.',
    workspace: 'operations',
  },
  {
    title: 'Review and resume',
    text: 'Compare the original and replacement routes. Resume the vehicle and watch the pickup and hospital transport.',
    workspace: 'operations',
  },
  {
    title: 'Compare the evidence',
    text: 'Select A*, UCS and BFS with identical endpoints and conditions. Compare the measured results and open the source.',
    workspace: 'compare',
  },
  {
    title: 'Review recorded results',
    text: 'Review and export the completed mission and search experiments.',
    workspace: 'reports',
  },
];
const kinds: UnitKind[] = ['ambulance', 'rescue', 'firetruck'];
const gear: Equipment[] = ['medical', 'extrication', 'fire', 'water'];
const reasonModes = {
  eligibility: 'Python KB · eligibility',
  connections: 'Python KB · hospital connections',
  reachable_locations: 'Python KB · recursive reachability',
  recommendations: 'Python KB · recommendations',
  forward: 'Python · forward chaining',
  backward: 'Python · backward chaining',
};
type Saved = { id: string; scenario: Scenario };
type Source = { file: string; function: string; source: string };
type GeoSearchBody = {
  region?: string;
  start: string;
  goal: string;
  objective: Objective;
  algorithms: Algorithm[];
  conditions: Scenario['conditions'];
  depth: number;
  job_id: string;
};
const initialWorkspace = () => tabs.find(([name]) => location.hash === `#${name}`)?.[0] ?? 'autonomous';
function Field({ name, children }: { name: string; children: ReactElement<{ 'aria-label'?: string }> }) {
  return (
    <label className="field">
      <span>{name}</span>
      {cloneElement(children, { 'aria-label': name })}
    </label>
  );
}
function NumberField({
  name,
  value,
  min,
  max,
  set,
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  set: (value: number) => void;
}) {
  return (
    <Field name={name}>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(e) => set(Number(e.target.value))}
      />
    </Field>
  );
}
function Summary({ children }: { children: ReactNode }) {
  return <div className="reading">{children}</div>;
}
function eventText(event: Event | undefined) {
  if (!event) return 'Run an algorithm to display its actual execution here.';
  const vertex = event.current_node ?? event.neighbor;
  if (typeof event.reason === 'string') return event.reason;
  if (event.event === 'expand_node')
    return `Expand road intersection ${vertex ?? ''} and evaluate its outgoing directed roads.`;
  if (event.event === 'cutoff')
    return `Reached the current depth limit of ${event.depth_limit ?? event.depth ?? 'this iteration'}.`;
  if (event.event === 'relax' || event.event === 'relax_edge')
    return `The candidate road improves the recorded cost to intersection ${event.neighbor ?? ''}.`;
  if (event.event === 'goal') return 'The search reached the selected destination.';
  if (event.event === 'reject')
    return 'Reject the candidate using the recorded constraint or incumbent cost.';
  if (event.event === 'generation')
    return 'Evaluate the population using fitness = 1 / (1 + route cost).';
  if (event.event === 'survivors')
    return 'Keep the elite and the generated offspring for the next generation.';
  if (event.event === 'backtrack')
    return 'Undo the tentative choice and continue with another candidate.';
  const who = [event.victim, event.vehicle]
    .filter((v) => typeof v === 'string')
    .map((v) => label(String(v)))
    .join(' · ');
  return [label(event.event), who || vertex].filter(Boolean).join(' · ');
}
function Payload({ event }: { event: Event }) {
  const pairs = Object.entries(event).filter(
    ([key]) =>
      ![
        'event',
        'step',
        'line',
        'frontier_edges',
        'frontier',
        'algorithm',
        'current_node',
        'g',
        'h',
        'f',
        'depth',
        'depth_limit',
      ].includes(key),
  );
  return (
    <details className="payload">
      <summary>Recorded event values</summary>
      <pre>{JSON.stringify(Object.fromEntries(pairs), null, 2)}</pre>
    </details>
  );
}
function eventOrder(event?: Event): string[] | undefined {
  for (const key of ['candidate', 'after', 'child', 'sequence', 'best', 'elite']) {
    const value = event?.[key];
    if (Array.isArray(value) && value.every((item) => typeof item === 'string')) return value;
  }
}
function App() {
  const [catalog, setCatalog] = useState<Catalog>();
  const [city, setCity] = useState<City>();
  const region = city?.region ?? 'park-road';
  const refreshCatalog = useCallback(() => {
    api<Catalog>('regions')
      .then(setCatalog)
      .catch(() => {});
  }, []);
  const cityName = city?.name ?? 'Islamabad, Pakistan';
  useEffect(() => {
    document.title = 'RescueRoute AI — ' + cityName;
  }, [cityName]);
  const [panel, setPanel] = useState(true);
  const [panelWidth, setPanelWidth] = useState(420);
  const [expanded, setExpanded] = useState(false);
  const [opacity, setOpacity] = useState(0.43);
  const [country, setCountry] = useState(false);
  const [manager, setManager] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [present, setPresent] = useState(false);
  const [mode, setMode] = useState<MapMode>('street');
  const [camera, setCamera] = useState<Camera>();
  const [locationMatches, setLocationMatches] = useState<LocationMatch[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<LocationMatch>();
  const [geoPosition, setGeoPosition] = useState<Position>();
  const [rankings, setRankings] = useState<Record<string, HospitalMatch[]>>();
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [historical, setHistorical] = useState<RunData>();
  const [liveFrame, setLiveFrame] = useState<Event>();
  const [resultsOpen, setResultsOpen] = useState(true);
  const [workspaceInputs, setWorkspaceInputs] = useState<
    Partial<Record<Workspace, Record<string, unknown>>>
  >({});
  const [routeWorkspace, setRouteWorkspace] = useState<Workspace>('search');
  const [failure, setFailure] = useState<{ workspace: Workspace; status: string; detail: string }>();
  const [cancelling, setCancelling] = useState(false);
  const [visibleLayers, setVisibleLayers] = useState({
    explored: true,
    frontier: true,
    facilities: true,
  });
  const panelScroll = useRef<HTMLDivElement>(null);
  const activeOperation = useRef(false);
  const [multi, setMulti] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [traffic, setTraffic] = useState<'normal' | 'moderate' | 'heavy' | 'construction'>('heavy');
  const geometryCache = useRef(new Set<string>());
  function geoApi<T>(path: string, body?: unknown): Promise<T> {
    return api<T>(
      region === 'park-road' ? path : `${path}${path.includes('?') ? '&' : '?'}region=${region}`,
      body,
    );
  }
  const [workspace, setWorkspace] = useState<Workspace>(initialWorkspace);
  const autonomous = useAutonomous(region, workspace);
  const [rosterStatus, setRosterStatus] = useState<{
    region: string;
    active_incidents: number;
    available_responders: number;
  }>();
  useEffect(() => {
    if (workspace !== 'autonomous') return;
    let stale = false;
    let timer: number;
    async function refresh() {
      try {
        const status = await api<Omit<NonNullable<typeof rosterStatus>, 'region'>>(
          `autonomous-status?region=${region}`,
        );
        if (!stale) setRosterStatus({ region, ...status });
      } catch {
        if (!stale) setRosterStatus(undefined);
      }
      if (!stale) timer = window.setTimeout(refresh, 3500);
    }
    void refresh();
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [region, workspace]);
  const [autonomousVehicle, setAutonomousVehicle] = useState<string>();
  const [intakeRevision, setIntakeRevision] = useState(0);
  const [showCompleted, setShowCompleted] = useState(false);
  const activeDispatch = workspace === 'autonomous' && autonomousActive(autonomous.run?.status);
  const liveDemo = activeDispatch && autonomous.run?.report.execution_mode === 'demonstration';
  // A pickup on another vehicle must not interrupt an in-progress presentation.
  const [presentingId, setPresentingId] = useState<string>();
  const waiting = liveDemo
    ? autonomous.run?.responders?.filter((entry) => entry.motion.pending_comparison)
    : undefined;
  const pending =
    waiting?.find((entry) => entry.motion.pending_comparison === presentingId) ?? waiting?.[0];
  const pendingId = pending?.motion.pending_comparison ?? undefined;
  const presentation = usePresentation(pendingId);
  const preparing =
    liveDemo && !pending && (autonomous.run?.status === 'analyzing' || !!autonomous.run?.progress);
  const concealWinner = preparing || (!!pending && presentation.phase !== 'decision');
  const concealCandidates =
    preparing || (!!pending && ['analysis', 'exploration'].includes(presentation.phase));
  const selectedResponder = pending ?? watchedResponder(autonomous.run, autonomousVehicle);
  const autonomousMotion = activeDispatch
    ? (selectedResponder?.motion ?? autonomous.run?.motion)
    : undefined;
  const autonomousFleet = activeDispatch ? autonomous.run?.responders : undefined;
  const otherMissions = autonomous.scene?.missions.filter(({ id }) => id !== autonomous.run?.id) ?? [];
  const secondaryFleet = otherMissions.flatMap(({ responders }) => responders);
  const dispatchIncidents = [
    ...(activeDispatch && autonomous.run
      ? [
          {
            id: autonomous.run.id,
            position: autonomous.run.incident_position ?? autonomous.run.report.position,
          },
        ]
      : []),
    ...otherMissions,
  ];
  useEffect(() => setAutonomousVehicle(undefined), [autonomous.run?.id]);
  const [autonomousLocation, setAutonomousLocation] = useState<Position>();
  const [autonomousRoadHint, setAutonomousRoadHint] = useState<string>();
  const [locationResult, setLocationResult] = useState<LocationValidation & { key: string }>();
  const locationKey = `${region}/${city?.id}/${autonomousLocation?.join(',')}/${autonomousRoadHint}`;
  const locationValidation = locationResult?.key === locationKey ? locationResult : undefined;
  useEffect(() => {
    if (workspace !== 'autonomous' || !autonomousLocation) return;
    let stale = false;
    api<RoadSnap>('autonomous-location', {
      region,
      city: city?.id,
      position: autonomousLocation,
      road_hint: autonomousRoadHint,
      category: 'unknown',
    })
      .then((snap) => {
        if (!stale) setLocationResult({ key: locationKey, snap });
      })
      .catch((error: Error) => {
        if (!stale) setLocationResult({ key: locationKey, error: error.message });
      });
    return () => {
      stale = true;
    };
  }, [workspace, region, city?.id, autonomousLocation, autonomousRoadHint, locationKey]);
  const routingGeometry = useMemo<RoutingGeometry>(() => {
    const nodes: RoutingGeometry['nodes'] = {};
    const roads: RoutingGeometry['roads'] = {};
    for (const mission of autonomous.scene?.missions ?? []) {
      Object.assign(nodes, mission.routing_geometry?.nodes);
      Object.assign(roads, mission.routing_geometry?.roads);
    }
    Object.assign(nodes, autonomous.run?.routing_geometry?.nodes);
    Object.assign(roads, autonomous.run?.routing_geometry?.roads);
    return { nodes, roads };
  }, [autonomous.scene, autonomous.run?.routing_geometry]);
  const [showCandidates, setShowCandidates] = useState(true);
  const [clearedMission, setClearedMission] = useState<string>();
  const showSelected = !clearedMission || clearedMission !== autonomous.run?.id || showCandidates;
  const [hiddenCandidates, setHiddenCandidates] = useState<string[]>([]);
  const dispatchComparison =
    workspace === 'autonomous' ? activeComparison(autonomous.run, selectedResponder) : undefined;
  const [recordedPlan, setRecordedPlan] = useState('');
  useEffect(() => setRecordedPlan(''), [autonomous.run?.id, selectedResponder?.id]);
  const recordedOptions = [
    ...Object.entries(selectedResponder?.stages ?? autonomous.run?.stages ?? {}).map(
      ([phase, plan]) => ({
        plan,
        name: phase === 'response' ? 'Emergency response' : 'Hospital transport',
      }),
    ),
    ...(selectedResponder?.replans ?? autonomous.run?.replans ?? []).flatMap((replan, index) =>
      replan.comparison
        ? [
            {
              plan: replan.comparison,
              name: `${replan.phase === 'transport' ? 'Hospital transport' : 'Emergency response'} · replacement ${index + 1}`,
            },
          ]
        : [],
    ),
  ];
  const displayedPlan = preparing
    ? undefined
    : pendingId
      ? recordedOptions.find(({ plan }) => plan.id === pendingId)?.plan
      : (recordedOptions.find(({ plan }) => plan.id === recordedPlan)?.plan ?? dispatchComparison);
  const dispatchExploration = useAutonomousExploration(
    workspace === 'autonomous' ? autonomous.run?.id : undefined,
    displayedPlan,
    pendingId ? (panel && presentation.phase === 'exploration' ? presentation.rate : 0) : undefined,
    !pendingId && autonomous.run?.report.execution_mode === 'demonstration',
  );
  const reviewingDispatch = workspace === 'autonomous' && !!autonomous.run && !activeDispatch;
  const showSearch =
    workspace === 'autonomous' &&
    !!displayedPlan &&
    (pending ? presentation.phase === 'exploration' : dispatchExploration.visible);
  useEffect(() => {
    setPresentingId(pendingId);
    if (!pendingId) return;
    setPanel(true);
    setExpanded(false);
    setAutonomousVehicle(pending?.id);
    setRecordedPlan('');
    setShowCandidates(true);
    setHiddenCandidates([]);
    panelScroll.current?.scrollTo({ top: 0 });
  }, [pendingId, pending?.id]);
  useEffect(() => {
    if (pendingId) panelScroll.current?.scrollTo({ top: 0 });
  }, [pendingId, presentation.phase]);
  const selectedOutcome = autonomous.run;
  const completedIncidents = [
    ...(reviewingDispatch &&
    selectedOutcome &&
    ['complete', 'partial'].includes(selectedOutcome.status) &&
    (showSelected || showSearch || showCompleted)
      ? [selectedOutcome]
      : []),
    ...(showCompleted
      ? autonomous.runs.filter(
          ({ id, status }) => id !== selectedOutcome?.id && ['complete', 'partial'].includes(status),
        )
      : []),
  ].map(({ id, incident_position, report }) => ({ id, position: incident_position ?? report.position }));
  const dispatchGroups = useMemo(() => routeGroups(displayedPlan), [displayedPlan]);
  const fleetGroups = useMemo(() => {
    if (!autonomousFleet || autonomousFleet.length < 2) return dispatchGroups;
    return autonomousFleet.flatMap((responder) => {
      if (!['moving', 'paused'].includes(responder.motion.status)) return [];
      const comparison = activeComparison(autonomous.run, responder);
      return routeGroups(comparison).map((group) => ({
        ...group,
        edge_ids: comparison?.prefix_edge ? [comparison.prefix_edge, ...group.edge_ids] : group.edge_ids,
      }));
    });
  }, [autonomousFleet, autonomous.run, dispatchGroups]);
  useEffect(() => setHiddenCandidates([]), [displayedPlan?.id, autonomous.run?.id]);
  useEffect(() => {
    setAutonomousLocation(undefined);
    setShowCandidates(true);
    setShowCompleted(false);
  }, [region]);
  const [data, setData] = useState<MapData>();
  const [setup, setSetup] = useState<Scenario>();
  const [algorithm, setAlgorithm] = useState<Algorithm>('astar');
  const [compare, setCompare] = useState<Algorithm[]>(['astar', 'ucs', 'bfs']);
  const [objective, setObjective] = useState<Objective>('time');
  const [depth, setDepth] = useState(16);
  const [start, setStart] = useState('');
  const [goal, setGoal] = useState('');
  const [incidentIndex, setIncidentIndex] = useState(0);
  const [unitIndex, setUnitIndex] = useState(0);
  const [tool, setTool] = useState<MapTool>('inspect');
  const [mapReset, setMapReset] = useState(0);
  const [comparisonView, setComparisonView] = useState<MapView>();
  const [query, setQuery] = useState('');
  const [selectedRoad, setSelectedRoad] = useState('');
  const [routes, setRoutes] = useState<Route[]>([]);
  const [mission, setMission] = useState<Mission | null>(null);
  const [missionTrace, setMissionTrace] = useState<Event[]>([]);
  const [allocation, setAllocation] = useState<Allocation>();
  const [inference, setInference] = useState<Inference>();
  const [reasonMode, setReasonMode] = useState<keyof typeof reasonModes>('eligibility');
  const [optimization, setOptimization] = useState<Optimization>();
  const [optMethod, setOptMethod] = useState<'hill_climbing' | 'genetic_algorithm'>('hill_climbing');
  const [generations, setGenerations] = useState(8);
  const [seed, setSeed] = useState(42);
  const [population, setPopulation] = useState(14);
  const [mutation, setMutation] = useState(0.2);
  const [crossover, setCrossover] = useState(0.8);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [hospitalRoute, setHospitalRoute] = useState<Route>();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [follow, setFollow] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [connected, setConnected] = useState(false);
  const [connectionLost, setConnectionLost] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [guide, setGuide] = useState<number | null>(null);
  const [sourceKey, setSourceKey] = useState('');
  const [source, setSource] = useState<Source>();
  const [sourceEvent, setSourceEvent] = useState<Event>();
  const canvas = useRef<HTMLDivElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const codeLine = useRef<HTMLDivElement>(null);
  const track = useRef(false);
  const job = useRef('');
  const mounted = useRef(true);
  const runInputs = workspaceInputs[workspace] ?? {};
  function setRunInputs(value: Record<string, unknown>, target = workspace) {
    setWorkspaceInputs((previous) => ({ ...previous, [target]: value }));
  }
  function clearResults() {
    setRoutes([]);
    setAllocation(undefined);
    setOptimization(undefined);
    setInference(undefined);
    setFailure(undefined);
    setWorkspaceInputs({});
    resetPlayback();
  }

  const resetPlayback = () => {
    setIndex(0);
    setPlaying(false);
    setReveal(false);
  };
  function adopt(scenario: Scenario) {
    setSetup(scenario);
    clearResults();
    setRankings(undefined);
    setHistorical(undefined);
    setSelectedPlace(undefined);
    setSelectedVehicle('');
    setStart((scenario.units[1] ?? scenario.units[0]).node);
    setGoal(scenario.emergencies[0].node);
    setIncidentIndex(0);
    setUnitIndex(0);
    setRoutes([]);
    setMission(null);
    track.current = false;
    setMissionTrace([]);
    setAllocation(undefined);
    setOptimization(undefined);
    setInference(undefined);
    setSelectedRoad('');
    setHospitalRoute(undefined);
    setTool('inspect');
    resetPlayback();
  }
  useEffect(() => {
    mounted.current = true;
    api<Catalog>('regions')
      .then(setCatalog)
      .catch((err) => setError(err.message));
    Promise.all([geoApi<MapData>('map'), geoApi<Scenario>('demo'), geoApi<Mission | null>('mission')])
      .then(([map, scenario, prior]) => {
        if (mounted.current) {
          setData(map);
          adopt(scenario);
          if (prior) {
            track.current = true;
            setMission(prior);
            setMissionTrace(prior.route?.trace ?? []);
          }
        }
      })
      .catch((err) => setError(err.message));
    return () => {
      mounted.current = false;
    };
  }, []);
  async function activate(next?: City) {
    if (busy) return;
    const nextRegion = next?.region ?? 'park-road';
    await during(`Loading ${next?.name ?? 'Park Road'} routing data…`, async () => {
      const query = `?region=${nextRegion}`;
      // Load and validate the graph once before computing its demonstration.
      const map = await api<MapData>('map' + query);
      const [scenario, prior] = await Promise.all([
        api<Scenario>('demo' + query + (next ? `&city=${next.id}` : '')),
        api<Mission | null>('mission' + query),
      ]);
      geometryCache.current.clear();
      adopt(scenario);
      setCity(next);
      setData(map);
      setCountry(false);
      setSourceKey('');
      setMapReset(0);
      setCamera(next ? { points: [next.center], token: Date.now() } : undefined);
      setQuery('');
      setGeoPosition(undefined);
      setReports([]);
      setHistory([]);
      setSaved([]);
      if (prior) {
        track.current = true;
        setMission(prior);
        setMissionTrace(prior.route?.trace ?? []);
      }
    });
  }
  useEffect(() => {
    if (query.trim().length < 2) {
      setLocationMatches([]);
      return;
    }
    let current = true;
    const timer = setTimeout(() => {
      geoApi<LocationMatch[]>(`locations?q=${encodeURIComponent(query.trim())}`)
        .then((items) => {
          if (current) setLocationMatches(items);
        })
        .catch(() => {
          if (current) setLocationMatches([]);
        });
    }, 260);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query, region]);
  useEffect(() => {
    const socket = new WebSocket(
      `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/ws`,
    );
    socket.onmessage = (message) => {
      const payload = JSON.parse(message.data) as { type: string; data: Event & { job_id: string } };
      if (payload.type === 'algorithm' && job.current && job.current === payload.data.job_id)
        setLiveFrame(payload.data);
    };
    return () => socket.close();
  }, []);
  useEffect(() => {
    let socket: WebSocket;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    let reconnect = false;
    const connect = () => {
      socket = new WebSocket(
        `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/api/geo/ws?region=${region}`,
      );
      socket.onopen = () => {
        if (stopped) return;
        setConnected(true);
        setConnectionLost(false);
        if (reconnect && track.current) {
          const opened = socket;
          geoApi<Mission | null>('mission')
            .then((state) => {
              if (!stopped && socket === opened && track.current && !state) {
                track.current = false;
                setMission(null);
                setMissionTrace([]);
                setNotice('The local backend restarted. Prepare a route to start another simulation.');
              }
            })
            .catch(() => {
              /* The socket retry continues if the service goes away again. */
            });
        }
      };
      socket.onmessage = (message) => {
        const state = JSON.parse(message.data) as Mission;
        if (track.current && (state.region ?? 'park-road') === region) setMission(state);
      };
      socket.onclose = () => {
        if (!stopped) {
          reconnect = true;
          setConnected(false);
          setConnectionLost(true);
          timer = setTimeout(connect, 1200);
        }
      };
    };
    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      socket.close();
    };
  }, [region]);
  useEffect(() => {
    if (!sourceKey) return;
    const request = new AbortController();
    fetch(`/api/source/${sourceKey}`, { signal: request.signal })
      .then((response) => {
        if (!response.ok) throw Error('The source is outside the approved list.');
        return response.json();
      })
      .then(setSource)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      });
    return () => request.abort();
  }, [sourceKey]);
  useEffect(() => {
    codeLine.current?.scrollIntoView({ block: 'center' });
  }, [source, sourceEvent]);

  function go(next: Workspace) {
    setWorkspace(next);
    setComparisonView(undefined);
    setTool('inspect');
    setPanel(true);
    setSourceKey('');
    setQuery('');
    setError('');
    setNotice('');
    resetPlayback();
    window.history.replaceState({}, '', `#${next}`);
  }
  useEffect(() => {
    const onHash = () => go(initialWorkspace());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
    // The initially selected workspace is restored once on page load.
  }, []);
  useEffect(() => {
    let current = true;
    if (workspace === 'reports') {
      Promise.all([geoApi<HistoryRow[]>('history'), geoApi<Report[]>('reports')])
        .then(([runs, items]) => {
          if (current) {
            setHistory(runs);
            setReports(items);
          }
        })
        .catch((error) => {
          if (current) setError(error.message);
        });
    }
    if (workspace === 'builder')
      geoApi<Saved[]>('scenarios')
        .then((items) => {
          if (current) setSaved(items);
        })
        .catch((error) => {
          if (current) setError(error.message);
        });
    return () => {
      current = false;
    };
  }, [workspace, region]);
  async function during(message: string, run: () => Promise<void>, execution = false) {
    if (activeOperation.current) return;
    activeOperation.current = true;
    if (execution) {
      setFailure(undefined);
      setResultsOpen(true);
      setCancelling(false);
      resetPlayback();
      panelScroll.current?.scrollTo({ top: 0 });
    }
    setError('');
    setNotice('');
    setBusy(message);
    setLiveFrame(undefined);
    try {
      await run();
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      if (execution) {
        const status =
          err instanceof GeoRequestError
            ? (err.outcome ?? (err.status === 504 ? 'execution_limit' : 'failed'))
            : 'failed';
        setFailure({ workspace, status, detail });
      } else setError(detail);
      panelScroll.current?.scrollTo({ top: 0 });
    } finally {
      activeOperation.current = false;
      setCancelling(false);
      setBusy('');
      job.current = '';
    }
  }
  const routeList =
    routeWorkspace !== workspace
      ? []
      : workspace === 'search'
        ? routes.filter((route) => route.algorithm === algorithm)
        : routes.filter((route) => compare.includes(route.algorithm));
  const trace =
    workspace === 'allocation'
      ? allocation?.trace
      : workspace === 'optimize'
        ? optimization?.trace
        : workspace === 'reason'
          ? inference?.trace
          : workspace === 'operations'
            ? missionTrace
            : workspace === 'search' || workspace === 'compare'
              ? routeList[0]?.trace
              : undefined;
  const maxIndex = Math.max(
    0,
    workspace === 'compare'
      ? Math.max(0, ...routeList.map((r) => r.trace?.length ?? 0)) - 1
      : (trace?.length ?? 0) - 1,
  );
  const event = trace?.[Math.min(index, trace.length - 1)];
  useEffect(() => {
    if (!playing || index >= maxIndex) return;
    const timer = setInterval(
      () => setIndex((current) => (current < maxIndex ? current + 1 : current)),
      Math.max(30, 180 / speed),
    );
    return () => clearInterval(timer);
  }, [playing, maxIndex, speed, index >= maxIndex]);
  const ended = index >= maxIndex;
  const activeEvents = playing && !ended;
  const exploration = useMemo(
    () =>
      routes.map((route) => {
        const explored = new Set<string>();
        const frames = route.trace ?? [];
        for (let i = 0; i <= Math.min(index, frames.length - 1); i++) {
          const frame = frames[i];
          if (frame.event === 'expand_node' && frame.edge_id) explored.add(frame.edge_id);
        }
        return {
          algorithm: route.algorithm,
          edges: [...explored],
          frame: frames[Math.min(index, frames.length - 1)],
        };
      }),
    [routes, index],
  );

  function changeInput<T>(setter: (value: T) => void, value: T) {
    if (activeOperation.current) return;
    clearResults();
    setter(value);
  }
  function configure(next: Scenario) {
    setSetup(next);
    setRankings(undefined);
    clearResults();
    setHospitalRoute(undefined);
  }
  function updateIncident(fields: Partial<Emergency>) {
    if (!setup) return;
    configure({
      ...setup,
      emergencies: setup.emergencies.map((item, i) =>
        i === incidentIndex ? { ...item, ...fields } : item,
      ),
    });
  }
  function updateUnit(fields: Partial<Vehicle>) {
    if (!setup) return;
    configure({
      ...setup,
      units: setup.units.map((item, i) => (i === unitIndex ? { ...item, ...fields } : item)),
    });
  }
  function toolMode(mode: MapTool) {
    setTool(mode);
    setError('');
    setNotice('');
  }
  const hospital = data?.facilities.find((item) => item.id === setup?.facility);
  const incident = setup?.emergencies[incidentIndex];
  const unit = setup?.units[unitIndex];
  const dispatchMap = workspace === 'autonomous';
  const roadById = (id: string) =>
    (dispatchMap ? routingGeometry.roads[id] : undefined) ?? data?.roads[id];
  const road = roadById(selectedRoad);
  const onCorridor = (id: string) =>
    id === selectedRoad || (!!road && roadById(id)?.corridor === road.corridor);
  const closures = dispatchMap
    ? autonomousFleet?.find((entry) => autonomousActive(entry.motion.status))?.motion.closures
    : mission && ['ready', 'moving', 'paused', 'held', 'unreachable'].includes(mission.status)
      ? mission.closures
      : setup?.conditions.closures;
  const closed = closures?.some(onCorridor);
  // A successful reroute has already removed the closed road from the remaining edges.
  const impacted =
    closed && dispatchMap
      ? autonomousFleet
          ?.filter(
            ({ motion }) =>
              motion.road_change?.affected && motion.road_change.corridor === road?.corridor,
          )
          .map((entry) => entry.id)
      : undefined;
  const affected = dispatchMap
    ? autonomousFleet
        ?.filter(
          (entry) =>
            autonomousActive(entry.motion.status) && entry.motion.remaining.edge_ids.some(onCorridor),
        )
        .map((entry) => entry.id)
    : mission?.remaining.edge_ids.some(onCorridor)
      ? [mission.vehicle]
      : [];
  useEffect(() => {
    setSelectedRoad('');
    setExpanded(false);
  }, [workspace, region, autonomous.run?.id]);

  const names =
    data?.facilities
      .filter(
        (item) => item.kind === 'hospital' && item.name.toLowerCase().includes(query.toLowerCase()),
      )
      .slice(0, 7) ?? [];
  function pickFacility(id: string) {
    const selected = data?.facilities.find((item) => item.id === id);
    if (!setup || !selected?.access_node || selected.kind !== 'hospital') {
      setError('Choose a mapped hospital with a road access point.');
      return;
    }
    configure({ ...setup, facility: id });
    setGoal(selected.access_node);
    setTool('inspect');
    setQuery('');
    setNotice(`${selected.name} selected. The destination is its nearest mapped road access point.`);
  }
  async function closeRoad(id: string) {
    if (!setup || !data) return;
    if (workspace === 'autonomous') {
      if (!autonomous.run || !activeDispatch) return;
      await autonomous.send('autonomous/' + autonomous.run.id + '/disrupt', {
        edge: id,
        action: closed ? 'reopen' : 'close',
      });
      return;
    }
    if (mission && ['ready', 'moving', 'paused', 'held', 'unreachable'].includes(mission.status)) {
      await during('Checking whether the route is affected…', async () => {
        const corridor = data.roads[id]?.corridor;
        const reopen = mission.closures.some(
          (edge) => edge === id || (corridor && data.roads[edge]?.corridor === corridor),
        );
        const result = await geoApi<Mission>('mission/close', { edge: id, reopen });
        setMission(result);
        setMissionTrace(result.route?.trace ?? []);
        setSetup((previous) =>
          previous
            ? { ...previous, conditions: { ...previous.conditions, closures: result.closures } }
            : previous,
        );
        setIndex(0);
        setPlaying(false);
        setReveal(true);
        setTool('inspect');
        const recent = result.events.at(-1);
        setNotice(recent?.message ?? 'Closure registered.');
      });
    } else {
      const corridor = data.roads[id].corridor;
      const has = setup.conditions.closures.find((key) => data.roads[key]?.corridor === corridor);
      configure({
        ...setup,
        conditions: {
          ...setup.conditions,
          closures: has
            ? setup.conditions.closures.filter((key) => key !== has)
            : [...setup.conditions.closures, id],
        },
      });
      setNotice(has ? 'Simulated closure removed.' : 'Simulated closure saved for the next experiment.');
      setTool('inspect');
    }
  }
  async function mapPick(pick: MapPick) {
    if (!setup || !data || busy) return;
    if (pick.edge && !pick.responder && tool !== 'incident') setSelectedRoad(pick.edge);
    if (workspace === 'autonomous' && tool === 'incident') {
      setAutonomousLocation(pick.position);
      setAutonomousRoadHint(pick.edge);
      setTool('inspect');
      return;
    }
    if (tool === 'inspect') {
      if (workspace === 'autonomous' && pick.responder) {
        const other = otherMissions.find(({ responders }) =>
          responders.some(({ id }) => id === pick.responder),
        );
        if (other) void autonomous.send(`autonomous/${other.id}`);
        else setAutonomousVehicle(pick.responder);
        setPanel(true);
        panelScroll.current?.scrollTo({ top: 0 });
      }
      return;
    }
    if (tool === 'hospital') {
      if (pick.facility) pickFacility(pick.facility);
      else setError('Click a named hospital or use the hospital list.');
      return;
    }
    if (tool === 'close' || tool === 'hazard' || tool === 'traffic') {
      if (!pick.edge) {
        setError('Click directly on a mapped road segment.');
        return;
      }
      if (tool === 'close') {
        await closeRoad(pick.edge);
        return;
      }
      if (tool === 'traffic') {
        const changes = { ...setup.conditions.traffic };
        if (traffic === 'normal') delete changes[pick.edge];
        else changes[pick.edge] = traffic;
        configure({ ...setup, conditions: { ...setup.conditions, traffic: changes } });
        setNotice('Simulated traffic updated. Run a time-based search to measure the effect.');
        setTool('inspect');
        return;
      }
      const hazards = { ...setup.conditions.hazards };
      if (hazards[pick.edge]) delete hazards[pick.edge];
      else hazards[pick.edge] = 180;
      configure({ ...setup, conditions: { ...setup.conditions, hazards } });
      setNotice('Simulated hazard penalty updated for the next search.');
      setTool('inspect');
      return;
    }
    await during('Snapping to the cached network…', async () => {
      const [node, meters] = await geoApi<[string, number]>('snap', { position: pick.position });
      if (tool === 'start') {
        clearResults();
        setStart(node);
      }
      if (tool === 'goal') {
        clearResults();
        setGoal(node);
      }
      if (tool === 'vehicle') {
        updateUnit({ node });
        setStart(node);
      }
      if (tool === 'incident') {
        updateIncident({ node });
        setGoal(node);
      }
      setNotice(`Snapped to road intersection ${node} · ${distance(meters)} from the selected point.`);
      setTool('inspect');
    });
  }
  function addIncident() {
    if (!setup || !incident || setup.emergencies.length >= 8) return;
    const id = 'incident_' + Date.now().toString(36);
    configure({
      ...setup,
      emergencies: [
        ...setup.emergencies,
        { ...incident, id, category: 'multiple', severity: 'moderate', people: 1 },
      ],
    });
    setIncidentIndex(setup.emergencies.length);
    toolMode('incident');
  }
  function addUnit() {
    if (!setup || !unit || setup.units.length >= 8) return;
    const id = 'unit_' + Date.now().toString(36);
    configure({ ...setup, units: [...setup.units, { ...unit, id, available: true }] });
    setUnitIndex(setup.units.length);
    toolMode('vehicle');
  }
  async function ensureRoads(edges: string[]) {
    const missing = [...new Set(edges)].filter((key) => !data?.roads[key]);
    const jobs = [];
    for (let at = 0; at < missing.length; at += 1800) {
      jobs.push(geoApi<Record<string, Road>>('geometry', { edges: missing.slice(at, at + 1800) }));
    }
    if (!jobs.length) return;
    const bundle = Object.assign({}, ...(await Promise.all(jobs))) as Record<string, Road>;
    setData((previous) =>
      previous && (previous.metadata.region ?? 'park-road') === region
        ? { ...previous, roads: { ...previous.roads, ...bundle } }
        : previous,
    );
  }
  async function search() {
    if (!setup) return;
    await during(
      'Python is searching the directed road network…',
      async () => {
        const list = workspace === 'compare' ? compare : [algorithm];
        const body: GeoSearchBody = {
          start,
          goal,
          objective,
          algorithms: list,
          conditions: setup.conditions,
          depth,
          job_id: crypto.randomUUID(),
          region,
        };
        job.current = body.job_id;
        setRunInputs({
          ...body,
          originName: nodeLabel(start, 'unit'),
          destinationName: nodeLabel(goal, 'incident'),
        });
        setRouteWorkspace(workspace);
        setRoutes([]);
        const values = await geoApi<Route[]>('search', body);
        await ensureRoads(values.flatMap((route) => route.edge_ids));
        setRoutes(values);
        resetPlayback();
        setReveal(true);
        setPlaying(true);
      },
      true,
    );
  }
  async function optimize() {
    await during(
      'Computing and caching directed route costs…',
      async () => {
        job.current = crypto.randomUUID();
        setRunInputs({
          region,
          objective,
          generations,
          seed,
          population,
          mutation,
          crossover,
          conditions: setup?.conditions,
          incidents: setup?.emergencies,
        });
        setOptimization(undefined);
        setOptimization(
          await geoApi<Optimization>('optimize', {
            scenario: setup,
            algorithm: optMethod,
            objective,
            generations,
            seed,
            population,
            mutation,
            crossover,
            job_id: job.current,
          }),
        );
        resetPlayback();
        setPlaying(true);
      },
      true,
    );
  }
  async function allocate() {
    await during(
      'Evaluating resource constraints…',
      async () => {
        job.current = crypto.randomUUID();
        setRunInputs({ region, scenario: setup });
        setAllocation(undefined);
        setAllocation(await geoApi<Allocation>(`allocation?job_id=${job.current}`, setup));
        resetPlayback();
        setPlaying(true);
      },
      true,
    );
  }
  async function infer(query = reasonMode) {
    await during(
      'Evaluating the selected knowledge query…',
      async () => {
        job.current = crypto.randomUUID();
        setRunInputs({ region, mode: query, incident: incident?.id, scenario: setup });
        setInference(undefined);
        setInference(
          await geoApi<Inference>(`reason?job_id=${job.current}`, {
            scenario: setup,
            mode: query,
            incident: incident?.id,
          }),
        );
        resetPlayback();
        setPlaying(true);
      },
      true,
    );
  }
  async function estimate() {
    if (!setup || !hospital?.access_node || !incident) return;
    await during('Estimating road access to the hospital…', async () => {
      const [result] = await geoApi<Route[]>('search', {
        start: incident.node,
        goal: hospital.access_node,
        region,
        objective: 'time',
        algorithms: ['astar'],
        conditions: setup.conditions,
      });
      setHospitalRoute(result);
    });
  }
  async function prepare() {
    await during('Allocating a vehicle and planning its route…', async () => {
      const result = await geoApi<Mission>('mission', {
        scenario: setup,
        algorithm,
        objective,
        fleet: multi,
        incident: incident?.id,
      });
      track.current = true;
      setMission(result);
      panelScroll.current?.scrollTo({ top: 0 });
      setMissionTrace(result.route?.trace ?? []);
      setAllocation(result.allocation);
      resetPlayback();
      setReveal(true);
    });
  }
  async function control(
    action: 'start' | 'pause' | 'stop' | 'step' | 'restart' | 'speed',
    rate?: number,
  ) {
    await during('Updating the simulation…', async () =>
      setMission(await geoApi<Mission>('mission/control', { action, speed: rate })),
    );
  }
  async function cancel() {
    if (!job.current || cancelling) return;
    setCancelling(true);
    try {
      const response = await fetch(`/api/jobs/${job.current}/cancel`, { method: 'POST' });
      if (response.status === 404) {
        setNotice('The computation has already stopped. Waiting for the result.');
        return;
      }
      if (!response.ok)
        throw Error('Cancellation could not be requested. Wait for the operation to finish.');
    } catch (error) {
      setError((error as Error).message);
      setCancelling(false);
    }
  }
  function nodeLabel(node: string, preference: 'unit' | 'incident') {
    const unit = setup?.units.find((item) => item.node === node)?.id;
    const incident = setup?.emergencies.find((item) => item.node === node)?.id;
    return label(
      (preference === 'unit' ? (unit ?? incident) : (incident ?? unit)) ?? `Intersection ${node}`,
    );
  }
  function openCode(key: string, frame = event) {
    if (sourceKey !== key) setSource(undefined);
    setSourceEvent(frame);
    setSourceKey(key);
  }
  const openingCode =
    workspace === 'optimize'
      ? optMethod
      : workspace === 'allocation'
        ? event?.file === 'scenario.py'
          ? 'geo_allocation'
          : 'csp'
        : workspace === 'reason'
          ? reasonMode === 'forward'
            ? 'forward_chaining'
            : reasonMode === 'backward'
              ? 'backward_chaining'
              : 'prolog_bridge'
          : workspace === 'operations'
            ? (mission?.algorithm ?? algorithm)
            : algorithm;
  useEffect(() => {
    if (workspace === 'compare' && algorithms.includes(sourceKey as Algorithm)) {
      const frames = routes.find((route) => route.algorithm === sourceKey)?.trace;
      setSourceEvent(frames?.[Math.min(index, frames.length - 1)]);
    } else if (sourceKey === openingCode && workspace !== 'autonomous') setSourceEvent(event);
  }, [event, sourceKey, openingCode, index, workspace, routes]);
  useEffect(() => {
    if (!mission || !track.current || mission.status !== 'complete' || workspace !== 'reports') return;
    geoApi<Report[]>('reports')
      .then(setReports)
      .catch((err) => setError(err.message));
  }, [mission, workspace]);

  async function intercity() {
    await during(
      'Routing through the connected metropolitan road graph…',
      async () => {
        const origin = city?.id === 'rawalpindi' ? 'rawalpindi' : 'islamabad';
        const destination = origin === 'islamabad' ? 'rawalpindi' : 'islamabad';
        const trip = await geoApi<{ route: Route; start: string; goal: string }>('intercity', {
          origin,
          destination,
          algorithm,
          objective,
        });
        await ensureRoads(trip.route.edge_ids);
        setStart(trip.start);
        setGoal(trip.goal);
        go('search');
        setRouteWorkspace('search');
        setRoutes([trip.route]);
        setReveal(true);
        focus(data?.nodes[trip.start], data?.nodes[trip.goal]);
        setRunInputs({ origin, destination, objective, region }, 'search');
        setPlaying(true);
      },
      true,
    );
  }
  function focus(...points: (Position | undefined)[]) {
    const valid = points.filter((point): point is Position => !!point);
    if (valid.length) {
      setFollow(false);
      setCamera({ points: valid, token: Date.now() });
    }
  }
  async function pickPlace(place: LocationMatch) {
    setSelectedPlace(place);
    focus(place.position);
    setQuery('');
  }
  async function usePlace(action: 'start' | 'goal' | 'incident') {
    if (!selectedPlace) return;
    const point = selectedPlace;
    await during('Finding a routable intersection…', async () => {
      const [node, meters] = await geoApi<[string, number]>('snap', { position: point.position });
      if (action === 'start') {
        clearResults();
        setStart(node);
      }
      if (action === 'goal') {
        clearResults();
        setGoal(node);
      }
      if (action === 'incident') {
        updateIncident({ node });
        setGoal(node);
        go('builder');
      }
      setNotice(`Intersection ${node} · ${distance(meters)} from ${point.name}`);
    });
  }
  function locateMe() {
    if (!navigator.geolocation) {
      setError('This browser does not provide geolocation.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (result) => {
        const position: Position = [result.coords.longitude, result.coords.latitude];
        setGeoPosition(position);
        void pickPlace({ name: 'Your current location', position, kind: 'private position' });
      },
      (error) =>
        setError(
          error.code === 1
            ? 'Location permission was declined. You can still pick a location on the map.'
            : 'Your location could not be determined.',
        ),
      { timeout: 8000, maximumAge: 0 },
    );
  }
  async function rankHospitals() {
    if (!incident) return;
    await during('Ranking mapped hospitals by geographical and routed cost…', async () => {
      setRankings(await geoApi('hospitals', { scenario: setup, origin: incident.node }));
    });
  }
  async function readRun(id: string) {
    await during('Reading the stored execution…', async () =>
      setHistorical(await geoApi<RunData>(`history/${id}`)),
    );
  }
  async function deleteRun(id: string) {
    await during('Removing the selected execution…', async () => {
      const response = await fetch(`/api/geo/history/${id}?region=${region}`, { method: 'DELETE' });
      if (!response.ok) throw Error('The execution could not be removed.');
      setHistorical(undefined);
      setHistory(await geoApi<HistoryRow[]>('history'));
    });
  }
  function replayHistory() {
    if (!historical) return;
    const output = historical.output;
    const previous = historical.input;
    const run = String(output.algorithm);
    if (algorithms.includes(run as Algorithm)) {
      go('search');
      setAlgorithm(run as Algorithm);
      setRouteWorkspace('search');
      setRoutes([output as unknown as Route]);
      if (typeof previous.start === 'string') setStart(previous.start);
      if (typeof previous.goal === 'string') setGoal(previous.goal);
    } else if (run === 'csp') {
      go('allocation');
      setAllocation(output as unknown as Allocation);
    } else if (run === 'hill_climbing' || run === 'genetic_algorithm') {
      go('optimize');
      setOptMethod(run);
      setOptimization(output as unknown as Optimization);
    } else if (run in reasonModes) {
      go('reason');
      setReasonMode(run as keyof typeof reasonModes);
      setInference(output as unknown as Inference);
    }
    const target = algorithms.includes(run as Algorithm)
      ? 'search'
      : run === 'csp'
        ? 'allocation'
        : run === 'hill_climbing' || run === 'genetic_algorithm'
          ? 'optimize'
          : 'reason';
    setRunInputs(previous, target);
    setReveal(true);
    setResultsOpen(true);
    setPlaying(true);
  }
  useEffect(() => {
    if (!data) return;
    const edges = new Set<string>();
    for (const route of [...routes, mission?.route, hospitalRoute]) {
      route?.edge_ids.forEach((edge) => edges.add(edge));
      route?.trace?.forEach((frame) => {
        if (frame.edge_id) edges.add(frame.edge_id);
        frame.frontier_edges?.forEach((edge) => edges.add(edge));
      });
    }
    autonomousMotion?.route?.edge_ids.forEach((edge) => edges.add(edge));
    autonomousMotion?.previous_edges.forEach((edge) => edges.add(edge));
    autonomousMotion?.closures.forEach((edge) => edges.add(edge));
    for (const member of [...(autonomousFleet ?? []), ...secondaryFleet]) {
      for (const edge of [...(member.motion.route?.edge_ids ?? []), ...member.motion.closures])
        edges.add(edge);
    }
    for (const member of autonomousFleet ?? [])
      member.motion.previous_edges.forEach((edge) => edges.add(edge));
    for (const group of fleetGroups) group.edge_ids.forEach((edge) => edges.add(edge));
    for (const frames of Object.values(dispatchExploration.traces ?? {})) {
      for (const frame of frames) {
        if (frame.edge_id) edges.add(frame.edge_id);
        frame.frontier_edges?.forEach((edge) => edges.add(edge));
      }
    }
    displayedPlan?.routes.forEach((route) => route.edge_ids?.forEach((edge) => edges.add(edge)));
    mission?.remaining.edge_ids.forEach((edge) => edges.add(edge));
    mission?.previous_edges.forEach((edge) => edges.add(edge));
    mission?.fleet?.forEach((unit) => unit.remaining.edge_ids.forEach((edge) => edges.add(edge)));
    optimization?.initial_edges?.forEach((edge) => edges.add(edge));
    optimization?.best_edges?.forEach((edge) => edges.add(edge));
    Object.values(optimization?.legs ?? {})
      .flat()
      .forEach((edge) => edges.add(edge));
    const missing = [...edges].filter(
      (edge) => !data.roads[edge] && !routingGeometry.roads[edge] && !geometryCache.current.has(edge),
    );
    const packRegion = region;
    for (let i = 0; i < missing.length; i += 1800) {
      const batch = missing.slice(i, i + 1800);
      batch.forEach((edge) => geometryCache.current.add(edge));
      geoApi<Record<string, Road>>('geometry', { edges: batch })
        .then((roads) =>
          setData((previous) =>
            previous && (previous.metadata.region ?? 'park-road') === packRegion
              ? { ...previous, roads: { ...previous.roads, ...roads } }
              : previous,
          ),
        )
        .catch(() => batch.forEach((edge) => geometryCache.current.delete(edge)));
    }
  }, [
    region,
    data,
    routes,
    mission,
    hospitalRoute,
    optimization,
    autonomousMotion,
    autonomousFleet,
    autonomous.scene,
    fleetGroups,
    dispatchExploration.traces,
    displayedPlan,
    routingGeometry,
  ]);
  const selectedDispatchRoute = concealWinner
    ? null
    : reviewingDispatch
      ? displayedPlan?.selected
      : autonomousMotion?.status === 'unreachable'
        ? null
        : (autonomousMotion?.route ?? dispatchComparison?.selected);
  const mapNodes = data?.nodes;
  const searchStart = displayedPlan?.start;
  const searchGoal = displayedPlan?.goal;
  const startPoint = searchStart
    ? (routingGeometry.nodes[searchStart] ?? mapNodes?.[searchStart])
    : undefined;
  const goalPoint = searchGoal
    ? (routingGeometry.nodes[searchGoal] ?? mapNodes?.[searchGoal])
    : undefined;
  const [startX, startY] = startPoint ?? [];
  const [goalX, goalY] = goalPoint ?? [];
  const searchCamera = useMemo(() => {
    const points: Position[] = [];
    if (startX != null && startY != null) points.push([startX, startY]);
    if (goalX != null && goalY != null) points.push([goalX, goalY]);
    if (points.length) return { points, token: Date.now(), avoidPanel: true };
  }, [startX, startY, goalX, goalY]);
  const fitRoute = useMemo(() => {
    if (!selectedDispatchRoute || !data) return;
    const members = (autonomousFleet ?? []).filter((entry) => entry.motion.status !== 'unreachable');
    const edges =
      members.length > 1
        ? members.flatMap((entry) => entry.motion.route?.edge_ids ?? [])
        : selectedDispatchRoute.edge_ids;
    const roads = edges.map((edge) => routingGeometry.roads[edge] ?? data.roads[edge]);
    if (roads.some((road) => !road)) return;
    const points = roads.flatMap((road) => road.shape);
    const key =
      members.length > 1
        ? members.map((entry) => entry.motion.route?.run_id).join('/')
        : (selectedDispatchRoute.run_id ?? JSON.stringify(edges));
    return { key, points };
  }, [selectedDispatchRoute, autonomousFleet, data, routingGeometry.roads]);
  const [dispatchCamera, setDispatchCamera] = useState<Camera>();
  const fittedRoute = useRef('');
  const focusedMission = workspace === 'autonomous' ? autonomous.run?.id : undefined;
  const reportedPosition = focusedMission
    ? (autonomous.run?.incident_position ?? autonomous.run?.report.position)
    : undefined;
  const reportedLongitude = reportedPosition?.[0];
  const reportedLatitude = reportedPosition?.[1];
  useEffect(() => {
    if (!focusedMission) return;
    panelScroll.current?.scrollTo({ top: 0 });
    setAutonomousLocation(undefined);
    setSelectedPlace(undefined);
    setDispatchCamera(undefined);
    fittedRoute.current = '';
  }, [focusedMission]);
  useEffect(() => {
    if (!focusedMission || reportedLongitude == null || reportedLatitude == null) return;
    setDispatchCamera({
      points: [[reportedLongitude, reportedLatitude]],
      token: Date.now(),
      avoidPanel: true,
    });
  }, [focusedMission, reportedLongitude, reportedLatitude]);
  useEffect(() => {
    if (!fitRoute?.points.length || fittedRoute.current === fitRoute.key) return;
    fittedRoute.current = fitRoute.key;
    setDispatchCamera({ points: fitRoute.points, token: Date.now(), avoidPanel: true });
  }, [fitRoute]);
  function changeGuide(next: number) {
    if (next < 0 || next >= guides.length) {
      setGuide(null);
      return;
    }
    setGuide(next);
    go(guides[next].workspace);
  }
  if (!setup || !data)
    return (
      <main className="loading">
        <div className="brand-mark">
          <RouteIcon />
        </div>
        <h1>RescueRoute AI</h1>
        <p>{error || 'Loading the local Islamabad road network…'}</p>
        {error && <button onClick={() => location.reload()}>Retry</button>}
      </main>
    );
  const mappedHospitals = data.facilities.filter((item) => item.kind === 'hospital' && item.access_node);
  const result = routeList[0];
  const executionResult =
    workspace === 'search' || workspace === 'compare'
      ? result
      : workspace === 'allocation'
        ? allocation
        : workspace === 'reason'
          ? inference
          : workspace === 'optimize'
            ? optimization
            : undefined;
  const outcome = busy
    ? cancelling
      ? 'Cancelling computation'
      : 'Working'
    : failure?.workspace === workspace
      ? outcomeName(failure.status)
      : executionResult
        ? outcomeName(executionResult.status ?? 'complete')
        : workspace === 'operations' && mission
          ? outcomeName(mission.status)
          : 'Ready';
  const descriptions: Record<Workspace, string> = {
    autonomous: '',
    operations: 'Choose an emergency and dispatch a simulated responder.',
    search: 'Choose two intersections and find a route on real roads.',
    compare: 'Run several searches on the same endpoints and road conditions.',
    optimize: 'Improve the order in which responders visit incidents.',
    allocation: 'Match incidents with vehicles that meet their requirements.',
    reason: 'Ask a question about available resources and inspect the evidence.',
    builder: 'Edit the emergencies, responders and road conditions used by the labs.',
    reports: 'Review and export measured runs and completed missions.',
  };

  const workspaceName = tabs.find(([key]) => key === workspace)?.[1];
  const localStatus = mission?.status ? label(mission.status) : 'Awaiting dispatch';
  const changeRoute = guides[guide ?? 0];
  const traceExists = maxIndex > 0 || Boolean(event);
  const currentMission =
    workspace === 'autonomous'
      ? (autonomousMotion ?? null)
      : workspace === 'operations'
        ? mission
        : null;
  const focusedUnit = mission?.fleet?.find(
    (unit) => unit.vehicle === (selectedVehicle || mission.vehicle),
  );
  const selecting = tool !== 'inspect';
  const sequence = eventOrder(event);
  const candidateEdges = sequence?.flatMap(
    (id, i) => optimization?.legs?.[`${i ? sequence[i - 1] : 'depot'}:${id}`] ?? [],
  );
  const overlay =
    workspace === 'optimize' && optimization?.status === 'complete'
      ? [
          { edges: optimization.initial_edges ?? [], color: '#8d6f9f' },
          { edges: optimization.best_edges ?? [], color: '#1767bc' },
          { edges: candidateEdges ?? [], color: '#db8c2e' },
        ]
      : undefined;
  const highlighted = [
    event?.victim,
    event?.vehicle,
    ...(inference?.bindings?.slice(0, 8).flatMap((binding) => Object.values(binding)) ?? []),
  ].filter((value): value is string => typeof value === 'string');
  const toolActions: [MapTool, typeof MapPin][] = [
    ['incident', Siren],
    ['vehicle', CarFront],
    ['hospital', HeartPulse],
    ['close', TriangleAlert],
    ['hazard', Shield],
  ];
  function resetIntake() {
    setClearedMission(undefined);
    setIntakeRevision((value) => value + 1);
    setAutonomousVehicle(undefined);
    setAutonomousLocation(undefined);
    setRecordedPlan('');
    setShowCandidates(true);
    setHiddenCandidates([]);
    setOpacity(0.43);
    setShowCompleted(false);
    setDispatchCamera(undefined);
    setComparisonView(undefined);
    setSourceKey('');
    setQuery('');
    setSelectedPlace(undefined);
    setCamera(undefined);
    setFollow(false);
    setTool('inspect');
    dispatchExploration.reset();
    panelScroll.current?.scrollTo({ top: 0 });
  }
  const commonMap = {
    data,
    scenario:
      workspace === 'autonomous'
        ? {
            ...setup,
            facility: activeDispatch ? (autonomous.run?.hospital?.id ?? setup.facility) : setup.facility,
            emergencies: [],
          }
        : setup,
    onPick: mapPick,
    follow,
    highlight: workspace === 'autonomous' ? undefined : highlighted,
    fitToken: mapReset,
    panel: panel && !sourceKey,
    preferRoute: tool === 'close',
    visibleLayers,
    camera: focusedMission ? (dispatchCamera ?? camera) : camera,
    mode,
    location:
      workspace === 'autonomous'
        ? (autonomousLocation ??
          (activeDispatch && (autonomous.run?.location_snap?.distance_m ?? 0) >= 2
            ? (autonomous.run?.report.position ?? undefined)
            : undefined))
        : geoPosition,
    snappedLocation:
      workspace === 'autonomous' && (locationValidation?.snap?.distance_m ?? 0) >= 2
        ? locationValidation?.snap?.position
        : undefined,
    onRoads: (roads: Record<string, Road>) =>
      setData((previous) =>
        previous ? { ...previous, roads: { ...previous.roads, ...roads } } : previous,
      ),
  };
  function renderMap(route?: Route, large = false, dispatchMethod?: Algorithm) {
    const playback = exploration.find((item) => item.algorithm === route?.algorithm);
    const dispatchMap = workspace === 'autonomous';
    const replayingHistory = displayedPlan?.id !== dispatchComparison?.id;
    const reviewCalculation = !!pending || reviewingDispatch || replayingHistory;
    return (
      <GeoMap
        {...commonMap}
        camera={
          dispatchMap &&
          ((!!pending && concealWinner) || (showSearch && (dispatchMethod || replayingHistory)))
            ? searchCamera
            : commonMap.camera
        }
        overview={!large}
        view={large ? undefined : comparisonView}
        onView={large ? undefined : setComparisonView}
        route={route ?? (large ? currentMission?.route : undefined)}
        frame={
          dispatchMap
            ? undefined
            : ((busy ? liveFrame : undefined) ??
              playback?.frame ??
              (large && (workspace !== 'operations' || !!mission?.replan || !mission)
                ? event
                : undefined))
        }
        explored={
          dispatchMap
            ? undefined
            : (playback?.edges ??
              (workspace === 'operations' && mission?.replan
                ? missionTrace
                    .slice(0, index + 1)
                    .filter((frame) => frame.event === 'expand_node' && frame.edge_id)
                    .map((frame) => frame.edge_id!)
                : undefined))
        }
        reveal={reveal}
        autonomous={workspace === 'autonomous'}
        routingGeometry={dispatchMap ? routingGeometry : undefined}
        pickingIncident={tool === 'incident'}
        candidateOpacity={opacity}
        dispatchSearch={
          showSearch
            ? dispatchExploration.layers.filter(
                (layer) => !dispatchMethod || layer.algorithm === dispatchMethod,
              )
            : undefined
        }
        playbackRoutes={Boolean(
          showSearch && dispatchMethod && showCandidates && !hiddenCandidates.includes(dispatchMethod),
        )}
        dispatchGroups={
          dispatchMap && !concealCandidates && showCandidates && !dispatchMethod
            ? (reviewCalculation ? dispatchGroups : fleetGroups)
                .filter((group) => group.algorithms.some((name) => !hiddenCandidates.includes(name)))
                .map((group) => ({
                  ...group,
                  algorithms: group.algorithms.filter((name) => !hiddenCandidates.includes(name)),
                }))
            : undefined
        }
        dispatchPrefix={
          reviewCalculation || (autonomousFleet?.length ?? 0) < 2
            ? displayedPlan?.prefix_edge
            : undefined
        }
        dispatchFleet={
          liveDemo
            ? autonomousFleet?.map((entry) => {
                const held = entry.motion.pending_comparison;
                if (preparing || (held && (held !== pendingId || concealWinner)))
                  return { ...entry, motion: { ...entry.motion, route: null, previous_edges: [] } };
                return entry;
              })
            : autonomousFleet
        }
        dispatchSelection={
          activeDispatch || (reviewingDispatch && showSelected) ? selectedDispatchRoute : undefined
        }
        otherDispatchFleet={dispatchMap ? secondaryFleet : undefined}
        dispatchIncidents={dispatchMap ? dispatchIncidents : undefined}
        completedIncidents={dispatchMap ? completedIncidents : undefined}
        parkedPositions={dispatchMap ? autonomous.scene?.positions : undefined}
        dispatchHistory={!pending && !preparing && (showCandidates || showSearch)}
        mission={large ? currentMission : null}
        trackedPosition={workspace === 'autonomous' ? undefined : focusedUnit?.position}
        start={
          showSearch
            ? displayedPlan?.start
            : workspace === 'compare' || workspace === 'search'
              ? start
              : undefined
        }
        goal={
          showSearch
            ? displayedPlan?.goal
            : workspace === 'compare' || workspace === 'search'
              ? goal
              : undefined
        }
        overlay={
          (workspace === 'autonomous' ? undefined : overlay) ??
          (workspace === 'operations' && hospitalRoute && hospitalRoute.path_cost !== null
            ? [{ edges: hospitalRoute.edge_ids, color: '#24786d' }]
            : undefined)
        }
      />
    );
  }
  const observed = focusedUnit ?? mission;
  const dispatchedUnits = mission?.fleet?.length ? mission.fleet : mission ? [mission] : [];
  const resumable = dispatchedUnits.some((unit) => ['ready', 'paused', 'held'].includes(unit.status));
  const heldUnit = dispatchedUnits.some((unit) => ['paused', 'held'].includes(unit.status));
  const statuses = observed && (
    <div className="mission-readout" data-position={observed.position.join(',')}>
      <div>
        <span>Status</span>
        <strong>
          {label(observed.status)} · {observed.phase}
        </strong>
      </div>
      <div>
        <span>Remaining</span>
        <strong>
          {distance(observed.remaining.distance_m)} · {duration(observed.remaining.travel_seconds)}
        </strong>
      </div>
      <div>
        <span>Simulated GPS</span>
        <strong>
          {observed.position[1].toFixed(5)}° N, {observed.position[0].toFixed(5)}° E · {observed.bearing}
          °
        </strong>
      </div>
      <div>
        <span>Traveled</span>
        <strong>
          {distance(observed.traveled_m)} · {duration(observed.seconds)}
        </strong>
      </div>
    </div>
  );
  const selectors = (
    <>
      <div className="field-grid">
        <Field name="Origin">
          <select value={start} onChange={(e) => changeInput(setStart, e.target.value)}>
            {!setup.units.some((item) => item.node === start) && (
              <option value={start}>Map intersection · {start}</option>
            )}
            {setup.units.map((item) => (
              <option key={item.id} value={item.node}>
                {label(item.id)}
              </option>
            ))}
          </select>
        </Field>
        <Field name="Destination">
          <select value={goal} onChange={(e) => changeInput(setGoal, e.target.value)}>
            {![
              ...setup.emergencies.map((item) => item.node),
              ...mappedHospitals.map((item) => item.access_node),
            ].includes(goal) && <option value={goal}>Map intersection · {goal}</option>}
            {setup.emergencies.map((item) => (
              <option key={item.id} value={item.node}>
                {label(item.id)}
              </option>
            ))}
            {mappedHospitals.map((item) => (
              <option key={item.id} value={item.access_node!}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="actions">
        <button onClick={() => toolMode('start')}>
          <MapPin /> Pick origin
        </button>
        <button onClick={() => toolMode('goal')}>
          <Flag /> Pick destination
        </button>
      </div>
    </>
  );
  const routingOptions = (
    <div className="field-grid">
      <Field name="Objective">
        <select
          value={objective}
          onChange={(e) => changeInput(setObjective, e.target.value as Objective)}
        >
          <option value="time">Estimated time</option>
          <option value="distance">Road distance</option>
          <option value="hazard">Hazard-adjusted time</option>
        </select>
      </Field>
      {workspace !== 'optimize' && workspace !== 'compare' && (
        <Field name="Algorithm">
          <select
            value={algorithm}
            onChange={(e) => {
              changeInput(setAlgorithm, e.target.value as Algorithm);
              resetPlayback();
            }}
          >
            {algorithms.map((item) => (
              <option key={item} value={item}>
                {algorithmName[item]}
              </option>
            ))}
          </select>
        </Field>
      )}
      {((workspace === 'compare' && compare.includes('ids')) ||
        (workspace === 'search' && algorithm === 'ids')) && (
        <NumberField
          name="IDS depth limit"
          value={depth}
          min={0}
          max={40}
          set={(value) => changeInput(setDepth, value)}
        />
      )}
    </div>
  );
  const facilityControls = (
    <>
      <Field name="Mapped hospital">
        <select value={setup.facility} onChange={(e) => pickFacility(e.target.value)}>
          {mappedHospitals.map((item) => (
            <option value={item.id} key={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </Field>
      {hospital && (
        <Summary>
          <strong>{hospital.name}</strong>
          <small>
            {hospital.position[1].toFixed(5)}° N · {hospital.position[0].toFixed(5)}° E<br />
            Road access {distance(hospital.access_m ?? 0)} away · OpenStreetMap
          </small>
          {hospitalRoute && (
            <small>
              {hospitalRoute.path_cost == null
                ? 'No open directed route from this incident.'
                : `${distance(hospitalRoute.distance_m)} · ${duration(hospitalRoute.travel_seconds)} estimated from ${label(incident?.id ?? 'incident')}`}
            </small>
          )}
        </Summary>
      )}
      <button onClick={estimate} disabled={!!busy}>
        <RouteIcon /> Estimate hospital route
      </button>
    </>
  );
  const eventTypes = [...new Set((trace ?? []).map((frame) => frame.event))];
  const codeButton = (
    <button onClick={() => openCode(openingCode)}>
      <Code2 /> View AI code
    </button>
  );
  const traceView = event && (
    <Summary>
      <div className="trace-title">
        <strong>{label(event.event)}</strong>
        <span>STEP {event.step}</span>
      </div>
      <p>{eventText(event)}</p>
      {typeof event.current_node === 'string' && <small>Intersection {event.current_node}</small>}
      <div className="runtime">
        {(['g', 'h', 'f', 'depth', 'depth_limit', 'explored_count'] as const)
          .filter((key) => event[key] != null)
          .map((key) => (
            <div key={key}>
              <span>{label(key)}</span>
              <strong>{metric(event[key])}</strong>
            </div>
          ))}
      </div>
      {event.frontier && (
        <details className="payload" open={workspace === 'search'}>
          <summary>
            {algorithm === 'dfs' || algorithm === 'ids'
              ? 'Stack'
              : algorithm === 'bfs'
                ? 'FIFO queue'
                : 'Priority queue'}{' '}
            · {event.frontier.length} recorded entries
          </summary>
          <pre>{JSON.stringify(event.frontier, null, 1)}</pre>
        </details>
      )}
      <Payload event={event} />
      {eventTypes.length > 1 && (
        <Field name="Jump to event">
          <select
            value=""
            onChange={(e) => {
              const step = trace?.findIndex((frame) => frame.event === e.target.value) ?? -1;
              if (step >= 0) {
                setPlaying(false);
                setIndex(step);
              }
            }}
          >
            <option value="">Select an execution event</option>
            {eventTypes.map((type) => (
              <option key={type} value={type}>
                {label(type)}
              </option>
            ))}
          </select>
        </Field>
      )}
    </Summary>
  );
  function compareMetrics(route: Route) {
    return (
      <>
        <td>{label(route.status)}</td>
        <td>{route.expanded}</td>
        <td>{route.unique ?? '—'}</td>
        <td>{metric(route.path_length)}</td>
        <td>{route.path_cost == null ? '—' : distance(route.distance_m)}</td>
        <td>{route.path_cost == null ? '—' : duration(route.travel_seconds)}</td>
        <td>
          {metric(route.path_cost)}
          {route.path_cost != null ? ` ${route.cost_unit}` : ''}
        </td>
        <td>{metric(route.compute_ms)} ms</td>
        <td>{route.max_frontier}</td>
      </>
    );
  }

  const splitDispatch =
    !pending && showSearch && dispatchExploration.mode === 'side' && Boolean(displayedPlan?.id);
  return (
    <div className={`geo-app ${present ? 'presentation' : ''}`}>
      <header className="geo-header">
        <a
          href="#operations"
          className="identity"
          onClick={(e) => {
            e.preventDefault();
            go('autonomous');
          }}
        >
          <div className="brand-mark">
            <RouteIcon size={20} />
          </div>
          <div>
            <strong>
              RescueRoute <em>AI</em>
            </strong>
            <span>GEOSPATIAL RESPONSE LAB</span>
          </div>
        </a>
        <nav aria-label="Workspaces">
          {tabs.map(([key, name, Icon]) => (
            <button
              key={key}
              aria-current={workspace === key ? 'page' : undefined}
              disabled={!!busy}
              onClick={() => go(key)}
            >
              <Icon size={16} />
              {name}
            </button>
          ))}
        </nav>
        <button
          className="guide-button"
          onClick={() => (guide == null ? changeGuide(0) : setGuide(null))}
        >
          <BookOpen size={16} /> <span>Guided demo</span>
        </button>
      </header>
      <div className="context-strip">
        <div className="location-context">
          <MapPin size={15} />
          <RegionSelector
            catalog={catalog}
            label={cityName}
            disabled={!!busy}
            onCity={activate}
            onCountry={() => setCountry(true)}
            onManager={() => setManager(true)}
          />
          <span>{city ? 'Bounded offline routing' : 'COMSATS University / Park Road'}</span>
        </div>
        <div className="connections">
          {workspace === 'autonomous' && rosterStatus?.region === region && (
            <span className="roster-status">
              <b>{rosterStatus.active_incidents}</b> active · <b>{rosterStatus.available_responders}</b>{' '}
              available
            </span>
          )}
          <span className="simulation">
            <span /> Simulation mode
          </span>
          <span title="The bundled vector basemap uses the cached OpenStreetMap extract.">
            Offline map cached
          </span>
          <button
            aria-pressed={present}
            onClick={() => {
              setPresent(!present);
              setDemoMode(!present);
            }}
          >
            Presentation
          </button>
          <span className={connected ? 'online' : 'offline'}>
            <span />
            {connected
              ? 'Backend connected'
              : connectionLost
                ? 'Live connection lost · retrying'
                : 'Connecting to backend'}
          </span>
        </div>
      </div>
      <main
        style={
          workspace === 'autonomous'
            ? ({
                '--review-width': expanded ? 'calc(100% - 28px)' : panelWidth + 'px',
              } as React.CSSProperties)
            : undefined
        }
        className={`geo-main ${workspace === 'autonomous' ? 'review-map' : ''} ${panel ? 'with-panel' : ''} ${sourceKey ? 'with-code' : ''}`}
        ref={canvas}
        data-workspace={workspace}
      >
        <div
          className={`map-stage ${splitDispatch || (workspace === 'compare' && routeList.length) ? 'comparison-map' : ''} ${selecting ? 'selecting' : ''}`}
        >
          {splitDispatch
            ? [dispatchExploration.method, dispatchExploration.second].map((algorithm) => (
                <section
                  className="map-comparison-item"
                  aria-label={`${algorithmName[algorithm]} replay map`}
                  key={algorithm}
                >
                  <strong style={{ color: routeColors[algorithm] }}>{algorithmName[algorithm]}</strong>
                  {renderMap(undefined, false, algorithm)}
                </section>
              ))
            : workspace === 'compare' && routeList.length > 0
              ? routeList.map((item) => (
                  <section className="map-comparison-item" key={item.algorithm}>
                    <strong>
                      {algorithmName[item.algorithm]} <small>{item.expanded} expanded</small>
                    </strong>
                    {renderMap(item)}
                    <button
                      className="compare-code"
                      title={`View ${algorithmName[item.algorithm]} Python`}
                      onClick={() =>
                        openCode(
                          item.algorithm,
                          item.trace?.[Math.min(index, (item.trace?.length ?? 1) - 1)],
                        )
                      }
                    >
                      <Code2 />
                    </button>
                  </section>
                ))
              : renderMap(workspace === 'search' ? result : undefined, true)}
        </div>
        {country && (
          <CountryOverview catalog={catalog} close={() => setCountry(false)} activate={activate} />
        )}
        {manager && (
          <DatasetManager
            catalog={catalog}
            onCity={activate}
            onClose={() => setManager(false)}
            refresh={refreshCatalog}
          />
        )}
        <div className="map-top">
          <div className="map-context">
            <div className="map-search">
              <Crosshair size={16} />
              <input
                aria-label="Find a mapped location"
                placeholder="Search places, hospitals or coordinates"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query ? (
                <button aria-label="Clear facility search" onClick={() => setQuery('')}>
                  <X size={15} />
                </button>
              ) : (
                <button aria-label="Use my location" title="Use my location" onClick={locateMe}>
                  <Crosshair size={15} />
                </button>
              )}
            </div>
            {query && (
              <div className="facility-results">
                {/^[-+]?\d+(\.\d+)?\s*,\s*[-+]?\d+(\.\d+)?$/.test(query.trim()) && (
                  <button
                    onClick={() => {
                      const [lat, lon] = query.split(',').map(Number);
                      if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180)
                        void pickPlace({
                          name: `${lat}, ${lon}`,
                          kind: 'coordinates',
                          position: [lon, lat],
                        });
                      else setError('Enter latitude, longitude within valid bounds.');
                    }}
                  >
                    Go to coordinates (latitude, longitude)
                  </button>
                )}
                {catalog?.cities
                  .filter((item) => item.name.toLowerCase().includes(query.toLowerCase()))
                  .slice(0, 5)
                  .map((item) => (
                    <button key={item.id} disabled={!item.installed} onClick={() => activate(item)}>
                      <MapPin size={14} />
                      {item.name} · city
                    </button>
                  ))}
                {(locationMatches.length
                  ? locationMatches
                  : names.map((item) => ({ ...item, facility: item.id }))
                ).map((item, i) => (
                  <button key={item.name + i} onClick={() => pickPlace(item)}>
                    <MapPin size={14} />
                    {item.name} · {item.kind}
                  </button>
                ))}
                <button onClick={locateMe}>
                  <Crosshair size={14} /> Use my location
                </button>
              </div>
            )}
            {selectedPlace && !query && (
              <div className="facility-results">
                <button aria-label="Dismiss location" onClick={() => setSelectedPlace(undefined)}>
                  <X size={14} />
                  {selectedPlace.name}
                </button>
                <p>
                  {selectedPlace.position[1].toFixed(5)}°, {selectedPlace.position[0].toFixed(5)}° ·{' '}
                  {selectedPlace.kind}
                </p>
                <div className="actions">
                  {workspace === 'autonomous' ? (
                    <button
                      onClick={() => {
                        setAutonomousLocation(selectedPlace.position);
                        setAutonomousRoadHint(selectedPlace.edge);
                        setSelectedPlace(undefined);
                        setTool('inspect');
                      }}
                    >
                      Use as emergency location
                    </button>
                  ) : (
                    <>
                      <button onClick={() => usePlace('start')}>Use as origin</button>
                      <button onClick={() => usePlace('goal')}>Use as destination</button>
                      {selectedPlace.facility &&
                        mappedHospitals.some((item) => item.id === selectedPlace.facility) && (
                          <button onClick={() => pickFacility(selectedPlace.facility!)}>
                            Choose as mission hospital
                          </button>
                        )}
                      <button onClick={() => usePlace('incident')}>Place incident here</button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="map-tools" aria-label="Map tools">
            <select
              className="map-mode"
              aria-label="Map style"
              value={mode}
              onChange={(e) => setMode(e.target.value as MapMode)}
            >
              <option value="street">Street</option>
              <option value="dark">Dark</option>
              <option value="analysis">AI analysis</option>
            </select>
            {toolActions
              .filter(([mode]) => workspace !== 'autonomous' || ['inspect', 'incident'].includes(mode))
              .map(([mode, Icon]) => (
                <button
                  key={mode}
                  title={tools[mode]}
                  aria-label={tools[mode]}
                  aria-pressed={tool === mode}
                  onClick={() => toolMode(tool === mode ? 'inspect' : mode)}
                >
                  <Icon size={17} />
                </button>
              ))}
            <button
              aria-label="Reset map view"
              title="Reset map view"
              onClick={() => setMapReset(mapReset + 1)}
            >
              <Crosshair size={16} />
            </button>
            <button
              aria-label="Fullscreen"
              title="Fullscreen"
              onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen();
                else if (canvas.current?.requestFullscreen)
                  void canvas.current.requestFullscreen().catch((err) => setError(err.message));
              }}
            >
              <Maximize size={16} />
            </button>
            <button
              aria-label={panel ? 'Collapse AI decision panel' : 'Open AI decision panel'}
              title={panel ? 'Collapse AI decision panel' : 'Open AI decision panel'}
              onClick={() => setPanel(!panel)}
            >
              {panel ? <PanelRightClose size={17} /> : <PanelRightOpen size={17} />}
            </button>
          </div>
        </div>
        {selecting && (
          <div className="map-instruction">
            <Crosshair size={16} />
            {tools[tool]} · click the map
            <button aria-label="Cancel map selection" onClick={() => toolMode('inspect')}>
              <X size={15} />
            </button>
          </div>
        )}
        {road && !selecting && !pending && !preparing && (
          <div className="road-popover">
            <div>
              <strong>{road.name || 'Unnamed road segment'}</strong>
              <small>
                {distance(road.length_m)} ·{' '}
                {road.oneway ? 'One-way' : 'Mapped direction pair or access road'} ·{' '}
                {road.posted_speed || `${road.speed_kph} km/h estimated`}
              </small>
            </div>
            <div>
              <small>{closed ? 'Closed' : 'Open'} · Entire corridor, all mapped directions</small>
              <small>
                {impacted?.length
                  ? 'Closure affected · ' + impacted.join(', ')
                  : affected?.length
                    ? 'Remaining route · ' + affected.join(', ')
                    : 'Outside remaining routes'}
                {dispatchMap && ' · Selected mission only'}
              </small>
              <details>
                <summary>Road identifiers</summary>
                {selectedRoad} · {road.corridor}
              </details>
              {dispatchMap && autonomous.fail && <small role="alert">{autonomous.fail}</small>}
            </div>
            <button
              onClick={() => void closeRoad(selectedRoad)}
              disabled={!!busy || (dispatchMap && (!activeDispatch || autonomous.busy))}
            >
              {closed ? 'Reopen Road' : 'Close Road'}
            </button>
            <button aria-label="Dismiss road details" onClick={() => setSelectedRoad('')}>
              <X size={15} />
            </button>
          </div>
        )}
        {guide !== null && (
          <section className="guide-card">
            <span>
              PRESENTATION · {guide + 1} / {guides.length}
            </span>
            <div>
              <strong>{changeRoute.title}</strong>
              <button aria-label="Close guided demo" onClick={() => setGuide(null)}>
                <X size={16} />
              </button>
            </div>
            <p>{changeRoute.text}</p>
            <div className="actions">
              <button disabled={guide === 0} onClick={() => changeGuide(guide - 1)}>
                <ChevronLeft /> Back
              </button>
              <button onClick={() => changeGuide(guide + 1)}>
                {guide === guides.length - 1 ? 'Finish' : 'Next stage'} <ArrowRight />
              </button>
            </div>
          </section>
        )}
        {panel && (
          <aside className="decision-panel" aria-label="AI decision panel">
            <div className="panel-heading">
              <span>
                <Activity size={15} /> {workspace === 'autonomous' ? 'AUTONOMOUS MODE' : 'AI LABORATORY'}
              </span>
              {workspace === 'autonomous' && (
                <>
                  {!expanded && (
                    <input
                      aria-label="Results panel width"
                      type="range"
                      min={350}
                      max={900}
                      step={10}
                      value={panelWidth}
                      onChange={(e) => setPanelWidth(Number(e.target.value))}
                    />
                  )}
                  <button onClick={() => setExpanded(!expanded)}>
                    {expanded ? 'Restore Map' : 'Expand Results'}
                  </button>
                </>
              )}
              <button title="Collapse panel" aria-label="Collapse panel" onClick={() => setPanel(false)}>
                <PanelRightClose size={17} />
              </button>
            </div>
            <div className="outcome-strip" aria-live="polite">
              <div>
                <small>
                  {cityName}
                  {workspace === 'search' || workspace === 'operations'
                    ? ` · ${algorithmName[mission && workspace === 'operations' ? mission.algorithm : algorithm]}`
                    : ''}
                </small>
                <strong>
                  {workspace === 'autonomous'
                    ? autonomous.run?.status === 'complete'
                      ? 'Review recorded searches'
                      : pending
                        ? 'Demonstration · ' + presentation.phase
                        : preparing
                          ? 'Calculating routes'
                          : activeStage(autonomous.run)
                    : outcome}
                </strong>
              </div>
              {workspace === 'autonomous' && autonomous.run && !pending && !preparing && (
                <>
                  <button
                    onClick={() =>
                      panelScroll.current
                        ?.querySelector('.route-comparison')
                        ?.scrollIntoView({ block: 'start' })
                    }
                    disabled={!displayedPlan}
                  >
                    Routes
                  </button>
                  <button
                    onClick={() =>
                      panelScroll.current
                        ?.querySelector(activeDispatch ? '.mission-controls' : '.dispatch-map-controls')
                        ?.scrollIntoView({ block: 'center' })
                    }
                  >
                    Controls
                  </button>
                </>
              )}
              {(executionResult ||
                failure?.workspace === workspace ||
                (workspace === 'operations' && mission)) && (
                <button
                  onClick={() => {
                    setResultsOpen(true);
                    panelScroll.current?.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  View result
                </button>
              )}
              {executionResult && (
                <button
                  onClick={() =>
                    panelScroll.current
                      ?.querySelector('[data-execution-inputs]')
                      ?.scrollIntoView({ block: 'start' })
                  }
                >
                  Inputs
                </button>
              )}
            </div>
            <div className="panel-scroll" ref={panelScroll}>
              <h1>
                {workspace === 'autonomous'
                  ? 'Autonomous Emergency Response'
                  : workspace === 'operations'
                    ? 'Emergency operations'
                    : workspaceName}
              </h1>
              {workspace === 'autonomous' ? (
                preparing ? (
                  <p role="status">
                    Emergency analysis ·{' '}
                    {autonomous.run?.progress?.stage === 'revalidating_hospital'
                      ? 'Patient picked up. Checking hospitals.'
                      : 'Calculating response routes…'}
                  </p>
                ) : pending && pendingId && displayedPlan && autonomous.run ? (
                  <DispatchPresentation
                    key={pendingId}
                    run={autonomous.run}
                    responder={pending}
                    plan={displayedPlan}
                    playback={dispatchExploration}
                    sequence={presentation}
                    busy={autonomous.busy}
                    error={autonomous.fail}
                    inspect={openCode}
                    release={() =>
                      void autonomous.send(
                        'autonomous/' + autonomous.run!.id + '/presented/' + pendingId,
                        {},
                      )
                    }
                    cancel={() =>
                      void autonomous.send('autonomous/' + autonomous.run!.id + '/control', {
                        action: 'stop',
                      })
                    }
                  />
                ) : (
                  <AutonomousPanel
                    demoMode={demoMode}
                    setDemoMode={setDemoMode}
                    key={`${region}/${intakeRevision}`}
                    {...autonomous}
                    region={region}
                    cityId={city?.id}
                    sequencePoints={setup.emergencies
                      .flatMap((item) => (data.nodes[item.node] ? [data.nodes[item.node]] : []))
                      .slice(0, 5)}
                    position={autonomousLocation}
                    roadHint={autonomousRoadHint}
                    locationValidation={locationValidation}
                    pick={() => setTool('incident')}
                    resetLocation={() => setAutonomousLocation(undefined)}
                    inspect={(key, frame) => openCode(key, frame)}
                    routeControls={
                      <details className="route-options">
                        <summary>Route visibility</summary>
                        <button
                          onClick={() => {
                            setClearedMission(undefined);
                            setShowCandidates(false);
                            dispatchExploration.setVisible(false);
                          }}
                        >
                          Show Selected Route Only
                        </button>
                        <button
                          onClick={() => {
                            setHiddenCandidates([]);
                            setShowCandidates(true);
                          }}
                        >
                          Show All Candidate Routes
                        </button>
                        <label>
                          Alternative opacity{' '}
                          <input
                            type="range"
                            min={0.1}
                            max={1}
                            step={0.05}
                            value={opacity}
                            onChange={(e) => setOpacity(Number(e.target.value))}
                          />
                        </label>
                        {algorithms.map((name) => (
                          <label key={name}>
                            <input
                              type="checkbox"
                              checked={showCandidates && !hiddenCandidates.includes(name)}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setHiddenCandidates((old) =>
                                  checked
                                    ? (showCandidates ? old : algorithms).filter((item) => item !== name)
                                    : [...old, name],
                                );
                                setShowCandidates(true);
                              }}
                            />
                            {algorithmName[name]}
                          </label>
                        ))}
                      </details>
                    }
                    visible={showCandidates}
                    toggleRoutes={() => {
                      setClearedMission(undefined);
                      setShowCandidates(!showCandidates);
                    }}
                    vehicle={autonomousVehicle}
                    selectVehicle={setAutonomousVehicle}
                    focusDecisions={() => panelScroll.current?.scrollTo({ top: 0 })}
                    presentation={present}
                    expertDemo={() => {
                      go('reason');
                      setReasonMode('recommendations');
                      void infer('recommendations');
                    }}
                    exploration={dispatchExploration}
                    recordedPlan={recordedPlan}
                    recordedOptions={recordedOptions}
                    selectRecordedPlan={setRecordedPlan}
                    newEmergency={() => {
                      autonomous.beginEmergency();
                      resetIntake();
                    }}
                    clearOverlays={() => {
                      setClearedMission(autonomous.run?.id);
                      setShowCandidates(false);
                      setShowCompleted(false);
                      dispatchExploration.setVisible(false);
                    }}
                    completedVisible={showCompleted}
                    toggleCompleted={() => setShowCompleted((shown) => !shown)}
                    resetClassroom={() => {
                      if (
                        window.confirm(
                          'Reset autonomous simulation for this region? Active missions will be cancelled and responders returned to their starting locations. Saved reports will be kept.',
                        )
                      )
                        void autonomous.resetSimulation().then((reset) => {
                          if (reset) {
                            resetIntake();
                            setMapReset((value) => value + 1);
                          }
                        });
                    }}
                  />
                )
              ) : (
                <p className="subtitle">{descriptions[workspace]}</p>
              )}
              {failure?.workspace === workspace && !busy && (
                <section className="run-output" role="alert">
                  <h2>{outcomeName(failure.status)}</h2>
                  <p>{failure.detail}</p>
                  <p>
                    {failure.status === 'cancelled'
                      ? 'Your inputs are ready if you want to run again.'
                      : 'Review the inputs or try a smaller search. If the service is disconnected, restart the local launcher.'}
                  </p>
                </section>
              )}
              {error && (
                <div role="alert" className="feedback error">
                  {error}
                </div>
              )}
              {notice && (
                <div role="status" className="feedback">
                  {notice}
                </div>
              )}
              {busy && (
                <div role="status" className="feedback">
                  {busy}
                  {job.current && (
                    <button disabled={cancelling} onClick={cancel}>
                      {cancelling ? 'Cancelling…' : 'Cancel job'}
                    </button>
                  )}
                </div>
              )}
              {busy && liveFrame && (
                <section className="reading">
                  <strong>Live Python computation · {label(liveFrame.event)}</strong>
                  <p>{eventText(liveFrame)}</p>
                  <small>Event {liveFrame.step}</small>
                </section>
              )}
              {['search', 'compare', 'allocation', 'optimize', 'reason'].includes(workspace) && (
                <>
                  <p className="execution-status">
                    {busy
                      ? 'Running computation'
                      : activeEvents
                        ? 'Replaying recorded trace'
                        : traceExists && !ended
                          ? 'Replay paused'
                          : executionResult
                            ? traceExists
                              ? 'Replay finished'
                              : 'Result ready'
                            : 'Ready to run'}{' '}
                    · {cityName}
                  </p>
                  <RunOutput
                    route={workspace === 'search' || workspace === 'compare' ? result : undefined}
                    allocation={workspace === 'allocation' ? allocation : undefined}
                    optimization={workspace === 'optimize' ? optimization : undefined}
                    inference={workspace === 'reason' ? inference : undefined}
                    params={runInputs}
                    comparison={workspace === 'compare' ? routeList : undefined}
                    city={cityName}
                    onShowRoute={() => {
                      setReveal(true);
                      if (workspace === 'search' && result?.path.length)
                        focus(data.nodes[result.path[0]], data.nodes[result.path.at(-1)!]);
                    }}
                    onReplay={() => {
                      setIndex(0);
                      setPlaying(true);
                    }}
                    open={resultsOpen && !busy}
                    close={() => setResultsOpen(false)}
                    onCode={() => openCode(openingCode)}
                  />
                  {!resultsOpen && executionResult && (
                    <button onClick={() => setResultsOpen(true)}>View complete output</button>
                  )}
                  {executionResult && (
                    <button
                      onClick={() => {
                        setResultsOpen(false);
                        resetPlayback();
                        if (workspace === 'search' || workspace === 'compare') setRoutes([]);
                        if (workspace === 'allocation') setAllocation(undefined);
                        if (workspace === 'optimize') setOptimization(undefined);
                        if (workspace === 'reason') setInference(undefined);
                      }}
                    >
                      Reset execution
                    </button>
                  )}
                </>
              )}
              {workspace === 'operations' && (
                <>
                  {mission && observed && (
                    <MissionOutcome
                      mission={mission}
                      vehicle={observed}
                      resume={() => control('start')}
                      locate={() => focus(data.nodes[observed.incident_node ?? ''])}
                    />
                  )}
                  <div className="operation-state">
                    <Radio size={16} />
                    <div>
                      <span>{mission?.fleet?.length ? 'FLEET OPERATION' : 'CURRENT OPERATION'}</span>
                      <strong>{localStatus}</strong>
                    </div>
                    <b>{algorithmName[mission?.algorithm ?? algorithm]}</b>
                  </div>
                  <div className="primary-actions">
                    <button
                      className="primary"
                      onClick={() => {
                        go('builder');
                        toolMode('incident');
                      }}
                    >
                      <Siren /> Create emergency
                    </button>
                    <button
                      onClick={() => {
                        setAlgorithm('astar');
                        changeGuide(0);
                      }}
                    >
                      <BookOpen /> Run AI demonstration
                    </button>
                    <button onClick={() => go('compare')}>
                      <GitCompareArrows /> Compare AI algorithms
                    </button>
                  </div>
                  <h2>Dispatch plan</h2>
                  {routingOptions}
                  {workspace === 'operations' && (
                    <div className="actions">
                      <label>
                        <input
                          type="checkbox"
                          checked={multi}
                          onChange={(e) => setMulti(e.target.checked)}
                        />{' '}
                        Dispatch eligible fleet
                      </label>
                      {region === 'metro' && (
                        <button disabled={!!busy} onClick={intercity}>
                          Route Islamabad ↔ Rawalpindi
                        </button>
                      )}
                    </div>
                  )}
                  <div className="actions">
                    <button
                      className="navy"
                      disabled={!!busy || mission?.status === 'moving'}
                      onClick={prepare}
                    >
                      <RouteIcon /> Prepare route
                    </button>
                    <button onClick={() => go('allocation')}>
                      <CarFront /> Inspect allocation
                    </button>
                  </div>
                  {statuses}
                  {!!mission?.fleet?.length && (
                    <Field name="Inspect vehicle">
                      <select
                        value={selectedVehicle}
                        onChange={(e) => setSelectedVehicle(e.target.value)}
                      >
                        <option value="">Primary rescue vehicle</option>
                        {mission.fleet.map((unit) => (
                          <option key={unit.vehicle} value={unit.vehicle ?? ''}>
                            {unit.vehicle} · {unit.status}
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}
                  {mission && (
                    <Summary>
                      <small>
                        {mission.current_road || 'Road name unavailable'} · destination{' '}
                        {mission.destination ?? '—'}
                      </small>
                      <div className="actions">
                        <button
                          onClick={() =>
                            focus(
                              ...mission.remaining.edge_ids.flatMap(
                                (key) => data.roads[key]?.shape ?? [],
                              ),
                            )
                          }
                        >
                          Fit route
                        </button>
                        <button onClick={() => focus(data.nodes[incident?.node ?? ''])}>
                          Fit emergency
                        </button>
                        <button
                          onClick={() =>
                            focus(
                              mission.position,
                              ...(mission.fleet ?? []).map((unit) => unit.position),
                            )
                          }
                        >
                          Fit vehicles
                        </button>
                      </div>
                    </Summary>
                  )}
                  {!!mission?.closures.length && (
                    <div className="chips">
                      {mission.closures.map((edge) => (
                        <button key={edge} onClick={() => closeRoad(edge)}>
                          Reopen {data.roads[edge]?.name || edge}
                        </button>
                      ))}
                    </div>
                  )}
                  {!!mission?.replan && !!missionTrace.length && (
                    <details className="reading">
                      <summary>Replay replanning search</summary>
                      <input
                        aria-label="Replanning step"
                        type="range"
                        min={0}
                        max={missionTrace.length - 1}
                        value={index}
                        onChange={(e) => setIndex(+e.target.value)}
                      />
                      <p>{eventText(event)}</p>
                    </details>
                  )}
                  {!!mission?.remaining.edge_ids.length && (
                    <Field name="Close a segment on the remaining route">
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) void closeRoad(e.target.value);
                        }}
                      >
                        <option value="">Select a road segment</option>
                        {mission.remaining.edge_ids.map((id, i) => (
                          <option key={id + i} value={id}>
                            {i + 1}. {data.roads[id]?.name || 'Unnamed road'} · {id}
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}
                  {!!mission?.events.length && (
                    <details open className="reading">
                      <summary>Mission events</summary>
                      <ul className="compact-list">
                        {mission.events
                          .slice()
                          .reverse()
                          .slice(0, 6)
                          .map((item, i) => (
                            <li key={i}>
                              <small>{duration(item.seconds)}</small> {item.message}
                            </li>
                          ))}
                      </ul>
                    </details>
                  )}
                  <div className="actions">
                    {codeButton}
                    {mission && (
                      <button aria-pressed={follow} onClick={() => setFollow(!follow)}>
                        <Crosshair /> Follow vehicle
                      </button>
                    )}
                  </div>
                  <h2>Hospital access</h2>
                  <button onClick={rankHospitals} disabled={!!busy}>
                    Compare mapped hospitals
                  </button>
                  {rankings && (
                    <div className="reading">
                      {Object.entries(rankings).map(([key, items]) => (
                        <details key={key}>
                          <summary>
                            {
                              (
                                {
                                  straight_m: 'Nearest by geography',
                                  road_m: 'Shortest road distance',
                                  eta_s: 'Lowest estimated travel time',
                                } as Record<string, string>
                              )[key]
                            }
                          </summary>
                          {items.map((item) => (
                            <button
                              key={item.id}
                              disabled={!item.access_node}
                              onClick={() => pickFacility(item.id)}
                            >
                              {item.name} ·{' '}
                              {key === 'eta_s'
                                ? duration(item.eta_s ?? 0)
                                : distance(key === 'road_m' ? (item.road_m ?? 0) : item.straight_m)}
                            </button>
                          ))}
                        </details>
                      ))}
                    </div>
                  )}
                  {facilityControls}
                </>
              )}
              {(workspace === 'search' || workspace === 'compare') && (
                <>
                  <h2 data-execution-inputs>Run inputs</h2>
                  <p className="help">
                    {workspace === 'search'
                      ? algorithmDescription[algorithm]
                      : 'Each map shares the same roads, endpoints and replay step.'}
                  </p>
                  {selectors}
                  {routingOptions}
                  {workspace === 'compare' && (
                    <div className="chips" aria-label="Comparison algorithms">
                      {algorithms.map((item) => (
                        <button
                          key={item}
                          aria-pressed={compare.includes(item)}
                          onClick={() => {
                            changeInput(
                              setCompare,
                              compare.includes(item)
                                ? compare.filter((value) => value !== item)
                                : [...compare, item],
                            );
                            resetPlayback();
                          }}
                        >
                          {algorithmName[item]}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="actions">
                    <button
                      className="navy"
                      disabled={!!busy || (workspace === 'compare' && compare.length < 2)}
                      onClick={search}
                    >
                      <Play /> {workspace === 'compare' ? 'Run comparison' : 'Run algorithm'}
                    </button>
                    {codeButton}
                  </div>
                  {workspace === 'compare' && compare.length < 2 && (
                    <p className="help">Select at least two algorithms.</p>
                  )}
                  {traceView}
                  {result?.trace && ['astar', 'ucs'].includes(result.algorithm) && (
                    <CandidateTable trace={result.trace} index={index} current={event} />
                  )}
                  {workspace === 'compare' && <Measurements routes={routeList} />}
                  {!!routeList.length && (
                    <>
                      <h2>Measured results</h2>
                      <div className="table-scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Search</th>
                              <th>Status</th>
                              <th>Expanded</th>
                              <th>Unique</th>
                              <th>Edges</th>
                              <th>Distance</th>
                              <th>ETA</th>
                              <th>Cost</th>
                              <th>Compute</th>
                              <th>Frontier</th>
                            </tr>
                          </thead>
                          <tbody>
                            {routeList.map((item) => (
                              <tr key={item.algorithm}>
                                <th>{algorithmName[item.algorithm]}</th>
                                {compareMetrics(item)}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {workspace === 'compare' && (
                        <p className="help">
                          {routeList
                            .map(
                              (item) =>
                                `${algorithmName[item.algorithm]} expanded ${item.expanded} intersections and used ${metric(item.path_length)} segments`,
                            )
                            .join('. ')}
                          .
                        </p>
                      )}
                      {routeList.some((item) => item.trace_truncated) && (
                        <p className="help">
                          Replay is capped at the first 750 recorded events. The table uses the full
                          search result.
                        </p>
                      )}
                    </>
                  )}
                </>
              )}
              {workspace === 'optimize' && (
                <>
                  <h2 data-execution-inputs>Run inputs</h2>
                  <p className="help">
                    Visit the simulated incidents from {label(setup.units[0].id)} using cached pairwise
                    directed road costs.
                  </p>
                  <Field name="Optimization method">
                    <select
                      value={optMethod}
                      onChange={(e) => {
                        changeInput(setOptMethod, e.target.value as typeof optMethod);
                        setOptimization(undefined);
                        resetPlayback();
                      }}
                    >
                      <option value="hill_climbing">Hill Climbing</option>
                      <option value="genetic_algorithm">Genetic Algorithm</option>
                    </select>
                  </Field>
                  {routingOptions}
                  <div className="field-grid">
                    <NumberField
                      name="Iterations or generations"
                      value={generations}
                      min={1}
                      max={40}
                      set={(value) => changeInput(setGenerations, value)}
                    />
                    {optMethod === 'genetic_algorithm' && (
                      <NumberField
                        name="Random seed"
                        value={seed}
                        min={0}
                        max={2000000}
                        set={(value) => changeInput(setSeed, value)}
                      />
                    )}
                  </div>
                  <div className="actions">
                    <button className="navy" disabled={!!busy} onClick={optimize}>
                      <Play /> Run optimization
                    </button>
                    {codeButton}
                  </div>
                  {optMethod === 'genetic_algorithm' && (
                    <div className="field-grid">
                      <NumberField
                        name="Population"
                        value={population}
                        min={4}
                        max={30}
                        set={(value) => changeInput(setPopulation, value)}
                      />
                      <Field name="Mutation rate">
                        <input
                          type="number"
                          min={0}
                          max={1}
                          step={0.05}
                          value={mutation}
                          onChange={(e) => changeInput(setMutation, +e.target.value)}
                        />
                      </Field>
                      <Field name="Crossover rate">
                        <input
                          type="number"
                          min={0}
                          max={1}
                          step={0.05}
                          value={crossover}
                          onChange={(e) => changeInput(setCrossover, +e.target.value)}
                        />
                      </Field>
                    </div>
                  )}
                  {optimization && <Measurements optimization={optimization} />}
                  {event && optMethod === 'genetic_algorithm' && <ChromosomeEvent event={event} />}
                  {optimization?.status === 'unreachable_pair' && (
                    <Summary>
                      <strong>Unreachable directed legs</strong>
                      <p>{optimization.unreachable?.map((pair) => pair.join(' → ')).join(', ')}</p>
                    </Summary>
                  )}
                  {optimization?.status === 'complete' && (
                    <>
                      <Summary>
                        <strong>Measured visit-order cost</strong>
                        <p>
                          {metric(optimization.initial_cost)} → {metric(optimization.best_cost)}{' '}
                          {objective === 'distance' ? 'm' : 's'}
                        </p>
                        <small>
                          Original · {optimization.initial?.map(label).join(' → ')}
                          <br />
                          Best · {optimization.best?.map(label).join(' → ')}
                        </small>
                      </Summary>
                      <div className="table-scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Iteration</th>
                              <th>Best</th>
                              <th>Mean</th>
                            </tr>
                          </thead>
                          <tbody>
                            {optimization.generations?.map((frame) => (
                              <tr key={frame.step}>
                                <th>{frame.step}</th>
                                <td>{metric(frame.best)}</td>
                                <td>{metric(frame.average)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                  {traceView}
                </>
              )}
              {workspace === 'allocation' && (
                <>
                  <h2 data-execution-inputs>Run inputs</h2>
                  <p className="help">
                    Minimum Remaining Values, forward checking and backtracking apply simulated
                    availability, equipment, vehicle type, capacity, reachability, budget and hospital
                    constraints.
                  </p>
                  <div className="actions">
                    <button className="navy" disabled={!!busy} onClick={allocate}>
                      <Play /> Run CSP
                    </button>
                    {codeButton}
                  </div>
                  {allocation && (
                    <>
                      <Summary>
                        <strong>
                          {label(allocation.status)} · {allocation.backtracks} backtracks
                        </strong>
                        <p>Domains contain vehicles that passed initial constraint checks.</p>
                      </Summary>
                      <div className="table-scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Variable</th>
                              <th>Domain</th>
                              <th>Assigned</th>
                            </tr>
                          </thead>
                          <tbody>
                            {Object.entries(allocation.domains).map(([id, values]) => (
                              <tr key={id}>
                                <th>{label(id)}</th>
                                <td>{values.map(label).join(', ') || 'Empty'}</td>
                                <td>{label(allocation.assignments[id] ?? 'Unassigned')}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                  {traceView}
                </>
              )}
              {workspace === 'reason' && (
                <>
                  <h2 data-execution-inputs>Run inputs</h2>
                  <p className="help">
                    Query geographical relationships and simulated capabilities. The advisor uses
                    educational rules.
                  </p>
                  <Field name="Simulated incident">
                    <select
                      value={incidentIndex}
                      onChange={(e) => changeInput(setIncidentIndex, +e.target.value)}
                    >
                      {setup.emergencies.map((item, i) => (
                        <option key={item.id} value={i}>
                          {label(item.id)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field name="Reasoning mode">
                    <select
                      value={reasonMode}
                      onChange={(e) => {
                        changeInput(setReasonMode, e.target.value as keyof typeof reasonModes);
                        setInference(undefined);
                        resetPlayback();
                      }}
                    >
                      {Object.entries(reasonModes).map(([key, value]) => (
                        <option key={key} value={key}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <div className="actions">
                    <button className="navy" disabled={!!busy} onClick={() => void infer()}>
                      <Play /> Run reasoning
                    </button>
                    {codeButton}
                    {!['forward', 'backward'].includes(reasonMode) && (
                      <button onClick={() => openCode('prolog_rules')}>
                        <GitFork /> View Prolog rules
                      </button>
                    )}
                  </div>
                  {inference && (
                    <>
                      <Summary>
                        <strong>{inference.engine}</strong>
                        <small>
                          {inference.road_facts !== undefined
                            ? `${inference.road_facts} open directed road facts · ${inference.bindings?.length ?? 0} returned bindings`
                            : 'Recorded rule-based inference'}
                        </small>
                        {inference.conclusions?.map((item) => (
                          <p key={item}>{label(item)}</p>
                        ))}
                      </Summary>
                      {!!inference.blocked.length && (
                        <details className="reading" open>
                          <summary>Why resources were rejected</summary>
                          <ul className="compact-list">
                            {inference.blocked.map((item) => (
                              <li key={item.vehicle}>
                                <strong>{label(item.vehicle)}</strong> · {item.reasons.join(', ')}
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                      <details className="reading" open>
                        <summary>
                          {inference.bindings ? 'Unification bindings' : 'Working memory and proof'}
                        </summary>
                        <pre>
                          {JSON.stringify(
                            inference.bindings ?? { facts: inference.facts, proof: inference.proof },
                            null,
                            2,
                          )}
                        </pre>
                      </details>
                      {inference.bindings && (
                        <details className="reading">
                          <summary>Input facts</summary>
                          <pre>{JSON.stringify(inference.facts, null, 2)}</pre>
                        </details>
                      )}
                    </>
                  )}
                  {traceView}
                </>
              )}
              {workspace === 'builder' && incident && unit && (
                <>
                  <Field name="Scenario title">
                    <input
                      value={setup.title}
                      maxLength={100}
                      onChange={(e) => configure({ ...setup, title: e.target.value })}
                    />
                  </Field>
                  <h2>Simulated emergency</h2>
                  <Field name="Select incident">
                    <select value={incidentIndex} onChange={(e) => setIncidentIndex(+e.target.value)}>
                      {setup.emergencies.map((item, i) => (
                        <option key={item.id} value={i}>
                          {label(item.id)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <div className="actions">
                    <button aria-pressed={tool === 'incident'} onClick={() => toolMode('incident')}>
                      <MapPin /> Set location
                    </button>
                    <button disabled={setup.emergencies.length >= 8} onClick={addIncident}>
                      Add incident
                    </button>
                    <button
                      disabled={setup.emergencies.length === 1}
                      onClick={() => {
                        configure({
                          ...setup,
                          emergencies: setup.emergencies.filter((_, i) => i !== incidentIndex),
                        });
                        setIncidentIndex(0);
                      }}
                    >
                      Remove
                    </button>
                  </div>
                  <div className="field-grid">
                    <Field name="Category">
                      <select
                        value={incident.category}
                        onChange={(e) => updateIncident({ category: e.target.value as Category })}
                      >
                        {Object.entries(categories).map(([key, value]) => (
                          <option key={key} value={key}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field name="Severity">
                      <select
                        value={incident.severity}
                        onChange={(e) =>
                          updateIncident({ severity: e.target.value as Emergency['severity'] })
                        }
                      >
                        {['critical', 'severe', 'moderate'].map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </Field>
                    <Field name="Required vehicle">
                      <select
                        value={incident.vehicle_type}
                        onChange={(e) => updateIncident({ vehicle_type: e.target.value as UnitKind })}
                      >
                        {kinds.map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </Field>
                    <Field name="Required equipment">
                      <select
                        value={incident.equipment}
                        onChange={(e) => updateIncident({ equipment: e.target.value as Equipment })}
                      >
                        {gear.map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </Field>
                    <NumberField
                      name="Simulated victims"
                      value={incident.people}
                      min={1}
                      max={12}
                      set={(people) => updateIncident({ people })}
                    />
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={incident.transport}
                        onChange={(e) => updateIncident({ transport: e.target.checked })}
                      />{' '}
                      Hospital transport
                    </label>
                  </div>
                  <h2>Simulated rescue unit</h2>
                  <Field name="Select unit">
                    <select value={unitIndex} onChange={(e) => setUnitIndex(+e.target.value)}>
                      {setup.units.map((item, i) => (
                        <option key={item.id} value={i}>
                          {label(item.id)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <div className="actions">
                    <button aria-pressed={tool === 'vehicle'} onClick={() => toolMode('vehicle')}>
                      <MapPin /> Set unit location
                    </button>
                    <button disabled={setup.units.length >= 8} onClick={addUnit}>
                      Add unit
                    </button>
                    <button
                      disabled={setup.units.length === 1}
                      onClick={() => {
                        configure({ ...setup, units: setup.units.filter((_, i) => i !== unitIndex) });
                        setUnitIndex(0);
                      }}
                    >
                      Remove
                    </button>
                  </div>
                  <div className="field-grid">
                    <Field name="Vehicle type">
                      <select
                        value={unit.kind}
                        onChange={(e) => updateUnit({ kind: e.target.value as UnitKind })}
                      >
                        {kinds.map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </Field>
                    <NumberField
                      name="Capacity"
                      value={unit.capacity}
                      min={1}
                      max={12}
                      set={(capacity) => updateUnit({ capacity })}
                    />
                    <NumberField
                      name="Mission budget (s)"
                      value={unit.fuel}
                      min={1}
                      max={7200}
                      set={(fuel) => updateUnit({ fuel })}
                    />
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={unit.available}
                        onChange={(e) => updateUnit({ available: e.target.checked })}
                      />{' '}
                      Available
                    </label>
                  </div>
                  <div className="chips">
                    {gear.map((value) => (
                      <button
                        key={value}
                        aria-pressed={unit.equipment.includes(value)}
                        onClick={() =>
                          updateUnit({
                            equipment: unit.equipment.includes(value)
                              ? unit.equipment.filter((item) => item !== value)
                              : [...unit.equipment, value],
                          })
                        }
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                  <h2>Hospital and road conditions</h2>
                  {facilityControls}
                  <div className="field-grid">
                    <NumberField
                      name="Simulated hospital capacity"
                      value={setup.hospital_capacity}
                      min={0}
                      max={30}
                      set={(hospital_capacity) => configure({ ...setup, hospital_capacity })}
                    />
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={setup.hospital_available}
                        onChange={(e) => configure({ ...setup, hospital_available: e.target.checked })}
                      />{' '}
                      Simulated availability
                    </label>
                  </div>
                  <div className="actions">
                    <button onClick={() => toolMode('close')}>
                      <TriangleAlert /> Close road
                    </button>
                    <button onClick={() => toolMode('hazard')}>
                      <Shield /> Set hazard
                    </button>
                  </div>
                  {(setup.conditions.closures.length > 0 ||
                    Object.keys(setup.conditions.hazards).length > 0) && (
                    <Summary>
                      <small>
                        {setup.conditions.closures.length} closed segments ·{' '}
                        {Object.keys(setup.conditions.hazards).length} hazard penalties
                      </small>
                      <button
                        onClick={() =>
                          configure({ ...setup, conditions: { closures: [], hazards: {} } })
                        }
                      >
                        Clear setup conditions
                      </button>
                    </Summary>
                  )}
                  <h2>Simulated traffic</h2>
                  <Field name="Road condition">
                    <select
                      value={traffic}
                      onChange={(e) => setTraffic(e.target.value as typeof traffic)}
                    >
                      <option value="normal">Normal</option>
                      <option value="moderate">Moderate congestion</option>
                      <option value="heavy">Heavy congestion</option>
                      <option value="construction">Road construction</option>
                    </select>
                  </Field>
                  <button onClick={() => toolMode('traffic')}>Pick road for traffic condition</button>
                  <small>
                    {Object.keys(setup.conditions.traffic ?? {}).length} affected segments. Time and
                    hazard-adjusted objectives use these settings.
                  </small>
                  <h2>Local scenarios</h2>
                  <div className="actions">
                    <button
                      className="navy"
                      disabled={!!busy}
                      onClick={() =>
                        during('Saving the scenario to SQLite…', async () => {
                          await geoApi('scenarios', setup);
                          setSaved(await geoApi<Saved[]>('scenarios'));
                          setNotice('Scenario saved locally.');
                        })
                      }
                    >
                      Save locally
                    </button>
                    <button onClick={() => file('rescueroute-scenario.json', setup)}>
                      <ArrowDownToLine /> Export JSON
                    </button>
                    <button onClick={() => upload.current?.click()}>Import JSON</button>
                  </div>
                  <input
                    ref={upload}
                    type="file"
                    accept=".json,application/json"
                    hidden
                    onChange={(e) => {
                      const selected = e.target.files?.[0];
                      e.target.value = '';
                      if (!selected) return;
                      void during('Validating the imported scenario…', async () => {
                        if (selected.size > 150000) throw Error('The scenario file is too large.');
                        const imported = JSON.parse(await selected.text()) as Scenario;
                        if ((imported.region ?? 'park-road') !== region)
                          throw Error('Activate this scenario’s routing region first.');
                        await geoApi('validate', imported);
                        adopt(imported);
                        setNotice('Scenario loaded.');
                      });
                    }}
                  />
                  <Field name="Load saved scenario">
                    <select
                      value=""
                      onChange={(e) => {
                        const item = saved.find((item) => item.id === e.target.value);
                        if (item) adopt(item.scenario);
                      }}
                    >
                      <option value="">Select a saved scenario</option>
                      {saved.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.scenario.title}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <button
                    onClick={() =>
                      during('Restoring the flagship scenario…', async () => {
                        adopt(await geoApi<Scenario>(city ? `demo?city=${city.id}` : 'demo'));
                        setNotice('Flagship scenario loaded.');
                      })
                    }
                  >
                    <RotateCcw /> Restore flagship scenario
                  </button>
                </>
              )}
              {workspace === 'reports' && (
                <>
                  <AutonomousReportArchive key={`archive-${region}`} {...autonomous} />
                  <ExecutionHistory
                    key={region}
                    rows={history}
                    region={region}
                    selected={historical}
                    onRead={readRun}
                    onReplay={replayHistory}
                    onDelete={deleteRun}
                  />
                  <p className="help">
                    Records come from local algorithm runs and completed simulated missions.
                  </p>
                  <div className="actions">
                    <button
                      onClick={() =>
                        during('Reading local reports…', async () =>
                          setReports(await geoApi<Report[]>('reports')),
                        )
                      }
                    >
                      <RotateCcw /> Refresh
                    </button>
                    <button
                      disabled={!reports.length}
                      onClick={() => file('rescueroute-reports.json', reports)}
                    >
                      <ArrowDownToLine /> Export JSON
                    </button>
                  </div>
                  {!reports.length && <Summary>No geographical results have been recorded.</Summary>}
                  {reports.map((item, i) => (
                    <details className="reading" key={item.created + i}>
                      <summary>
                        {label(item.kind.replace('geo_', ''))} · {item.created}
                      </summary>
                      <pre>{JSON.stringify(item.result, null, 2)}</pre>
                    </details>
                  ))}
                </>
              )}
            </div>
          </aside>
        )}
        {sourceKey && (
          <aside className="code-panel" aria-label="AI source code">
            <div className="panel-heading">
              <span>
                <Code2 /> {sourceKey === 'prolog_rules' ? 'PROLOG RULES' : 'PYTHON SOURCE'}
              </span>
              <button aria-label="Close AI source" onClick={() => setSourceKey('')}>
                <X size={17} />
              </button>
            </div>
            <h2>{source?.file ?? 'Loading source…'}</h2>
            <p>
              {source?.function}
              {sourceEvent?.line ? ` · line ${sourceEvent.line}` : ''}
            </p>
            {sourceEvent && (
              <div className="code-stage">
                <span>
                  {label(sourceEvent.event)} · step {sourceEvent.step}
                </span>
                <p>{eventText(sourceEvent)}</p>
                <div className="runtime">
                  {(['g', 'h', 'f', 'depth', 'depth_limit'] as const)
                    .filter((key) => sourceEvent[key] != null)
                    .map((key) => (
                      <div key={key}>
                        <span>{label(key)}</span>
                        <strong>{metric(sourceEvent[key])}</strong>
                      </div>
                    ))}
                </div>
                <Payload event={sourceEvent} />
              </div>
            )}
            <pre className="source-lines">
              {source?.source.split('\n').map((line, i) => (
                <div
                  key={i}
                  ref={
                    sourceEvent?.file === source?.file && i + 1 === sourceEvent?.line
                      ? codeLine
                      : undefined
                  }
                  className={
                    sourceEvent?.file === source?.file && i + 1 === sourceEvent?.line
                      ? 'line-active'
                      : ''
                  }
                >
                  <span>{i + 1}</span>
                  {line || ' '}
                </div>
              ))}
            </pre>
          </aside>
        )}
        <div className="map-legend" aria-label="Map legend">
          <span>
            <i className="legend-incident" />
            Incident
          </span>
          <button
            aria-pressed={visibleLayers.facilities}
            onClick={() => setVisibleLayers({ ...visibleLayers, facilities: !visibleLayers.facilities })}
          >
            <i className="legend-hospital" /> Hospitals
          </button>
          {!concealWinner && (
            <span>
              <i className={workspace === 'autonomous' ? 'legend-dispatch' : 'legend-route'} />
              {workspace === 'autonomous' ? 'AI selected route' : 'Route'}
            </span>
          )}
          {workspace === 'autonomous' ? (
            !concealCandidates &&
            showCandidates &&
            dispatchGroups.map((group) => (
              <button
                key={group.algorithms.join('+')}
                aria-pressed={group.algorithms.some((name) => !hiddenCandidates.includes(name))}
                onClick={() =>
                  setHiddenCandidates((previous) =>
                    group.algorithms.every((name) => previous.includes(name))
                      ? previous.filter((entry) => !group.algorithms.some((name) => name === entry))
                      : [...previous, ...group.algorithms],
                  )
                }
              >
                <i style={{ background: routeColors[group.algorithms[0]] }} />
                {group.algorithms.map((name) => algorithmName[name]).join(' / ')}
              </button>
            ))
          ) : (
            <>
              <button
                aria-pressed={visibleLayers.explored}
                onClick={() => setVisibleLayers({ ...visibleLayers, explored: !visibleLayers.explored })}
              >
                <i className="legend-explore" /> Visited roads
              </button>
              <button
                title="Intersections waiting to be explored"
                aria-pressed={visibleLayers.frontier}
                onClick={() => setVisibleLayers({ ...visibleLayers, frontier: !visibleLayers.frontier })}
              >
                <i className="legend-frontier" /> Waiting to explore
              </button>
            </>
          )}
          <span>
            <i className="legend-closed" />
            Closure
          </span>
        </div>
        <section
          className="timeline"
          aria-label="Simulation timeline"
          hidden={workspace === 'autonomous'}
        >
          <div className="timeline-title">
            <Activity size={17} />
            <div>
              <strong>{workspace === 'operations' ? 'Mission timeline' : 'Execution replay'}</strong>
              <span>
                {workspace === 'operations'
                  ? localStatus
                  : busy
                    ? 'Computing'
                    : ended && traceExists
                      ? 'Replay finished'
                      : event
                        ? label(event.event)
                        : 'Awaiting run'}
              </span>
            </div>
          </div>
          {workspace === 'operations' ? (
            <div className="transport">
              <button disabled={!!busy || !resumable} onClick={() => control('start')}>
                <Play size={16} />
                {heldUnit ? 'Resume vehicle' : 'Dispatch vehicle'}
              </button>
              <button
                aria-label="Pause vehicle"
                title="Pause vehicle"
                disabled={!!busy || mission?.status !== 'moving'}
                onClick={() => control('pause')}
              >
                <Pause size={17} />
              </button>
              <button
                aria-label="Advance vehicle one step"
                title="Advance vehicle one step"
                disabled={
                  !!busy || !mission || !['ready', 'moving', 'paused', 'held'].includes(mission.status)
                }
                onClick={() => control('step')}
              >
                <ChevronRight size={18} />
              </button>
              <button
                aria-label="Stop vehicle"
                title="Stop vehicle"
                disabled={!!busy || !mission || ['complete', 'stopped'].includes(mission.status)}
                onClick={() => control('stop')}
              >
                <Square size={15} />
              </button>
              {mission && (
                <>
                  <button disabled={!!busy} onClick={() => control('restart')}>
                    <RotateCcw size={15} /> Restart mission
                  </button>
                  <label className="rate">
                    <span>Simulation speed</span>
                    <select
                      aria-label="Simulation speed"
                      value={mission.speed ?? 1}
                      onChange={(e) => control('speed', +e.target.value)}
                    >
                      {[0.5, 1, 2, 4].map((rate) => (
                        <option key={rate} value={rate}>
                          {rate}×
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <span className="step-number">{duration(mission?.seconds ?? 0)}</span>
            </div>
          ) : (
            <div className="transport playback">
              <button
                aria-label="Restart replay"
                title="Restart replay"
                disabled={!traceExists}
                onClick={() => {
                  setIndex(0);
                  setPlaying(true);
                }}
              >
                <RotateCcw size={16} />
              </button>
              <button
                aria-label="Previous step"
                title="Previous step"
                disabled={!traceExists || index === 0}
                onClick={() => {
                  setPlaying(false);
                  setIndex(Math.max(0, index - 1));
                }}
              >
                <ChevronLeft size={17} />
              </button>
              <button
                aria-label={activeEvents ? 'Pause replay' : 'Resume replay'}
                title={activeEvents ? 'Pause replay' : 'Resume replay'}
                disabled={!traceExists}
                onClick={() => {
                  if (ended && !activeEvents) setIndex(0);
                  setPlaying(!activeEvents);
                }}
              >
                {activeEvents ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button
                aria-label="Next step"
                title="Next step"
                disabled={!traceExists || ended}
                onClick={() => {
                  setPlaying(false);
                  setIndex(Math.min(maxIndex, index + 1));
                }}
              >
                <ChevronRight size={17} />
              </button>
              <input
                aria-label="Replay position"
                type="range"
                min={0}
                max={Math.max(1, maxIndex)}
                value={index}
                disabled={!traceExists}
                onChange={(e) => {
                  setPlaying(false);
                  setIndex(+e.target.value);
                }}
              />
              <span className="step-number">
                {traceExists ? index + 1 : 0} / {traceExists ? maxIndex + 1 : 0}
              </span>
              <label className="rate">
                <span>Speed</span>
                <select
                  aria-label="Playback speed"
                  value={speed}
                  onChange={(e) => setSpeed(+e.target.value)}
                >
                  {[0.5, 1, 2, 4, 6].map((rate) => (
                    <option key={rate} value={rate}>
                      {rate}×
                    </option>
                  ))}
                </select>
              </label>
              {(workspace === 'search' || workspace === 'compare') && (
                <button
                  disabled={!routeList.length}
                  aria-pressed={reveal}
                  onClick={() => setReveal(!reveal)}
                >
                  <Flag size={15} /> Route
                </button>
              )}
            </div>
          )}
        </section>
      </main>
      <footer className="geo-footer">
        <span>
          <i />
          {data.metadata.nodes.toLocaleString()} intersections · {data.metadata.edges.toLocaleString()}{' '}
          directed road segments
        </span>
        <span>
          OpenStreetMap extract · {data.metadata.acquired} <ChevronDown size={11} />
        </span>
        <a href="/legacy.html" title="Open the archived grid teaching lab">
          <CircleHelp size={13} /> Archived lab
        </a>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
