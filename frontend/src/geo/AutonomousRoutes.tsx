import {
  algorithmName,
  algorithms,
  distance,
  duration,
  label,
  metric,
  type Algorithm,
  type Event,
  type Route,
} from './model';
import type { ReactNode } from 'react';

export type Candidate = Partial<Route> & {
  run_id?: string;
  algorithm: Algorithm;
  status: string;
  valid?: boolean;
  termination?: string;
};
export type RouteGroup = { algorithms: Algorithm[]; edge_ids: string[] };
export type Comparison = {
  id?: string;
  vehicle?: string;
  phase?: string;
  kind?: string;
  start?: string;
  goal?: string;
  pending?: boolean;
  prefix_edge?: string;
  withoutSearch?: boolean;
  routes: Candidate[];
  selected?: Route | null;
  reason?: string;
  ties?: Algorithm[];
  groups?: RouteGroup[];
};
export const routeColors = {
  bfs: '#195ab5',
  dfs: '#6c39a5',
  ids: '#986306',
  ucs: '#008599',
  astar: '#cf4b14',
};
export const routeDashes: Record<Algorithm, number[]> = {
  bfs: [6, 1],
  dfs: [1.6, 1.1],
  ids: [0.7, 1.2],
  ucs: [3, 1.7],
  astar: [5, 1, 1, 1],
};

export function routeGroups(comparison?: Comparison) {
  if (comparison?.groups) return comparison.groups;
  const byPath = new Map<string, RouteGroup>();
  for (const row of comparison?.routes ?? []) {
    if (row.status !== 'found' || !row.edge_ids) continue;
    const key = JSON.stringify(row.edge_ids);
    const group = byPath.get(key);
    if (group) group.algorithms.push(row.algorithm);
    else byPath.set(key, { edge_ids: row.edge_ids, algorithms: [row.algorithm] });
  }
  return Array.from(byPath.values());
}

export const searchStatuses: Record<string, string> = {
  waiting: 'Waiting',
  computing: 'Computing',
  found: 'Route found',
  execution_limit: 'Execution limit reached',
  unreachable: 'No route found',
  blocked_endpoint: 'No route found',
  invalid: 'Invalid route',
  failed: 'Failed',
  cancelled: 'Cancelled',
  depth_limit: 'No route within depth limit',
  depth_limit_reached: 'No route within depth limit',
};
const names = (methods: Algorithm[]) => methods.map((method) => algorithmName[method]).join(', ');

type Props = {
  title: string;
  comparison?: Comparison;
  selected?: Route | null;
  inspect: (source: string, frame?: Event) => void;
  visible?: boolean;
  toggle?: () => void;
  navigation?: string;
  exploration?: ReactNode;
};

