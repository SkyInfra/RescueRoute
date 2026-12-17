"""Depth-first search using an explicit stack of suspended branches."""

from .common import reconstruct


def dfs(city, start, goal, run, **_):
    stack = [(start, iter(city.neighbors(start)))]
    parent = {start: None}
    run.expand(start, [start], parent=None)
    while stack:
        node, neighbors = stack[-1]
        if node == goal:
            return run.finish(reconstruct(parent, goal))
        neighbor = next(neighbors, None)
        if neighbor is None:
            stack.pop()
            run.trace.emit("backtrack", current_node=node, frontier=[point for point, _ in stack][-40:])
        elif neighbor not in parent:
            parent[neighbor] = node
            stack.append((neighbor, iter(city.neighbors(neighbor))))
            run.expand(neighbor, [point for point, _ in stack], parent=node)
    return run.finish()
