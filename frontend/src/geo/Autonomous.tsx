import { RouteComparison, type Comparison } from './AutonomousRoutes';
import { AutonomousExploration, type Exploration } from './AutonomousExploration';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  algorithmName,
  categories,
  distance,
  duration,
  file,
  geoApi,
  GeoRequestError,
  label,
  metric,
  type Category,
  type Event,
  type Mission,
  type Position,
  type Road,
  type Route,
  type UnitKind,
} from './model';

type DecisionCandidate = {
  id: string;
  capability?: string;
  name?: string;
  eta_s: number | null;
  reasons: string[];
};
type Decision = {
  id: number;
  agent: string;
  algorithm: string;
  reason: string;
  status: string;
  output?: { candidates?: DecisionCandidate[]; bindings?: unknown[] };
  [key: string]: unknown;
};
type ResponseMotion = Mission & {
  pending_comparison?: string | null;
  replan?: {
    previous_algorithm?: Route['algorithm'];
    new_algorithm?: Route['algorithm'];
    previous: Mission['remaining'];
    replacement: Mission['remaining'] | null;
    compute_ms: number;
  };
};
type Hospital = { id: string; name: string; node: string; eta_s: number };
type Replan = { phase: string; edge: string; reason: string; comparison?: Comparison | null };
export type Responder = {
  id: string;
  type: UnitKind;
  capability: string;
  equipment: string[];
  capacity: number;
  restricted_highways: string[];
  station: string | null;
  stages: Record<string, Comparison>;
  replans: Replan[];
  hospital: Hospital | null;
  leg_distance_m: Record<string, number>;
  motion: ResponseMotion;
};

export type AutonomousRun = {
  id: string;
  status: string;
  demo_closures?: string[];
  error: string | null;
  report: {
    execution_mode?: 'operational' | 'demonstration';
    region: string;
    category: Category;
    details: string;
    people: number | null;
    position?: Position | null;
  };
  analysis: {
    requirements: { severity: string; equipment: string; vehicle_type: string } | null;
    tasks?: Record<string, { vehicle_type: string; equipment: string }>;
    population_assumed?: boolean;
    facts?: string[];
    forward?: Event[];
    conclusions?: string[];
  } | null;
  hospital: Hospital | null;
  motion: ResponseMotion | null;
  responders?: Responder[];
  missing_capabilities?: string[];
  timeline: Decision[];
  progress?: { stage: string; comparison?: Comparison };
  last_comparison?: Comparison | null;
  replans?: Replan[];
  leg_distance_m?: Record<string, number>;
  incident_position?: Position;
  location_snap?: RoadSnap | null;
  routing_geometry?: RoutingGeometry | null;
  stages: Record<string, Comparison>;
  batch?: {
    id?: string;
    stop?: number;
    selected: string;
    initial_cost: number;
    best_cost: number;
    initial: string[];
    sequence: string[];
    results: {
      algorithm: string;
      initial_cost: number;
      best_cost: number;
      best: string[];
      generations: { best_fitness?: number }[];
    }[];
  };
};
export type RoadSnap = { node: string; position: Position; distance_m: number };
export type RoutingGeometry = { nodes: Record<string, Position>; roads: Record<string, Road> };
export type LocationValidation = { snap?: RoadSnap; error?: string };
type Overview = Pick<AutonomousRun, 'id' | 'status' | 'report' | 'incident_position'> & {
  batch?: { id?: string; stop?: number } | null;
};
export const autonomousActive = (status?: string) =>
  ['analyzing', 'moving', 'paused', 'unreachable'].includes(status ?? '');
const active = autonomousActive;
const archivedStatuses = [
  'complete',
  'partial',
  'failed',
  'stopped',
  'cancelled',
  'execution_limit',
  'unassigned',
];
export type MapResponder = Pick<Responder, 'id' | 'type'> & {
  motion: Pick<ResponseMotion, 'position' | 'bearing' | 'status' | 'closures'> & {
    route: Pick<Route, 'edge_ids'> | null;
    previous_edges?: string[];
    remaining?: { travel_seconds: number; edge_ids?: string[] };
  };
};
type DispatchScene = {
  missions: (Overview & {
    position: Position | null;
    responders: MapResponder[];
    routing_geometry?: RoutingGeometry | null;
  })[];
  outcomes: Overview[];
  positions: Record<string, Position>;
};
const interruptionMessage =
  'The interrupted simulation is no longer available. Report a new emergency to restart.';
const names: Record<string, string> = {
  analyzing: 'AI analyzing emergency',
  moving: 'Vehicle moving automatically',
  paused: 'Paused by supervisor',
  unreachable: 'Vehicle safely held',
  complete: 'Mission complete',
  cancelled: 'Dispatch cancelled',
  stopped: 'Mission stopped',
  failed: 'Mission failed',
  execution_limit: 'Analysis exceeded its time limit',
  unassigned: 'No compatible responder assigned',
  partial: 'Partial response complete',
  needs_information: 'Clarification needed',
};

