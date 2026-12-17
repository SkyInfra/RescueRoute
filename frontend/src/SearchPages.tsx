import { useEffect, useState } from 'react';
import { BarChart3, FlaskConical, GitBranch, Map as MapIcon, Play, Route } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from './api';
import { routeOptions } from './missionCatalog';
import { CityMap } from './CityMap';
import { Button } from './components/ui/button';
import { algorithms, names } from './types';
import type { Algorithm, Point, Preset, Scenario, Search, Trace } from './types';
import {
  CodeInspector,
  Coordinates,
  DataTable,
  Empty,
  Legend,
  Panel,
  Playback,
  ScenarioSelect,
  SearchMetrics,
  TraceDetails,
  usePlayback,
} from './ui';

export function AlgorithmSelect({
  value,
  onChange,
}: {
  value: Algorithm;
  onChange: (value: Algorithm) => void;
}) {
  return (
    <label className="field">
      Algorithm
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as Algorithm)}
        aria-label="Algorithm"
      >
        {algorithms.map((key) => (
          <option value={key} key={key}>
            {key.toUpperCase()} · {names[key]}
          </option>
        ))}
      </select>
    </label>
  );
}
const algorithmJobs: Record<Algorithm, string> = {
  bfs: 'Fewest moves',
  dfs: 'Deep exploration',
  ids: 'Depth by depth',
  ucs: 'Lowest travel cost',
  astar: 'Heuristic-guided',
};
export function SearchChoices({
  value,
  onChange,
  disabled = false,
}: {
  value: Algorithm;
  onChange: (algorithm: Algorithm) => void;
  disabled?: boolean;
}) {
  return (
    <div className="algorithm-choices" aria-label="Choose search algorithm">
      {algorithms.map((key) => (
        <button
          key={key}
          type="button"
          disabled={disabled}
          aria-pressed={value === key}
          title={names[key]}
          onClick={() => onChange(key)}
        >
          <b>{key === 'astar' ? 'A*' : key.toUpperCase()}</b>
          <span>{algorithmJobs[key]}</span>
        </button>
      ))}
    </div>
  );
}

export function decisionExplanation(event?: Trace) {
  if (!event) return 'Run Python search to see which streets enter the queue and why.';
  const cell = event.current_node?.join(', ');
  const target = event.neighbor?.join(', ');
  if (event.event === 'iteration')
    return `Restarting from (${cell}) with depth limit ${event.depth_limit}.`;
  if (event.event === 'cutoff')
    return `At (${cell}), depth ${event.depth} reaches the current limit. Deeper streets wait for the next pass.`;
  if (event.event === 'backtrack')
    return `The branch at (${cell}) has finished. The stack returns to an earlier junction.`;
  if (event.event === 'discover')
    return `Street (${target}) is newly reached from (${cell}) and joins the end of the FIFO queue${typeof event.depth === 'number' ? ` at depth ${event.depth}` : ''}.`;
  if (event.event === 'relax')
    return `The route through (${cell}) improves the known cost to (${target}). Queue priority is ${typeof event.f === 'number' ? `g + h = ${event.g} + ${event.h} = ${event.f}` : `the new cost ${event.g}`}.`;
  if (event.algorithm === 'astar')
    return `Street (${cell}) leaves the queue with the lowest estimated total cost f = ${event.f}.`;
  if (event.algorithm === 'ucs')
    return `Street (${cell}) leaves the queue with the lowest accumulated cost g = ${event.g}.`;
  if (event.algorithm === 'dfs') return `Street (${cell}) is the next branch on top of the stack.`;
  if (event.algorithm === 'ids')
    return `Street (${cell}) is at depth ${event.depth} of the current ${event.depth_limit}-step limit.`;
  return `Street (${cell}) reaches the front of the FIFO queue at depth ${event.depth ?? 0}.`;
}

export function traceFrontier(trace?: Trace): Point[] {
  return (trace?.frontier ?? []).flatMap((entry) => {
    if (!Array.isArray(entry)) return [];
    const point = entry.length === 2 ? entry : entry.at(-1);
    return Array.isArray(point) && point.length === 2 ? [point as Point] : [];
  });
}
function searchTree(events: Trace[], index: number) {
  const parents = new Map<string, { node: Point; parent: Point }>();
  for (const event of events.slice(0, index + 1)) {
    const node = event.neighbor ?? event.current_node;
    const parent = event.parent ?? (event.event === 'relax' ? event.current_node : undefined);
    if (node && Array.isArray(parent) && parent.length === 2)
      parents.set(node.join(','), { node, parent: parent as Point });
  }
  return [...parents.values()];
}

