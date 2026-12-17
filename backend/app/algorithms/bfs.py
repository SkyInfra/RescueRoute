"""Find a minimum-edge path with a first-in, first-out queue."""

from collections import deque

from .common import reconstruct


def bfs(city, start, goal, run, **_):
    queue = deque([start])
    parent = {start: None}
    run.measure_frontier(queue)
    while queue:
        node = queue.popleft()
        run.expand(node, queue, parent=parent[node])
        if node == goal:
            return run.finish(reconstruct(parent, goal))
        for neighbor in city.neighbors(node):
            if neighbor not in parent:
                parent[neighbor] = node
                queue.append(neighbor)
                if run.trace.enabled:
                    run.trace.emit(
                        "discover",
                        current_node=node,
                        neighbor=neighbor,
                        parent=node,
                        frontier=list(queue)[:40],
                    )
        run.measure_frontier(queue)
    return run.finish()
