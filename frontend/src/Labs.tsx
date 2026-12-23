import type { Point } from './types';
import { routeOptions } from './missionCatalog';
import { useEffect, useState } from 'react';
import { BrainCircuit, Database, GitBranch, Network, Play, Route, Waypoints } from 'lucide-react';
import { Background, Controls, ReactFlow } from '@xyflow/react';
import type { Edge, Node } from '@xyflow/react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, download } from './api';
import { CityMap } from './CityMap';
import { Button } from './components/ui/button';
import type {
  Allocation,
  Equipment,
  Expert,
  Knowledge,
  Optimization,
  Preset,
  Report,
  Scenario,
  Search,
  Simulation,
} from './types';
import {
  CodeInspector,
  DataTable,
  Empty,
  Events,
  ExportLink,
  Panel,
  Playback,
  ScenarioSelect,
  TraceDetails,
  usePlayback,
} from './ui';
import '@xyflow/react/dist/style.css';

export function useScenario(initial: string) {
  const [id, setId] = useState(initial);
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let current = true;
    setError('');
    setScenario(null);
    api<Scenario>(`scenarios/${id}`)
      .then((data) => {
        if (current) setScenario(data);
      })
      .catch((e) => {
        if (current) setError(e.message);
      });
    return () => {
      current = false;
    };
  }, [id]);
  return { id, setId, scenario, setScenario, error, setError };
}
function Heading({ title, children }: { title: string; children: string }) {
  return (
    <div className="title-row">
      <div>
        <div className="eyebrow">
          <span /> AI LABORATORY
        </div>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
    </div>
  );
}
function ErrorNote({ error }: { error: string }) {
  return error ? (
    <p className="inline-error" role="alert">
      {error}
    </p>
  ) : null;
}

