import {
  Activity,
  ArrowRight,
  Clock3,
  Flame,
  Map,
  Radio,
  ShieldCheck,
  Siren,
  Truck,
  UsersRound,
} from 'lucide-react';
import { CityMap } from './CityMap';
import { Button } from './components/ui/button';
import { Empty, Events, Legend, Panel } from './ui';
import type { Page, Simulation } from './types';

export function Dashboard({
  state,
  connected,
  navigate,
}: {
  state: Simulation | null;
  connected: boolean;
  navigate: (page: Page) => void;
}) {
  const stats = state?.stats;
  const cards = [
    {
      name: 'Victims identified',
      value: stats?.victims,
      description: `${stats?.unreachable ?? 0} unreachable`,
      icon: UsersRound,
      color: 'orange',
    },
    {
      name: 'Active incidents',
      value: stats?.incidents,
      description: 'Across the city sector',
      icon: Flame,
      color: 'red',
    },
    {
      name: 'Available units',
      value: stats?.available,
      description: `${stats?.dispatched ?? 0} currently dispatched`,
      icon: Truck,
      color: 'cyan',
    },
    {
      name: 'Victims rescued',
      value: stats?.rescued,
      description: `Of ${stats?.victims ?? 0} identified victims`,
      icon: ShieldCheck,
      color: 'green',
    },
  ];
  const progress = stats?.victims ? Math.round((100 * stats.rescued) / stats.victims) : 0;
  return (
    <>
      <div className="title-row">
        <div>
          <div className="eyebrow">
            <span /> OPERATIONS OVERVIEW
          </div>
          <h1>Command Center</h1>
          <p>Monitor incidents, rescue units, and mission progress across the city.</p>
        </div>
        <Button variant="primary" onClick={() => navigate('live')}>
          <Radio size={17} />
          Open live simulation
          <ArrowRight size={16} />
        </Button>
      </div>
      <div className="stats-grid">
        {cards.map(({ name, value, description, icon: Icon, color }) => (
          <article className="stat-card" key={name}>
            <div className="stat-top">
              <div className={`stat-icon ${color}`}>
                <Icon size={19} />
              </div>
            </div>
            <div className="stat-label">{name}</div>
            <div className="stat-value">{value ?? '—'}</div>
            <div className="stat-description">{state ? description : 'Awaiting backend'}</div>
          </article>
        ))}
      </div>
      <div className="dashboard-grid">
        <Panel
          title="City Overview"
          icon={<Map size={17} />}
          extra={
            <span className="badge">
              <i className={connected ? 'online-dot' : 'offline-dot'} />
              {connected ? 'LIVE MAP' : 'OFFLINE'}
            </span>
          }
        >
          <div className="map-meta">
            <div>
              <strong>Central District</strong>
              <span>{state?.name ?? 'Awaiting scenario'}</span>
            </div>
            <span className="mono">
              {state ? `${state.grid[0].length} × ${state.grid.length} GRID` : '—'}
            </span>
          </div>
          {state ? (
            <CityMap
              grid={state.grid}
              vehicles={state.vehicles}
              victims={state.victims}
              paths={state.vehicles.map((unit) => [unit.position, ...(unit.route ?? [])])}
            />
          ) : (
            <Empty>{connected ? 'Waiting for city data…' : 'Connecting to the local simulation…'}</Empty>
          )}
          <Legend />
        </Panel>
        <div className="dashboard-side">
          <Panel
            title="Mission Progress"
            icon={<Activity size={17} />}
            extra={<span className="badge orange-badge">{state?.state ?? 'offline'}</span>}
          >
            <div className="progress-body">
              <div
                className="progress-ring"
                style={{ background: `conic-gradient(#ff6a00 ${progress}%, #243247 0)` }}
              >
                <div>
                  <strong>{state ? `${progress}%` : '—'}</strong>
                  <small>RESCUED</small>
                </div>
              </div>
              <div>
                <strong>
                  {stats?.rescued ?? '—'} of {stats?.victims ?? '—'} victims
                </strong>
                <p>{state?.state === 'complete' ? 'Mission concluded' : 'Rescue operation progress'}</p>
              </div>
            </div>
            <div className="mission-clock">
              <span>
                <Clock3 size={15} />
                Simulation clock
              </span>
              <strong>T+{String(state?.tick ?? 0).padStart(3, '0')}</strong>
            </div>
          </Panel>
          <Panel
            title="Recent Activity"
            icon={<Siren size={16} />}
            extra={
              <button className="text-button" onClick={() => navigate('analytics')}>
                Reports <ArrowRight size={13} />
              </button>
            }
          >
            <Events events={state?.events ?? []} limit={4} />
          </Panel>
        </div>
      </div>
      <div className="dashboard-grid lower-grid">
        <Panel title="Rescue Resources" icon={<Truck size={17} />}>
          <div className="resource-list">
            {state?.vehicles.map((unit) => (
              <div key={unit.id}>
                <span className="resource-icon">
                  <Truck size={16} />
                </span>
                <div>
                  <strong>{unit.id.replace('_', ' ').toUpperCase()}</strong>
                  <p>
                    {unit.kind} · {unit.equipment.join(', ')}
                  </p>
                </div>
                <span className="badge">
                  {unit.tasks?.length ? 'dispatched' : unit.available ? 'available' : 'unavailable'}
                </span>
              </div>
            )) ?? <Empty>Waiting for resource status.</Empty>}
          </div>
        </Panel>
        <Panel
          title="Algorithm Usage"
          icon={<Activity size={17} />}
          extra={
            <button className="text-button" onClick={() => navigate('search')}>
              Open lab <ArrowRight size={13} />
            </button>
          }
        >
          {state?.searches.length ? (
            <div className="resource-list">
              {Object.entries(
                state.searches.reduce<Record<string, number>>(
                  (counts, row) => ({ ...counts, [row.algorithm]: (counts[row.algorithm] ?? 0) + 1 }),
                  {},
                ),
              ).map(([key, value]) => (
                <div key={key}>
                  <strong>{key.toUpperCase()}</strong>
                  <span className="badge">{value} runs</span>
                </div>
              ))}
            </div>
          ) : (
            <Empty>Route searches appear after dispatch.</Empty>
          )}
        </Panel>
      </div>
    </>
  );
}
