"""Uniform-cost search expands the lowest cumulative movement cost first."""

from heapq import heappop, heappush
from itertools import count

from .common import reconstruct


def ucs(city, start, goal, run, **_):
    order = count()
    frontier = [(0, next(order), start)]
    best = {start: 0}
    parent = {start: None}
    run.measure_frontier(frontier)
    while frontier:
        cost, _, node = heappop(frontier)
        if cost != best[node]:
            continue
        run.expand(node, frontier, g=cost, parent=parent[node])
        if node == goal:
            return run.finish(reconstruct(parent, goal))
        for neighbor, edge, movement_cost in run.transitions(node):
            candidate = cost + movement_cost
            incumbent = best.get(neighbor)
            if incumbent is None or candidate < incumbent:
                best[neighbor], parent[neighbor] = candidate, node
                run.remember(neighbor, edge)
                heappush(frontier, (candidate, next(order), neighbor))
                if run.trace.captures("relax"):
                    run.operation(
                        "relax",
                        current_node=node,
                        neighbor=neighbor,
                        **({"edge_id": edge} if edge is not None else {}),
                        g=candidate,
                        movement_cost=movement_cost,
                        previous_cost=incumbent,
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
                )
        run.measure_frontier(frontier)
    return run.finish()
