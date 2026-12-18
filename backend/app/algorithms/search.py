"""Dispatch validated search requests to the instructional algorithms."""

from .astar import astar
from .bfs import bfs
from .common import SearchRun
from .dfs import dfs
from .ids import ids
from .ucs import ucs

SEARCH = {"bfs": bfs, "dfs": dfs, "ids": ids, "ucs": ucs, "astar": astar}


def search(city, start, goal, algorithm="astar", max_depth=16, record=True, trace_limit=750):
    run = SearchRun(city, algorithm, record, trace_limit)
    if not city.contains(start) or not city.contains(goal):
        raise ValueError("Search endpoints must be inside the city.")
    if not city.passable(start) or not city.passable(goal):
        return run.finish(status="blocked_endpoint")
    return SEARCH[algorithm](city, start, goal, run, max_depth=max_depth)
