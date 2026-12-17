import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Compass,
  Play,
  PencilRuler,
  Clock3,
  Flame,
  Radio,
  ShieldCheck,
  Siren,
  Truck,
  UsersRound,
} from 'lucide-react';
import { CityMap } from './CityMap';
import { Button } from './components/ui/button';
import { Empty, Events, Legend, Panel } from './ui';
import type { Page, Scenario, Simulation } from './types';
import { api } from './api';
import { missions } from './missionCatalog';

export function Dashboard({
  state,
  connected,
  navigate,
  launch,
}: {
  state: Simulation | null;
  connected: boolean;
  navigate: (page: Page) => void;
  launch: (id: string) => void;
}) {
  const [previewId, setPreviewId] = useState('central');
  const [preview, setPreview] = useState<Scenario | null>(null);
  const [previewError, setPreviewError] = useState('');
  useEffect(() => {
    if (!connected) return;
    let active = true;
    setPreview(null);
    setPreviewError('');
    api<Scenario>(`scenarios/${previewId}`)
      .then((scene) => {
        if (active) setPreview(scene);
      })
      .catch((error) => {
        if (active) setPreviewError(error.message);
      });
    return () => {
      active = false;
    };
  }, [connected, previewId]);
  const featured = missions.find((item) => item.id === previewId) ?? missions[0];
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
      <div className="mission-hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span /> MISSION LAUNCHER
          </div>
          <h1>
            Intelligent disaster rescue simulator<span>.</span>
          </h1>
          <p>
            Plan a response, watch the AI search the streets, and dispatch units when your route is
            ready.
          </p>
          <div className="hero-actions">
            <Button variant="primary" onClick={() => launch(previewId)} disabled={!preview}>
              <Play size={16} fill="currentColor" />
              Start rescue mission
            </Button>
            <Button onClick={() => navigate('search')}>
              <Compass size={17} />
              Explore AI algorithms
            </Button>
            <Button onClick={() => navigate('editor')}>
              <PencilRuler size={16} />
              Create custom scenario
            </Button>
          </div>
          <a className="guided-link" href="#command?tour=0">
            Start guided demonstration <ArrowRight size={16} />
          </a>
        </div>
        <div className="hero-scene">
          <div className="scene-heading">
            <div>
              <small>MISSION PREVIEW</small>
              <strong>{featured.title}</strong>
            </div>
            <span>{featured.difficulty}</span>
          </div>
          {preview ? (
            <CityMap
              grid={preview.grid}
              vehicles={preview.vehicles}
              victims={preview.victims}
              costs={preview.costs}
              incidents={preview.incidents.filter((incident) => incident.tick === 0)}
            />
          ) : (
            <Empty>
              {previewError ||
                (connected ? 'Loading the city preview…' : 'Connecting to the local simulation…')}
            </Empty>
          )}
          <Legend />
        </div>
      </div>
      <div className="section-heading">
        <h2>Choose a scenario</h2>
        <span>{missions.length} mission presets</span>
      </div>
      <div className="mission-catalog">
        {missions.map((item, index) => (
          <article className={`mission-card ${previewId === item.id ? 'chosen' : ''}`} key={item.id}>
            <button
              className={`mission-art motif-${item.motif}`}
              aria-pressed={previewId === item.id}
              aria-label={`Preview ${item.title}`}
              onClick={() => setPreviewId(item.id)}
            >
              <svg viewBox="0 0 200 52" aria-hidden="true" preserveAspectRatio="none">
                <path
                  d="M0 16H200M0 40H200M38 0V52M106 0V52M163 0V52"
                  fill="none"
                  stroke="#e8ddc7"
                  strokeWidth="7"
                />
                <path
                  d="M0 16H200M0 40H200M38 0V52M106 0V52M163 0V52"
                  fill="none"
                  stroke="#5b6870"
                  strokeWidth="4"
                />
                <path
                  d={index % 2 === 0 ? 'M17 40H38V16H106V40H176' : 'M17 16H38V40H106V16H176'}
                  fill="none"
                  stroke="#ed7b48"
                  strokeWidth="2.4"
                />
                <circle
                  cx="176"
                  cy={index % 2 === 0 ? 40 : 16}
                  r="4.5"
                  fill="#c34d42"
                  stroke="#fff1ce"
                  strokeWidth="1.5"
                />
                <path
                  d="M6 3h21v7H6zM48 23h34v12H48zM115 3h27v7h-27zM171 23h20v10h-20zM117 44h25v6h-25z"
                  fill="#f1d9af"
                  opacity=".7"
                />
              </svg>
              <span>{item.difficulty}</span>
            </button>
            <div className="mission-card-copy">
              <h3>{item.title}</h3>
              <p>{item.problem}</p>
              <small>{item.methods}</small>
              <Button
                onClick={() => launch(item.id)}
                disabled={!connected}
                aria-label={`Start ${item.title}`}
              >
                Start <ArrowRight size={14} />
              </Button>
            </div>
          </article>
        ))}
      </div>
      <div className="section-heading">
        <h2>Command Center</h2>
        <Button onClick={() => navigate('live')}>
          <Radio size={16} />
          Open live simulation <ArrowRight size={15} />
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
      <div className="telemetry-grid">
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
