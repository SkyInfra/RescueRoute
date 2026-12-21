"""Repeat depth-limited DFS, pruning cycles on the current path."""

EXPANSION_LIMIT = 12000


def depth_limited(city, goal, run, path, on_path, limit, best_depth):
    node = path[-1]
    depth = len(path) - 1
    best_depth[node] = depth
    run.expand(node, path, depth_limit=limit, depth=depth, parent=path[-2] if depth else None)
    if node == goal:
        return "found"
    if run.expanded >= EXPANSION_LIMIT:
        return "budget"
    neighbors = []
    for neighbor, edge, cost in run.transitions(node):
        # In this pass an earlier, shallower visit has at least as much depth left.
        if best_depth.get(neighbor, limit + 2) <= depth + 1 and neighbor not in on_path:
            continue
        if neighbor not in on_path:
            neighbors.append((neighbor, edge, cost))
        elif run.compact and run.trace.captures("reject"):
            run.operation(
                "reject",
                current_node=node,
                neighbor=neighbor,
                edge_id=edge,
                depth=depth,
                depth_limit=limit,
                frontier_size=len(path),
                reason="This connection would repeat an intersection on the current branch.",
            )
    if depth == limit and neighbors:
        run.operation(
            "cutoff", current_node=node, depth=depth, depth_limit=limit, frontier_size=len(path)
        )
        return "cutoff"
    cutoff = False
    for neighbor, edge, _ in neighbors:
        # Another sibling may have reached this node since the list was built.
        if best_depth.get(neighbor, limit + 2) <= depth + 1:
            continue
        run.remember(neighbor, edge)
        path.append(neighbor)
        on_path.add(neighbor)
        status = depth_limited(city, goal, run, path, on_path, limit, best_depth)
        if status in ("found", "budget"):
            return status
        cutoff |= status == "cutoff"
        path.pop()
        on_path.remove(neighbor)
        run.operation(
            "backtrack",
            current_node=node,
            edge_id=edge,
            depth=depth,
            depth_limit=limit,
            frontier_size=len(path),
        )
    return "cutoff" if cutoff else "unreachable"


def ids(city, start, goal, run, max_depth=16):
    for limit in range(max_depth + 1):
        # Start a fresh depth pass. Overall expansion metrics still span every pass.
        run.iteration_visited.clear()
        run.incoming.clear()
        run.operation(
            "iteration",
            depth_limit=limit,
            current_node=start,
            visited=[],
            frontier=[start],
            depth=0,
            frontier_size=1,
        )
        path = [start]
        before = run.expanded
        status = depth_limited(city, goal, run, path, {start}, limit, {})
        run.iterations.append({"limit": limit, "status": status, "expansions": run.expanded - before})
        if status == "found":
            return run.finish(path)
        if status != "cutoff":
            return run.finish(status=status)
    return run.finish(status="depth_limit")