export function useAutonomous(region: string, workspace: string) {
  const enabled = workspace === 'autonomous' || workspace === 'reports';
  const [runs, setRuns] = useState<Overview[]>([]);
  const [run, setRun] = useState<AutonomousRun>();
  const [confirmation, setConfirmation] = useState('');
  const [fail, setFail] = useState('');
  const [pollFailure, setPollFailure] = useState<{ region: string; message: string }>();
  const [busy, setBusy] = useState(false);
  const [followSequence, setFollowSequence] = useState(true);
  const [scene, setScene] = useState<{ region: string; view: DispatchScene }>();
  const revision = useRef(0);
  const context = useRef({ region, workspace });
  context.current = { region, workspace };
  const current = run?.report.region === region ? run : undefined;
  const identifier = current?.id;
  const batchId = current?.batch?.id;
  const batchStop = current?.batch?.stop;
  const hasNextStop =
    current?.batch != null && batchStop != null && batchStop < current.batch.sequence.length;
  const shouldFollowBatch = current?.status === 'complete' && followSequence && hasNextStop;
  const activeMissionKey = `rescueroute:active-mission:${region}`;
  function beginEmergency() {
    revision.current++;
    sessionStorage.setItem(activeMissionKey, 'new');
    setRun(undefined);
    if (current && !active(current.status))
      setScene(
        (previous) =>
          previous && {
            ...previous,
            view: {
              ...previous.view,
              missions: previous.view.missions.filter(({ id }) => id !== current.id),
            },
          },
      );
    setConfirmation('');
    setFail('');
    setPollFailure(undefined);
    setBusy(false);
    setFollowSequence(false);
  }
  const loseMission = useCallback(
    (id: string) => {
      setRun((selected) => (selected?.id === id ? undefined : selected));
      setRuns((entries) => entries.filter((entry) => entry.id !== id));
      sessionStorage.setItem(activeMissionKey, 'interrupted');
      setPollFailure({ region, message: interruptionMessage });
    },
    [activeMissionKey, region],
  );

  useEffect(() => {
    if (!enabled) return;
    let stale = false;
    const requestRevision = revision.current;
    const remembered = sessionStorage.getItem(activeMissionKey);
    if (remembered === 'interrupted') setPollFailure({ region, message: interruptionMessage });
    Promise.all([
      geoApi<Overview[]>(`autonomous?region=${region}`),
      geoApi<Overview[]>(`autonomous-reports?region=${region}`),
    ])
      .then(async ([live, saved]) => {
        const entries = [
          ...live,
          ...saved.filter((entry) => !live.some((item) => item.id === entry.id)),
        ];
        if (stale) return;
        if (revision.current === requestRevision) setRuns(entries);
        if (workspace !== 'autonomous' || remembered === 'interrupted' || remembered === 'new') return;
        const selected = remembered ?? live.find((entry) => active(entry.status))?.id;
        if (selected) {
          try {
            const newest = await geoApi<AutonomousRun>(`autonomous/${selected}?traces=false`);
            if (!stale && revision.current === requestRevision) {
              setRun(newest);
              setFollowSequence(active(newest.status) && Boolean(newest.batch));
            }
          } catch (error) {
            if (remembered && error instanceof GeoRequestError && error.status === 404) {
              if (!stale && revision.current === requestRevision) loseMission(remembered);
            } else {
              throw error;
            }
          }
        }
      })
      .catch((error: Error) => {
        if (!stale) setFail(error.message);
      });
    return () => {
      stale = true;
    };
  }, [region, workspace, enabled, activeMissionKey, loseMission]);

  useEffect(() => {
    if (workspace !== 'autonomous') return;
    let stale = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      const requestRevision = revision.current;
      try {
        const view = await geoApi<DispatchScene>(`autonomous-map?region=${region}`);
        if (!stale && requestRevision === revision.current) setScene({ region, view });
      } catch {
        // Keep the last live positions through a brief connection interruption.
      }
      if (!stale) timer = setTimeout(refresh, 500);
    }
    void refresh();
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [region, workspace]);

  useEffect(() => {
    if (!enabled || !identifier) return;
    sessionStorage.setItem(activeMissionKey, identifier);
  }, [enabled, identifier, activeMissionKey]);

  useEffect(() => {
    if (!enabled || busy || !identifier || !active(current?.status)) return;
    const missionId = identifier;
    const requestRevision = revision.current;
    let stale = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const value = await geoApi<AutonomousRun>(`autonomous/${missionId}?traces=false`);
        if (stale || revision.current !== requestRevision) return;
        setPollFailure(undefined);
        setRun(value);
        setRuns((entries) => entries.map((entry) => (entry.id === value.id ? value : entry)));
        if (!active(value.status)) return;
      } catch (error) {
        if (stale || revision.current !== requestRevision) return;
        if (error instanceof GeoRequestError && error.status === 404) {
          loseMission(missionId);
          return;
        }
        setPollFailure({ region, message: (error as Error).message });
        timer = setTimeout(poll, 1500);
        return;
      }
      if (!stale) timer = setTimeout(poll, 220);
    }
    timer = setTimeout(poll, 80);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [region, enabled, busy, identifier, current?.status, loseMission]);

  useEffect(() => {
    if (!enabled || busy || !shouldFollowBatch || !batchId || batchStop == null) return;
    const nextStop = batchStop + 1;
    const requestRevision = revision.current;
    let stale = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refreshSequence() {
      try {
        const entries = await geoApi<Overview[]>(`autonomous?region=${region}`);
        if (stale || revision.current !== requestRevision) return;
        setRuns((previous) => [
          ...entries,
          ...previous.filter((item) => !entries.some((entry) => entry.id === item.id)),
        ]);
        const next = entries.find(
          (entry) => entry.batch?.id === batchId && entry.batch?.stop === nextStop,
        );
        if (next) {
          const value = await geoApi<AutonomousRun>(`autonomous/${next.id}?traces=false`);
          if (!stale && revision.current === requestRevision)
            setRun((current) => (current?.id === identifier ? value : current));
          return;
        }
      } catch {
        // The normal mission polling and reports remain available if this refresh fails.
      }
      if (!stale) timer = setTimeout(refreshSequence, 1200);
    }
    timer = setTimeout(refreshSequence, 400);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [region, enabled, busy, batchId, batchStop, shouldFollowBatch, identifier]);

  async function send(path: string, body?: unknown) {
    const requestRevision = ++revision.current;
    const sameRequest = () =>
      requestRevision === revision.current &&
      context.current.region === region &&
      context.current.workspace === workspace;
    setBusy(true);
    setConfirmation('');
    setFail('');
    setPollFailure(undefined);
    if (path.endsWith('/on-site-sequence')) setFollowSequence(true);
    if (body === undefined) setFollowSequence(false);
    try {
      const value = await geoApi<AutonomousRun>(
        body === undefined ? `${path}?traces=false` : path,
        body,
      );
      if (!sameRequest()) return;
      if (path.endsWith('/disrupt')) {
        const action = (body as { action: string }).action;
        const affected = value.responders
          ?.filter((item) => item.motion.road_change?.affected && active(item.motion.status))
          .map((item) => item.id);
        const message: Record<string, string> = {
          close: 'Road closed',
          roadblock: 'Demo road closed',
          restore: 'Demo closures restored',
          reopen: 'Road reopened',
          heavy: 'Heavy traffic applied',
          normal: 'Traffic restored',
        };
        setConfirmation(
          message[action] +
            ' · ' +
            (affected?.length ? 'Affected: ' + affected.join(', ') : 'No remaining route affected'),
        );
      }
      setRuns((entries) =>
        entries.some((entry) => entry.id === value.id)
          ? entries.map((entry) => (entry.id === value.id ? value : entry))
          : [value, ...entries],
      );
      sessionStorage.setItem(activeMissionKey, value.id);
      setRun(value);
    } catch (error) {
      if (sameRequest()) setFail((error as Error).message);
    } finally {
      if (requestRevision === revision.current) setBusy(false);
    }
  }
  async function resetSimulation() {
    const requestRevision = ++revision.current;
    setBusy(true);
    setConfirmation('');
    setFail('');
    try {
      await geoApi(`autonomous-reset?region=${region}`, { confirm: true });
      if (requestRevision !== revision.current || context.current.region !== region) return false;
      setScene(undefined);
      beginEmergency();
      return true;
    } catch (error) {
      if (requestRevision === revision.current) setFail((error as Error).message);
      return false;
    } finally {
      if (requestRevision === revision.current) setBusy(false);
    }
  }
  async function exportReport(id: string) {
    try {
      file(`rescueroute-mission-${id}.json`, await geoApi<AutonomousRun>(`autonomous/${id}`));
    } catch (error) {
      setFail((error as Error).message);
    }
  }
  const liveScene = workspace === 'autonomous' && scene?.region === region ? scene.view : undefined;
  const sceneEntries = [...(liveScene?.missions ?? []), ...(liveScene?.outcomes ?? [])].filter(
    ({ id }) => id !== current?.id,
  );
  return {
    confirmation,
    run: current,
    runs: [
      ...sceneEntries,
      ...runs.filter(
        (entry) =>
          entry.report.region === region &&
          (entry.id === current?.id ||
            (!active(entry.status) && !sceneEntries.some(({ id }) => id === entry.id))),
      ),
    ],
    fail: fail || (pollFailure?.region === region ? pollFailure.message : ''),
    busy,
    send,
    exportReport,
    beginEmergency,
    resetSimulation,
    scene: liveScene,
  };
}

