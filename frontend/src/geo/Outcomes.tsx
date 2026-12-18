import { algorithmName, distance, duration, label, metric, type Mission, type Route } from './model';

const outcomes: Record<string, string> = {
  found: 'Route found',
  solved: 'Assignments found',
  complete: 'Completed successfully',
  proved: 'Goal proved',
  solutions: 'Solutions found',
  unreachable: 'Destination unreachable',
  unreachable_pair: 'Locations cannot all be connected',
  blocked_endpoint: 'An endpoint is blocked',
  depth_limit: 'Depth limit reached',
  budget: 'Execution limit reached',
  execution_limit: 'Execution limit reached',
  unsatisfiable: 'Unsatisfiable constraints',
  no_solution: 'No solution found',
  no_conclusion: 'No conclusion derived',
  unproved: 'Goal could not be proved',
  cancelled: 'Cancelled',
  failed: 'Failed',
};
export function outcomeName(status: string) {
  return outcomes[status] ?? label(status);
}

export function compareConclusion(results: Route[]) {
  const found = results.filter((route) => route.status === 'found');
  if (!found.length)
    return 'None of the selected searches returned a route. Check the endpoints, closures, and search limits.';
  if (found.length === 1)
    return `Only ${algorithmName[found[0].algorithm]} returned a route with these inputs and limits.`;
  const best = (metric: (route: Route) => number) => {
    const value = Math.min(...found.map(metric));
    return {
      value,
      names: found
        .filter((route) => metric(route) === value)
        .map((route) => algorithmName[route.algorithm])
        .join(' and '),
    };
  };
  const edges = best((route) => route.path_length ?? Infinity);
  const cost = best((route) => route.path_cost ?? Infinity);
  const expanded = best((route) => route.expanded);
  return `${edges.names} used the fewest road segments (${edges.value}). ${cost.names} reached the lowest objective cost (${metric(cost.value)} ${found[0].cost_unit}). ${expanded.names} expanded the fewest intersections (${expanded.value}).`;
}

function Measure({ title, value }: { title: string; value: string }) {
  return (
    <div>
      <dt>{title}</dt>
      <dd>{value}</dd>
    </div>
  );
}
export function MissionOutcome({
  mission,
  vehicle,
  resume,
  locate,
}: {
  mission: Mission;
  vehicle: Mission;
  resume: () => void;
  locate: () => void;
}) {
  const terminal = ['complete', 'unassigned', 'unreachable', 'stopped'].includes(mission.status);
  const change = vehicle.road_change;
  const replan = vehicle.replan;
  const stage =
    vehicle.status === 'moving'
      ? vehicle.phase === 'transport'
        ? 'Transporting to hospital'
        : 'Driving to the emergency'
      : vehicle.status === 'ready'
        ? 'Ready to dispatch'
        : vehicle.status === 'held'
          ? 'New route ready for review'
          : vehicle.status === 'complete'
            ? 'Response complete'
            : vehicle.status === 'unassigned'
              ? 'No compatible responder'
              : vehicle.status === 'unreachable'
                ? 'No open route'
                : label(vehicle.status);
  return (
    <section className="run-output mission-outcome" aria-label="Mission outcome">
      <header>
        <span>{terminal ? 'MISSION RESULT' : 'MISSION STAGE'}</span>
        <span>{algorithmName[vehicle.algorithm]}</span>
      </header>
      <h2>{stage}</h2>
      {terminal && mission.fleet?.length && <p>Fleet status · {outcomeName(mission.status)}</p>}
      <p>{vehicle.events.at(-1)?.message}</p>
      <dl className="result-grid">
        <Measure title="Emergency" value={label(vehicle.incident)} />
        <Measure
          title="Assigned vehicle"
          value={vehicle.vehicle ? label(vehicle.vehicle) : 'Unassigned'}
        />
        {terminal && (
          <>
            <Measure title="Emergency intersection" value={vehicle.incident_node ?? 'Unavailable'} />
            <Measure title="Hospital" value={vehicle.hospital_name ?? 'On-site response'} />
            <Measure title="Distance traveled" value={distance(vehicle.traveled_m)} />
            <Measure title="Simulated duration" value={duration(vehicle.seconds)} />
            <Measure
              title="Planned travel estimate"
              value={
                vehicle.estimated_travel_s == null ? 'Unavailable' : duration(vehicle.estimated_travel_s)
              }
            />
            <Measure title="Replanning attempts" value={metric(vehicle.replan_count)} />
          </>
        )}
      </dl>
      {change && (
        <div className="road-outcome">
          <strong>Route recalculation</strong>
          <p>
            {change.reopened ? 'Reopened' : 'Closed'} {change.name}.{' '}
            {change.affected
              ? `${algorithmName[vehicle.algorithm]} searched the remaining network.`
              : 'The remaining route stayed unchanged.'}
          </p>
          {replan && (
            <p>
              {vehicle.status === 'unreachable'
                ? 'No open alternative. Reopen a closed road or revise the scenario and prepare another route.'
                : replan.time_delta_s == null
                  ? 'A route is available. Resume the responder when ready.'
                  : `Previous cost ${metric(replan.previous.path_cost)} → new cost ${metric(replan.replacement.path_cost)} ${replan.replacement.cost_unit ?? ''}. Distance change ${metric(replan.distance_delta_m)} m · time change ${metric(replan.time_delta_s)} s.`}
            </p>
          )}
          {vehicle.status === 'held' && (
            <button className="navy" onClick={resume}>
              Resume on new route
            </button>
          )}
        </div>
      )}
      {terminal && <button onClick={locate}>Show emergency on map</button>}
    </section>
  );
}