function compareResults(results: Search[]) {
  const finished = results.filter((result) => result.status === 'found');
  if (!finished.length)
    return 'These searches could not finish a route under the selected map and depth limits.';
  const shortest = finished.reduce((a, b) =>
    (a.path_length ?? Infinity) <= (b.path_length ?? Infinity) ? a : b,
  );
  const cheapest = finished.reduce((a, b) =>
    (a.path_cost ?? Infinity) <= (b.path_cost ?? Infinity) ? a : b,
  );
  const cost = (result: Search) =>
    `${result.algorithm.toUpperCase()} · ${result.path_length} moves costing ${result.path_cost}`;
  const effort = finished
    .map((result) => `${result.algorithm.toUpperCase()} expanded ${result.expanded}`)
    .join(', ');
  return shortest.run_id === cheapest.run_id
    ? `${cost(cheapest)} was both a shortest and a lowest-cost result in this run. ${effort}.`
    : `Fewest moves: ${cost(shortest)}. Lowest cost: ${cost(cheapest)}. ${effort}.`;
}

export function SearchPages({
  compare,
  presets,
  progress,
}: {
  compare: boolean;
  presets: Preset[];
  progress: Trace | null;
}) {
  const demo = routeOptions().get('demo');
  const guided = algorithms.find((key) => key === demo);
  const [id, setId] = useState(
    guided === 'ucs' ? 'weighted' : (guided ?? (compare ? 'weighted' : 'basic')),
  );
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [start, setStart] = useState<Point>([0, 0]);
  const [goal, setGoal] = useState<Point>([0, 0]);
  const [endpoint, setEndpoint] = useState<'start' | 'goal'>('goal');
  const [algorithm, setAlgorithm] = useState<Algorithm>(guided ?? 'astar');
  const [selection, setSelection] = useState<Algorithm[]>(['bfs', 'ucs', 'astar']);
  const [depth, setDepth] = useState(16);
  const [results, setResults] = useState<Search[]>([]);
  const [jobId, setJobId] = useState<string | null>(null);
  const pending = jobId !== null;
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<'trace' | 'code' | 'why'>('trace');
  const length = Math.max(0, ...results.map((result) => result.trace?.length ?? 0));
  const playback = usePlayback(length);
  const [pose, setPose] = useState(0);
  const [driving, setDriving] = useState(false);
  const route = results[0]?.path;
  useEffect(() => {
    if (!driving || !route || pose >= route.length - 1) return;
    const timer = setTimeout(() => setPose((p) => p + 1), 250 / playback.speed);
    return () => clearTimeout(timer);
  }, [driving, route, pose, playback.speed]);
  useEffect(() => {
    let active = true;
    setError('');
    setScenario(null);
    api<Scenario>(`scenarios/${id}`)
      .then((value) => {
        if (!active) return;
        setScenario(value);
        setStart(value.vehicles[0]?.position ?? [0, 0]);
        setGoal(value.victims[0]?.position ?? [1, 1]);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [id]);
  useEffect(() => {
    setResults([]);
    setDriving(false);
  }, [id, start, goal, algorithm, selection, depth]);
  async function run() {
    if (!scenario) return;
    setError('');
    const currentJob = crypto.randomUUID();
    setJobId(currentJob);
    setResults([]);
    setDriving(false);
    setPose(0);
    try {
      setResults(
        await api<Search[]>('search', {
          scenario,
          job_id: currentJob,
          start,
          goal,
          algorithms: compare ? selection : [algorithm],
          max_depth: depth,
        }),
      );
      playback.setIndex(0);
      playback.setPlaying(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setJobId(null);
    }
  }
  async function cancel() {
    if (!jobId) return;
    try {
      await api(`jobs/${jobId}/cancel`, {});
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const progressFrame = pending && progress?.job_id === jobId && progress.step ? progress : undefined;
  const result = results[0];
  const trace = progressFrame ?? result?.trace?.[playback.index];
  const tree = searchTree(result?.trace ?? [], playback.index);
  const showMap = (item?: Search, compact = false) => {
    if (!scenario) return <Empty>Loading the selected city…</Empty>;
    const events = item?.trace ?? [];
    const step = Math.min(playback.index, events.length - 1);
    const event = progressFrame ?? events[step];
    const previousExpansion = events.slice(0, step + 1).findLast((frame) => frame.visited);
    return (
      <CityMap
        compact={compact}
        grid={scenario.grid}
        tall={!compact}
        costs={scenario.costs}
        incidents={scenario.incidents.filter((item) => item.tick === 0)}
        vehicles={scenario.vehicles
          .slice(0, 1)
          .map((v) => ({ ...v, position: driving && route?.[pose] ? route[pose] : start }))}
        victims={scenario.victims.slice(0, 1).map((v) => ({ ...v, position: goal }))}
        paths={item && (driving || step + 1 === events.length) ? [item.path] : []}
        visited={event?.visited ?? previousExpansion?.visited}
        frontier={traceFrontier(event)}
        current={event?.current_node}
        candidate={event?.neighbor}
        selected={endpoint === 'start' ? start : goal}
        onSelect={compact || pending ? undefined : endpoint === 'start' ? setStart : setGoal}
      />
    );
  };
  return (
    <>
      <div className="title-row">
        <div>
          <div className="eyebrow">
            <span /> AI LABORATORY
          </div>
          <h1>{compare ? 'Algorithm Comparison' : 'Search Laboratory'}</h1>
          <p>
            {compare
              ? 'Compare search strategies on an identical city snapshot.'
              : 'Inspect real Python search state and replay each decision on the city grid.'}
          </p>
        </div>
      </div>
      <Panel
        title={compare ? 'Experiment setup' : 'Search setup'}
        icon={compare ? <BarChart3 size={17} /> : <FlaskConical size={17} />}
      >
        <div className="form-row search-form">
          <fieldset className="form-row search-settings" disabled={pending}>
            <ScenarioSelect presets={presets} value={id} onChange={setId} />
            {compare ? (
              <fieldset className="check-list">
                <legend>Algorithms</legend>
                {algorithms.map((key) => (
                  <label key={key}>
                    <input
                      type="checkbox"
                      checked={selection.includes(key)}
                      onChange={() =>
                        setSelection((value) =>
                          value.includes(key) ? value.filter((item) => item !== key) : [...value, key],
                        )
                      }
                    />
                    {key.toUpperCase()}
                  </label>
                ))}
              </fieldset>
            ) : (
              <div className="search-algorithm-select">
                <SearchChoices value={algorithm} onChange={setAlgorithm} disabled={pending} />
                <details>
                  <summary>Algorithm menu</summary>
                  <AlgorithmSelect value={algorithm} onChange={setAlgorithm} />
                </details>
              </div>
            )}
            {(compare ? selection.includes('ids') : algorithm === 'ids') && (
              <label className="field">
                Depth limit
                <input
                  type="number"
                  min={0}
                  max={48}
                  value={depth}
                  onChange={(e) => setDepth(+e.target.value)}
                />
              </label>
            )}
            <Coordinates label="Start" value={start} onChange={setStart} />
            <Coordinates label="Goal" value={goal} onChange={setGoal} />
          </fieldset>
          <Button
            id="run-demonstration"
            variant="primary"
            disabled={pending || !scenario || (compare && selection.length < 2)}
            onClick={run}
          >
            <Play size={15} />
            {pending ? 'Running…' : compare ? 'Compare algorithms' : 'Run search'}
          </Button>
          {pending && <Button onClick={cancel}>Cancel search</Button>}
          {progressFrame && (
            <span className="badge" role="status">
              {progressFrame.algorithm.toUpperCase()} · step {progressFrame.step}
            </span>
          )}
        </div>
        {error && (
          <p className="inline-error" role="alert">
            {error}
          </p>
        )}
      </Panel>
      {compare ? (
        <div className="stack">
          {results.length > 0 && (
            <Panel title="Synchronized replay" icon={<Route size={17} />}>
              <Playback playback={playback} events={results[0]?.trace} />
              <div className={`comparison-grid comparison-${results.length}`}>
                {results.map((item) => (
                  <div className="comparison-card" key={item.run_id}>
                    <h3>
                      {item.algorithm.toUpperCase()} · {names[item.algorithm]}
                    </h3>
                    {showMap(item, true)}
                    <div className="metric-row replay-metrics" aria-label="Current search counters">
                      <div>
                        <small>Replay expansions</small>
                        <strong>
                          {item.trace
                            ?.slice(0, playback.index + 1)
                            .filter((event) => event.event === 'expand_node').length ?? 0}
                        </strong>
                      </div>
                      <div>
                        <small>Current frontier</small>
                        <strong>
                          {item.trace?.slice(0, playback.index + 1).findLast((event) => event.frontier)
                            ?.frontier?.length ?? 0}
                        </strong>
                      </div>
                    </div>
                    <SearchMetrics result={item} />
                    <p className="decision-callout">
                      {decisionExplanation(
                        item.trace?.[Math.min(playback.index, (item.trace?.length ?? 1) - 1)],
                      )}
                    </p>
                    <TraceDetails
                      trace={item.trace?.[Math.min(playback.index, (item.trace?.length ?? 1) - 1)]}
                    />
                  </div>
                ))}
              </div>
            </Panel>
          )}
          {results.length > 0 && (
            <div className="two-col">
              <Panel title="Experiment results">
                <p className="decision-callout">{compareResults(results)}</p>
                <DataTable
                  rows={results.map((item) => ({
                    algorithm: item.algorithm,
                    status: item.status,
                    moves: item.path_length,
                    cost: item.path_cost,
                    expanded: item.expanded,
                    unique: item.unique,
                    peak: item.max_frontier,
                    compute_ms: item.compute_ms.toFixed(3),
                  }))}
                />
              </Panel>
              <Panel title="Search effort">
                <div className="chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={results}>
                      <CartesianGrid stroke="#cddbd4" strokeDasharray="4 4" />
                      <XAxis dataKey="algorithm" stroke="#526b76" />
                      <YAxis stroke="#526b76" />
                      <Tooltip cursor={{ fill: '#233046' }} />
                      <Bar dataKey="expanded" fill="#ff790e" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="unique" fill="#469cf8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
            </div>
          )}
          <p className="muted">
            BFS and IDS minimize the number of moves under their supported limits. UCS and A* minimize
            weighted terrain cost. DFS explores one branch at a time.
          </p>
        </div>
      ) : (
        <>
          <div className="workspace-grid">
            <Panel
              title="Search environment"
              icon={<MapIcon size={17} />}
              extra={
                <select
                  aria-label="Map click target"
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value as 'start' | 'goal')}
                >
                  <option value="goal">Place goal</option>
                  <option value="start">Place start</option>
                </select>
              }
            >
              {showMap(result)}
              <Legend search />
              {result && <SearchMetrics result={result} />}
              <Playback playback={playback} events={results[0]?.trace} />
              {result?.path.length ? (
                <div className="panel-actions">
                  <Button
                    onClick={() => {
                      setPose(0);
                      setDriving(true);
                    }}
                  >
                    <Route size={15} />
                    Animate vehicle
                  </Button>
                </div>
              ) : null}
            </Panel>
            <Panel
              title="Execution trace"
              icon={<GitBranch size={17} />}
              extra={result?.trace_truncated && <span className="badge">Trace capped</span>}
            >
              <div className="inspector-tabs">
                <Button
                  variant={detail === 'trace' ? 'primary' : 'secondary'}
                  onClick={() => setDetail('trace')}
                >
                  Execution Trace
                </Button>
                <Button
                  variant={detail === 'code' ? 'primary' : 'secondary'}
                  onClick={() => setDetail('code')}
                >
                  View Python Code
                </Button>
                <Button
                  variant={detail === 'why' ? 'primary' : 'secondary'}
                  onClick={() => setDetail('why')}
                >
                  Explanation
                </Button>
              </div>
              <p className="decision-callout">{decisionExplanation(trace)}</p>
              {detail === 'trace' && <TraceDetails trace={trace} />}
              {detail === 'code' && (
                <CodeInspector algorithm={result?.algorithm ?? algorithm} trace={trace} />
              )}
              {detail === 'why' && (
                <p className="inspector-note">
                  {algorithmJobs[algorithm]} on the same base city grid. Use playback to inspect the
                  actual expansion decision at another step.
                </p>
              )}
              {tree.length > 0 && (
                <details className="disclosure">
                  <summary>Search tree and parent relationships</summary>
                  <div className="tree-scroll">
                    {tree.map(({ node, parent }) => (
                      <div className="mono" key={node.join(',')}>
                        {parent.join(', ')} → {node.join(', ')}
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </Panel>
          </div>
          {detail !== 'code' && (
            <CodeInspector algorithm={result?.algorithm ?? algorithm} trace={trace} />
          )}
        </>
      )}
    </>
  );
}
