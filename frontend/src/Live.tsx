import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Crosshair,
  Flame,
  Map,
  Maximize,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  SkipForward,
  Square,
  Target,
  Truck,
} from 'lucide-react';
import { api } from './api';
import { CityMap } from './CityMap';
import { Button } from './components/ui/button';
import { routeOptions } from './missionCatalog';
import { AlgorithmSelect, SearchChoices, traceFrontier } from './SearchPages';
import type { Algorithm, Incident, Point, Preset, Scenario, Search, Simulation, Terrain } from './types';
import {
  CodeInspector,
  Coordinates,
  Empty,
  Events,
  Legend,
  Panel,
  Playback,
  ScenarioSelect,
  SearchMetrics,
  TraceDetails,
  usePlayback,
} from './ui';

const tools = [
  { id: 'select', label: 'Select unit', icon: Crosshair },
  { id: 'victim', label: 'Place victim', icon: Plus },
  { id: 'move', label: 'Move start', icon: Truck },
  { id: 'blockage', label: 'Roadblock', icon: AlertTriangle },
  { id: 'fire', label: 'Fire', icon: Flame },
  { id: 'cost', label: 'Edit cost', icon: Target },
] as const;
const stages = ['Setup', 'Reason & assign', 'Search', 'Route found', 'Dispatch', 'Pickup', 'Complete'];
const same = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1];

