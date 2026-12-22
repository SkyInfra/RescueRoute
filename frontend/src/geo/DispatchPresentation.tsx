import { useEffect, useRef, useState } from 'react';
import { algorithmName, distance, duration, label, metric } from './model';
import { RouteComparison, type Comparison } from './AutonomousRoutes';
import type { AutonomousRun, Responder } from './Autonomous';
import type { Exploration } from './AutonomousExploration';

type Phase = 'analysis' | 'exploration' | 'comparison' | 'decision';
const headings = {
  analysis: 'Emergency analysis',
  exploration: 'Algorithm exploration',
  comparison: 'Algorithm comparison',
  decision: 'AI decision',
};

export function usePresentation(id?: string) {
  const [current, setCurrent] = useState<{ id: string; phase: Phase }>();
  const [automatic, setAutomatic] = useState(true);
  const [rate, setRate] = useState(1);
  const phase = id && current?.id === id ? current.phase : 'analysis';
  return {
    phase,
    automatic,
    setAutomatic,
    rate,
    setRate,
    advance: (next: Phase) => {
      if (id) setCurrent({ id, phase: next });
    },
  };
}

type Props = {
  run: AutonomousRun;
  responder: Responder;
  plan: Comparison;
  playback: Exploration;
  sequence: ReturnType<typeof usePresentation>;
  release: () => void;
  cancel: () => void;
  busy: boolean;
  error: string;
  inspect: React.ComponentProps<typeof RouteComparison>['inspect'];
};