type Props = ReturnType<typeof useAutonomous> & {
  region: string;
  cityId?: string;
  sequencePoints: Position[];
  position?: Position;
  roadHint?: string;
  locationValidation?: LocationValidation;
  pick: () => void;
  resetLocation: () => void;
  inspect: (source: string, frame?: Event) => void;
  routeControls: React.ReactNode;
  visible: boolean;
  toggleRoutes: () => void;
  vehicle?: string;
  selectVehicle: (id: string) => void;
  focusDecisions: () => void;
  presentation: boolean;
  demoMode: boolean;
  setDemoMode: (enabled: boolean) => void;
  expertDemo: () => void;
  exploration: Exploration;
  recordedPlan: string;
  recordedOptions: { plan: Comparison; name: string }[];
  selectRecordedPlan: (id: string) => void;
  newEmergency: () => void;
  clearOverlays: () => void;
  completedVisible: boolean;
  toggleCompleted: () => void;
  resetClassroom: () => void;
};

export function AutonomousReportArchive({
  runs,
  exportReport,
}: Pick<ReturnType<typeof useAutonomous>, 'runs' | 'exportReport'>) {
  const [selected, setSelected] = useState('');
  const [result, setResult] = useState<AutonomousRun>();
  const [error, setError] = useState('');
  const run = result?.id === selected ? result : undefined;
  const archived = runs.filter(({ status }) => archivedStatuses.includes(status));
  useEffect(() => {
    if (!selected) return;
    let stale = false;
    geoApi<AutonomousRun>(`autonomous/${selected}?traces=false`)
      .then((value) => {
        if (!stale) setResult(value);
      })
      .catch((reason: Error) => {
        if (!stale) setError(reason.message);
      });
    return () => {
      stale = true;
    };
  }, [selected]);
  return (
    <section className="dispatch-card" aria-label="Autonomous mission reports">
      <h2>Autonomous mission reports</h2>
      {!archived.length ? (
        <p>No autonomous outcomes recorded in this region.</p>
      ) : (
        <label>
          Completed incident
          <select
            value={selected}
            onChange={(event) => {
              setError('');
              setSelected(event.target.value);
            }}
          >
            <option value="">Choose a report</option>
            {archived.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {label(entry.report.category)} · {label(entry.status)} · {entry.id.slice(0, 6)}
              </option>
            ))}
          </select>
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      {run && (
        <>
          <dl className="dispatch-readout">
            <dt>Incident</dt>
            <dd>{run.id}</dd>
            <dt>Classification</dt>
            <dd>
              {label(run.report.category)} · {run.analysis?.requirements?.severity ?? 'unresolved'}
            </dd>
            <dt>Required capabilities</dt>
            <dd>
              {Object.keys(run.analysis?.tasks ?? {})
                .map((task) => capabilityName[task] ?? label(task))
                .join(' · ') || '—'}
            </dd>
            <dt>Missing capabilities</dt>
            <dd>
              {run.missing_capabilities
                ?.map((task) => capabilityName[task] ?? label(task))
                .join(' · ') || 'None recorded'}
            </dd>
            <dt>Outcome</dt>
            <dd>{label(run.status)}</dd>
          </dl>
          {run.responders?.map((entry) => (
            <details key={entry.id} className="payload">
              <summary>
                {vehicleTypeName[entry.type]} · {label(entry.id)} · {label(entry.motion.status)}
              </summary>
              <p>
                {distance(entry.motion.traveled_m)} · {duration(entry.motion.seconds)} simulated
              </p>
              {Object.entries(entry.stages).map(
                ([phase, plan]) =>
                  plan.selected && (
                    <p key={phase}>
                      {label(phase)} · {algorithmName[plan.selected.algorithm]} ·{' '}
                      {distance(plan.selected.distance_m)} · {duration(plan.selected.travel_seconds)}{' '}
                      estimated
                    </p>
                  ),
              )}
              {entry.hospital && <p>Mapped hospital · {entry.hospital.name}</p>}
              {entry.replans.map((replan, index) => (
                <p key={index}>
                  {replan.edge} · {replan.reason}
                </p>
              ))}
            </details>
          ))}
          <button onClick={() => void exportReport(run.id)}>Download autonomous JSON</button>
        </>
      )}
    </section>
  );
}

export function watchedResponder(run?: AutonomousRun, vehicle?: string) {
  return run?.responders?.find((entry) => entry.id === vehicle) ?? run?.responders?.[0];
}

export const capabilityName: Record<string, string> = {
  medical: 'Medical response',
  firefighting: 'Firefighting',
  extrication: 'Specialized rescue',
  water_rescue: 'Water rescue',
};

