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
            if candidate < best.get(neighbor, float("inf")):
                best[neighbor], parent[neighbor] = candidate, node
                run.remember(neighbor, edge)
                heappush(frontier, (candidate, next(order), neighbor))
                if run.trace.enabled:
                    run.trace.emit(
                        "relax",
                        current_node=node,
                        neighbor=neighbor,
                        **({"edge_id": edge} if edge is not None else {}),
                        g=candidate,
                        frontier=frontier[:40],
                        frontier_size=len(frontier),
                    )
        run.measure_frontier(frontier)
    return run.finish()