export function Live({
  state,
  setState,
  presets,
}: {
  state: Simulation | null;
  setState: (state: Simulation) => void;
  presets: Preset[];
}) {
  const requested = routeOptions().get('scenario');
  const [id, setId] = useState(requested ?? 'central');
  const launched = useRef(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showRoutes, setRoutes] = useState(true);
  const [showSearch, setSearch] = useState(true);
  const [position, setPosition] = useState<Point>([4, 5]);
  const [incident, setIncident] = useState<Incident['kind']>('blockage');
  const [trace, setTrace] = useState<Search | null>(null);
  const [plans, setPlans] = useState<Record<string, Search>>({});
  const [tool, setTool] = useState<(typeof tools)[number]['id']>('select');
  const [unit, setUnit] = useState('');
  const [follow, setFollow] = useState(false);
  const [cost, setCost] = useState(5);
  const [inspector, setInspector] = useState<'trace' | 'code' | 'explanation'>('trace');
  const mapPanel = useRef<HTMLDivElement>(null);
  const inspectorPanel = useRef<HTMLDivElement>(null);
  const codeDialog = useRef<HTMLDialogElement>(null);
  const playback = usePlayback(trace?.trace?.length ?? 0);
  const frame = trace?.trace?.[playback.index];
  const visited = trace?.trace?.slice(0, playback.index + 1).findLast((event) => event.visited)?.visited;
  const routeShown = Boolean(
    trace && (!trace.trace?.length || playback.index >= trace.trace.length - 1),
  );
  const vehicle = state?.vehicles.find((item) => item.id === unit) ?? state?.vehicles[0];
  const planning = state?.state === 'planned';
  const ready = state?.state === 'ready';
  const plannedFinish = !planning || !trace || routeShown;
  const activeAlgorithm = state?.algorithm ?? 'astar';
  const algorithmTitle = activeAlgorithm === 'astar' ? 'A*' : activeAlgorithm.toUpperCase();
  const hasPickup = state?.events.some((event) => event.event === 'pickup');
  const stage =
    state?.state === 'complete'
      ? 6
      : state?.tick
        ? hasPickup
          ? 5
          : 4
        : planning
          ? routeShown
            ? 3
            : 2
          : busy
            ? 1
            : 0;
  const beforeDispatch = Boolean(ready && !state?.tick);
  const lastHold = state?.events.findLast((event) => event.event === 'hold');
  const selectionMessage =
    tool === 'select'
      ? 'Click a rescue unit to inspect it. Drag to pan.'
      : tool === 'victim'
        ? 'Click an unoccupied traversable cell to place a simulated victim.'
        : tool === 'move'
          ? 'Click a traversable cell to move the selected unit before planning.'
          : tool === 'cost'
            ? 'Click terrain to set its movement cost for every tile of that type.'
            : `Click a road cell to introduce a ${tool === 'fire' ? 'fire' : 'road closure'}.`;

  function clearReplay() {
    setTrace(null);
    setPlans({});
    setUnit('');
    setFollow(false);
    playback.setIndex(0);
    playback.setPlaying(false);
  }
  useEffect(() => {
    if (!requested || !presets.some((p) => p.id === requested) || launched.current) return;
    launched.current = true;
    setBusy(true);
    const initialLoad = api<Scenario>(`scenarios/${requested}`).then((scenario) =>
      api<Simulation>('simulation', { action: 'load', scenario, algorithm: 'astar' }),
    );
    initialLoad
      .then(setState)
      .catch((e) => setError(e.message))
      .finally(() => setBusy(false));
  }, [requested, presets, setState]);

  async function command(action: string, extra: Record<string, unknown> = {}) {
    setBusy(true);
    setError('');
    try {
      const scenario = action === 'load' ? await api<Scenario>(`scenarios/${id}`) : undefined;
      const response = await api<Simulation>('simulation', { action, scenario, ...extra });
      setState(response);
      if (action === 'load' || action === 'reset') clearReplay();
      if (action === 'prepare') {
        const nextPlans = response.plans ?? {};
        setPlans(nextPlans);
        const first = vehicle?.id && nextPlans[vehicle.id] ? vehicle.id : Object.keys(nextPlans)[0];
        setUnit(first ?? '');
        setTrace(first ? nextPlans[first] : null);
        playback.setIndex(0);
        playback.setPlaying(true);
      }
      if (action === 'start' || action === 'step' || action === 'resume') playback.setPlaying(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function configure(algorithm: Algorithm) {
    if (planning) await command('reset', { algorithm });
    else await command('configure', { algorithm });
  }
  async function createIncident(cell = position, kind = incident) {
    if (!state || busy) return;
    setBusy(true);
    setError('');
    try {
      setState(await api<Simulation>('incidents', { kind, position: cell, tick: state.tick }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function inspect() {
    try {
      const current = await api<Simulation>('simulation');
      setPlans(current.plans ?? {});
      setTrace(
        planning && vehicle ? (current.plans?.[vehicle.id] ?? current.last_search) : current.last_search,
      );
      playback.setIndex(0);
      playback.setPlaying(false);
      setInspector('trace');
      inspectorPanel.current?.scrollIntoView({ block: 'nearest' });
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function selectCell(cell: Point) {
    setPosition(cell);
    if (!state || busy) return;
    if (tool === 'select') {
      const target = state.vehicles.find((item) => same(item.position, cell));
      if (target) {
        setUnit(target.id);
        if (planning && plans[target.id]) {
          setTrace(plans[target.id]);
          playback.setIndex(0);
          playback.setPlaying(false);
        }
      }
      return;
    }
    if (tool === 'fire' || tool === 'blockage') {
      await createIncident(cell, tool);
      return;
    }
    if (!beforeDispatch) {
      setError('Reset the mission to edit start positions, victims, or terrain costs.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const scene = await api<Scenario>('simulation/scenario');
      if (tool === 'cost') {
        const terrain: Terrain = state.grid[cell[1]][cell[0]];
        if (['blocked', 'building', 'commercial', 'water'].includes(terrain))
          throw new Error('Choose a traversable tile to edit the cost.');
        scene.costs = { ...scene.costs, [terrain]: cost };
      } else if (tool === 'victim') {
        if (scene.victims.length >= 12)
          throw new Error('This mission already contains the maximum of 12 victims.');
        let index = 1;
        while (scene.victims.some((v) => v.id === `victim_${index.toString().padStart(2, '0')}`))
          index++;
        scene.victims.push({
          id: `victim_${index.toString().padStart(2, '0')}`,
          position: cell,
          severity: 'severe',
          requires: 'medical',
          hospital: true,
        });
      } else if (vehicle) {
        scene.vehicles = scene.vehicles.map((item) =>
          item.id === vehicle.id ? { ...item, position: cell } : item,
        );
      }
      setState(
        await api<Simulation>('simulation', {
          action: 'load',
          scenario: scene,
          algorithm: activeAlgorithm,
          speed: state.speed,
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const paths = !showRoutes
    ? []
    : planning
      ? routeShown && trace
        ? [trace.path]
        : []
      : (state?.vehicles.map((item) => [item.position, ...(item.route ?? [])]) ?? []);
  const keyEvent = state?.events.findLast((event) => event.event !== 'ready');

  return (
    <>
      <div className="title-row live-title">
        <div>
          <div className="eyebrow">
            <span /> LIVE OPERATIONS
          </div>
          <h1>Live Rescue Simulation</h1>
          <p>
            {state?.description ||
              'Plan a route, release rescue units, and respond to changing conditions.'}
          </p>
        </div>
        <div className="mission-live-status">
          <span className="badge orange-badge">
            <Radio size={15} />
            {state?.state ?? 'offline'}
          </span>
          <b>T+{String(state?.tick ?? 0).padStart(3, '0')}</b>
        </div>
      </div>
      <div className="inspector-tabs mission-source">
        <Button onClick={() => codeDialog.current?.showModal()}>View Python Code</Button>
      </div>
      <dialog ref={codeDialog} className="guide-source">
        <div className="guide-source-head">
          <strong>Route planning source</strong>
          <Button onClick={() => codeDialog.current?.close()}>Close</Button>
        </div>
        <CodeInspector algorithm={trace?.algorithm ?? activeAlgorithm} trace={frame} />
      </dialog>
      <ol className="mission-stages" aria-label="Rescue stages">
        {stages.map((name, index) => (
          <li
            key={name}
            className={index === stage ? 'current' : index < stage ? 'done' : ''}
            aria-current={index === stage ? 'step' : undefined}
          >
            <span>{index < stage ? '✓' : index + 1}</span>
            {name}
          </li>
        ))}
      </ol>
      <div className="live-workspace">
        <div className="live-map-panel" ref={mapPanel}>
          <Panel
            title={state?.name ?? 'City map'}
            icon={<Map size={17} />}
            extra={
              <div className="map-header-actions">
                <span className="badge">
                  {algorithmTitle} · {stages[stage]}
                </span>
                <Button
                  title="Fullscreen"
                  onClick={() => {
                    const request = document.fullscreenElement
                      ? document.exitFullscreen()
                      : mapPanel.current?.requestFullscreen();
                    void request?.catch(() =>
                      setError('Fullscreen is unavailable in this browser window.'),
                    );
                  }}
                >
                  <Maximize size={15} />
                  Fullscreen
                </Button>
              </div>
            }
          >
            <div className="map-actionbar" aria-label="Map tools">
              {tools.map(({ id, label, icon: Icon }) => (
                <Button
                  key={id}
                  variant={tool === id ? 'primary' : 'secondary'}
                  disabled={!state || (['victim', 'move', 'cost'].includes(id) && !beforeDispatch)}
                  title={
                    ['victim', 'move', 'cost'].includes(id) && !beforeDispatch
                      ? 'Reset before changing mission setup'
                      : label
                  }
                  aria-pressed={tool === id}
                  onClick={() => setTool(id)}
                >
                  <Icon size={14} />
                  {label}
                </Button>
              ))}
              {tool === 'cost' && (
                <input
                  aria-label="Terrain cost"
                  type="number"
                  min={1}
                  max={50}
                  value={cost}
                  onChange={(e) => setCost(+e.target.value)}
                />
              )}
            </div>
            {state ? (
              <CityMap
                tall
                grid={state.grid}
                vehicles={state.vehicles}
                victims={state.victims}
                costs={state.costs}
                incidents={state.incidents}
                paths={paths}
                selected={tool === 'select' ? vehicle?.position : position}
                follow={follow ? vehicle?.id : undefined}
                onSelect={selectCell}
                visited={showSearch ? visited : undefined}
                frontier={showSearch ? traceFrontier(frame) : []}
                current={showSearch ? frame?.current_node : undefined}
                candidate={showSearch ? frame?.neighbor : undefined}
              />
            ) : (
              <Empty>Connecting to the local simulation…</Empty>
            )}
            <div className="map-caption">
              <Legend search={showSearch} />
              <span>{selectionMessage}</span>
            </div>
          </Panel>
        </div>
        <Panel title="Dispatch controls" icon={<Radio size={17} />}>
          <div className="dispatch-stack">
            <div className="dispatch-objective">
              <span>MISSION OBJECTIVE</span>
              <strong>{state?.stats.victims ?? 0} victims to locate and rescue</strong>
            </div>
            <SearchChoices value={activeAlgorithm} onChange={configure} disabled={busy || !state} />
            <Button
              id="run-demonstration"
              variant="primary"
              disabled={busy || !ready}
              title={!ready ? 'Reset before planning another mission' : undefined}
              onClick={() => command('prepare')}
            >
              <Play size={15} />
              {busy ? 'Working…' : 'Run AI'}
            </Button>
            {planning && trace && (
              <div className="live-replay">
                <strong>
                  {trace.algorithm === 'astar' ? 'A*' : trace.algorithm.toUpperCase()} ·{' '}
                  {routeShown ? 'Route ready to review' : 'Exploring the city'}
                </strong>
                <Playback playback={playback} events={trace.trace} />
                {!routeShown && (
                  <Button
                    onClick={() => {
                      playback.setPlaying(false);
                      playback.setIndex(Math.max(0, playback.length - 1));
                    }}
                  >
                    Show final route
                  </Button>
                )}
                {routeShown && <SearchMetrics result={trace} />}
              </div>
            )}
            <div className="dispatch-buttons">
              <Button
                variant={planning && routeShown ? 'primary' : 'secondary'}
                disabled={
                  busy ||
                  !state ||
                  !plannedFinish ||
                  !['ready', 'planned', 'paused', 'running'].includes(state.state)
                }
                title={!plannedFinish ? 'Finish or reveal the search replay before dispatch' : undefined}
                onClick={() =>
                  command(
                    state?.state === 'running'
                      ? 'pause'
                      : state?.state === 'paused'
                        ? 'resume'
                        : 'start',
                  )
                }
              >
                {state?.state === 'running' ? <Pause size={15} /> : <Play size={15} />}
                {state?.state === 'running'
                  ? 'Pause'
                  : state?.state === 'paused'
                    ? 'Resume'
                    : 'Start mission'}
              </Button>
              <Button
                disabled={
                  busy ||
                  !state ||
                  !plannedFinish ||
                  !['ready', 'planned', 'paused'].includes(state.state)
                }
                onClick={() => command('step')}
              >
                <SkipForward size={15} />
                Step
              </Button>
              <Button
                disabled={busy || !state || ['complete', 'stopped'].includes(state.state)}
                onClick={() => command('stop')}
              >
                <Square size={14} />
                Stop
              </Button>
              <Button disabled={busy || !state} onClick={() => command('reset')}>
                <RotateCcw size={15} />
                Reset
              </Button>
            </div>
            {vehicle && (
              <div className="selected-responder">
                <Truck size={18} />
                <div>
                  <strong>{vehicle.id.replaceAll('_', ' ')}</strong>
                  <small>
                    {vehicle.kind} ·{' '}
                    {vehicle.onboard
                      ? 'carrying victim'
                      : vehicle.tasks?.length
                        ? 'assigned'
                        : 'standing by'}
                  </small>
                </div>
                <Button aria-pressed={follow} onClick={() => setFollow(!follow)}>
                  {follow ? 'Stop following' : 'Follow'}
                </Button>
              </div>
            )}
            <div className="status-note" role="status">
              {stage === 6
                ? `${state?.stats.rescued ?? 0} of ${state?.stats.victims ?? 0} victims rescued.`
                : planning
                  ? routeShown
                    ? 'Review the calculated path, then release the units.'
                    : 'Units are stationary while the recorded search plays.'
                  : lastHold && (state?.tick ?? 0) - lastHold.tick <= 3
                    ? lastHold.message
                    : (keyEvent?.message ?? 'Choose an algorithm and run AI to plan before dispatch.')}
            </div>
            <details className="dispatch-options">
              <summary>Scenario, speed & advanced controls</summary>
              <div className="form-stack">
                <ScenarioSelect presets={presets} value={id} onChange={setId} />
                <Button disabled={busy} onClick={() => command('load')}>
                  Load / restart scenario
                </Button>
                <AlgorithmSelect value={activeAlgorithm} onChange={configure} />
                <label className="field">
                  Simulation speed
                  <select
                    value={state?.speed ?? 1}
                    onChange={(e) => command('configure', { speed: +e.target.value })}
                  >
                    {[1, 2, 3, 4, 5].map((speed) => (
                      <option value={speed} key={speed}>
                        {speed}×
                      </option>
                    ))}
                  </select>
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={showRoutes}
                    onChange={(e) => setRoutes(e.target.checked)}
                  />{' '}
                  Show planned routes
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={showSearch}
                    onChange={(e) => setSearch(e.target.checked)}
                  />{' '}
                  Show search overlay
                </label>
                <label className="field">
                  Incident type
                  <select
                    value={incident}
                    onChange={(e) => setIncident(e.target.value as Incident['kind'])}
                  >
                    {['blockage', 'fire', 'earthquake', 'flood', 'collapse'].map((kind) => (
                      <option key={kind}>{kind}</option>
                    ))}
                  </select>
                </label>
                <Coordinates label="Incident cell" value={position} onChange={setPosition} />
                <Button disabled={!state || busy} onClick={() => createIncident()}>
                  <AlertTriangle size={15} />
                  Add incident
                </Button>
              </div>
            </details>
            {error && (
              <p className="inline-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </Panel>
      </div>
      {state && (
        <div className="mission-strip">
          {Object.entries(state.stats).map(([key, value]) => (
            <div key={key}>
              <small>{key}</small>
              <strong>{value}</strong>
            </div>
          ))}
          <div>
            <small>Clock</small>
            <strong>T+{String(state.tick).padStart(3, '0')}</strong>
          </div>
        </div>
      )}
      <div className="two-col" ref={inspectorPanel}>
        <div className="stack">
          <Panel
            title="Execution trace"
            icon={<Activity size={17} />}
            extra={
              <Button onClick={inspect} disabled={!state?.last_search}>
                Inspect latest route
              </Button>
            }
          >
            <div className="inspector-tabs" aria-label="Inspector view">
              <Button
                variant={inspector === 'trace' ? 'primary' : 'secondary'}
                onClick={() => setInspector('trace')}
              >
                Execution Trace
              </Button>
              <Button
                variant={inspector === 'code' ? 'primary' : 'secondary'}
                onClick={() => setInspector('code')}
              >
                View Python Code
              </Button>
              <Button
                variant={inspector === 'explanation' ? 'primary' : 'secondary'}
                onClick={() => setInspector('explanation')}
              >
                Explanation
              </Button>
            </div>
            {inspector === 'trace' && (
              <>
                {!planning && <Playback playback={playback} events={trace?.trace} />}
                <TraceDetails trace={frame} />
              </>
            )}
            {inspector === 'explanation' && (
              <p className="inspector-note">
                {keyEvent?.message ??
                  'Run AI to use Python KB recommendations, assignment constraints and the selected route search.'}
              </p>
            )}
          </Panel>
          {inspector === 'code' && (
            <CodeInspector algorithm={trace?.algorithm ?? activeAlgorithm} trace={frame} />
          )}
        </div>
        <Panel title="Mission event timeline">
          <Events events={state?.events ?? []} limit={20} />
        </Panel>
      </div>
    </>
  );
}