function Chromosome({ genes, label }: { genes: unknown; label: string }) {
  if (!Array.isArray(genes) || !genes.length) return null;
  return (
    <div className="chromosome">
      <small>{label}</small>
      <div>
        {genes.map((gene, index) => (
          <span
            key={index}
            style={{
              backgroundColor: ['#f3c98c', '#c4ddd0', '#bdd1e8', '#e7cae5', '#f2b6a7'][
                String(gene)
                  .split('')
                  .reduce((sum, char) => sum + char.charCodeAt(0), 0) % 5
              ],
            }}
          >
            {String(gene).replace('victim_', 'V')}
          </span>
        ))}
      </div>
    </div>
  );
}
function routeForSequence(result: Optimization | null, sequence: unknown): Point[] | undefined {
  if (!result?.route_legs || !Array.isArray(sequence) || !sequence.length) return;
  return sequence.flatMap((target, i) => {
    const leg = result.route_legs?.[`${i ? sequence[i - 1] : '@start'}:${target}`] ?? [];
    return i ? leg.slice(1) : leg;
  });
}
export function OptimizationLab({ presets }: { presets: Preset[] }) {
  const { id, setId, scenario, error, setError } = useScenario(
    routeOptions().get('demo') === 'genetic' ? 'genetic' : 'hill',
  );
  const [algorithm, setAlgorithm] = useState(
    routeOptions().get('demo') === 'genetic' ? 'genetic_algorithm' : 'hill_climbing',
  );
  const [parameters, setParameters] = useState({
    population: 24,
    generations: 24,
    mutation: 0.2,
    crossover: 0.8,
    seed: 42,
  });
  const [result, setResult] = useState<Optimization | null>(null);
  const [comparison, setComparison] = useState<Optimization[]>([]);
  const [chartMetric, setChartMetric] = useState('cost');
  const [busy, setBusy] = useState(false);
  const playback = usePlayback(result?.trace.length ?? 0);
  async function run(compare = false) {
    if (!scenario) return;
    setBusy(true);
    setError('');
    try {
      if (compare) {
        const hill = await api<Optimization>('optimization', {
          scenario,
          algorithm: 'hill_climbing',
          ...parameters,
        });
        const ga = await api<Optimization>('optimization', {
          scenario,
          algorithm: 'genetic_algorithm',
          ...parameters,
        });
        setComparison([hill, ga]);
        setResult(algorithm === 'hill_climbing' ? hill : ga);
      } else setResult(await api<Optimization>('optimization', { scenario, algorithm, ...parameters }));
      playback.setIndex(0);
      playback.setPlaying(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const event = result?.trace[playback.index];
  const sequence = (event?.sequence ?? event?.current ?? event?.best ?? result?.initial) as
    string[] | undefined;
  const population = event?.population;
  const candidatePath = routeForSequence(result, event?.candidate);
  const comparisonPath = candidatePath ?? result?.best_path;
  const genetic = result?.algorithm === 'genetic_algorithm';
  const decision =
    event?.event === 'candidate'
      ? `Candidate cost ${event.candidate_cost} vs current ${event.current_cost}. ${event.improves ? 'This swap improves the current order. The best improving swap is accepted after the round.' : 'This swap does not improve the current order.'}`
      : event?.event === 'crossover'
        ? `Order crossover preserves the first parent’s slice [${event.left}, ${event.right}) and fills open slots in second-parent order.`
        : event?.event === 'mutation'
          ? `Swap mutation exchanges the genes at indices ${Array.isArray(event.indices) ? event.indices.join(' and ') : 'shown below'}.`
          : event?.event === 'survivors'
            ? 'The elite is carried forward and the remaining slots are filled with offspring.'
            : event?.event === 'local_optimum'
              ? 'No swap lowered the route cost in this round.'
              : event?.event === 'accept'
                ? 'The route now follows the best improving swap in this round.'
                : genetic
                  ? 'Compare the ranked chromosomes and their measured route costs.'
                  : 'Replay the actual route-order decisions.';
  return (
    <>
      <Heading title="Rescue Optimization">
        Improve multi-victim visitation using actual, directed route costs.
      </Heading>
      <Panel title="Optimization setup" icon={<Waypoints size={17} />}>
        <div className="form-row">
          <ScenarioSelect
            presets={presets}
            value={id}
            onChange={(value) => {
              setId(value);
              setResult(null);
              setComparison([]);
            }}
          />
          <label className="field">
            Method
            <select
              aria-label="Optimization method"
              value={algorithm}
              onChange={(e) => {
                setAlgorithm(e.target.value);
                setChartMetric('cost');
                setResult(null);
              }}
            >
              <option value="hill_climbing">Hill Climbing</option>
              <option value="genetic_algorithm">Genetic Algorithm</option>
            </select>
          </label>
          {Object.entries(parameters)
            .filter(([key]) => algorithm === 'genetic_algorithm' || key === 'generations')
            .map(([key, value]) => (
              <label className="field" key={key}>
                {key}
                <input
                  type="number"
                  min={key === 'population' ? 4 : key === 'generations' ? 1 : 0}
                  max={key === 'seed' ? 2147483647 : key === 'mutation' || key === 'crossover' ? 1 : 80}
                  step={key === 'mutation' || key === 'crossover' ? 0.01 : 1}
                  value={value}
                  onChange={(e) => setParameters((p) => ({ ...p, [key]: +e.target.value }))}
                />
              </label>
            ))}
          <Button
            id="run-demonstration"
            variant="primary"
            disabled={busy || !scenario}
            onClick={() => run()}
          >
            <Play size={15} />
            {busy ? 'Running…' : 'Optimize route'}
          </Button>
          <Button disabled={busy || !scenario} onClick={() => run(true)}>
            Compare methods
          </Button>
        </div>
        <ErrorNote error={error} />
      </Panel>
      {comparison.length > 0 && (
        <Panel title="Measured comparison">
          <DataTable
            rows={comparison.map((item) => ({
              method: item.algorithm,
              status: item.status,
              initial: item.initial_cost,
              best: item.best_cost,
              improvement: item.improvement?.toFixed(1),
              compute_ms: item.compute_ms?.toFixed(3),
            }))}
          />
        </Panel>
      )}
      {result?.status === 'unreachable' && (
        <Panel title="Unreachable locations">
          <DataTable rows={(result.unreachable ?? []).map(([from, to]) => ({ from, to }))} />
        </Panel>
      )}
      {scenario && (
        <div className="two-col">
          {[
            ['Initial route', result?.initial_path],
            [candidatePath ? 'Candidate route' : 'Optimized route', comparisonPath],
          ].map(([title, route]) => (
            <Panel key={String(title)} title={String(title)} icon={<Route size={17} />}>
              <CityMap
                compact
                grid={scenario.grid}
                vehicles={scenario.vehicles.slice(0, 1)}
                victims={scenario.victims}
                paths={Array.isArray(route) ? [route] : []}
              />
              <div className="sequence mono">
                {(title === 'Initial route'
                  ? result?.initial
                  : candidatePath
                    ? (event?.candidate as string[])
                    : result?.best
                )?.join(' → ') ?? 'Run optimization to plot the route.'}
              </div>
            </Panel>
          ))}
        </div>
      )}
      {result?.history && (
        <Panel
          title="Convergence"
          extra={
            <>
              <span className="badge">{result.improvement?.toFixed(1)}% improvement</span>
              {result.algorithm === 'genetic_algorithm' && (
                <select
                  aria-label="Convergence metric"
                  value={chartMetric}
                  onChange={(e) => setChartMetric(e.target.value)}
                >
                  <option value="cost">Route cost</option>
                  <option value="fitness">Fitness</option>
                </select>
              )}
            </>
          }
        >
          <div className="metric-row">
            <div>
              <small>Initial cost</small>
              <strong>{result.initial_cost}</strong>
            </div>
            <div>
              <small>Best cost</small>
              <strong>{result.best_cost}</strong>
            </div>
            <div>
              <small>Current sequence</small>
              <strong>{sequence?.join(' → ')}</strong>
            </div>
          </div>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={result.history}>
                <CartesianGrid stroke="#cddbd4" strokeDasharray="4 4" />
                <XAxis dataKey="step" stroke="#526b76" />
                <YAxis stroke="#526b76" />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey={chartMetric === 'fitness' ? 'best_fitness' : 'best'}
                  stroke="#ff790e"
                />
                <Line
                  type="monotone"
                  dataKey={chartMetric === 'fitness' ? 'average_fitness' : 'average'}
                  stroke="#469cf8"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      )}
      <div className="two-col">
        <Panel title="Optimization trace">
          <Playback playback={playback} events={result?.trace} />
          <p className="decision-callout">{decision}</p>
          {Boolean(
            event?.first ||
            event?.second ||
            event?.child ||
            event?.current ||
            event?.candidate ||
            event?.before ||
            event?.after ||
            event?.elite,
          ) && (
            <div className="chromosomes">
              <Chromosome
                genes={event?.first ?? event?.current ?? event?.before}
                label={genetic ? (event?.before ? 'Before mutation' : 'Parent 1') : 'Current order'}
              />
              <Chromosome
                genes={event?.second ?? event?.candidate}
                label={genetic ? 'Parent 2' : 'Candidate swap'}
              />
              <Chromosome
                genes={event?.child ?? event?.after ?? event?.elite}
                label={event?.after ? 'After mutation' : event?.elite ? 'Elite survivor' : 'Child'}
              />
            </div>
          )}
          <TraceDetails trace={event} />
          {Array.isArray(population) && population.length > 0 && (
            <details className="disclosure">
              <summary>
                {event?.event === 'survivors' ? 'Surviving chromosomes' : 'Population and fitness'}
              </summary>
              {event?.event === 'generation' && (
                <p className="inspector-note">Fitness = 1 / (1 + route cost)</p>
              )}
              <div className="population-table">
                <DataTable
                  rows={population.map((item) =>
                    Array.isArray(item)
                      ? { genes: item.join(' → ') }
                      : {
                          cost: item.cost,
                          fitness: Number(item.fitness).toFixed(6),
                          genes: item.genes.join(' → '),
                        },
                  )}
                />
              </div>
            </details>
          )}
        </Panel>
        <CodeInspector algorithm={result?.algorithm ?? algorithm} trace={event} />
      </div>
    </>
  );
}

export function AllocationLab({ presets }: { presets: Preset[] }) {
  const { id, setId, scenario, setScenario, error, setError } = useScenario(
    routeOptions().get('demo') === 'backtrack' ? 'backtrack' : 'equipment',
  );
  const [result, setResult] = useState<Allocation | null>(null);
  const [busy, setBusy] = useState(false);
  const playback = usePlayback(result?.trace.length ?? 0);
  async function run() {
    setBusy(true);
    setError('');
    try {
      setResult(await api<Allocation>('csp', scenario));
      playback.setIndex(0);
      playback.setPlaying(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const event = result?.trace[playback.index];
  const currentAssignments = (event?.assignment ??
    event?.assigned ??
    result?.assignments ??
    {}) as Record<string, string>;
  const domains = (event?.domains ?? result?.domains ?? {}) as Record<string, string[]>;
  const matchExplanation =
    event?.event === 'reject'
      ? `${event.vehicle} cannot serve ${event.victim} — ${event.reason}.`
      : event?.event === 'empty_domain'
        ? `${event.victim} has no remaining eligible unit. The solver must undo an assignment.`
        : event?.event === 'backtrack'
          ? `Undo the assignment of ${event.vehicle} to ${event.victim} and try a different candidate.`
          : event?.event === 'assign'
            ? `Assign ${event.vehicle} to ${event.victim}, then recheck remaining domains.`
            : 'Choose a scenario and solve to see how equipment and capacity limit eligible assignments.';
  return (
    <>
      <Heading title="Resource Allocation">
        Assign eligible units using minimum remaining values, forward checking, and backtracking.
      </Heading>
      <Panel title="Available resources" icon={<Network size={17} />}>
        <div className="form-row">
          <ScenarioSelect
            presets={presets}
            value={id}
            onChange={(value) => {
              setId(value);
              setResult(null);
            }}
          />
          {scenario && (
            <label className="field">
              Hospital capacity
              <input
                type="number"
                min={0}
                max={50}
                value={scenario.hospital_capacity}
                onChange={(e) => setScenario({ ...scenario, hospital_capacity: +e.target.value })}
              />
            </label>
          )}
          <Button id="run-demonstration" variant="primary" disabled={busy || !scenario} onClick={run}>
            <Play size={15} />
            {busy ? 'Solving…' : 'Solve allocation'}
          </Button>
        </div>
        <ErrorNote error={error} />
        {scenario && (
          <div className="resource-list">
            {scenario.vehicles.map((unit) => (
              <div key={unit.id}>
                <div>
                  <strong>{unit.id}</strong>
                  <p>
                    {unit.kind} · {unit.equipment.join(', ')} · Capacity {unit.capacity} · Fuel{' '}
                    {unit.fuel}
                  </p>
                </div>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={unit.available}
                    onChange={(e) =>
                      setScenario({
                        ...scenario,
                        vehicles: scenario.vehicles.map((v) =>
                          v.id === unit.id ? { ...v, available: e.target.checked } : v,
                        ),
                      })
                    }
                  />{' '}
                  Available
                </label>
              </div>
            ))}
          </div>
        )}
      </Panel>
      <Panel title="Dispatch board" icon={<Network size={17} />}>
        <p className={`decision-callout ${event?.event === 'reject' ? 'rejected' : ''}`}>
          {matchExplanation}
        </p>
        <div className="assignment-board">
          {scenario?.victims.map((victim) => (
            <article key={victim.id} className={event?.victim === victim.id ? 'active' : ''}>
              <strong>
                {victim.id} · {victim.severity}
              </strong>
              <small>
                Requires {victim.requires}
                {victim.hospital ? ' & hospital transport' : ''}
              </small>
              <div>
                {scenario.vehicles.map((vehicle) => (
                  <span
                    key={vehicle.id}
                    className={
                      event?.event === 'reject' &&
                      event.victim === victim.id &&
                      event.vehicle === vehicle.id
                        ? 'rejected'
                        : currentAssignments[victim.id] === vehicle.id
                          ? 'accepted'
                          : domains[victim.id]?.includes(vehicle.id)
                            ? 'eligible'
                            : ''
                    }
                  >
                    {vehicle.id}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </Panel>
      <div className="two-col">
        <Panel
          title="Assignment matrix"
          extra={
            result && (
              <span className="badge">
                {result.status} · {result.backtracks} backtracks
              </span>
            )
          }
        >
          <DataTable
            rows={(scenario?.victims ?? []).map((victim) => ({
              variable: victim.id,
              equipment: victim.requires,
              hospital: victim.hospital,
              domain: result?.domains[victim.id]?.join(', ') || '—',
              assigned: result?.assignments[victim.id] ?? '—',
            }))}
          />
          <p className="inspector-note">
            Constraints cover availability, transport compatibility, equipment, accessibility, fuel,
            vehicle capacity, mission cost, and hospital beds.
          </p>
        </Panel>
        <Panel title="Constraint trace">
          <Playback playback={playback} events={result?.trace} />
          <TraceDetails trace={result?.trace[playback.index]} />
        </Panel>
      </div>
      <CodeInspector algorithm="csp" trace={result?.trace[playback.index]} />
    </>
  );
}

const queryTemplates: Record<string, { question: string; goal: string; predicate: string }> = {
  eligibility: {
    question: 'Which vehicles can rescue the victims?',
    goal: '?- eligible(Vehicle, Victim).',
    predicate: 'eligible',
  },
  suitability: {
    question: 'Which vehicles carry the required equipment?',
    goal: '?- suitable_vehicle(Vehicle, Victim).',
    predicate: 'suitable_vehicle',
  },
  connections: {
    question: 'Which hospitals can available vehicles reach?',
    goal: '?- available(Vehicle), position(Vehicle, From), hospital(Hospital, To), (From = To ; reachable(From, To)).',
    predicate: 'reachable',
  },
  reachable_locations: {
    question: 'Which posted locations are reachable?',
    goal: '?- position(From, A), position(To, B), dif(From, To), (A = B ; reachable(A, B)).',
    predicate: 'reachable',
  },
  capabilities: {
    question: 'What equipment does each vehicle have?',
    goal: '?- equipment(Vehicle, Equipment).',
    predicate: 'equipment',
  },
  recommendations: {
    question: 'What is the recommended response?',
    goal: '?- recommendation(Victim, Priority, Vehicle, Reason).',
    predicate: 'recommendation',
  },
  reasons: {
    question: 'Which constraints block a response?',
    goal: '?- decision_reason(Victim, Vehicle, Reason).',
    predicate: 'decision_reason',
  },
};

function KnowledgeGraph({ facts, rows }: { facts: string[][]; rows: Knowledge['rows'] }) {
  const columns = [
    facts.filter((f) => f[0] === 'vehicle'),
    facts.filter((f) => f[0] === 'victim' || f[0] === 'hospital'),
    [...new Set(facts.filter((f) => f[0] === 'equipment' || f[0] === 'requires').map((f) => f[2]))].map(
      (gear) => ['equipment', gear, 'equipment'],
    ),
  ];
  const inferred = rows.flatMap((row) => {
    const from = row.vehicle ?? row.from;
    const to = row.victim ?? row.hospital ?? row.equipment ?? row.to;
    return from && to ? [[String(from), String(to)]] : [];
  });
  const matched = new Set(inferred.flat());
  const nodes: Node[] = columns.flatMap((column, i) =>
    column.map(([role, id, label], j) => ({
      id,
      position: { x: i * 255, y: j * 80 },
      data: {
        label: role === 'hospital' ? id.replace('_', ' ') : `${id.replaceAll('_', ' ')} · ${label}`,
      },
      style: {
        background: matched.has(id) ? '#fff0d3' : '#eef4eb',
        color: '#223d48',
        border: `1px solid ${matched.has(id) ? '#dc8950' : '#a9c6b5'}`,
      },
    })),
  );
  const ids = new Set(nodes.map((node) => node.id));
  const factEdges = facts
    .filter(([type]) => type === 'equipment' || type === 'requires')
    .map(([, source, target]) => ({ source, target }));
  const edges: Edge[] = [
    ...factEdges.map(({ source, target }, i) => ({
      id: `fact-${i}`,
      source,
      target,
      style: { stroke: '#8ba592', strokeDasharray: '4 4' },
    })),
    ...inferred.map(([source, target], i) => ({
      id: `binding-${i}`,
      source,
      target,
      style: { stroke: '#c76534', strokeWidth: 2.1 },
    })),
  ].filter((edge) => ids.has(edge.source) && ids.has(edge.target));
  return (
    <div className="knowledge-graph">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        nodesDraggable={false}
        nodesConnectable={false}
        colorMode="light"
      >
        <Background color="#bacdbc" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
export function KnowledgeLab({ presets }: { presets: Preset[] }) {
  const { id, setId, scenario, setScenario, error, setError } = useScenario('prolog');
  const [query, setQuery] = useState('eligibility');
  const [data, setData] = useState<Knowledge | null>(null);
  const [file, setFile] = useState('rules.pl');
  const [busy, setBusy] = useState(false);
  function changeQuery(next: string) {
    setQuery(next);
    setData(null);
  }
  async function run() {
    setBusy(true);
    setError('');
    try {
      setData(await api<Knowledge>('prolog', { scenario, query }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Heading title="Intelligent Knowledge Base">
        Explore facts, variable bindings, and recursive relationships computed by Python knowledge base.
      </Heading>
      <Panel title="Predicate explorer" icon={<Database size={17} />}>
        <div className="question-choices">
          {Object.entries(queryTemplates)
            .slice(0, 5)
            .map(([id, template]) => (
              <Button
                key={id}
                variant={query === id ? 'primary' : 'secondary'}
                onClick={() => changeQuery(id)}
              >
                {template.question}
              </Button>
            ))}
        </div>
        <p className="query-display">{queryTemplates[query].goal}</p>
        <div className="form-row">
          <ScenarioSelect
            presets={presets}
            value={id}
            onChange={(value) => {
              setId(value);
              setData(null);
            }}
          />
          <label className="field">
            Query template
            <select value={query} onChange={(e) => changeQuery(e.target.value)}>
              <option value="eligibility">eligible(Vehicle, Victim)</option>
              <option value="suitability">suitable_vehicle(Vehicle, Victim)</option>
              <option value="connections">Recursive hospital reachability</option>
              <option value="reachable_locations">Reachable posted locations</option>
              <option value="capabilities">Vehicle equipment</option>
              <option value="recommendations">recommendation(Victim, Priority, Vehicle, Reason)</option>
              <option value="reasons">decision_reason(Victim, Vehicle, Reason)</option>
            </select>
          </label>
          <Button id="run-demonstration" variant="primary" disabled={!scenario || busy} onClick={run}>
            <Play size={15} />
            {busy ? 'Querying…' : 'Execute query'}
          </Button>
        </div>
        <ErrorNote error={error} />
        <details className="disclosure">
          <summary>Edit structured scenario facts</summary>
          <div className="form-row">
            {scenario?.victims.map((victim) => (
              <label className="field" key={victim.id}>
                {victim.id} requires
                <select
                  value={victim.requires}
                  onChange={(e) =>
                    setScenario({
                      ...scenario,
                      victims: scenario.victims.map((v) =>
                        v.id === victim.id ? { ...v, requires: e.target.value as Equipment } : v,
                      ),
                    })
                  }
                >
                  {['medical', 'fire', 'extrication', 'water'].map((equipment) => (
                    <option key={equipment}>{equipment}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </details>
      </Panel>
      <div className="knowledge-workspace">
        <Panel
          title="Variable bindings"
          extra={data && <span className="badge">{data.rows.length} solutions</span>}
        >
          {data ? (
            <DataTable rows={data.rows} />
          ) : (
            <Empty>Execute a template to see Python knowledge base bindings.</Empty>
          )}
        </Panel>
        <Panel title="Inferred relationships" icon={<GitBranch size={17} />}>
          {data ? (
            <>
              <KnowledgeGraph facts={data.facts} rows={data.rows} />
              <p className="inspector-note">
                Orange links are returned bindings. Dashed links represent equipment facts.
              </p>
            </>
          ) : scenario ? (
            <CityMap
              compact
              grid={scenario.grid}
              vehicles={scenario.vehicles}
              victims={scenario.victims}
              costs={scenario.costs}
              incidents={scenario.incidents.filter((item) => item.tick === 0)}
            />
          ) : (
            <Empty>Choose a scenario to view its environment.</Empty>
          )}
        </Panel>
      </div>
      <Panel
        title="Prolog source and working facts"
        extra={
          <select aria-label="Prolog source file" value={file} onChange={(e) => setFile(e.target.value)}>
            {['facts.pl', 'rules.pl', 'expert.pl'].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        }
      >
        {data ? (
          <>
            <pre className="plain-code">
              {data.source[file].split('\n').map((line, i) => (
                <span
                  key={i}
                  className={line.includes(queryTemplates[query].predicate) ? 'prolog-match' : ''}
                >
                  {line}
                  {'\n'}
                </span>
              ))}
            </pre>
            <details className="disclosure">
              <summary>Scenario facts ({data.facts.length})</summary>
              <pre className="plain-code">
                {data.facts.map(([name, ...args]) => `${name}(${args.join(', ')}).`).join('\n')}
              </pre>
            </details>
          </>
        ) : (
          <Empty>Execute a query to load source and working facts.</Empty>
        )}
      </Panel>
    </>
  );
}

type Proof = { goal: string; status: string; attempts?: { rule: string; children: Proof[] }[] };
function ProofTree({ proof }: { proof: Proof }) {
  return (
    <li>
      <strong>{proof.goal}</strong> <span className="badge">{proof.status}</span>
      {proof.attempts?.map((attempt, i) => (
        <div className="proof-branch" key={i}>
          <small>{attempt.rule}</small>
          <ul>
            {attempt.children.map((child, j) => (
              <ProofTree key={j} proof={child} />
            ))}
          </ul>
        </div>
      ))}
    </li>
  );
}
export function ExpertLab({ presets }: { presets: Preset[] }) {
  const { id, setId, scenario, error, setError } = useScenario('prolog');
  const [focus, setFocus] = useState('');
  const [why, setWhy] = useState(false);
  const [mode, setMode] = useState('forward');
  const [goal, setGoal] = useState('victim_01:prioritize');
  const [data, setData] = useState<Expert | null>(null);
  const [busy, setBusy] = useState(false);
  const playback = usePlayback(data?.trace?.length ?? 0);
  async function run() {
    setBusy(true);
    setError('');
    try {
      setData(
        await api<Expert>('expert', { scenario, mode, goal: mode === 'backward' ? goal : undefined }),
      );
      playback.setIndex(0);
      playback.setPlaying(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const facts = data?.initial ?? [];
  const event = data?.trace?.[playback.index];
  const subject = scenario?.victims.find((item) => item.id === focus) ?? scenario?.victims[0];
  const applicable = typeof event?.rule === 'string' ? event.rule : undefined;
  const conclusion =
    event?.conclusion ?? data?.derived?.[0] ?? (data?.proof as Proof | undefined)?.status;
  const recommendations = data?.rows?.filter((row) => !subject || row.victim === subject.id) ?? [];
  return (
    <>
      <Heading title="Expert System">
        Inspect the facts, rules, and explanations behind simulated rescue recommendations.
      </Heading>
      <Panel title="Inference setup" icon={<BrainCircuit size={17} />}>
        <div className="form-row">
          <ScenarioSelect
            presets={presets}
            value={id}
            onChange={(value) => {
              setId(value);
              setData(null);
            }}
          />
          <label className="field">
            Focus victim
            <select
              value={subject?.id ?? ''}
              onChange={(event) => {
                setFocus(event.target.value);
                setGoal(`${event.target.value}:prioritize`);
                setWhy(false);
              }}
            >
              {scenario?.victims.map((victim) => (
                <option key={victim.id} value={victim.id}>
                  {victim.id} · {victim.severity}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Inference mode
            <select
              value={mode}
              onChange={(e) => {
                setMode(e.target.value);
                setData(null);
              }}
            >
              <option value="forward">Python forward chaining</option>
              <option value="backward">Python backward chaining</option>
              <option value="prolog">Python KB expert reasoning</option>
            </select>
          </label>
          {mode === 'backward' && (
            <label className="field">
              Goal
              <input value={goal} onChange={(e) => setGoal(e.target.value)} />
            </label>
          )}
          <Button id="run-demonstration" variant="primary" disabled={!scenario || busy} onClick={run}>
            <Play size={15} />
            {busy ? 'Evaluating…' : 'Run inference'}
          </Button>
        </div>
        <ErrorNote error={error} />
      </Panel>
      <Panel title="Rescue advisor" icon={<BrainCircuit size={17} />}>
        <div className="reasoning-flow">
          <article>
            <small>KNOWN CONDITION</small>
            <strong>{subject ? `${subject.id} · ${subject.severity}` : 'Choose a scenario'}</strong>
            <span>{subject ? `Equipment: ${subject.requires}` : 'Waiting for scenario'}</span>
          </article>
          <article>
            <small>INFERENCE</small>
            <strong>
              {applicable ??
                (mode === 'prolog'
                  ? 'Python knowledge base'
                  : mode === 'backward'
                    ? 'Goal proof'
                    : 'Forward chaining')}
            </strong>
            <span>
              {data ? `${facts.length} initial facts returned` : 'Run inference to evaluate facts'}
            </span>
          </article>
          <article>
            <small>RESULT</small>
            <strong>{recommendations[0]?.reason ?? String(conclusion ?? 'Awaiting inference')}</strong>
            {recommendations[0] && (
              <span>
                {String(recommendations[0].vehicle)} · priority {String(recommendations[0].priority)}
              </span>
            )}
          </article>
        </div>
        <div className="panel-actions">
          <Button disabled={!data} onClick={() => setWhy(!why)} aria-expanded={why}>
            Why this decision?
          </Button>
        </div>
        {why && data && (
          <p className="decision-callout">
            {applicable
              ? `Rule “${applicable}” was evaluated for this trace step. ${Array.isArray(event?.conditions) ? `Premises: ${event.conditions.join(', ')}.` : ''}`
              : recommendations[0]
                ? `Python knowledge base returned ${recommendations[0].vehicle} with reason ${recommendations[0].reason} and priority ${recommendations[0].priority}.`
                : data.proof
                  ? `The displayed proof returned status ${(data.proof as Proof).status} for ${data.goal}.`
                  : `The recorded forward-chaining run produced ${data.derived?.length ?? 0} new facts.`}
          </p>
        )}
      </Panel>
      <div className="two-col">
        <Panel title="Initial working memory">
          {data ? (
            <pre className="plain-code">
              {data.initial
                .map((item) =>
                  Array.isArray(item) ? `${item[0]}(${item.slice(1).join(', ')})` : String(item),
                )
                .join('\n')}
            </pre>
          ) : (
            <Empty>Run inference to view the initial facts.</Empty>
          )}
        </Panel>
        <Panel title={mode === 'backward' ? 'Inference proof' : 'Recommendations and conclusions'}>
          {data?.rows ? (
            <>
              <DataTable rows={data.rows} />
              {!!data.reasons?.length && <DataTable rows={data.reasons} />}
            </>
          ) : data?.proof ? (
            <ul className="proof">
              <ProofTree proof={data.proof as Proof} />
            </ul>
          ) : data?.derived?.length ? (
            <DataTable rows={data.derived.map((fact) => ({ conclusion: fact, status: 'inferred' }))} />
          ) : (
            <Empty>
              {data ? 'No additional conclusions were derived.' : 'Results appear after inference.'}
            </Empty>
          )}
        </Panel>
      </div>
      <div className="two-col">
        <Panel title={mode === 'prolog' ? 'Inference outcome' : 'Inference trace'}>
          {data && (
            <div className="metric-row">
              <div>
                <small>Compute</small>
                <strong>{data.compute_ms?.toFixed(2)} ms</strong>
              </div>
              <div>
                <small>{mode === 'prolog' ? 'Conclusions' : 'Rules applied'}</small>
                <strong>{data.conclusion_count ?? data.rule_count}</strong>
              </div>
            </div>
          )}
          {mode === 'prolog' ? (
            <p className="inspector-note">
              The recommendation combines severity priority with equipment and recursive route
              eligibility. The result table lists the reason attached to each binding.
            </p>
          ) : (
            <>
              <Playback playback={playback} events={data?.trace} />
              <TraceDetails trace={data?.trace?.[playback.index]} />
            </>
          )}
        </Panel>
        {mode === 'prolog' ? (
          <Panel title="Expert Prolog rules" extra={<span className="badge">expert.pl</span>}>
            {data?.source ? (
              <pre className="plain-code">{data.source}</pre>
            ) : (
              <Empty>Run inference to load the rules.</Empty>
            )}
          </Panel>
        ) : (
          <CodeInspector
            algorithm={mode === 'backward' ? 'backward_chaining' : 'forward_chaining'}
            trace={data?.trace?.[playback.index]}
          />
        )}
      </div>
    </>
  );
}

export function Analytics({ state }: { state: Simulation | null }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  function refresh() {
    api<Report[]>('reports')
      .then(setReports)
      .catch((e) => setError(e.message));
  }
  useEffect(() => {
    api<Report[]>('reports')
      .then(setReports)
      .catch((e) => setError(e.message));
  }, []);
  const missions = reports
    .filter((item) => item.kind === 'mission')
    .map((item) => item.result as Simulation);
  const completed = missions.filter(
    (item) => item.stats.victims > 0 && item.stats.victims === item.stats.rescued,
  ).length;
  const selected = reports.filter((item) => filter === 'all' || filter === item.kind);
  const experiments = reports
    .filter((item) => item.kind === 'search')
    .flatMap((item) => item.result as Search[])
    .slice(0, 20);
  return (
    <>
      <Heading title="Mission Analytics">
        Review simulated mission outcomes and measured algorithm results.
      </Heading>
      <div className="panel-actions toolbar">
        <Button onClick={refresh}>Refresh results</Button>
        <Button onClick={() => download('rescueroute-reports.json', reports)}>Export JSON</Button>
        <ExportLink href="/api/reports.csv">Export CSV</ExportLink>
      </div>
      <ErrorNote error={error} />
      <div className="mission-strip">
        <div>
          <small>Saved missions</small>
          <strong>{missions.length}</strong>
        </div>
        <div>
          <small>Full rescues</small>
          <strong>{completed}</strong>
        </div>
        <div>
          <small>Incomplete rescues</small>
          <strong>{missions.length - completed}</strong>
        </div>
        <div>
          <small>Victims delivered</small>
          <strong>{missions.reduce((total, mission) => total + mission.stats.rescued, 0)}</strong>
        </div>
      </div>
      <div className="two-col">
        <Panel title="Recent pathfinding performance">
          {experiments.length ? (
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={experiments}>
                  <CartesianGrid stroke="#cddbd4" />
                  <XAxis dataKey="algorithm" stroke="#526b76" />
                  <YAxis stroke="#526b76" />
                  <Tooltip />
                  <Line dataKey="compute_ms" stroke="#ff790e" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty>Run a search experiment to collect computation timings.</Empty>
          )}
        </Panel>
        <Panel title="Current mission incidents">
          <Events
            events={state?.events.filter((ev) => ev.event === 'incident' || ev.event === 'replan') ?? []}
          />
        </Panel>
      </div>
      <Panel
        title="Report history"
        extra={
          <select aria-label="Report type" value={filter} onChange={(e) => setFilter(e.target.value)}>
            {['all', 'mission', 'search', 'optimization', 'allocation'].map((kind) => (
              <option key={kind}>{kind}</option>
            ))}
          </select>
        }
      >
        {selected.length ? (
          <div className="report-list">
            {selected.map(({ kind, created, result }, i) => (
              <details key={i} className="disclosure">
                <summary>
                  {kind} · {created} UTC
                </summary>
                {Array.isArray(result) ? (
                  <DataTable
                    rows={result.map((row) => ({
                      algorithm: row.algorithm,
                      cost: row.path_cost,
                      expanded: row.expanded,
                      compute_ms: row.compute_ms.toFixed(3),
                    }))}
                  />
                ) : kind === 'mission' ? (
                  <>
                    <DataTable rows={[(result as Simulation).stats]} />
                    <p className="inspector-note">
                      {(result as Simulation).name} · {(result as Simulation).tick} simulation ticks
                    </p>
                  </>
                ) : (
                  <pre className="plain-code">{JSON.stringify(result, null, 2)}</pre>
                )}
              </details>
            ))}
          </div>
        ) : (
          <Empty>No recorded results for this view.</Empty>
        )}
      </Panel>
    </>
  );
}
