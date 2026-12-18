import { RouteComparison, type Comparison } from './AutonomousRoutes';
import { useEffect, useState, type FormEvent } from 'react';
import {
  algorithmName,
  categories,
  distance,
  duration,
  file,
  geoApi,
  label,
  metric,
  type Category,
  type Event,
  type Mission,
  type Position,
  type Route,
} from './model';

type DecisionCandidate = {
  id: string;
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
export type AutonomousRun = {
  id: string;
  status: string;
  error: string | null;
  report: { region: string; category: string; details: string; people: number };
  analysis: { requirements: { severity: string; equipment: string; vehicle_type: string } } | null;
  hospital: { id: string; name: string; node: string; eta_s: number } | null;
  motion:
    | (Mission & {
        replan?: {
          previous: Mission['remaining'];
          replacement: Mission['remaining'] | null;
          compute_ms: number;
        };
      })
    | null;
  timeline: Decision[];
  progress?: { stage: string; comparison?: Comparison };
  last_comparison?: Comparison | null;
  replans?: { phase: string; edge: string; reason: string; comparison?: Comparison | null }[];
  leg_distance_m?: Record<string, number>;
  incident_position?: Position;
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
type Overview = Pick<AutonomousRun, 'id' | 'status' | 'report'> & {
  batch?: { id?: string; stop?: number } | null;
};
const active = (status?: string) =>
  ['analyzing', 'moving', 'paused', 'unreachable'].includes(status ?? '');
const names: Record<string, string> = {
  analyzing: 'AI analyzing emergency',
  moving: 'Vehicle moving automatically',
  paused: 'Paused by supervisor',
  unreachable: 'Vehicle safely held',
  complete: 'Mission complete',
  cancelled: 'Dispatch cancelled',
};

export function useAutonomous(region: string, enabled: boolean) {
  const [runs, setRuns] = useState<Overview[]>([]);
  const [run, setRun] = useState<AutonomousRun>();
  const [fail, setFail] = useState('');
  const [busy, setBusy] = useState(false);
  const [followSequence, setFollowSequence] = useState(true);
  const current = run?.report.region === region ? run : undefined;
  const identifier = current?.id;
  const batchId = current?.batch?.id;
  const batchStop = current?.batch?.stop;
  const stopComplete = current?.status === 'complete';

  useEffect(() => {
    if (!enabled) return;
    let stale = false;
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
        setRuns(entries);
        if (entries[0]) {
          const newest = await geoApi<AutonomousRun>(`autonomous/${entries[0].id}`);
          if (!stale) setRun(newest);
        }
      })
      .catch((error: Error) => {
        if (!stale) setFail(error.message);
      });
    return () => {
      stale = true;
    };
  }, [region, enabled]);

  useEffect(() => {
    if (!enabled || !identifier || !active(current?.status)) return;
    let stale = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const value = await geoApi<AutonomousRun>(`autonomous/${identifier}`);
        if (stale) return;
        setRun(value);
        setRuns((entries) => entries.map((entry) => (entry.id === value.id ? value : entry)));
        if (!active(value.status)) return;
      } catch (error) {
        if (stale) return;
        setFail((error as Error).message);
      }
      if (!stale) timer = setTimeout(poll, 220);
    }
    timer = setTimeout(poll, 80);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [region, enabled, identifier, current?.status]);

  useEffect(() => {
    if (!enabled || !batchId) return;
    let stale = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refreshSequence() {
      try {
        const entries = await geoApi<Overview[]>(`autonomous?region=${region}`);
        if (stale) return;
        setRuns((previous) => [
          ...entries,
          ...previous.filter((item) => !entries.some((entry) => entry.id === item.id)),
        ]);
        const next =
          stopComplete &&
          followSequence &&
          batchStop != null &&
          entries.find((entry) => entry.batch?.id === batchId && entry.batch?.stop === batchStop + 1);
        if (next) {
          const value = await geoApi<AutonomousRun>(`autonomous/${next.id}`);
          if (!stale) setRun((current) => (current?.id === identifier ? value : current));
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
  }, [region, enabled, batchId, batchStop, stopComplete, followSequence, identifier]);

  async function send(path: string, body?: unknown) {
    setBusy(true);
    setFail('');
    if (path.endsWith('/on-site-sequence')) setFollowSequence(true);
    if (body === undefined) setFollowSequence(false);
    try {
      const value = await geoApi<AutonomousRun>(path, body);
      setRun(value);
      setRuns((entries) =>
        entries.some((entry) => entry.id === value.id)
          ? entries.map((entry) => (entry.id === value.id ? value : entry))
          : [value, ...entries],
      );
    } catch (error) {
      setFail((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return {
    run: current,
    runs: runs.filter((entry) => entry.report.region === region),
    fail,
    busy,
    send,
  };
}

type Props = ReturnType<typeof useAutonomous> & {
  region: string;
  cityId?: string;
  sequencePoints: Position[];
  position?: Position;
  pick: () => void;
  resetLocation: () => void;
  inspect: (source: string, frame?: Event) => void;
  visible: boolean;
  toggleRoutes: () => void;
};

export function activeComparison(run?: AutonomousRun) {
  if (!run) return undefined;
  if (run.progress) return run.progress.comparison;
  const previous = run.replans?.at(-1);
  if (previous && previous.phase === run.motion?.phase) {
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
  return run.motion
    ? (run.stages[run.motion.phase] ?? run.last_comparison ?? undefined)
    : (run.last_comparison ?? undefined);
}

export function activeStage(run?: AutonomousRun) {
  if (!run) return 'Ready to receive an emergency';
  const progress: Record<string, string> = {
    selecting_hospital: 'Checking eligible hospitals',
    selecting_ambulance: 'Selecting an eligible ambulance',
    comparing:
      run.progress?.comparison?.kind === 'replan'
        ? 'Replanning route'
        : 'Calculating and comparing routes',
    selecting_route: 'Selecting the best valid route',
    dispatching: 'Ambulance dispatched',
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
  busy,
  send,
  region,
  cityId,
  sequencePoints,
  position,
  pick,
  resetLocation,
  inspect,
  visible,
  toggleRoutes,
}: Props) {
  const [category, setCategory] = useState<Category>('medical');
  const [condition, setCondition] = useState('clear');
  const [details, setDetails] = useState('');
  const [people, setPeople] = useState(1);
  const [edge, setEdge] = useState('');
  const [showForm, setShowForm] = useState(false);
  const motion = run?.motion;
  const status = run?.status;
  const comparison = activeComparison(run);
  const livePhase =
    run?.progress?.stage === 'revalidating_hospital'
      ? 'transport'
      : (comparison?.phase ?? motion?.phase ?? 'response');
  const rawRoute = run?.progress || motion?.status === 'unreachable' ? undefined : motion?.route;
  const replacement = comparison?.kind === 'replan' ? motion?.replan?.replacement : undefined;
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
    comparison?.kind === 'replan' || run?.progress?.stage === 'replanning'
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
  const report = (event?: FormEvent, demonstration = false) => {
    event?.preventDefault();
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
      : { region, city: cityId, position, category, condition, details, people };
    void send('autonomous', inputs);
  };
  function supervise(action: string, speed?: number) {
    if (run) void send(`autonomous/${run.id}/control`, { action, speed });
  }
  return (
    <div className="dispatch-panel">
      {fail && (
        <p role="alert" className="dispatch-alert">
          {fail}
        </p>
      )}
      {run && active(status) && (
        <RouteComparison
          title={comparisonTitle}
          comparison={comparison}
          selected={pickedRoute}
          inspect={inspect}
          visible={visible}
          toggle={toggleRoutes}
        />
      )}
      {run && (
        <section className="dispatch-card" aria-label="Autonomous mission status">
          <h2>{names[run.status] ?? label(run.status)}</h2>
          <p aria-live="polite">{activeStage(run)}</p>
          {run.status === 'complete' && (
            <section aria-label="Final mission outcome">
              <p>
                Emergency {run.report.category} ·{' '}
                {run.incident_position
                  ? `${run.incident_position[1].toFixed(5)}°, ${run.incident_position[0].toFixed(5)}°`
                  : (motion?.incident_node ?? 'Mapped location')}
              </p>
              <p>Algorithms evaluated: BFS, DFS, IDS, UCS and A*.</p>
              {Object.entries(run.stages).map(
                ([phase, stage]) =>
                  stage.selected && (
                    <p key={phase}>
                      {phase === 'response' ? 'Ambulance to emergency' : 'Emergency to hospital'} ·{' '}
                      {algorithmName[stage.selected.algorithm]} ·{' '}
                      {distance(run.leg_distance_m?.[phase] ?? stage.selected.distance_m)}
                    </p>
                  ),
              )}
              <p>{motion?.replan_count ?? 0} replanning events.</p>
            </section>
          )}
          {run.error && <p role="alert">{run.error}</p>}
          {run.analysis && (
            <p>
              {label(run.analysis.requirements.severity)} priority ·{' '}
              {label(run.analysis.requirements.vehicle_type)}
              {' · '}
              {label(run.analysis.requirements.equipment)} equipment
            </p>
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
                <dd>{run.hospital?.name ?? 'On-site response'}</dd>
              </div>
              <div>
                <dt>Remaining</dt>
                <dd>
                  {distance(motion.remaining.distance_m)} · {duration(motion.remaining.travel_seconds)}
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
          {active(status) && (
            <div className="actions">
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
            <button onClick={() => file(`rescueroute-mission-${run.id}.json`, run)}>
              Export mission report
            </button>
          )}
        </section>
      )}
      {(!run || showForm) && (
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
              <select value={category} onChange={(event) => setCategory(event.target.value as Category)}>
                {Object.entries(categories).map(([item, name]) => (
                  <option key={item} value={item}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Observable condition{' '}
              <select value={condition} onChange={(event) => setCondition(event.target.value)}>
                <option value="clear">No reported obstruction</option>
                <option value="trapped">Person trapped</option>
                <option value="danger">Immediate danger</option>
                <option value="hazard">Reported road hazard</option>
              </select>
            </label>
          </div>
          <label>
            Simulated victims{' '}
            <input
              type="number"
              min="1"
              max="12"
              value={people}
              onChange={(event) => setPeople(event.target.valueAsNumber || 1)}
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
            <button className="primary" disabled={busy} type="submit">
              Report Emergency
            </button>
            <button type="button" disabled={busy} onClick={() => report(undefined, true)}>
              {region === 'park-road'
                ? 'Autonomous AI Emergency Response — Islamabad'
                : 'Run city demonstration'}
            </button>
          </div>
          {sequencePoints.length > 1 && !active(status) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                void send('autonomous/on-site-sequence', {
                  reports: sequencePoints.map((point) => ({
                    region,
                    city: cityId,
                    position: point,
                    on_site: true,
                    category: 'medical',
                    details: 'Educational on-site visit sequence',
                  })),
                });
              }}
            >
              Run optimized on-site visits
            </button>
          )}
        </form>
      )}
      {run && (
        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Hide reporting form' : 'Report another emergency'}
        </button>
      )}
      {runs.length > 1 && (
        <label>
          Recent missions{' '}
          <select
            value={run?.id ?? ''}
            onChange={(event) => {
              setEdge('');
              void send(`autonomous/${event.target.value}`);
            }}
          >
            {runs.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {label(entry.report.category)} · {label(entry.status)} · {entry.id.slice(0, 6)}
              </option>
            ))}
          </select>
        </label>
      )}
      {run && !active(status) && !run.stages.response && comparison && (
        <RouteComparison title={comparisonTitle} comparison={comparison} inspect={inspect} />
      )}
      {run?.stages.response &&
        (!active(status) || livePhase !== 'response' || comparison?.kind === 'replan') && (
          <RouteComparison
            title="Emergency response searches"
            comparison={run.stages.response}
            selected={run.stages.response.selected}
            inspect={inspect}
          />
        )}
      {run?.stages.transport && (!active(status) || comparison?.kind === 'replan') && (
        <RouteComparison
          title="Hospital transport searches"
          comparison={run.stages.transport}
          selected={run.stages.transport.selected}
          inspect={inspect}
        />
      )}
      {run?.replans?.length && !active(status) ? (
        <details className="payload">
          <summary>Replanning history</summary>
          {run.replans.map((entry, index) => (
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
                    <li key={option.id}>
                      <strong>{option.name ?? label(option.id)}</strong>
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
            <button onClick={() => inspect('prolog_rules')}>Inspect SWI-Prolog rules</button>
          </div>
        </section>
      )}
    </div>
  );
}
