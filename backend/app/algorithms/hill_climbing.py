"""Steepest descent over all pairwise swaps."""

from itertools import combinations


def hill_climbing(initial, cost, trace, iterations=30):
    current = tuple(initial)
    history = [{"step": 0, "best": cost(current), "sequence": current}]
    for step in range(1, iterations + 1):
        best, best_cost = current, cost(current)
        for first, second in combinations(range(len(current)), 2):
            candidate = list(current)
            candidate[first], candidate[second] = candidate[second], candidate[first]
            candidate = tuple(candidate)
            candidate_cost = cost(candidate)
            trace.emit(
                "candidate",
                current=current,
                swapped=[first, second],
                candidate=candidate,
                current_cost=cost(current),
                candidate_cost=candidate_cost,
                improves=candidate_cost < cost(current),
            )
            if candidate_cost < best_cost:
                best, best_cost = candidate, candidate_cost
        if best == current:
            trace.emit("local_optimum", sequence=current, cost=best_cost)
            break
        current = best
        trace.emit("accept", sequence=current, cost=best_cost)
        history.append({"step": step, "best": best_cost, "sequence": current})
    return current, history
