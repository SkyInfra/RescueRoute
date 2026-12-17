"""A* prioritizes path cost plus admissible Manhattan cost."""

from heapq import heappop, heappush
from itertools import count

from .common import reconstruct


def manhattan(point, goal, minimum_cost):
    return (abs(point[0] - goal[0]) + abs(point[1] - goal[1])) * minimum_cost


def astar(city, start, goal, run, **_):
    order = count()
    initial_h = manhattan(start, goal, city.minimum)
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
        for neighbor in city.neighbors(node):
            candidate = g + city.cost(neighbor)
            if candidate < best.get(neighbor, float("inf")):
                h = manhattan(neighbor, goal, city.minimum)
                f = candidate + h
                best[neighbor], parent[neighbor] = candidate, node
                heappush(frontier, (f, h, next(order), candidate, neighbor))
                if run.trace.enabled:
                    run.trace.emit(
                        "relax",
                        current_node=node,
                        neighbor=neighbor,
                        g=candidate,
                        h=h,
                        f=f,
                        frontier=frontier[:40],
                        frontier_size=len(frontier),
                    )
        run.measure_frontier(frontier)
    return run.finish()
