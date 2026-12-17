import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Activity,
  ArrowDownToLine,
  Braces,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import hljs from 'highlight.js/lib/core';
import python from 'highlight.js/lib/languages/python';
import { api } from './api';
import { Button } from './components/ui/button';
import type { EventRow, Point, Preset, Search, Trace } from './types';

hljs.registerLanguage('python', python);

export function Panel({
  title,
  icon,
  extra,
  children,
  className = '',
}: {
  title: string;
  icon?: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      <header className="panel-head">
        <h2>
          {icon}
          {title}
        </h2>
        {extra}
      </header>
      {children}
    </section>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function ScenarioSelect({
  presets,
  value,
  onChange,
}: {
  presets: Preset[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <label className="field">
      Scenario
      <select aria-label="Scenario" value={value} onChange={(e) => onChange(e.target.value)}>
        {presets.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Legend({ search = false }: { search?: boolean }) {
  return (
    <div className="map-legend">
      <span>
        <i className="legend-unit" />
        Rescue unit
      </span>
      <span>
        <i className="legend-victim" />
        Victim
      </span>
      <span>
        <i className="legend-hazard" />
        Hazard
      </span>
      <span>
        <i className="legend-route" />
        Active route
      </span>
      <span>
        <i className="legend-facility" />
        Facility
      </span>
      {search && (
        <>
          <span>
            <i className="legend-expanded" /> Expanded
          </span>
          <span>
            <i className="legend-frontier" /> Frontier
          </span>
          <span>
            <i className="legend-current" /> Current cell
          </span>
        </>
      )}
    </div>
  );
}
export function Events({ events, limit = 7 }: { events: EventRow[]; limit?: number }) {
  return (
    <div className="event-list">
      {events.length ? (
        [...events]
          .reverse()
          .slice(0, limit)
          .map((ev, i) => (
            <div className="event-row" key={`${ev.tick}-${i}`}>
              <i className={`event-dot ${ev.event}`} />
              <div>
                <strong>{ev.event.replaceAll('_', ' ')}</strong>
                <p>{ev.message}</p>
              </div>
              <time>T+{String(ev.tick).padStart(3, '0')}</time>
            </div>
          ))
      ) : (
        <Empty>Mission updates appear here.</Empty>
      )}
    </div>
  );
}
export function SearchMetrics({ result }: { result: Search }) {
  return (
    <div className="metric-row">
      {[
        ['Status', result.status],
        ['Moves', result.path_length ?? '—'],
        ['Cost', result.path_cost ?? '—'],
        ['Expanded', result.expanded],
        ['Unique', result.unique],
        ['Peak frontier', result.max_frontier],
        ['Compute', `${result.compute_ms.toFixed(2)} ms`],
      ].map(([name, value]) => (
        <div key={name}>
          <small>{name}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
export function usePlayback(length: number) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const safe = Math.min(index, Math.max(0, length - 1));
  const canAdvance = safe < length - 1;
  useEffect(() => {
    if (!playing || !canAdvance) return;
    const id = window.setInterval(() => setIndex((i) => Math.min(length - 1, i + 1)), 450 / speed);
    return () => clearInterval(id);
  }, [playing, canAdvance, length, speed]);
  return {
    index: safe,
    setIndex,
    playing: playing && safe < length - 1,
    setPlaying,
    speed,
    setSpeed,
    length,
  };
}
export function Playback({
  playback,
  events,
}: {
  playback: ReturnType<typeof usePlayback>;
  events?: Trace[];
}) {
  const { index, setIndex, playing, setPlaying, speed, setSpeed, length } = playback;
  const firstEvents = new Map<string, number>();
  events?.forEach(({ event }, i) => {
    if (!firstEvents.has(event)) firstEvents.set(event, i);
  });
  return (
    <div className="playback">
      <Button
        title="Restart trace"
        aria-label="Restart trace"
        disabled={!length}
        onClick={() => {
          setPlaying(false);
          setIndex(0);
        }}
      >
        <RotateCcw size={15} />
      </Button>
      <Button
        title="Previous step"
        aria-label="Previous step"
        disabled={index === 0}
        onClick={() => {
          setPlaying(false);
          setIndex(index - 1);
        }}
      >
        <ChevronLeft size={16} />
      </Button>
      <Button
        title={playing ? 'Pause trace' : 'Play trace'}
        aria-label={playing ? 'Pause trace' : 'Play trace'}
        disabled={length < 2}
        onClick={() => {
          if (index === length - 1) setIndex(0);
          setPlaying(!playing);
        }}
      >
        {playing ? <Pause size={15} /> : <Play size={15} />}
      </Button>
      <Button
        title="Next step"
        aria-label="Next step"
        disabled={index >= length - 1}
        onClick={() => {
          setPlaying(false);
          setIndex(index + 1);
        }}
      >
        <ChevronRight size={16} />
      </Button>
      <input
        disabled={length < 2}
        aria-label="Trace timeline"
        type="range"
        min={0}
        max={Math.max(0, length - 1)}
        value={index}
        onChange={(e) => {
          setPlaying(false);
          setIndex(+e.target.value);
        }}
      />
      <span className="mono">
        {length ? index + 1 : 0}/{length}
      </span>
      <select aria-label="Playback speed" value={speed} onChange={(e) => setSpeed(+e.target.value)}>
        <option value={0.5}>0.5×</option>
        <option value={1}>1×</option>
        <option value={2}>2×</option>
        <option value={4}>4×</option>
      </select>
      {firstEvents.size > 1 && (
        <select
          aria-label="Jump to trace event"
          value=""
          onChange={(e) => {
            setPlaying(false);
            setIndex(+e.target.value);
          }}
        >
          <option value="" disabled>
            Jump to event
          </option>
          {[...firstEvents].map(([event, i]) => (
            <option key={event} value={i}>
              {event.replaceAll('_', ' ')}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
const frontierLabels: Record<string, string> = {
  bfs: 'FIFO queue',
  dfs: 'DFS stack',
  ids: 'Depth-limited stack',
  ucs: 'Priority queue by g',
  astar: 'Priority queue by f',
};
function formatFrontier(entry: unknown, algorithm: string) {
  if (!Array.isArray(entry)) return String(entry);
  if (algorithm === 'astar')
    return `(${entry[4]?.join(', ')}) · f=${entry[0]}, h=${entry[1]}, g=${entry[3]}`;
  if (algorithm === 'ucs') return `(${entry[2]?.join(', ')}) · g=${entry[0]}`;
  return `(${entry.join(', ')})`;
}
export function TraceDetails({ trace }: { trace?: Trace }) {
  return trace ? (
    <div className="trace-details">
      <div className="trace-title">
        <Activity size={15} />
        <strong>{trace.event.replaceAll('_', ' ')}</strong>
        <span>Step {trace.step}</span>
      </div>
      {(typeof trace.depth_limit === 'number' ||
        (trace.algorithm === 'ucs' && typeof trace.g === 'number')) && (
        <div className="metric-row">
          {typeof trace.depth_limit === 'number' && (
            <div>
              <small>Depth limit</small>
              <strong>{trace.depth_limit}</strong>
            </div>
          )}
          {typeof trace.depth === 'number' && (
            <div>
              <small>Current depth</small>
              <strong>{trace.depth}</strong>
            </div>
          )}
          {trace.algorithm === 'ucs' && (
            <div>
              <small>g · travelled cost</small>
              <strong>{trace.g}</strong>
            </div>
          )}
        </div>
      )}
      {typeof trace.g === 'number' && typeof trace.h === 'number' && typeof trace.f === 'number' && (
        <div className="metric-row">
          <div>
            <small>g · travelled cost</small>
            <strong>{trace.g}</strong>
          </div>
          <div>
            <small>h · estimated remainder</small>
            <strong>{trace.h}</strong>
          </div>
          <div>
            <small>f · queue priority</small>
            <strong>
              {trace.g} + {trace.h} = {trace.f}
            </strong>
          </div>
        </div>
      )}
      {trace.frontier && frontierLabels[trace.algorithm] && (
        <section className="frontier-view" aria-label={frontierLabels[trace.algorithm]}>
          <h3>
            {frontierLabels[trace.algorithm]}{' '}
            <small>· {Number(trace.frontier_size ?? trace.frontier.length)} entries</small>
          </h3>
          {trace.frontier.length ? (
            <ol>
              {trace.frontier.map((entry, i) => (
                <li key={i}>{formatFrontier(entry, trace.algorithm)}</li>
              ))}
            </ol>
          ) : (
            <p>Empty</p>
          )}
        </section>
      )}
      <details className="disclosure trace-raw" open={!trace.frontier}>
        <summary>Event data</summary>
        <pre>
          {JSON.stringify(
            Object.fromEntries(
              Object.entries(trace).filter(
                ([key]) => !['run_id', 'line', 'step', 'event', 'algorithm', 'frontier'].includes(key),
              ),
            ),
            null,
            2,
          )}
        </pre>
      </details>
    </div>
  ) : (
    <Empty>Run an algorithm to inspect its execution.</Empty>
  );
}
const notes: Record<string, string> = {
  bfs: 'A FIFO queue finds the fewest edges. Weighted travel costs can favor a different route. Time O(V+E), space O(V).',
  dfs: 'A stack follows one branch before backtracking. Paths may be longer than a breadth-first result. Time O(V+E), space O(V).',
  ids: 'Increasing depth limits find the shallowest solution within the configured budget. Time O(bᵈ), search stack O(d), plus trace storage.',
  ucs: 'A min-heap selects the lowest accumulated cost g. Positive entry costs ensure an optimal result. Time O(E log V), heap space O(E).',
  astar:
    'The heap prioritizes f = g + h. Manhattan distance multiplied by minimum cell cost is admissible and consistent. Worst-case time O(E log V), heap space O(E).',
  hill_climbing:
    'Compare all pairwise swaps and accept the best strict improvement. Stops at a local optimum or iteration limit. O(iterations × n³) with a cached leg matrix.',
  genetic_algorithm:
    'Tournament selection, order crossover, swap mutation and an elite survivor preserve permutations. Seeded runs are reproducible. The result remains a heuristic.',
  csp: 'Choose the smallest remaining domain, check remaining capacity and fuel, then backtrack on an empty domain. Worst-case time is exponential in the number of victims.',
  forward_chaining:
    'Start with known facts and repeatedly fire rules whose premises are present. Stop when no new fact can be derived.',
  backward_chaining:
    'Start from a goal and recursively prove candidate premises. The active proof branch detects cycles.',
};
export function CodeInspector({ algorithm, trace }: { algorithm: string; trace?: Trace }) {
  const [data, setData] = useState<{ source: string; file: string; function: string } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    api<{ source: string; file: string; function: string }>(`source/${algorithm}`)
      .then((value) => {
        if (active) setData(value);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [algorithm]);
  const codePane = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const pane = codePane.current;
    const activeLine = pane?.querySelector<HTMLElement>('.active-line');
    if (pane && activeLine)
      pane.scrollTop = activeLine.offsetTop - pane.clientHeight / 2 + activeLine.clientHeight / 2;
  }, [data, trace?.line]);
  const lines = data?.source.split('\n') ?? [];
  return (
    <Panel
      title="AI Code Inspector"
      icon={<Braces size={17} />}
      extra={data && <span className="badge">{data.file}</span>}
    >
      <p className="inspector-note">{notes[algorithm]}</p>
      {error ? (
        <Empty>{error}</Empty>
      ) : data ? (
        <div ref={codePane} className="code-scroll" aria-label="Python source" tabIndex={0}>
          {lines.map((line, i) => {
            const highlight = hljs.highlight(line, { language: 'python' }).value;
            return (
              <div className={trace?.line === i + 1 ? 'active-line' : ''} key={i}>
                <span>{i + 1}</span>
                <code dangerouslySetInnerHTML={{ __html: highlight || ' ' }} />
              </div>
            );
          })}
        </div>
      ) : (
        <Empty>Loading Python source…</Empty>
      )}
      {data && (
        <div className="source-foot mono">
          {data.function}() {trace && `· ${trace.event.replaceAll('_', ' ')} · line ${trace.line}`}
        </div>
      )}
    </Panel>
  );
}
export function Coordinates({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Point;
  onChange: (point: Point) => void;
}) {
  return (
    <div className="coordinates">
      <span>{label}</span>
      <input
        aria-label={`${label} X`}
        type="number"
        min={0}
        max={47}
        value={value[0]}
        onChange={(e) => onChange([+e.target.value, value[1]])}
      />
      <input
        aria-label={`${label} Y`}
        type="number"
        min={0}
        max={47}
        value={value[1]}
        onChange={(e) => onChange([value[0], +e.target.value])}
      />
    </div>
  );
}
export function DataTable({ rows }: { rows: Record<string, unknown>[] }) {
  if (!rows.length) return <Empty>No matching records.</Empty>;
  const keys = [...new Set(rows.flatMap(Object.keys))];
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {keys.map((key) => (
              <th key={key}>{key.replaceAll('_', ' ')}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {keys.map((key) => (
                <td key={key}>
                  {row[key] == null
                    ? '—'
                    : typeof row[key] === 'object'
                      ? JSON.stringify(row[key])
                      : String(row[key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function ExportLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button asChild>
      <a href={href} download>
        <ArrowDownToLine size={15} />
        {children}
      </a>
    </Button>
  );
}
