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
  type Algorithm,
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
type Candidate = Partial<Route> & {
  run_id?: string;
  algorithm: Algorithm;
  status: string;
  hazard_cost?: number;
  termination?: string;
};
type Comparison = {
  routes: Candidate[];
  selected?: Route;
  reason: string;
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
  stages: Record<string, Comparison>;
  batch?: {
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
type Overview = Pick<AutonomousRun, 'id' | 'status' | 'report'>;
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
  const current = run?.report.region === region ? run : undefined;
  const identifier = current?.id;
  const sequence = !!current?.batch;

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
      if (!stale) timer = setTimeout(poll, 450);
    }
    timer = setTimeout(poll, 350);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [region, enabled, identifier, current?.status]);

  useEffect(() => {
    if (!enabled || !sequence) return;
    let stale = false;
    const timer = setInterval(() => {
      void geoApi<Overview[]>(`autonomous?region=${region}`)
        .then((entries) => {
          if (!stale)
            setRuns((previous) => [
              ...entries,
              ...previous.filter((item) => !entries.some((entry) => entry.id === item.id)),
            ]);
        })
        .catch(() => {});
    }, 2000);
    return () => {
      stale = true;
      clearInterval(timer);
    };
  }, [region, enabled, sequence]);

  async function send(path: string, body?: unknown) {
    setBusy(true);
    setFail('');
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
  route: Candidate | undefined;
  viewRoute: (route?: Candidate) => void;
};

const routeColors = { bfs: '#a54e13', dfs: '#7851a9', ids: '#c34c67', ucs: '#008278', astar: '#1767bc' };
export function candidateOverlay(route?: Candidate) {
  return route?.edge_ids?.length
    ? [{ edges: route.edge_ids, color: routeColors[route.algorithm] }]
    : undefined;
}

function SearchComparison({
  title,
  comparison,
  viewRoute,
  route,
  inspect,
}: {
  title: string;
  comparison: Comparison;
  viewRoute: Props['viewRoute'];
  route: Props['route'];
  inspect: Props['inspect'];
}) {
  const found = comparison.routes.filter((row) => row.status === 'found');
  const minimum = (
    field: 'distance_m' | 'travel_seconds' | 'hazard_cost' | 'compute_ms' | 'path_length',
  ) => Math.min(...found.map((row) => row[field] ?? Infinity));
  return (
    <section className="dispatch-card">
      <h2>{title}</h2>
      <p>{comparison.reason}</p>
      <div className="dispatch-table">
        <table className="result-table">
          <thead>
            <tr>
              <th>Search / status</th>
              <th>Distance</th>
              <th>ETA</th>
              <th>Cost</th>
              <th>Expanded</th>
              <th>Compute</th>
            </tr>
          </thead>
          <tbody>
            {comparison.routes.map((row) => {
              const same = found.filter((item) => item.edge_ids?.join('|') === row.edge_ids?.join('|'));
              const selected = comparison.selected?.algorithm === row.algorithm;
              return (
                <tr key={row.algorithm} className={selected ? 'dispatch-recommended' : undefined}>
                  <td>
                    <button
                      type="button"
                      title={row.termination}
                      aria-pressed={route?.run_id === row.run_id && !!route}
                      disabled={row.status !== 'found'}
                      onClick={() => viewRoute(route?.run_id === row.run_id ? undefined : row)}
                    >
                      {algorithmName[row.algorithm]}
                    </button>
                    <small>
                      {label(row.status)}
                      {selected ? ' · selected' : ''}
                    </small>
                    {same.length > 1 &&
                      same[0].algorithm !== row.algorithm &&
                      row.status === 'found' && (
                        <small>Same as {algorithmName[same[0].algorithm]}</small>
                      )}
                  </td>
                  <td>
                    {row.status === 'found' && row.distance_m != null ? distance(row.distance_m) : '—'}
                  </td>
                  <td>
                    {row.status === 'found' && row.travel_seconds != null
                      ? duration(row.travel_seconds)
                      : '—'}
                  </td>
                  <td>{row.path_cost == null ? '—' : metric(row.path_cost) + ' ' + row.cost_unit}</td>
                  <td>{row.expanded == null ? '—' : row.expanded.toLocaleString()}</td>
                  <td>{row.compute_ms == null ? '—' : metric(row.compute_ms) + ' ms'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {found.length > 0 && (
        <p className="dispatch-muted">
          Shortest {distance(minimum('distance_m'))} · fastest arrival{' '}
          {duration(minimum('travel_seconds'))}
          {' · '}lowest hazard cost {metric(minimum('hazard_cost'))} s{' · '}fastest compute{' '}
          {metric(minimum('compute_ms'))} ms
          {' · '}fewest roads {minimum('path_length')}
        </p>
      )}
      {comparison.selected && (
        <button
          onClick={() => {
            const selected =
              route?.trace?.length && comparison.routes.some((item) => item.run_id === route.run_id)
                ? route
                : comparison.selected!;
            inspect(
              selected.algorithm,
              selected.trace?.find((frame) => frame.event === 'expand_node') ?? selected.trace?.[0],
            );
          }}
        >
          Inspect recorded search source
        </button>
      )}
    </section>
  );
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
  route,
  viewRoute,
}: Props) {
  const [category, setCategory] = useState<Category>('medical');
  const [condition, setCondition] = useState('clear');
  const [details, setDetails] = useState('');
  const [people, setPeople] = useState(1);
  const [edge, setEdge] = useState('');
  const [showForm, setShowForm] = useState(false);
  const motion = run?.motion;
  const status = run?.status;
  const chosenEdge =
    edge ||
    motion?.remaining.edge_ids.find((_, index) => index === 10) ||
    motion?.remaining.edge_ids.at(-1) ||
    motion?.closures.at(-1) ||
    '';
  const report = (event?: FormEvent, demonstration = false) => {
    event?.preventDefault();
    setEdge('');
    viewRoute(undefined);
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
      {run && (
        <section className="dispatch-card" aria-label="Autonomous mission status">
          <h2>{names[run.status] ?? label(run.status)}</h2>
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
              <p>
                {run.batch.initial.join(' → ')} to {run.batch.sequence.join(' → ')}
              </p>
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
                viewRoute(undefined);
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
              viewRoute(undefined);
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
      {run?.status === 'analyzing' && (
        <p role="status">
          Checking requirements and facilities. BFS, DFS, IDS, UCS and A* comparisons are pending.
        </p>
      )}
      {run?.stages.response && (
        <SearchComparison
          title="Emergency response searches"
          comparison={run.stages.response}
          viewRoute={viewRoute}
          route={route}
          inspect={inspect}
        />
      )}
      {run?.stages.transport && (
        <SearchComparison
          title="Hospital transport searches"
          comparison={run.stages.transport}
          viewRoute={viewRoute}
          route={route}
          inspect={inspect}
        />
      )}
      {route && <button onClick={() => viewRoute(undefined)}>Clear candidate overlay</button>}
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
