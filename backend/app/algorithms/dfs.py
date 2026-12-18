"""Depth-first search using an explicit stack of suspended branches."""

from .common import reconstruct


def dfs(city, start, goal, run, **_):
    stack = [(start, iter(run.transitions(start)))]
    parent = {start: None}
    run.expand(start, [start], parent=None, depth=0)
    while stack:
        node, neighbors = stack[-1]
        if node == goal:
            return run.finish(reconstruct(parent, goal))
        transition = next(neighbors, None)
        if transition is None:
            stack.pop()
            run.trace.emit("backtrack", current_node=node, frontier=[point for point, _ in stack][-40:])
            continue
        neighbor, edge, _ = transition
        if neighbor not in parent:
            run.remember(neighbor, edge)
            parent[neighbor] = node
            stack.append((neighbor, iter(run.transitions(neighbor))))
            run.expand(neighbor, [point for point, _ in stack], parent=node, depth=len(stack) - 1)
    return run.finish()