export const vehicleTypeName: Record<UnitKind, string> = {
  ambulance: 'Ambulance',
  firetruck: 'Fire brigade',
  rescue: 'Specialized rescue',
};

export function activeComparison(run?: AutonomousRun, responder?: Responder) {
  if (!run) return undefined;
  if (run.progress?.comparison && (!responder || run.progress.comparison.vehicle === responder.id)) {
    return run.progress.comparison;
  }
  const motion = responder?.motion ?? run.motion;
  const stages = responder?.stages ?? run.stages;
  const replans = responder?.replans ?? run.replans ?? [];
  if (motion && !active(run.status)) {
    // On-site work can change motion.phase after the final road search.
    const phase = stages[motion.phase] ? motion.phase : 'response';
    const replacement = [...replans]
      .reverse()
      .find((entry) => entry.phase === phase && entry.comparison);
    return replacement?.comparison ?? stages[phase] ?? undefined;
  }
  const previous = replans.at(-1);
  if (previous && previous.phase === motion?.phase) {
    return (
      previous?.comparison ?? {
        kind: 'replan',
        phase: previous?.phase,
        routes: [],
        reason: previous?.reason,
        withoutSearch: true,
      }
    );
  }
  return motion
    ? (stages[motion.phase] ?? stages.response ?? undefined)
    : (run.last_comparison ?? undefined);
}

export function activeStage(run?: AutonomousRun) {
  if (!run) return 'Ready to receive an emergency';
  const progress: Record<string, string> = {
    selecting_hospital: 'Checking eligible hospitals',
    selecting_ambulance: 'Selecting an eligible ambulance',
    allocating_resources: 'Matching vehicles to required capabilities',
    comparing:
      run.progress?.comparison?.kind === 'replan'
        ? 'Replanning route'
        : 'Calculating and comparing routes',
    selecting_route: 'Selecting the best valid route',
    dispatching: 'Dispatching simulated responders',
    revalidating_hospital: 'Pickup complete · revalidating hospital',
    transporting: 'Transporting patient',
    replanning: 'Replanning route',
  };
  if (run.progress) return progress[run.progress.stage] ?? label(run.progress.stage);
  if (run.status === 'moving')
    return run.motion?.phase === 'transport' ? 'Transporting patient' : 'En route to emergency';
  return names[run.status] ?? label(run.status);
}

