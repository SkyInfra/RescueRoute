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
            if run.trace.captures("backtrack"):
                run.operation(
                    "backtrack",
                    current_node=node,
                    frontier=[point for point, _ in stack[-40:]],
                    depth=len(stack),
                    frontier_size=len(stack),
                )
            continue
        neighbor, edge, _ = transition
        if neighbor not in parent:
            run.remember(neighbor, edge)
            parent[neighbor] = node
            stack.append((neighbor, iter(run.transitions(neighbor))))
            run.expand(neighbor, [point for point, _ in stack], parent=node, depth=len(stack) - 1)
        elif run.compact and run.trace.captures("reject"):
            run.operation(
                "reject",
                current_node=node,
                neighbor=neighbor,
                edge_id=edge,
                depth=len(stack) - 1,
                frontier_size=len(stack),
                reason="This branch already discovered the intersection.",
            )
    return run.finish()
