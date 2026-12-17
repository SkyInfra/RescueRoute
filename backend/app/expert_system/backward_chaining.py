"""Prove a goal by recursively proving the premises of candidate rules."""

from ..algorithms.common import Trace


def backward_chaining(goal, facts, rules):
    trace = Trace("backward_chaining")

    def prove(target, active):
        trace.emit("goal", goal=target, depth=len(active))
        if target in facts:
            return {"goal": target, "status": "known"}
        if target in active:
            return {"goal": target, "status": "cycle"}
        if len(active) >= 64 or trace.total >= 6000:
            return {"goal": target, "status": "limit"}
        attempts = []
        for name, conditions, conclusion in rules:
            if conclusion != target:
                continue
            children = [prove(condition, active | {target}) for condition in sorted(conditions)]
            attempts.append({"rule": name, "children": children})
            if all(child["status"] in ("known", "proved") for child in children):
                trace.emit("rule_proved", goal=target, rule=name)
                return {"goal": target, "status": "proved", "attempts": attempts}
        return {"goal": target, "status": "unresolved", "attempts": attempts}

    return prove(goal, set()), trace.events
