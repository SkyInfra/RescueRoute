"""A* prioritizes accumulated cost plus the environment’s admissible estimate."""

from heapq import heappop, heappush
from itertools import count

from .common import reconstruct


def manhattan(point, goal, minimum_cost):
    return (abs(point[0] - goal[0]) + abs(point[1] - goal[1])) * minimum_cost


def astar(city, start, goal, run, **_):
    order = count()
    initial_h = run.heuristic(start, goal)
    frontier = [(initial_h, initial_h, next(order), 0, start)]
    best = {start: 0}
    parent = {start: None}
    run.measure_frontier(frontier)
    while frontier:
        f, h, _, g, node = heappop(frontier)
        if g != best[node]:
            continue
        run.expand(node, frontier, g=g, h=h, f=f, parent=parent[node])
        if node == goal:
            return run.finish(reconstruct(parent, goal))
        for neighbor, edge, movement_cost in run.transitions(node):
            candidate = g + movement_cost
            incumbent = best.get(neighbor)
            if incumbent is None or candidate < incumbent:
                h = run.heuristic(neighbor, goal)
                f = candidate + h
                best[neighbor], parent[neighbor] = candidate, node
                run.remember(neighbor, edge)
                heappush(frontier, (f, h, next(order), candidate, neighbor))
                if run.trace.captures("relax"):
                    run.operation(
                        "relax",
                        current_node=node,
                        neighbor=neighbor,
                        **({"edge_id": edge} if edge is not None else {}),
                        g=candidate,
                        movement_cost=movement_cost,
                        previous_cost=incumbent,
                        h=h,
                        f=f,
                        frontier=frontier[:40],
                        frontier_size=len(frontier),
                    )
            elif (
                run.network is not None and run.trace.enabled and len(run.trace.events) < run.trace.limit
            ):
                run.operation(
                    "reject",
                    current_node=node,
                    neighbor=neighbor,
                    edge_id=edge,
                    movement_cost=movement_cost,
                    g=candidate,
                    previous_cost=incumbent,
                    frontier_size=len(frontier),
                    reason="The existing path to this intersection costs less or the same.",
                    h=run.heuristic(neighbor, goal),
                    f=candidate + run.heuristic(neighbor, goal),
                )
        run.measure_frontier(frontier)
    return run.finish()
