"""Repeat depth-limited DFS, pruning cycles on the current path."""

EXPANSION_LIMIT = 12000


def depth_limited(city, goal, run, path, on_path, limit):
    node = path[-1]
    depth = len(path) - 1
    run.expand(node, path, depth_limit=limit, depth=depth, parent=path[-2] if depth else None)
    if node == goal:
        return "found"
    if run.expanded >= EXPANSION_LIMIT:
        return "budget"
    neighbors = [step for step in run.transitions(node) if step[0] not in on_path]
    if depth == limit and neighbors:
        run.trace.emit("cutoff", current_node=node, depth=depth, depth_limit=limit)
        return "cutoff"
    cutoff = False
    for neighbor, edge, _ in neighbors:
        run.remember(neighbor, edge)
        path.append(neighbor)
        on_path.add(neighbor)
        status = depth_limited(city, goal, run, path, on_path, limit)
        if status in ("found", "budget"):
            return status
        cutoff |= status == "cutoff"
        path.pop()
        on_path.remove(neighbor)
        run.trace.emit("backtrack", current_node=node, depth=depth, depth_limit=limit)
    return "cutoff" if cutoff else "unreachable"


def ids(city, start, goal, run, max_depth=16):
    for limit in range(max_depth + 1):
        # Start a fresh depth pass. Overall expansion metrics still span every pass.
        run.iteration_visited.clear()
        run.incoming.clear()
        run.trace.emit("iteration", depth_limit=limit, current_node=start, visited=[], frontier=[start])
        path = [start]
        before = run.expanded
        status = depth_limited(city, goal, run, path, {start}, limit)
        run.iterations.append({"limit": limit, "status": status, "expansions": run.expanded - before})
        if status == "found":
            return run.finish(path)
        if status != "cutoff":
            return run.finish(status=status)
    return run.finish(status="depth_limit")
