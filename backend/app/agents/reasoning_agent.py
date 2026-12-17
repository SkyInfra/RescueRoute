"""Build working memory from the scenario and run the selected inference engine."""

from ..expert_system.backward_chaining import backward_chaining
from ..expert_system.forward_chaining import forward_chaining
from ..knowledge_base.prolog_bridge import ROOT, execute, scenario_facts


class ReasoningAgent:
    def perceive(self, scenario, city=None):
        return scenario_facts(scenario, city)

    def decide(self, scenario, mode, goal=None, city=None):
        facts = self.perceive(scenario, city)
        if mode == "prolog":
            return {
                "initial": facts[:120],
                "rows": execute("recommendations", facts),
                "reasons": execute("reasons", facts),
                "source": (ROOT / "expert.pl").read_text(encoding="utf-8"),
            }
        working = set()
        rules = []
        for victim in scenario.victims:
            prefix = victim.id
            working.add(f"{prefix}:{victim.severity}")
            if ["unreachable", prefix] in facts:
                working.add(f"{prefix}:unreachable")
            rules += [
                ("critical priority", {f"{prefix}:critical"}, f"{prefix}:high_priority"),
                ("dispatch priority", {f"{prefix}:high_priority"}, f"{prefix}:prioritize"),
                ("access restriction", {f"{prefix}:unreachable"}, f"{prefix}:hold"),
            ]
        initial = sorted(working)
        if mode == "forward":
            known, trace = forward_chaining(working, rules)
            return {"initial": initial, "derived": sorted(known - working), "trace": trace}
        goal = goal or (f"{scenario.victims[0].id}:prioritize" if scenario.victims else "no_goal")
        proof, trace = backward_chaining(goal, working, rules)
        return {"initial": initial, "goal": goal, "proof": proof, "trace": trace}
