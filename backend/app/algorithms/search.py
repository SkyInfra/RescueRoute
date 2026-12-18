"""Dispatch validated search requests to the instructional algorithms."""

from .astar import astar
from .bfs import bfs
from .common import JobCancelled, SearchRun
from .dfs import dfs
from .ids import ids
from .ucs import ucs

SEARCH = {"bfs": bfs, "dfs": dfs, "ids": ids, "ucs": ucs, "astar": astar}


def search(
    city, start, goal, algorithm="astar", max_depth=16, record=True, trace_limit=750, compact=False
):
    run = SearchRun(city, algorithm, record, trace_limit, compact)
    if not city.contains(start) or not city.contains(goal):
        raise ValueError("Search endpoints must be inside the city.")
    if not city.passable(start) or not city.passable(goal):
        return run.finish(status="blocked_endpoint")
    try:
        return SEARCH[algorithm](city, start, goal, run, max_depth=max_depth)
    except (TimeoutError, JobCancelled) as error:
        if not compact:
            raise
        status = "cancelled" if isinstance(error, JobCancelled) else "execution_limit"
        return run.finish(status=status) | {"termination": str(error)}
