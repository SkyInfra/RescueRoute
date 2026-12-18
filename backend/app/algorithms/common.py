"""Shared route measurement and bounded, source-linked trace recording."""

from contextvars import ContextVar
from inspect import currentframe
from itertools import islice
from os.path import basename
from threading import Event
from time import perf_counter
from uuid import uuid4

TRACE_OBSERVER = ContextVar("trace_observer", default=None)
ACTIVE_JOB = ContextVar("active_job", default=None)


class JobCancelled(Exception):
    """An active worker received a cancellation request."""


class Job:
    def __init__(self, timeout=8):
        self.cancelled = Event()
        self.deadline = perf_counter() + timeout

    def check(self):
        if self.cancelled.is_set():
            raise JobCancelled("AI job cancelled.")
        if perf_counter() >= self.deadline:
            raise TimeoutError("AI job exceeded its computation limit.")


def checkpoint():
    job = ACTIVE_JOB.get()
    if job is not None:
        job.check()


class Trace:
    def __init__(self, algorithm, enabled=True, limit=750):
        self.algorithm, self.enabled, self.limit = algorithm, enabled, limit
        self.run_id = uuid4().hex
        self.events = []
        self.total = 0
        self.milestones = []
        self.keep_iterations = False

    def captures(self, event):
        return self.enabled and (
            len(self.events) < self.limit
            or (self.keep_iterations and event == "iteration" and len(self.milestones) < 34)
            or (
                self.keep_iterations
                and event == "cutoff"
                and bool(self.milestones)
                and self.milestones[-1]["event"] == "iteration"
                and len(self.milestones) < 34
            )
        )

    def emit(self, event, source_line=None, **details):
        checkpoint()
        self.total += 1
        if self.captures(event):
            frame = currentframe().f_back
            payload = {
                "run_id": self.run_id,
                "algorithm": self.algorithm,
                "step": self.total,
                "event": event,
                "line": source_line or frame.f_lineno,
                "file": basename((frame.f_back if source_line else frame).f_code.co_filename),
                **details,
            }
            if len(self.events) < self.limit:
                self.events.append(payload)
            else:
                self.milestones.append(payload)
            observer = TRACE_OBSERVER.get()
            if observer and (self.total <= 3 or self.total % 16 == 0):
                observer({k: v for k, v in payload.items() if k != "visited"})


def reconstruct(parent, goal):
    path = [goal]
    while parent[path[-1]] is not None:
        path.append(parent[path[-1]])
    return path[::-1]


class SearchRun:
    def __init__(self, city, algorithm, record, trace_limit=750, compact=False):
        self.city = city
        self.trace = Trace(algorithm, record, trace_limit)
        self.started = perf_counter()
        self.visited = set()
        self.iteration_visited = set()
        self.incoming = {}
        self.explored_edges = set()
        self.network = getattr(city, "outgoing", None)
        self.expanded = 0
        self.peak = 0
        self.max_depth = 0
        self.iterations = []
        self.compact = compact
        self.trace.keep_iterations = compact

    def operation(self, event, **details):
        """Record the operation at its algorithm call site, with the actual search counters."""
        if self.compact:
            details.update(expanded=self.expanded, visited_count=len(self.visited))
            frontier = details.get("frontier")
            if frontier is not None:
                details["frontier"] = frontier[:10]
                heap = self.trace.algorithm in ("astar", "ucs")
                details["frontier_edges"] = list(
                    dict.fromkeys(
                        self.incoming[node]
                        for item in details["frontier"]
                        if (node := item[-1] if heap else item) in self.incoming
                    )
                )
            edge = details.get("edge_id")
            if event == "backtrack" and not edge:
                details["edge_id"] = self.incoming.get(details.get("current_node"))
        self.trace.emit(event, source_line=currentframe().f_back.f_lineno, **details)

    def transitions(self, point):
        if self.network is not None:
            yield from self.network(point)
        else:
            for neighbor in self.city.neighbors(point):
                yield neighbor, None, self.city.cost(neighbor)

    def remember(self, point, edge):
        if edge is not None:
            self.incoming[point] = edge

    def heuristic(self, point, goal):
        if self.network is not None:
            return self.city.heuristic(point, goal)
        return (abs(point[0] - goal[0]) + abs(point[1] - goal[1])) * self.city.minimum

    def expand(self, node, frontier, **details):
        checkpoint()
        self.visited.add(node)
        self.iteration_visited.add(node)
        self.expanded += 1
        self.max_depth = max(self.max_depth, details.get("depth", 0))
        if node in self.incoming:
            self.explored_edges.add(self.incoming[node])
        self.measure_frontier(frontier)
        if self.trace.enabled and len(self.trace.events) < self.trace.limit:
            listed = []
            if self.network is not None:
                heap = self.trace.algorithm in ("astar", "ucs")
                count = 10 if self.compact else 40
                if self.trace.algorithm in ("dfs", "ids"):
                    listed = frontier[-count:]
                else:
                    listed = list(islice(frontier, count))
                details["edge_id"] = self.incoming.get(node)
                details["frontier_edges"] = list(
                    dict.fromkeys(
                        self.incoming[item[-1] if heap else item]
                        for item in listed
                        if (item[-1] if heap else item) in self.incoming
                    )
                )
                details["explored_count"] = len(self.explored_edges)
            if self.compact:
                details.update(expanded=self.expanded, frontier=listed)
            else:
                details.update(
                    frontier=(
                        list(frontier)[-40:]
                        if self.trace.algorithm in ("dfs", "ids")
                        else list(frontier)[:40]
                    ),
                    visited=sorted(self.iteration_visited)[:360],
                )
            self.trace.emit(
                "expand_node",
                source_line=currentframe().f_back.f_lineno,
                current_node=node,
                frontier_size=len(frontier),
                visited_count=len(self.visited),
                **details,
            )
        elif self.trace.enabled:
            self.trace.total += 1

    def measure_frontier(self, frontier):
        self.peak = max(self.peak, len(frontier))

    def finish(self, path=None, status="unreachable"):
        result = {
            "algorithm": self.trace.algorithm,
            "run_id": self.trace.run_id,
            "status": "found" if path else status,
            "path": path or [],
            "path_length": len(path) - 1 if path else None,
            "path_cost": sum(self.city.cost(node) for node in path[1:])
            if path and self.network is None
            else None,
            "expanded": self.expanded,
            "unique": len(self.visited),
            "max_frontier": self.peak,
            "compute_ms": (perf_counter() - self.started) * 1000,
            "trace": self.trace.events + self.trace.milestones,
            "trace_truncated": self.trace.total > len(self.trace.events) + len(self.trace.milestones),
        }
        if self.network is not None:
            result.update(self.city.describe([self.incoming[node] for node in path[1:]] if path else []))
            if not path:
                result["path_cost"] = None
            result["explored_edges"] = len(self.explored_edges)
            result["max_depth"] = self.max_depth
            result["iterations"] = self.iterations
            result["trace_total"] = self.trace.total
        return result
