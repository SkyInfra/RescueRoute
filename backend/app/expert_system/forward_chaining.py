"""Apply each matching implication until working memory reaches a fixed point."""

from ..algorithms.common import Trace


def forward_chaining(facts, rules):
    known = set(facts)
    trace = Trace("forward_chaining")
    changed = True
    while changed:
        changed = False
        for name, conditions, conclusion in rules:
            if conclusion not in known and conditions <= known:
                known.add(conclusion)
                changed = True
                trace.emit("rule_fired", rule=name, conditions=sorted(conditions), conclusion=conclusion)
    return known, trace.events