export function DispatchPresentation({
  run,
  responder,
  plan,
  playback,
  sequence,
  release,
  cancel,
  busy,
  error,
  inspect,
}: Props) {
  const { phase, advance, automatic, setAutomatic, rate, setRate } = sequence;
  const { last, shown, move, replaying, traces, layers } = playback;
  const selected = plan.selected;
  const transport = plan.phase === 'transport';
  const replan = plan.kind === 'replan';
  const stage = transport ? 'Hospital transport' : 'Emergency response';
  const latest = useRef({ release, advance });
  latest.current = { release, advance };
  const finished = !!traces && !playback.error && shown >= last;
  useEffect(() => {
    if (phase === 'exploration') {
      if (finished) latest.current.advance('comparison');
      return;
    }
    if (!automatic || busy || error) return;
    const timer = window.setTimeout(
      () => {
        if (phase === 'decision') latest.current.release();
        else latest.current.advance(phase === 'analysis' ? 'exploration' : 'decision');
      },
      phase === 'analysis' ? 2600 : 3500,
    );
    return () => window.clearTimeout(timer);
  }, [phase, automatic, busy, error, finished]);
  function replay() {
    move(0, true);
    advance('exploration');
  }
  return (
    <section
      className="dispatch-panel demo-sequence"
      aria-label="Demonstration Mode"
      data-phase={phase}
      data-calculation={plan.id}
    >
      <div className="incident-brief">
        <strong>
          {replan ? 'Replanning · ' : ''}
          {stage} · {label(responder.id)}
        </strong>
        <p>
          {transport && !replan ? 'Patient picked up. ' : ''}
          {transport ? responder.hospital?.name : 'Reported emergency'} · Vehicle stationary
        </p>
        <label>
          <input type="checkbox" checked={automatic} onChange={(e) => setAutomatic(e.target.checked)} />{' '}
          Automatic demonstration
        </label>
      </div>
      <h2 aria-live="polite">{headings[phase]}</h2>
      {plan.start && plan.start === plan.goal && !plan.prefix_edge && (
        <p>The responder is already at the destination. No road travel is needed.</p>
      )}
      {error && <p role="alert">{error}</p>}
      {phase === 'analysis' && (
        <>
          <div className="dispatch-card">
            <strong>
              {label(run.report.category)} · {run.analysis?.requirements?.severity} priority
            </strong>
            <p>{run.analysis?.facts?.map(label).join(' · ')}</p>
            {run.responders?.map((item) => (
              <p key={item.id}>
                {label(item.capability)} → {label(item.type)} · {label(item.id)}
              </p>
            ))}
            <p>{run.timeline.find((item) => item.agent === 'Resource allocation')?.reason}</p>
            {replan && (
              <p>Checking a replacement after a road change on {responder.replans.at(-1)?.edge}.</p>
            )}
          </div>
          <button className="primary" onClick={replay}>
            Start exploration
          </button>
        </>
      )}
      {phase === 'exploration' && (
        <>
          <p>
            Recorded playback · Python calculations finished.{' '}
            {last ? Math.min(last, shown + 1) + ' / ' + last + ' steps' : ''}
          </p>
          <div className="actions trace-controls">
            <button disabled={!last} onClick={() => move(shown, !replaying)}>
              {replaying ? 'Pause' : shown ? 'Resume' : 'Play'}
            </button>
            <button disabled={!shown} onClick={() => move(shown - 1)}>
              Previous step
            </button>
            <button disabled={!last} onClick={() => move(shown + 1)}>
              Next step
            </button>
            <button onClick={() => advance('comparison')}>Skip exploration</button>
            <label>
              Playback speed{' '}
              <select value={rate} onChange={(e) => setRate(Number(e.target.value))}>
                {[0.5, 1, 2, 4].map((value) => (
                  <option key={value} value={value}>
                    {value}×
                  </option>
                ))}
              </select>
            </label>
          </div>
          {playback.error && (
            <p role="alert">
              {playback.error}
              <button onClick={playback.retry}>Reload trace</button>
            </p>
          )}
          <dl className="search-statuses">
            {layers.map(({ algorithm, frame, visited }) => {
              const count = traces?.[algorithm]?.length ?? 0;
              return (
                <div key={algorithm} data-search={algorithm} data-operation={frame?.event}>
                  <dt>
                    <strong>{algorithmName[algorithm]}</strong>
                    {count
                      ? Math.min(shown + 1, count) + ' / ' + count
                      : traces
                        ? 'No recorded steps'
                        : 'Loading'}
                  </dt>
                  <dd>
                    {frame && (
                      <>
                        {label(frame.event)} · {frame.current_node} · {visited.length} visited in replay
                        {typeof frame.expanded === 'number' && ' · ' + frame.expanded + ' expanded'}
                        {typeof frame.frontier_size === 'number' &&
                          ' · ' + frame.frontier_size + ' frontier'}
                        {frame.g != null && ' · g ' + metric(frame.g)}
                        {frame.depth != null && ' · depth ' + frame.depth}
                      </>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </>
      )}
      {phase === 'comparison' && (
        <>
          <button className="primary" onClick={() => advance('decision')}>
            Show AI decision
          </button>
          <RouteComparison
            title="Candidate routes"
            comparison={{ ...plan, selected: null, reason: undefined, ties: undefined }}
            inspect={inspect}
          />
        </>
      )}
      {phase === 'decision' && (
        <>
          {selected ? (
            <div className="selected-route-result" aria-label="AI selected route">
              <h3>
                {algorithmName[selected.algorithm]} · {selected.path_length} road segments
              </h3>
              <p>
                {plan.start} → {plan.goal}
              </p>
              <p>
                {distance(selected.distance_m)} · {duration(selected.travel_seconds)} ETA ·{' '}
                {metric(selected.path_cost)} {selected.cost_unit} objective
              </p>
              <p>{plan.reason}</p>
              {plan.prefix_edge && (
                <p>
                  Search begins after the occupied segment. Remaining trip including that segment ·{' '}
                  {distance(responder.motion.remaining.distance_m)} ·{' '}
                  {duration(responder.motion.remaining.travel_seconds)}
                </p>
              )}
              {!!plan.ties?.length && plan.ties.length > 1 && (
                <p>Equal cost · {plan.ties.map((method) => algorithmName[method]).join(', ')}</p>
              )}
              {plan.routes
                .filter(
                  (row) =>
                    row.status === 'found' &&
                    row.algorithm !== selected.algorithm &&
                    row.travel_seconds != null,
                )
                .map((row) => {
                  const saving = row.travel_seconds! - selected.travel_seconds;
                  return (
                    <p key={row.algorithm}>
                      {algorithmName[row.algorithm]} · {metric(Math.abs(saving))} s{' '}
                      {saving < 0 ? 'longer on selected route' : 'saved'}
                    </p>
                  );
                })}
            </div>
          ) : (
            <p>Vehicle blocked. {plan.reason}</p>
          )}
          <button className="primary" disabled={busy} onClick={release}>
            {selected ? 'Continue to dispatch' : 'Review blocked route'}
          </button>
        </>
      )}
      {phase !== 'analysis' && (
        <button disabled={busy || !last} onClick={replay}>
          Replay exploration
        </button>
      )}
      <button disabled={busy} onClick={cancel}>
        Emergency stop
      </button>
    </section>
  );
}
