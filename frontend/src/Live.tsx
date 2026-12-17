import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Map,
  Pause,
  Play,
  Radio,
  RotateCcw,
  SkipForward,
  Square,
} from 'lucide-react';
import { api } from './api';
import { CityMap } from './CityMap';
import { Button } from './components/ui/button';
import { AlgorithmSelect, traceFrontier } from './SearchPages';
import type { Incident, Point, Preset, Scenario, Search, Simulation } from './types';
import {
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

export function Live({
  state,
  setState,
  presets,
}: {
  state: Simulation | null;
  setState: (state: Simulation) => void;
  presets: Preset[];
}) {
  const [id, setId] = useState('complete');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showRoutes, setRoutes] = useState(true);
  const [showSearch, setSearch] = useState(true);
  const [position, setPosition] = useState<Point>([4, 5]);
  const [incident, setIncident] = useState<Incident['kind']>('blockage');
  const [trace, setTrace] = useState<Search | null>(null);
  const playback = usePlayback(trace?.trace?.length ?? 0);
  const frame = trace?.trace?.[playback.index];
  const visited = trace?.trace?.slice(0, playback.index + 1).findLast((event) => event.visited)?.visited;
  async function command(action: string, extra: Record<string, unknown> = {}) {
    setError('');
    setBusy(true);
    try {
      const scenario = action === 'load' ? await api<Scenario>(`scenarios/${id}`) : undefined;
      const response = await api<Simulation>('simulation', { action, scenario, ...extra });
      setState(response);
      if (action === 'load' || action === 'reset') setTrace(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function createIncident() {
    setError('');
    try {
      setState(await api<Simulation>('incidents', { kind: incident, position, tick: state?.tick ?? 0 }));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function inspect() {
    try {
      setTrace((await api<Simulation>('simulation')).last_search);
      playback.setIndex(0);
      playback.setPlaying(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <div className="title-row">
        <div>
          <div className="eyebrow">
            <span /> OPERATIONS
          </div>
          <h1>Live Rescue Simulation</h1>
          <p>
            Dispatch units, change city conditions, and observe routing decisions as the mission unfolds.
          </p>
        </div>
        <span className="badge orange-badge">
          <Radio size={15} />
          {state?.state ?? 'offline'}
        </span>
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
      <div className="workspace-grid">
        <Panel
          title={state?.name ?? 'City map'}
          icon={<Map size={17} />}
          extra={<span className="badge">City operations</span>}
        >
          {state ? (
            <CityMap
              grid={state.grid}
              vehicles={state.vehicles}
              victims={state.victims}
              paths={
                showRoutes ? state.vehicles.map((unit) => [unit.position, ...(unit.route ?? [])]) : []
              }
              selected={position}
              onSelect={setPosition}
              visited={showSearch ? visited : undefined}
              frontier={showSearch ? traceFrontier(frame) : []}
              current={showSearch ? frame?.current_node : undefined}
            />
          ) : (
            <Empty>Connecting to the simulation…</Empty>
          )}
          <Legend search={showSearch} />
          <div className="panel-actions">
            <Button
              variant="primary"
              disabled={busy || !state || !['ready', 'paused', 'running'].includes(state.state)}
              onClick={() =>
                command(
                  state?.state === 'running' ? 'pause' : state?.state === 'paused' ? 'resume' : 'start',
                )
              }
            >
              {state?.state === 'running' ? <Pause size={15} /> : <Play size={15} />}{' '}
              {state?.state === 'running'
                ? 'Pause'
                : state?.state === 'paused'
                  ? 'Resume'
                  : 'Start mission'}
            </Button>
            <Button
              disabled={busy || !state || !['ready', 'paused'].includes(state.state)}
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
        </Panel>
        <Panel title="Mission controls" icon={<Radio size={17} />}>
          <div className="form-stack">
            <ScenarioSelect presets={presets} value={id} onChange={setId} />
            <Button disabled={busy} onClick={() => command('load')}>
              Load / restart scenario
            </Button>
            <AlgorithmSelect
              value={state?.algorithm ?? 'astar'}
              onChange={(algorithm) => command('configure', { algorithm })}
            />
            <label className="field">
              Simulation speed
              <select
                value={state?.speed ?? 1}
                onChange={(e) => command('configure', { speed: +e.target.value })}
              >
                {[1, 2, 3, 4, 5].map((speed) => (
                  <option key={speed} value={speed}>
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
            <hr />
            <label className="field">
              Incident type
              <select value={incident} onChange={(e) => setIncident(e.target.value as Incident['kind'])}>
                {['blockage', 'fire', 'earthquake', 'flood', 'collapse'].map((kind) => (
                  <option key={kind}>{kind}</option>
                ))}
              </select>
            </label>
            <Coordinates label="Incident cell" value={position} onChange={setPosition} />
            <Button onClick={createIncident} disabled={!state}>
              <AlertTriangle size={15} />
              Add incident
            </Button>
            {error && (
              <p className="inline-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </Panel>
      </div>
      <div className="two-col">
        <Panel
          title="Execution trace"
          icon={<Activity size={17} />}
          extra={
            <Button onClick={inspect} disabled={!state?.last_search}>
              Inspect latest route
            </Button>
          }
        >
          {state?.last_search && <SearchMetrics result={state.last_search} />}
          <Playback playback={playback} events={trace?.trace} />
          <TraceDetails trace={frame} />
        </Panel>
        <Panel title="Mission event timeline">
          <Events events={state?.events ?? []} limit={15} />
        </Panel>
      </div>
    </>
  );
}
