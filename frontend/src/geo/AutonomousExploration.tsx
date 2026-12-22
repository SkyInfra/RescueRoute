import { useEffect, useState, type ReactNode } from 'react';
import { routeColors, searchStatuses, type Comparison } from './AutonomousRoutes';
import { algorithmName, geoApi, label, metric, type Algorithm, type Event } from './model';

const methods: Algorithm[] = ['bfs', 'dfs', 'ids', 'ucs', 'astar'];
const structures = {
  bfs: 'FIFO queue',
  dfs: 'Branch stack',
  ids: 'Depth-limited branch stack',
  ucs: 'Priority queue by g',
  astar: 'Priority queue by f',
};
type Mode = 'combined' | 'individual' | 'side';
type Traces = Partial<Record<Algorithm, Event[]>>;
export type ExplorationLayer = {
  algorithm: Algorithm;
  frame?: Event;
  visited: string[];
  roads: string[];
  frontier: string[];
  route: string[];
};

function frontierNode(entry: unknown) {
  const node = Array.isArray(entry) ? entry.at(-1) : entry;
  return typeof node === 'string' ? node : '';
}

function mapLayer(
  algorithm: Algorithm,
  trace: Event[],
  step: number,
  route: string[],
): ExplorationLayer {
  const frame = trace[step];
  const visited = new Set<string>();
  const roads = new Set<string>();
  let frontier: string[] = [];
  for (const event of trace.slice(0, step + 1)) {
    if (event.event === 'iteration') {
      visited.clear();
      roads.clear();
    }
    if (event.event === 'expand_node' && event.current_node) visited.add(event.current_node);
    if (['expand_node', 'discover', 'relax'].includes(event.event) && event.edge_id)
      roads.add(event.edge_id);
    if (event.frontier) frontier = event.frontier.map(frontierNode).filter(Boolean);
  }
  return { algorithm, frame, visited: [...visited], roads: [...roads], frontier, route };
}

export function useAutonomousExploration(
  mission: string | undefined,
  comparison?: Comparison,
  presentationRate?: number,
  review = false,
) {
  const [mode, setMode] = useState<Mode>('combined');
  const [method, setMethod] = useState<Algorithm>('bfs');
  const [second, setSecond] = useState<Algorithm>('astar');
  const [visible, setVisible] = useState(true);
  const [speed, setSpeed] = useState(8);
  const id = comparison?.id;
  const finished = comparison?.routes
    .filter((row) => !['waiting', 'computing'].includes(row.status))
    .map((row) => row.run_id ?? row.algorithm)
    .join(',');
  const [loaded, setLoaded] = useState<{ key: string; traces: Traces; error?: string }>();
  const [retry, setRetry] = useState(0);
  const playbackKey = [mission, id, review].join('/');
  const [clock, setClock] = useState({ key: playbackKey, step: 0, playing: true });
  const key = [mission, id, finished].join('/');
  const archive = loaded?.key === key ? loaded : undefined;
  const traces = archive?.traces;
  const presenting = presentationRate !== undefined;
  const selected =
    presenting || mode === 'combined' ? methods : mode === 'side' ? [method, second] : [method];
  const last = Math.max(0, ...selected.map((algorithm) => traces?.[algorithm]?.length ?? 0));
  const playback =
    clock.key === playbackKey ? clock : { key: playbackKey, step: review ? last : 0, playing: !review };
  const shown = Math.min(playback.step, last);
  const enabled = presenting ? presentationRate > 0 : visible;
  const replaying = enabled && playback.playing && shown < last;
  const interval =
    presenting && presentationRate > 0 ? 8000 / (Math.max(1, last) * presentationRate) : 1000 / speed;
  useEffect(() => {
    if (!mission || !id || !finished) return;
    let stale = false;
    geoApi<Traces>(`autonomous/${mission}/comparisons/${id}`)
      .then((value) => {
        if (!stale) setLoaded({ key, traces: value });
      })
      .catch((error: Error) => {
        if (!stale) setLoaded({ key, traces: {}, error: error.message });
      });
    return () => {
      stale = true;
    };
  }, [mission, id, finished, key, retry]);
  useEffect(() => {
    if (!replaying) return;
    const timer = window.setTimeout(
      () => setClock({ key: playbackKey, step: shown + 1, playing: true }),
      interval,
    );
    return () => window.clearTimeout(timer);
  }, [playbackKey, replaying, shown, interval]);

  const layers =
    enabled && id
      ? selected.map((algorithm) => {
          const trace = traces?.[algorithm] ?? [];
          const row = comparison?.routes.find((item) => item.algorithm === algorithm);
          const route = shown >= trace.length && row?.status === 'found' ? (row.edge_ids ?? []) : [];
          return mapLayer(algorithm, trace, Math.min(shown, trace.length - 1), route);
        })
      : [];
  const move = (step: number, playing = false) =>
    setClock({ key: playbackKey, step: Math.max(0, Math.min(last, step)), playing });
  return {
    mode,
    setMode,
    method,
    setMethod,
    second,
    setSecond,
    visible,
    setVisible,
    speed,
    setSpeed,
    layers,
    shown,
    last,
    move,
    replaying,
    traces,
    comparison,
    error: archive?.error,
    retry: () => setRetry((count) => count + 1),
    reset: () => {
      setMode('combined');
      setMethod('bfs');
      setSecond('astar');
      setVisible(true);
      setSpeed(8);
      setClock({ key: '', step: 0, playing: true });
    },
  };
}