export function AutonomousPanel({
  run,
  runs,
  fail,
  confirmation,
  busy,
  send,
  region,
  cityId,
  sequencePoints,
  position,
  roadHint,
  locationValidation,
  pick,
  resetLocation,
  inspect,
  visible,
  routeControls,
  toggleRoutes,
  vehicle,
  selectVehicle,
  focusDecisions,
  presentation,
  demoMode,
  setDemoMode,
  expertDemo,
  exploration,
  recordedPlan,
  recordedOptions,
  selectRecordedPlan,
  exportReport,
  newEmergency,
  clearOverlays,
  completedVisible,
  toggleCompleted,
  resetClassroom,
}: Props) {
  const [category, setCategory] = useState<Category>('medical');
  const [condition, setCondition] = useState('clear');
  const [details, setDetails] = useState('');
  const [people, setPeople] = useState<number | null>(null);
  const [injured, setInjured] = useState('');
  const [activeFire, setActiveFire] = useState(false);
  const [trapped, setTrapped] = useState(false);
  const [flooded, setFlooded] = useState(false);
  const [edge, setEdge] = useState('');
  const responder = watchedResponder(run, vehicle);
  const motion = responder?.motion ?? run?.motion;
  const stages = responder?.stages ?? run?.stages;
  const replans = responder?.replans ?? run?.replans;
  const fleet = run?.responders ?? [];
  const status = run?.status;
  const comparison = exploration.comparison;
  const reviewingCalculation = !active(status) || Boolean(recordedPlan);
  const livePhase =
    !reviewingCalculation && run?.progress?.stage === 'revalidating_hospital'
      ? 'transport'
      : (comparison?.phase ?? motion?.phase ?? 'response');
  const rawRoute = reviewingCalculation
    ? comparison?.selected
    : run?.progress?.comparison?.id === comparison?.id && run?.progress?.comparison
      ? comparison?.selected
      : motion?.status === 'unreachable'
        ? undefined
        : (motion?.route ?? comparison?.selected);
  const replacement =
    !reviewingCalculation && comparison?.kind === 'replan' ? motion?.replan?.replacement : undefined;
  const pickedRoute: Route | null | undefined =
    rawRoute && replacement
      ? {
          ...rawRoute,
          distance_m: replacement.distance_m,
          travel_seconds: replacement.travel_seconds,
          path_cost: replacement.path_cost,
        }
      : rawRoute;
  const comparisonTitle =
    comparison?.kind === 'replan' || (!reviewingCalculation && run?.progress?.stage === 'replanning')
      ? 'Updated route comparison'
      : livePhase === 'transport'
        ? 'Hospital transport searches'
        : 'Emergency response searches';
  const chosenEdge =
    edge ||
    motion?.remaining.edge_ids.find((_, index) => index === 10) ||
    motion?.remaining.edge_ids.at(-1) ||
    motion?.closures.at(-1) ||
    '';
  const execution_mode = demoMode ? 'demonstration' : 'operational';
  const report = (event?: FormEvent, demonstration = false) => {
    event?.preventDefault();
    if (!demonstration && position && !locationValidation?.snap) return;
    setEdge('');
    const inputs = demonstration
      ? {
          region,
          city: cityId,
          demonstration: true,
          category: 'accident',
          details:
            region === 'park-road' ? 'Park Road classroom emergency.' : 'Regional classroom emergency.',
        }
      : {
          region,
          city: cityId,
          position,
          road_hint: position ? roadHint : undefined,
          category,
          condition,
          details,
          people,
          injured: injured ? injured === 'yes' : null,
          active_fire: activeFire || null,
          trapped: trapped || null,
          flooded: flooded || null,
        };
    focusDecisions();
    void send('autonomous', { ...inputs, execution_mode });
  };
  function optimizedDemo() {
    focusDecisions();
    void send('autonomous/on-site-sequence', {
      reports: sequencePoints.map((point) => ({
        execution_mode,
        region,
        city: cityId,
        position: point,
        on_site: true,
        category: 'medical',
        details: 'Educational on-site visit sequence',
      })),
    });
  }
  function classroomIncident(
    category: Category,
    position: Position,
    injured: boolean,
    active_fire = false,
  ) {
    focusDecisions();
    void send('autonomous', {
      execution_mode,
      region,
      city: cityId,
      category,
      position,
      injured,
      active_fire,
      people: 1,
    });
  }
  function supervise(action: string, speed?: number) {
    if (run) void send(`autonomous/${run.id}/control`, { action, speed });
  }
  const mapControls = (
    <div className="actions dispatch-map-controls" role="group" aria-label="Emergency map controls">
      <button onClick={clearOverlays}>Clear Map Overlays</button>
      <label>
        <input type="checkbox" checked={completedVisible} onChange={toggleCompleted} />
        Show Completed Missions
      </label>
      <button onClick={resetClassroom} disabled={busy}>
        Reset Simulation
      </button>
    </div>
  );
  return (
    <div className="dispatch-panel">
      {status && archivedStatuses.includes(status) && (
        <div className="actions">
          <button className="primary" onClick={newEmergency} disabled={busy}>
            New Emergency
          </button>
        </div>
      )}
      {!run && (
        <label>
          Execution mode{' '}
          <select
            value={execution_mode}
            onChange={(event) => setDemoMode(event.target.value === 'demonstration')}
            disabled={busy}
          >
            <option value="operational">Operational Mode</option>
            <option value="demonstration">Demonstration Mode</option>
          </select>
        </label>
      )}
      {!run && mapControls}
      {fail && (
        <p role="alert" className="dispatch-alert">
          {fail}
        </p>
      )}
      {presentation && (
        <details className="incident-brief">
          <summary>
            <strong>Classroom scenarios</strong>
          </summary>
          <div className="actions">
            {region === 'park-road' && (
              <>
                <button
                  disabled={busy}
                  onClick={() => classroomIncident('medical', [73.1579, 33.6501], true)}
                >
                  Medical emergency
                </button>
                <button
                  disabled={busy}
                  onClick={() => classroomIncident('fire', [73.152, 33.655], false)}
                >
                  Building fire
                </button>
                <button
                  disabled={busy}
                  onClick={() => classroomIncident('accident', [73.1579, 33.6501], true, true)}
                >
                  Fire and injury accident
                </button>
                <button
                  disabled={busy || !motion || !active(status) || motion.remaining.edge_ids.length < 4}
                  onClick={() => {
                    if (run && motion)
                      void send(`autonomous/${run.id}/disrupt`, {
                        edge: motion.remaining.edge_ids[3],
                        action: 'close',
                      });
                  }}
                >
                  Close road ahead
                </button>
                <button
                  disabled={
                    busy ||
                    !fleet.some((entry) => entry.type === 'firetruck' && active(entry.motion.status))
                  }
                  title="Request a second fire response while a fire brigade is assigned"
                  onClick={() => classroomIncident('fire', [73.152, 33.655], false)}
                >
                  Test unavailable fire brigade
                </button>
              </>
            )}
            <button
              disabled={busy || sequencePoints.length < 2 || active(status)}
              onClick={optimizedDemo}
            >
              Optimize rescue visits
            </button>
            <button disabled={busy} onClick={expertDemo}>
              Run expert reasoning
            </button>
          </div>
        </details>
      )}
      {!!run?.missing_capabilities?.length && (
        <p role="alert">
          {fleet.length ? 'Partial response.' : 'Required resource unavailable.'} Missing{' '}
          {run?.missing_capabilities.map((name) => capabilityName[name] ?? label(name)).join(', ')}.
        </p>
      )}
      {run && active(status) && motion && (
        <div className="actions">
          <button
            disabled={busy || !['moving', 'paused'].includes(motion.status)}
            onClick={() =>
              void send('autonomous/' + run.id + '/disrupt', {
                action: 'roadblock',
                vehicle: motion.vehicle,
              })
            }
          >
            Simulate Roadblock Ahead
          </button>
          <button
            disabled={busy || !run.demo_closures?.length}
            onClick={() =>
              void send('autonomous/' + run.id + '/disrupt', {
                action: 'restore',
                vehicle: motion.vehicle,
              })
            }
          >
            Restore Demo Closures
          </button>
        </div>
      )}
      {confirmation && <div role="status">{confirmation}</div>}
      {fleet.length > 1 && (
        <div className="dispatch-vehicle-tabs" role="group" aria-label="Vehicle comparisons">
          {fleet.map((entry) => (
            <button
              key={entry.id}
              aria-pressed={entry.id === responder?.id}
              onClick={() => {
                setEdge('');
                selectVehicle(entry.id);
              }}
            >
              {vehicleTypeName[entry.type]} · {label(entry.id)}
            </button>
          ))}
        </div>
      )}
      {run?.analysis && (
        <details className="incident-brief">
          <summary>
            <strong>
              Reported · {label(run.report.category)} ·{' '}
              {Object.keys(run.analysis.tasks ?? {})
                .map((key) => capabilityName[key] ?? label(key))
                .join(' + ')}
            </strong>
            <span>
              {run.analysis.requirements?.severity
                ? `${label(run.analysis.requirements.severity)} priority`
                : 'Classification'}
            </span>
          </summary>
          <dl>
            <dt>Reported facts</dt>
            <dd>
              {run.analysis.facts?.map((fact) => label(fact.replace(':', ' · '))).join(' · ') || '—'}
            </dd>
            <dt>Required capabilities</dt>
            <dd>
              {Object.keys(run.analysis.tasks ?? {})
                .map((task) => capabilityName[task] ?? label(task))
                .join(' · ') || 'Awaiting clarification'}
            </dd>
            <dt>Applied rules</dt>
            <dd>
              {run.analysis.forward
                ?.filter((frame) => frame.event === 'rule_fired')
                .map((frame) => (
                  <p key={String(frame.rule)}>
                    {label(String(frame.rule))} · {(frame.conditions as string[]).join(' + ')} →{' '}
                    {String(frame.conclusion)}
                  </p>
                ))}
            </dd>
            <dt>Assigned responders</dt>
            <dd>
              {fleet.map((entry) => `${vehicleTypeName[entry.type]} · ${label(entry.id)}`).join(' / ') ||
                'No responder assigned'}
            </dd>
          </dl>
          {run.timeline.find((entry) => entry.agent === 'Resource allocation')?.reason && (
            <p>{run.timeline.find((entry) => entry.agent === 'Resource allocation')?.reason}</p>
          )}
          <button onClick={() => inspect('dispatch_analysis')}>Open reasoning source</button>
        </details>
      )}
      {run && (active(status) || comparison) && (
        <RouteComparison
          title={comparisonTitle}
          comparison={comparison}
          selected={pickedRoute}
          inspect={inspect}
          visible={visible}
          toggle={toggleRoutes}
          navigation={motion?.status ?? 'route assessment'}
          exploration={
            <>
              {routeControls}
              <AutonomousExploration
                state={exploration}
                inspect={inspect}
                archive={
                  recordedOptions.length > 0 && (
                    <label>
                      Recorded calculation
                      <select
                        value={recordedPlan}
                        onChange={(event) => selectRecordedPlan(event.target.value)}
                      >
                        <option value="">Latest calculation</option>
                        {recordedOptions
                          .filter(({ plan }) => plan.id)
                          .map(({ plan, name }) => (
                            <option key={plan.id} value={plan.id}>
                              {name}
                            </option>
                          ))}
                      </select>
                    </label>
                  )
                }
              />
            </>
          }
        />
      )}
      {run && mapControls}
      {run && (
        <section className="dispatch-card" aria-label="Autonomous mission status">
          <h2>{names[run.status] ?? label(run.status)}</h2>
          {run.location_snap && run.location_snap.distance_m >= 2 && (
            <p>Routing point {metric(run.location_snap.distance_m)} m from the selected location.</p>
          )}
          {run.progress && <p aria-live="polite">{activeStage(run)}</p>}
          {['complete', 'partial'].includes(run.status) && (
            <section aria-label="Final mission outcome">
              <p>
                Emergency {run.report.category} ·{' '}
                {run.incident_position
                  ? `${run.incident_position[1].toFixed(5)}°, ${run.incident_position[0].toFixed(5)}°`
                  : (motion?.incident_node ?? 'Mapped location')}
              </p>
              <p>Algorithms evaluated: BFS, DFS, IDS, UCS and A*.</p>
              {fleet.length
                ? fleet.map((entry) => (
                    <section key={entry.id} className="dispatch-final-task">
                      <strong>
                        {capabilityName[entry.capability]} · {label(entry.id)}
                      </strong>
                      <p>
                        {label(entry.motion.phase)} ·{' '}
                        {entry.motion.status === 'unreachable' ? 'Blocked' : label(entry.motion.status)}{' '}
                        · {distance(entry.motion.traveled_m)} · {duration(entry.motion.seconds)}{' '}
                        simulated
                      </p>
                      {entry.stages.response?.selected && (
                        <p>
                          {entry.type === 'ambulance'
                            ? 'Ambulance to emergency'
                            : 'Vehicle to emergency'}{' '}
                          · {algorithmName[entry.stages.response.selected.algorithm]}
                        </p>
                      )}
                      {entry.stages.transport?.selected && (
                        <p>
                          Emergency to hospital · {entry.hospital?.name} ·{' '}
                          {algorithmName[entry.stages.transport.selected.algorithm]}
                        </p>
                      )}
                      {entry.motion.events
                        .filter((event) => event.event === 'on_site_response')
                        .map((event) => (
                          <p key={event.message}>{event.message}</p>
                        ))}
                    </section>
                  ))
                : Object.entries(run.stages).map(
                    ([phase, stage]) =>
                      stage.selected && (
                        <p key={phase}>
                          {phase === 'response' ? 'Ambulance to emergency' : 'Emergency to hospital'} ·{' '}
                          {algorithmName[stage.selected.algorithm]} ·{' '}
                          {distance(run.leg_distance_m?.[phase] ?? stage.selected.distance_m)}
                        </p>
                      ),
                  )}
              <p>
                {fleet.reduce((sum, item) => sum + (item.motion.replan_count ?? 0), 0)} replanning
                events.
              </p>
            </section>
          )}
          {run.error && <p role="alert">{run.error}</p>}
          {run.analysis?.requirements && (
            <p>
              {label(run.analysis.requirements.severity)} priority ·{' '}
              {Object.values(run.analysis.tasks ?? {})
                .map((task) => label(task.equipment))
                .join(', ')}{' '}
              equipment
            </p>
          )}
          {run.analysis?.tasks && Object.keys(run.analysis.tasks).length > 0 && (
            <p>
              <strong>Required capabilities</strong> ·{' '}
              {Object.keys(run.analysis.tasks)
                .map((name) => capabilityName[name] ?? label(name))
                .join(', ')}
              .
            </p>
          )}
          {run.analysis?.population_assumed && (
            <p className="dispatch-muted">
              Affected count unreported. One simulated person is used for capacity planning.
            </p>
          )}
          {fleet.length > 0 && (
            <ul className="dispatch-team" aria-label="Responder status">
              {fleet.map((entry) => (
                <li key={entry.id}>
                  <strong>
                    {vehicleTypeName[entry.type]} · {label(entry.id)}
                  </strong>
                  <span>
                    {label(entry.motion.phase)} ·{' '}
                    {entry.motion.status === 'unreachable' ? 'Blocked' : label(entry.motion.status)} ·{' '}
                    {algorithmName[entry.motion.algorithm]} ·{' '}
                    {entry.motion.status === 'unreachable'
                      ? 'ETA unavailable'
                      : distance(entry.motion.remaining.distance_m) +
                        ' remaining · ' +
                        duration(entry.motion.remaining.travel_seconds) +
                        ' ETA'}
                  </span>
                  <span>
                    Stage plan {distance(entry.motion.route?.distance_m ?? 0)} · Travelled{' '}
                    {distance(entry.motion.traveled_m)} · {entry.motion.replan_count} replans
                  </span>
                  {entry.motion.status !== 'unreachable' && (
                    <progress
                      aria-label={entry.id + ' distance progress'}
                      value={entry.motion.traveled_m}
                      max={Math.max(1, entry.motion.traveled_m + entry.motion.remaining.distance_m)}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
          {run.batch && (
            <section aria-label="Optimized visits">
              <h3>Optimized on-site visits</h3>
              {run.batch.stop != null && (
                <p>
                  {run.status === 'complete' && run.batch.stop === run.batch.sequence.length
                    ? 'All optimized visits complete'
                    : `Visit ${run.batch.stop} of ${run.batch.sequence.length}`}
                </p>
              )}
              <p>Initial order {run.batch.initial.join(' → ')}</p>
              <p>Optimized order {run.batch.sequence.join(' → ')}</p>
              <p>
                {duration(run.batch.initial_cost)} to {duration(run.batch.best_cost)} estimated ·{' '}
                {label(run.batch.selected)}
              </p>
              {run.batch.results.map((result) => (
                <p key={result.algorithm}>
                  {label(result.algorithm)} · {duration(result.best_cost)} estimated
                  {result.generations.at(-1)?.best_fitness != null &&
                    ` · fitness ${result.generations.at(-1)?.best_fitness?.toFixed(5)}`}
                </p>
              ))}
            </section>
          )}
          {motion && (
            <dl className="dispatch-readout">
              <div>
                <dt>Vehicle</dt>
                <dd>{label(motion.vehicle ?? 'unassigned')}</dd>
              </div>
              <div>
                <dt>Stage</dt>
                <dd>
                  {label(motion.phase)} · {algorithmName[motion.algorithm]}
                </dd>
              </div>
              <div>
                <dt>Hospital</dt>
                <dd>{(responder ? responder.hospital : run.hospital)?.name ?? 'On-site response'}</dd>
              </div>
              <div>
                <dt>Remaining</dt>
                <dd>
                  {motion.status === 'unreachable'
                    ? 'Blocked · awaiting an open route'
                    : distance(motion.remaining.distance_m) +
                      ' · ' +
                      duration(motion.remaining.travel_seconds)}
                </dd>
              </div>
              <div>
                <dt>Destination</dt>
                <dd>
                  {motion.phase === 'transport'
                    ? (responder?.hospital?.name ?? run.hospital?.name)
                    : 'Reported emergency'}
                </dd>
              </div>
              <div>
                <dt>Current road</dt>
                <dd>{motion.current_road || 'Mapped road segment'}</dd>
              </div>
              <div>
                <dt>Travelled</dt>
                <dd data-testid="autonomous-distance">
                  {distance(motion.traveled_m)} · {duration(motion.seconds)} simulated
                </dd>
              </div>
              <div>
                <dt>Planned travel</dt>
                <dd>{motion.estimated_travel_s == null ? '—' : duration(motion.estimated_travel_s)}</dd>
              </div>
              <div>
                <dt>Position</dt>
                <dd>
                  {motion.position[1].toFixed(5)}°, {motion.position[0].toFixed(5)}°
                </dd>
              </div>
            </dl>
          )}
          {responder && active(responder.motion.status) && (
            <p className="dispatch-muted">
              {responder.station
                ? `Simulated base assignment at mapped ${responder.station}.`
                : 'Simulated vehicle base.'}
              {responder.restricted_highways.length > 0 &&
                ` Road classes excluded: ${responder.restricted_highways.join(', ')}.`}
            </p>
          )}
          {active(status) && (
            <div className="actions mission-controls">
              {status === 'moving' && (
                <button disabled={busy} onClick={() => supervise('pause')}>
                  Pause simulation
                </button>
              )}
              {status === 'paused' && (
                <button disabled={busy} onClick={() => supervise('resume')}>
                  Resume simulation
                </button>
              )}
              <button disabled={busy} onClick={() => supervise('stop')}>
                {status === 'analyzing' ? 'Cancel analysis' : 'Emergency stop'}
              </button>
              {motion && (
                <label>
                  Simulation speed{' '}
                  <select
                    value={motion.speed ?? 2}
                    onChange={(event) => supervise('speed', Number(event.target.value))}
                  >
                    <option value={1}>1×</option>
                    <option value={2}>2×</option>
                    <option value={4}>4×</option>
                  </select>
                </label>
              )}
            </div>
          )}
          {motion && active(status) && (
            <details className="payload">
              <summary>Introduce a simulated road disruption</summary>
              <label>
                Road segment{' '}
                <select value={chosenEdge} onChange={(event) => setEdge(event.target.value)}>
                  {[
                    ...new Set([
                      ...motion.remaining.edge_ids,
                      ...fleet.flatMap((entry) => entry.motion.remaining.edge_ids),
                      ...motion.closures,
                      ...(edge ? [edge] : []),
                    ]),
                  ].map((key) => (
                    <option value={key} key={key}>
                      {key}
                    </option>
                  ))}
                </select>
              </label>
              <div className="actions">
                {(
                  [
                    ['close', 'Close road'],
                    ['reopen', 'Reopen road'],
                    ['heavy', 'Add heavy traffic'],
                    ['normal', 'Clear traffic'],
                  ] as const
                ).map(([action, name]) => (
                  <button
                    key={action}
                    disabled={busy || !chosenEdge}
                    onClick={() => {
                      setEdge(chosenEdge);
                      void send(`autonomous/${run.id}/disrupt`, { edge: chosenEdge, action });
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </details>
          )}
          {motion?.replan && (
            <p aria-label="Road replanning result">
              {replans?.at(-1)?.reason} · {motion.replan_count} replans ·{' '}
              {motion.replan.previous_algorithm && algorithmName[motion.replan.previous_algorithm]}{' '}
              {distance(motion.replan.previous.distance_m)} →{' '}
              {motion.replan.new_algorithm && algorithmName[motion.replan.new_algorithm]}{' '}
              {motion.replan.replacement ? distance(motion.replan.replacement.distance_m) : 'Blocked'} ·
              Previous estimate {duration(motion.replan.previous.travel_seconds)} ·{' '}
              {motion.replan.replacement
                ? `updated ${duration(motion.replan.replacement.travel_seconds)}`
                : 'vehicle held'}
              {' · '}
              {metric(motion.replan.compute_ms)} ms computation
              {motion.replan.previous.path_cost != null &&
                motion.replan.replacement?.path_cost != null &&
                ` · Objective ${metric(motion.replan.previous.path_cost)} → ${metric(motion.replan.replacement.path_cost)} ${motion.replan.replacement.cost_unit ?? ''}`}
            </p>
          )}
          {!active(status) && (
            <button onClick={() => void exportReport(run.id)}>Export mission report</button>
          )}
        </section>
      )}
      {(!run || status === 'needs_information') && (
        <form className="dispatch-card dispatch-form" onSubmit={report}>
          <h2>Report a simulated emergency</h2>
          <p className="dispatch-muted">
            Educational response rules and simulated hospital capacity. The map uses real roads.
          </p>
          <label>
            Emergency location{' '}
            <span>
              {position
                ? `${position[1].toFixed(5)}°, ${position[0].toFixed(5)}°`
                : 'Classroom example location'}
            </span>
          </label>
          {position &&
            (locationValidation?.error ? (
              <p role="alert">{locationValidation.error}</p>
            ) : (
              <p role="status">
                {locationValidation?.snap
                  ? locationValidation.snap.distance_m >= 2
                    ? `Selected pin and road access point are ${metric(locationValidation.snap.distance_m)} m apart.`
                    : 'Location is on a routable road.'
                  : 'Checking mapped road access…'}
              </p>
            ))}
          <div className="actions">
            <button type="button" onClick={pick}>
              Choose location on map
            </button>
            {position && (
              <button type="button" onClick={resetLocation}>
                Use example location
              </button>
            )}
          </div>
          <div className="field-grid">
            <label>
              Category{' '}
              <select
                aria-label="Category"
                value={category}
                onChange={(event) => setCategory(event.target.value as Category)}
              >
                {(
                  [
                    'medical',
                    'accident',
                    'fire',
                    'vehicle_fire',
                    'collapse',
                    'flood',
                    'unknown',
                  ] as const
                ).map((item) => (
                  <option key={item} value={item}>
                    {categories[item]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Observable condition{' '}
              <select
                aria-label="Observable condition"
                value={condition}
                onChange={(event) => setCondition(event.target.value)}
              >
                <option value="clear">None reported</option>
                <option value="trapped">Person trapped</option>
                <option value="danger">Immediate danger</option>
                <option value="hazard">Road hazard reported</option>
              </select>
            </label>
          </div>
          <fieldset className="dispatch-observations">
            <legend>Reported observations</legend>
            <label>
              Injured people
              <select
                aria-label="Injured people"
                value={injured}
                onChange={(event) => setInjured(event.target.value)}
              >
                <option value="">Unknown</option>
                <option value="yes">Reported</option>
                <option value="no">None reported by caller</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={activeFire}
                onChange={(event) => setActiveFire(event.target.checked)}
              />{' '}
              Active fire
            </label>
            <label>
              <input
                type="checkbox"
                checked={trapped}
                onChange={(event) => setTrapped(event.target.checked)}
              />{' '}
              Trapped people
            </label>
            <label>
              <input
                type="checkbox"
                checked={flooded}
                onChange={(event) => setFlooded(event.target.checked)}
              />{' '}
              Flooded roads
            </label>
          </fieldset>
          <label>
            Simulated victims{' '}
            <input
              type="number"
              min="1"
              max="12"
              value={people ?? ''}
              placeholder="Unknown"
              onChange={(event) => setPeople(event.target.valueAsNumber || null)}
            />
          </label>
          <label>
            Incident details{' '}
            <textarea
              value={details}
              maxLength={400}
              rows={2}
              onChange={(event) => setDetails(event.target.value)}
            />
          </label>
          <div className="actions">
            <button
              className="primary"
              disabled={busy || Boolean(position && !locationValidation?.snap)}
              type="submit"
            >
              Report Emergency
            </button>
            <button type="button" disabled={busy} onClick={() => report(undefined, true)}>
              {region === 'park-road'
                ? 'Autonomous AI Emergency Response — Islamabad'
                : 'Run city demonstration'}
            </button>
          </div>
          {sequencePoints.length > 1 && !active(status) && (
            <button type="button" disabled={busy} onClick={optimizedDemo}>
              Run optimized on-site visits
            </button>
          )}
        </form>
      )}
      {run && (
        <button onClick={newEmergency} disabled={busy}>
          Report another emergency
        </button>
      )}
      {runs.some((entry) => active(entry.status) && entry.id !== run?.id) && (
        <label>
          Active missions{' '}
          <select
            value={run?.id ?? ''}
            onChange={(event) => {
              setEdge('');
              void send(`autonomous/${event.target.value}`);
            }}
          >
            <option value="" disabled>
              Choose an active mission
            </option>
            {runs
              .filter((entry) => active(entry.status))
              .map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {label(entry.report.category)} · {label(entry.status)} · {entry.id.slice(0, 6)}
                </option>
              ))}
          </select>
        </label>
      )}
      {stages?.response && stages.response.id !== comparison?.id && (
        <RouteComparison
          title="Emergency response searches"
          comparison={stages.response}
          selected={stages.response.selected}
          inspect={inspect}
        />
      )}
      {stages?.transport && stages.transport.id !== comparison?.id && (
        <RouteComparison
          title="Hospital transport searches"
          comparison={stages.transport}
          selected={stages.transport.selected}
          inspect={inspect}
        />
      )}
      {replans?.length && !active(status) ? (
        <details className="payload">
          <summary>Replanning history</summary>
          {replans.map((entry, index) => (
            <section key={index}>
              <p>
                {entry.edge} · {entry.reason}
              </p>
              {entry.comparison && (
                <RouteComparison
                  title={`Replan ${index + 1}`}
                  comparison={entry.comparison}
                  selected={entry.comparison.selected}
                  inspect={inspect}
                />
              )}
            </section>
          ))}
        </details>
      ) : null}
      {run && (
        <section className="dispatch-card">
          <h2>AI decision timeline</h2>
          {run.timeline.map((decision) => (
            <details key={decision.id} className="payload">
              <summary>
                {decision.agent} · {decision.algorithm}
              </summary>
              <p>{decision.reason}</p>
              {decision.output?.candidates && (
                <ul className="dispatch-candidates">
                  {decision.output.candidates.slice(0, 8).map((option) => (
                    <li key={option.id + (option.capability ?? '')}>
                      <strong>{option.name ?? label(option.id)}</strong>
                      {option.capability && ` · ${capabilityName[option.capability]}`}
                      {' · '}
                      {option.reasons.length ? option.reasons.join(' ') : 'Eligible'}
                      {option.eta_s != null && ` · ${duration(option.eta_s)} estimated`}
                    </li>
                  ))}
                </ul>
              )}
              <details className="payload">
                <summary>Why this decision?</summary>
                <pre>{JSON.stringify(decision, null, 2)}</pre>
              </details>
            </details>
          ))}
          <div className="actions">
            <button onClick={() => inspect('dispatch_analysis')}>Inspect analysis Python</button>
            <button onClick={() => inspect('prolog_rules')}>Inspect Python knowledge base rules</button>
          </div>
        </section>
      )}
    </div>
  );
}