export function RouteComparison({
  title,
  comparison,
  selected,
  inspect,
  visible,
  toggle,
  navigation,
  exploration,
}: Props) {
  const rows = algorithms.map(
    (algorithm) =>
      comparison?.routes.find((row) => row.algorithm === algorithm) ?? { algorithm, status: 'waiting' },
  );
  const groups = routeGroups(comparison);
  const equivalent = groups.find((group) => selected && group.algorithms.includes(selected.algorithm));
  const rejected = rows.filter((row) => !['found', 'waiting', 'computing'].includes(row.status));
  return (
    <section className="dispatch-card route-comparison" aria-label={title}>
      <h2>{title}</h2>
      {selected && (
        <div
          className="selected-route-result"
          aria-label={toggle ? 'AI selected route' : 'Stage selection'}
          data-algorithm={selected.algorithm}
        >
          <h3>{toggle ? 'AI SELECTED BEST ROUTE' : 'Stage selection'}</h3>
          <strong>
            {comparison?.vehicle && `${label(comparison.vehicle)} · `}
            {algorithmName[selected.algorithm]}
          </strong>
          {comparison?.pending && <p>Best currently verified candidate. Searches are still running.</p>}
          <p>
            {distance(selected.distance_m)} · {duration(selected.travel_seconds)} ETA ·{' '}
            {metric(selected.path_cost)} {selected.cost_unit} objective
          </p>
          <details>
            <summary>Selection evidence and tie-breaks</summary>
            <p>
              {metric(selected.expanded)} expanded · {metric(selected.compute_ms)} ms compute
              {navigation && ` · ${label(navigation)}`}
            </p>
            {comparison?.start && comparison.goal && (
              <p className="route-node-pair">
                {comparison.start} → {comparison.goal}
              </p>
            )}
            {comparison?.reason && <p>{comparison.reason}</p>}
            {!!comparison?.ties && comparison.ties.length > 1 && (
              <p>Equal objective cost: {names(comparison.ties)}.</p>
            )}
            {equivalent && equivalent.algorithms.length > 1 && (
              <p>Same road sequence: {names(equivalent.algorithms)}.</p>
            )}
          </details>
        </div>
      )}
      {!selected && comparison?.reason && <p>{comparison.reason}</p>}
      {toggle && (
        <button aria-pressed={visible} onClick={toggle}>
          Candidate routes on map
        </button>
      )}
      {comparison?.prefix_edge && (
        <p>
          Search metrics start at the next intersection. The map also shows the open segment the
          responder is finishing.
        </p>
      )}
      {!comparison?.withoutSearch && (
        <div className="dispatch-table" tabIndex={0} aria-label="Scrollable route metrics">
          <table className="result-table">
            <thead>
              <tr>
                <th>Search</th>
                <th>Distance</th>
                <th>ETA</th>
                <th>Cost</th>
                <th>Edges</th>
                <th>Expanded</th>
                <th>Visited</th>
                <th>Peak frontier</th>
                <th>Compute</th>
                <th>Termination</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const picked = selected?.algorithm === row.algorithm;
                return (
                  <tr
                    key={row.algorithm}
                    data-algorithm={row.algorithm}
                    data-status={row.status}
                    className={picked ? 'dispatch-recommended' : undefined}
                  >
                    <th scope="row">
                      <span style={{ color: routeColors[row.algorithm] }}>
                        {algorithmName[row.algorithm]}
                      </span>
                      {row.status === 'found' && <small className="route-valid"> · Valid</small>}
                      <small title={row.termination}>
                        {searchStatuses[row.status] ?? label(row.status)}
                      </small>
                      {!['found', 'waiting', 'computing'].includes(row.status) && (
                        <small>Excluded</small>
                      )}
                    </th>
                    <td>
                      {row.status === 'found' && row.distance_m != null ? distance(row.distance_m) : '—'}
                    </td>
                    <td>
                      {row.status === 'found' && row.travel_seconds != null
                        ? duration(row.travel_seconds)
                        : '—'}
                    </td>
                    <td>
                      {row.status === 'found' && row.path_cost != null
                        ? metric(row.path_cost) + ' ' + row.cost_unit
                        : '—'}
                    </td>
                    <td>{row.status === 'found' ? (row.path_length ?? '—') : '—'}</td>
                    <td>{row.expanded?.toLocaleString() ?? '—'}</td>
                    <td>{row.unique?.toLocaleString() ?? '—'}</td>
                    <td>{row.max_frontier?.toLocaleString() ?? '—'}</td>
                    <td>{row.compute_ms == null ? '—' : metric(row.compute_ms) + ' ms'}</td>
                    <td>{row.termination ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {exploration}
      {rejected.length > 0 && (
        <p>
          Excluded:{' '}
          {rejected
            .map(
              (row) =>
                `${algorithmName[row.algorithm]} (${searchStatuses[row.status] ?? label(row.status)})`,
            )
            .join(', ')}
          .
        </p>
      )}
      {exploration && rows.some((row) => row.compute_ms != null) && <PerformanceCharts rows={rows} />}
      {rows.some((row) => row.trace?.length) && (
        <details className="payload">
          <summary>Recorded search source</summary>
          <div className="actions">
            {rows
              .filter((row) => row.trace?.length)
              .map((row) => (
                <button
                  key={row.algorithm}
                  onClick={() =>
                    inspect(
                      row.algorithm,
                      row.trace?.find((frame) => frame.event === 'expand_node') ?? row.trace?.[0],
                    )
                  }
                >
                  Inspect {algorithmName[row.algorithm]} source
                </button>
              ))}
          </div>
        </details>
      )}
    </section>
  );
}

function PerformanceCharts({ rows }: { rows: Candidate[] }) {
  const unit = rows.find((row) => row.cost_unit)?.cost_unit;
  const charts = [
    {
      name: 'Route distance (m)',
      get: (row: Candidate) => (row.status === 'found' ? row.distance_m : null),
    },
    {
      name: 'Estimated travel time (s)',
      get: (row: Candidate) => (row.status === 'found' ? row.travel_seconds : null),
    },
    {
      name: unit ? `Objective cost (${unit})` : 'Objective cost',
      get: (row: Candidate) => (row.status === 'found' ? row.path_cost : null),
    },
    { name: 'Nodes expanded', get: (row: Candidate) => row.expanded },
    { name: 'Computation time (ms)', get: (row: Candidate) => row.compute_ms },
  ];
  return (
    <section className="route-performance" aria-label="Algorithm performance charts">
      <h3>Algorithm performance</h3>
      {charts.map(({ name, get }) => {
        const max = Math.max(0, ...rows.map((row) => get(row) ?? 0));
        return (
          <figure key={name}>
            <figcaption>{name}</figcaption>
            {rows.map((row) => {
              const value = get(row);
              return (
                <div key={row.algorithm} className="performance-bar" data-value={value ?? undefined}>
                  <span>{algorithmName[row.algorithm]}</span>
                  <span aria-hidden="true">
                    <i
                      style={{
                        background: routeColors[row.algorithm],
                        width: value != null && max ? `${(100 * value) / max}%` : 0,
                      }}
                    />
                  </span>
                  <span>{metric(value)}</span>
                </div>
              );
            })}
          </figure>
        );
      })}
    </section>
  );
}