export type Exploration = ReturnType<typeof useAutonomousExploration>;

function operation(frame: Event | undefined, algorithm: Algorithm) {
  if (!frame) return '—';
  if (frame.event === 'expand_node') {
    return {
      bfs: 'Dequeue and expand',
      dfs: 'Push and expand',
      ids: 'Expand depth-limited branch',
      ucs: 'Pop lowest g and expand',
      astar: 'Pop lowest f and expand',
    }[algorithm];
  }
  if (frame.event === 'discover') return 'Enqueue discovered intersection';
  if (frame.event === 'relax') return 'Push lower-cost candidate';
  if (frame.event === 'backtrack') return 'Pop branch and backtrack';
  if (frame.event === 'iteration') return 'Start a new depth pass';
  if (frame.event === 'cutoff') return 'Cut off at depth limit';
  if (frame.event === 'reject') return 'Reject connection';
  return label(frame.event);
}

export function AutonomousExploration({
  state,
  inspect,
  archive,
}: {
  state: Exploration;
  inspect: (source: string, frame?: Event) => void;
  archive?: ReactNode;
}) {
  const { comparison, shown, last, traces, move, replaying, mode, method, second } = state;
  const focus = mode === 'side' ? [method, second] : [method];
  return (
    <section
      className="dispatch-card autonomous-exploration"
      aria-label="Geographical search exploration"
    >
      <h2>Geographical search exploration</h2>
      <p>
        Python computes automatically. The map replays recorded steps while vehicles continue moving.
      </p>
      <p>
        Rings mark current nodes. Dots mark visited and frontier nodes. Magenta dashes mark a rejected
        road.
      </p>
      {comparison?.start && comparison.goal && (
        <p className="search-endpoints">
          <span title={comparison.start}>A · {comparison.start}</span>
          <span title={comparison.goal}>B · {comparison.goal}</span>
        </p>
      )}
      <div className="exploration-options">
        {archive}
        <label>
          Map mode
          <select value={mode} onChange={(event) => state.setMode(event.target.value as Mode)}>
            <option value="combined">Combined exploration</option>
            <option value="individual">Individual inspection</option>
            <option value="side">Side-by-side comparison</option>
          </select>
        </label>
        <label>
          {mode === 'side' ? 'Left algorithm' : 'Inspect algorithm'}
          <select
            value={method}
            onChange={(event) => {
              const next = event.target.value as Algorithm;
              state.setMethod(next);
              if (next === second) state.setSecond(method);
            }}
          >
            {methods.map((algorithm) => (
              <option key={algorithm} value={algorithm}>
                {algorithmName[algorithm]}
              </option>
            ))}
          </select>
        </label>
        {mode === 'side' && (
          <label>
            Right algorithm
            <select
              value={second}
              onChange={(event) => state.setSecond(event.target.value as Algorithm)}
            >
              {methods
                .filter((algorithm) => algorithm !== method)
                .map((algorithm) => (
                  <option key={algorithm} value={algorithm}>
                    {algorithmName[algorithm]}
                  </option>
                ))}
            </select>
          </label>
        )}
        <label>
          Playback speed
          <select value={state.speed} onChange={(event) => state.setSpeed(Number(event.target.value))}>
            {[2, 4, 8, 16, 32].map((speed) => (
              <option key={speed} value={speed}>
                {speed} recorded steps/s
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="actions trace-controls">
        <button
          disabled={!last || (shown >= last && !replaying)}
          onClick={() => move(shown, !replaying)}
        >
          {replaying ? 'Pause trace' : shown > 0 ? 'Resume trace' : 'Play trace'}
        </button>
        <button disabled={!shown} onClick={() => move(shown - 1)}>
          Previous step
        </button>
        <button disabled={!last || shown >= last} onClick={() => move(shown + 1)}>
          Next step
        </button>
        <button
          disabled={!last}
          onClick={() => {
            state.setVisible(true);
            move(0, true);
          }}
        >
          Replay trace
        </button>
        <button aria-pressed={state.visible} onClick={() => state.setVisible(!state.visible)}>
          Exploration layers · {state.visible ? 'Hide Exploration' : 'Show Exploration'}
        </button>
      </div>
      {state.error && (
        <p role="status">
          {state.error} <button onClick={state.retry}>Reload trace</button>
        </p>
      )}
      {last > 0 && (
        <p className="trace-position">
          Recorded step {Math.min(shown + 1, last)} of {last}
        </p>
      )}
      {comparison?.withoutSearch && <p>{comparison.reason}</p>}
      {!comparison?.withoutSearch && (
        <dl className="search-statuses">
          {methods.map((algorithm) => {
            const row = comparison?.routes.find((entry) => entry.algorithm === algorithm);
            const trace = traces?.[algorithm] ?? [];
            const frame = trace[Math.min(shown, trace.length - 1)];
            const status = row?.status ?? 'waiting';
            const playing = replaying && shown < trace.length;
            return (
              <div key={algorithm} data-search={algorithm} data-operation={frame?.event}>
                <dt>
                  <b style={{ color: routeColors[algorithm] }}>{algorithmName[algorithm]}</b>
                  <span>
                    {playing ? 'Replaying execution trace' : (searchStatuses[status] ?? label(status))}
                  </span>
                </dt>
                <dd>
                  Recorded playback · {trace.length} events {row?.trace_truncated && '(truncated)'} ·
                  Total search expansions · {metric(row?.expanded)}
                  <br />
                  {algorithm === 'ids' && ['execution_limit', 'depth_limit'].includes(status) && (
                    <span>
                      IDS stopped at its depth or computation limit. A longer route may exist.{' '}
                    </span>
                  )}
                  {operation(frame, algorithm)} ·{' '}
                  {metric((frame?.expanded as number | undefined) ?? row?.expanded)} expanded ·{' '}
                  {metric(frame?.frontier_size as number | undefined)} frontier
                  {frame?.depth != null && <> · Depth {frame.depth}</>}
                  {frame?.depth_limit != null && <> / limit {frame.depth_limit}</>}
                  {frame?.g != null && (
                    <>
                      {' '}
                      · g {metric(frame.g)} {row?.cost_unit}
                    </>
                  )}
                  {row?.compute_ms != null && <> · {metric(row.compute_ms)} ms compute</>}
                  {playing && status === 'found' && <> · Route found</>}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      {focus.map((algorithm) => {
        const trace = traces?.[algorithm] ?? [];
        const row = comparison?.routes.find((entry) => entry.algorithm === algorithm);
        const frame = trace[Math.min(shown, trace.length - 1)];
        return (
          frame && (
            <details key={algorithm} className="payload trace-data" open={mode !== 'combined'}>
              <summary>
                {algorithmName[algorithm]} · {structures[algorithm]}
              </summary>
              <p>
                Event {frame.step} · {operation(frame, algorithm)}
              </p>
              {frame.current_node && (
                <p>
                  Current node {frame.current_node}
                  {typeof frame.parent === 'string' && <> · Parent {frame.parent}</>}
                </p>
              )}
              {frame.neighbor && (
                <p>
                  Candidate {frame.neighbor}
                  {frame.edge_id && <> · Road {frame.edge_id}</>}
                </p>
              )}
              {typeof frame.reason === 'string' && <p>{frame.reason}</p>}
              {(frame.g != null || frame.h != null) && (
                <p>
                  g {metric(frame.g)}
                  {frame.h != null && (
                    <>
                      {' '}
                      · h {metric(frame.h)} · f {metric(frame.f)}
                    </>
                  )}{' '}
                  {row?.cost_unit}
                  {typeof frame.previous_cost === 'number' && (
                    <> · Previous g {metric(frame.previous_cost)}</>
                  )}
                </p>
              )}
              {frame.frontier && (
                <ol aria-label={structures[algorithm]}>
                  {frame.frontier.map((entry, index) => (
                    <li key={index}>
                      {frontierNode(entry)}
                      {Array.isArray(entry) && <> · priority {metric(entry[0])}</>}
                    </li>
                  ))}
                </ol>
              )}
              {row?.trace_truncated && (
                <p>
                  Bounded trace. Some events are omitted. Final metrics cover the recorded computation.
                </p>
              )}
              <button onClick={() => inspect(algorithm, frame)}>
                View {algorithmName[algorithm]} source
              </button>
            </details>
          )
        );
      })}
    </section>
  );
}
