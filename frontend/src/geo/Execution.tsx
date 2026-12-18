import { useState } from 'react';
import {
  ArrowDownToLine,
  Braces,
  ChartNoAxesColumn,
  ChevronDown,
  Code2,
  GitFork,
  X,
} from 'lucide-react';
import {
  algorithmName,
  distance,
  duration,
  file,
  label,
  metric,
  type Event,
  type HistoryRow,
  type RunData,
  type Allocation,
  type Inference,
  type Optimization,
  type Route,
} from './model';
import { compareConclusion, outcomeName } from './Outcomes';

export const searchExplanation = {
  bfs: 'The FIFO queue visits intersections by increasing road-edge count. This is the fewest-edge route if a route is found.',
  dfs: 'The stack follows one branch at a time. Its first route carries no minimum-distance or minimum-cost guarantee.',
  ids: 'Depth-limited DFS repeats at larger depths. A found route uses the minimum number of edges within the completed search limits.',
  ucs: 'The lowest accumulated objective cost leaves the priority queue first. Nonnegative edge costs preserve optimality.',
  astar:
    'The priority queue ranks actual cost plus a Haversine lower bound. For time, the bound uses a maximum modeled speed of 130 km/h.',
};
export function RunOutput({
  route,
  allocation,
  inference,
  optimization,
  params,
  open,
  close,
  onCode,
  comparison,
  city,
  onShowRoute,
  onReplay,
}: {
  route?: Route;
  allocation?: Allocation;
  inference?: Inference;
  optimization?: Optimization;
  params: Record<string, unknown>;
  open: boolean;
  close: () => void;
  onCode: () => void;
  comparison?: Route[];
  city: string;
  onShowRoute: () => void;
  onReplay: () => void;
}) {
  const output = route ?? allocation ?? inference ?? optimization;
  if (!output || !open) return null;
  const status = output.status ?? 'complete';
  const heading = comparison?.length
    ? 'Search comparison'
    : route
      ? algorithmName[route.algorithm]
      : allocation
        ? 'Resource allocation'
        : (inference?.engine ?? label(optimization?.algorithm ?? 'Optimization'));
  const success = ['found', 'solved', 'complete', 'proved', 'solutions'].includes(status);
  return (
    <section className="run-output" aria-label="Final algorithm output">
      <header>
        <span>FINAL OUTPUT</span>
        <button title="Dismiss final output" aria-label="Dismiss final output" onClick={close}>
          <X size={14} />
        </button>
      </header>
      <h2>{heading}</h2>
      <p className={success ? 'outcome-success' : 'outcome-failure'}>
        {comparison?.length
          ? `${comparison.filter((item) => item.status === 'found').length} of ${comparison.length} searches found routes`
          : `${outcomeName(status)} · ${metric(output.compute_ms)} ms computation`}
      </p>
      <p className="result-context">
        {city}
        {route?.path.length
          ? ` · ${String(params.originName ?? params.origin ?? route.path[0])} → ${String(params.destinationName ?? params.destination ?? route.path.at(-1))}`
          : ''}
      </p>
      {!!comparison?.length && <p>{compareConclusion(comparison)}</p>}
      {route && !comparison?.length && (
        <>
          <p>
            {route.status === 'found'
              ? `${route.path_length} road segments · ${distance(route.distance_m)} · estimated ${duration(route.travel_seconds)}`
              : route.status === 'depth_limit' || route.status === 'budget'
                ? 'This run reached its search limit. Increase the depth limit or try closer endpoints.'
                : 'The run found no connected route. Check road closures or choose different endpoints.'}
          </p>
          <p className="help">{searchExplanation[route.algorithm]}</p>
          <p className="help">
            Objective ·{' '}
            {
              {
                time: 'Estimated travel time',
                distance: 'Road distance',
                hazard: 'Hazard-adjusted time',
              }[route.objective]
            }
          </p>
          <dl>
            <dt>Objective cost</dt>
            <dd>
              {metric(route.path_cost)} {route.path_cost != null ? route.cost_unit : ''}
            </dd>
            <dt>Expanded / unique</dt>
            <dd>
              {route.expanded} / {route.unique ?? '—'}
            </dd>
            <dt>Peak frontier</dt>
            <dd>{route.max_frontier}</dd>
            {['bfs', 'dfs', 'ids'].includes(route.algorithm) && (
              <>
                <dt>Maximum depth</dt>
                <dd>{metric(route.max_depth)}</dd>
              </>
            )}
          </dl>
          {!!route.iterations?.length && (
            <details>
              <summary>IDS iteration history · {route.iterations.length} completed passes</summary>
              <ol>
                {route.iterations.map((step) => (
                  <li key={step.limit}>
                    Limit {step.limit} · {step.expansions} expansions · {label(step.status)}
                  </li>
                ))}
              </ol>
            </details>
          )}
          {route.path.length > 0 && (
            <details>
              <summary>Complete selected route</summary>
              <pre>{route.path.join(' → ')}</pre>
            </details>
          )}
        </>
      )}
      {allocation && (
        <>
          <dl>
            <dt>Attempts</dt>
            <dd>{allocation.attempted ?? '—'}</dd>
            <dt>Backtracks</dt>
            <dd>{allocation.backtracks}</dd>
          </dl>
          {Object.keys(allocation.domains).length > 0 && (
            <table className="result-table">
              <thead>
                <tr>
                  <th>Emergency</th>
                  <th>Assigned vehicle</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(allocation.domains).map((incident) => (
                  <tr key={incident}>
                    <td>{label(incident)}</td>
                    <td>
                      {allocation.assignments[incident]
                        ? label(allocation.assignments[incident])
                        : 'Unassigned'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {allocation.status !== 'solved' && (
            <p>
              Change the resource requirements or available vehicles in Scenario Builder, then rerun
              allocation.
            </p>
          )}
          {!!allocation.unassigned?.length && (
            <p>Unassigned · {allocation.unassigned.map(label).join(', ')}</p>
          )}
          <p className="help">
            MRV and forward checking enforce availability, capability, capacity and routed mission cost.
          </p>
        </>
      )}
      {optimization && (
        <>
          <dl>
            <dt>Starting cost</dt>
            <dd>{metric(optimization.initial_cost)}</dd>
            <dt>Best cost</dt>
            <dd>{metric(optimization.best_cost)}</dd>
            <dt>Measured change</dt>
            <dd>
              {metric(optimization.improvement)} · {metric(optimization.improvement_percent)}%
            </dd>
            <dt>Iterations</dt>
            <dd>{metric(optimization.iterations)}</dd>
            <dt>Termination</dt>
            <dd>{label(optimization.termination ?? status)}</dd>
          </dl>
          {!!optimization.initial?.length && (
            <p>
              <strong>Before</strong> · {optimization.initial.map(label).join(' → ')}
            </p>
          )}
          {!!optimization.best?.length && (
            <p>
              <strong>After</strong> · {optimization.best.map(label).join(' → ')}
            </p>
          )}
          {optimization.status === 'unreachable_pair' && (
            <p>
              Some incident locations have no connecting route. Change the closure or move an affected
              incident.
            </p>
          )}
          {optimization.improvement === 0 && (
            <p>The tested candidates did not improve the starting cost.</p>
          )}
          <p className="help">
            Candidates use cached directed road costs. A measured improvement carries no global-optimum
            guarantee.
          </p>
        </>
      )}
      {inference && (
        <>
          <p>
            {inference.bindings
              ? `${inference.bindings.length} returned solutions`
              : inference.conclusions?.map(label).join(' · ') ||
                'Inspect the recorded proof and supporting facts.'}
          </p>
          {inference.query && (
            <p>
              <strong>Query</strong> · {label(inference.query)}
            </p>
          )}
          {inference.bindings?.slice(0, 4).map((row, i) => (
            <p key={i}>
              {Object.entries(row)
                .map(([name, value]) => `${label(name)} = ${label(String(value))}`)
                .join(' · ')}
            </p>
          ))}
          {inference.bindings?.length === 0 && (
            <p>
              Check simulated availability, equipment, and open routes before running this query again.
            </p>
          )}
          {inference.road_scope && <p className="help">Road facts · {inference.road_scope}</p>}
          {inference.proof != null && (
            <details>
              <summary>
                <GitFork size={13} /> Why this decision?
              </summary>
              <Proof value={inference.proof} />
            </details>
          )}
        </>
      )}
      <details>
        <summary>
          <ChevronDown size={14} /> Execution input
        </summary>
        <pre>{JSON.stringify(params, null, 2)}</pre>
      </details>
      <div className="actions">
        {!!route?.edge_ids.length && (
          <button className="navy" onClick={onShowRoute}>
            Show route on map
          </button>
        )}
        {!!output.trace?.length && <button onClick={onReplay}>Replay trace</button>}
        <button onClick={onCode}>
          <Code2 size={14} /> Inspect source
        </button>
        <button
          onClick={() =>
            file('rescueroute-execution.json', {
              input: params,
              output,
              ...(comparison?.length ? { comparison } : {}),
            })
          }
        >
          <ArrowDownToLine size={14} /> Export result
        </button>
      </div>
    </section>
  );
}

type ProofNode = {
  goal?: string;
  status?: string;
  attempts?: { rule: string; children: ProofNode[] }[];
};
function Proof({ value }: { value: unknown }) {
  const node = value as ProofNode | undefined;
  if (!node?.goal) return null;
  return (
    <div className="proof-node">
      <strong>{label(node.goal)}</strong>
      <span>{label(node.status ?? '')}</span>
      {node.attempts?.map((branch, i) => (
        <div key={branch.rule + i}>
          <small>{branch.rule}</small>
          {branch.children?.map((child, j) => (
            <Proof key={j} value={child} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CandidateTable({
  trace,
  index,
  current,
}: {
  trace: Event[];
  index: number;
  current?: Event;
}) {
  const expansion = trace.slice(0, index + 1).findLastIndex((frame) => frame.event === 'expand_node');
  if (expansion < 0) return null;
  const next = trace.findIndex((frame, i) => i > expansion && frame.event === 'expand_node');
  const candidates = trace
    .slice(expansion + 1, Math.min(index + 1, next === -1 ? trace.length : next))
    .filter((frame) => frame.event === 'relax' || frame.event === 'reject');
  if (!candidates.length) return null;
  return (
    <details className="candidate-table" open>
      <summary>Evaluated road candidates</summary>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Intersection</th>
              <th>Edge cost</th>
              <th>g</th>
              <th>h</th>
              <th>f</th>
              <th>Decision</th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((frame) => (
              <tr key={frame.step} className={current?.step === frame.step ? 'selected-candidate' : ''}>
                <th>{frame.neighbor}</th>
                <td>{metric(Number(frame.movement_cost))}</td>
                <td>{metric(frame.g)}</td>
                <td>{metric(frame.h)}</td>
                <td>{metric(frame.f)}</td>
                <td>{frame.event === 'relax' ? 'Queued' : 'Kept prior cost'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {next >= 0 && <small>Next removed from the queue · {trace[next].current_node}</small>}
    </details>
  );
}

export function Measurements({
  routes,
  optimization,
}: {
  routes?: Route[];
  optimization?: Optimization;
}) {
  const history = optimization?.generations;
  const data =
    routes?.map((route) => ({ name: algorithmName[route.algorithm], value: route.expanded })) ??
    history?.map((item) => ({ name: String(item.step), value: item.best })) ??
    [];
  if (!data.length) return null;
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <details className="reading" open>
      <summary>
        <ChartNoAxesColumn size={13} />{' '}
        {routes ? 'Expanded intersections' : 'Best route cost by iteration'}
      </summary>
      <div className="metric-bars">
        {data.map((item) => (
          <div key={item.name}>
            <span>{item.name}</span>
            <i style={{ width: `${(item.value / max) * 100}%` }} />
            <b>{metric(item.value)}</b>
          </div>
        ))}
      </div>
      {!!history?.some((step) => step.best_fitness != null) && (
        <details>
          <summary>Generation fitness</summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Generation</th>
                  <th>Best</th>
                  <th>Average</th>
                  <th>Worst</th>
                </tr>
              </thead>
              <tbody>
                {history.map((step) => (
                  <tr key={step.step}>
                    <td>{step.step}</td>
                    <td>{step.best_fitness?.toPrecision(4)}</td>
                    <td>{step.average_fitness?.toPrecision(4)}</td>
                    <td>{step.worst_fitness?.toPrecision(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </details>
  );
}

export function ExecutionHistory({
  rows,
  region,
  selected,
  onRead,
  onReplay,
  onDelete,
}: {
  rows: HistoryRow[];
  region: string;
  selected?: RunData;
  onRead: (id: string) => void;
  onReplay: () => void;
  onDelete: (id: string) => void;
}) {
  const [pinned, setPinned] = useState<RunData>();
  const reference =
    pinned && rows.some((row) => row.id === pinned.output.execution_id) ? pinned : undefined;
  const comparison =
    reference && selected && reference.output.execution_id !== selected.output.execution_id
      ? [reference, selected]
      : undefined;
  const searchKey = (run: RunData) =>
    JSON.stringify([
      run.output.dataset_version,
      run.input.region,
      run.input.start,
      run.input.goal,
      run.input.objective,
      run.input.conditions,
      run.input.depth,
    ]);
  return (
    <section className="reading">
      <h2>Execution history</h2>
      <a href={`/api/geo/history.csv?region=${region}`}>Download measurements CSV</a>
      {reference && (
        <div className="history-reference">
          <p>Pinned result · {label(String(reference.output.algorithm))}</p>
          <button onClick={() => setPinned(undefined)}>Clear pinned result</button>
        </div>
      )}
      {comparison && (
        <section aria-label="Saved run comparison" className="history-comparison">
          <h3>Saved run comparison</h3>
          <p>
            {comparison.every((run) => typeof run.input.start === 'string') &&
            searchKey(comparison[0]) === searchKey(comparison[1])
              ? 'These searches used the same endpoints, dataset and road conditions.'
              : 'These runs used different inputs or methods. Read the measurements in their own context.'}
          </p>
          <table className="result-table">
            <thead>
              <tr>
                <th>Run</th>
                <th>Outcome</th>
                <th>Compute</th>
                <th>Route</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map(({ output }) => (
                <tr key={String(output.execution_id)}>
                  <td>{label(String(output.algorithm))}</td>
                  <td>{outcomeName(String(output.status))}</td>
                  <td>
                    {typeof output.compute_ms === 'number'
                      ? metric(output.compute_ms) + ' ms'
                      : 'Unavailable'}
                  </td>
                  <td>
                    {output.status === 'found' && typeof output.distance_m === 'number'
                      ? distance(output.distance_m)
                      : 'Unavailable'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <div className="history-list">
        {rows.map((row) => (
          <div key={row.id}>
            <button onClick={() => onRead(row.id)}>
              <Braces size={13} /> {label(row.algorithm)} · {label(row.status)} ·{' '}
              {metric(row.compute_ms)} ms
            </button>
            <button
              aria-label={`Delete execution ${row.id.slice(0, 8)}`}
              onClick={() => onDelete(row.id)}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
      {!rows.length && <p>No recorded executions in this routing region.</p>}
      {selected && (
        <details open>
          <summary>Selected execution</summary>
          <div className="actions">
            <button onClick={onReplay} disabled={!Array.isArray(selected.output.trace)}>
              Replay recorded execution
            </button>
            <button onClick={() => setPinned(selected)}>Pin for comparison</button>
            <button onClick={() => file('rescueroute-history.json', selected)}>Export JSON</button>
          </div>
          <pre>
            {JSON.stringify(
              {
                input: selected.input,
                status: selected.output.status,
                compute_ms: selected.output.compute_ms,
              },
              null,
              2,
            )}
          </pre>
        </details>
      )}
    </section>
  );
}

export function ChromosomeEvent({ event }: { event: Event }) {
  function genes(value: unknown) {
    return Array.isArray(value) && value.every((gene) => typeof gene === 'string')
      ? (value as string[])
      : undefined;
  }
  const entries = [
    ['Parent A', genes(event.first)],
    ['Parent B', genes(event.second)],
    ['Crossover child', genes(event.child)],
    ['Before mutation', genes(event.before)],
    ['After mutation', genes(event.after)],
    ['Elite', genes(event.elite)],
    ['Generation best', genes(event.best)],
  ] as const;
  if (entries.every(([, sequence]) => !sequence)) return null;
  return (
    <section className="reading" aria-label="Genetic operator">
      <strong>
        {label(event.event)} · event {event.step}
      </strong>
      {entries.map(
        ([name, sequence]) =>
          sequence && (
            <div key={name}>
              <small>{name}</small>
              <div className="genes">
                {sequence.map((gene, index) => {
                  const swapped = Array.isArray(event.indices) && event.indices.includes(index);
                  const preserved =
                    name === 'Crossover child' &&
                    typeof event.left === 'number' &&
                    typeof event.right === 'number' &&
                    index >= event.left &&
                    index < event.right;
                  return (
                    <span key={gene} className={swapped || preserved ? 'gene-marked' : ''}>
                      {label(gene)}
                    </span>
                  );
                })}
              </div>
            </div>
          ),
      )}
    </section>
  );
}
