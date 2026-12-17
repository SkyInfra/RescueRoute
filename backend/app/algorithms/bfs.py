"""Find a minimum-edge path with a first-in, first-out queue."""

from collections import deque

from .common import reconstruct


def bfs(city, start, goal, run, **_):
    queue = deque([start])
    parent = {start: None}
    depth = {start: 0}
    run.measure_frontier(queue)
    while queue:
        node = queue.popleft()
        run.expand(node, queue, parent=parent[node], depth=depth[node])
        if node == goal:
            return run.finish(reconstruct(parent, goal))
        for neighbor, edge, _ in run.transitions(node):
            if neighbor not in parent:
                parent[neighbor] = node
                run.remember(neighbor, edge)
                queue.append(neighbor)
                depth[neighbor] = depth[node] + 1
                if run.trace.enabled:
                    run.trace.emit(
                        "discover",
                        current_node=node,
                        neighbor=neighbor,
                        **({"edge_id": edge} if edge is not None else {}),
                        parent=node,
                        depth=depth[neighbor],
                        frontier=list(queue)[:40],
                    )
        run.measure_frontier(queue)
    return run.finish()
