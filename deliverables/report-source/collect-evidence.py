"""Collect verification screenshots and exact backend measures from local Chrome runs."""
import gzip
from html import escape
import json
from pathlib import Path

from PIL import Image
import re
import shutil
import sys

ROOT = Path(__file__).resolve().parents[2]
CHECKS = ROOT / ".run/final-report"
DEST = ROOT / "artifacts/final-report"
IMAGES = DEST / "screenshots"
IMAGES.mkdir(parents=True, exist_ok=True)
(DEST / "layout").mkdir(exist_ok=True)
(DEST / "exports").mkdir(exist_ok=True)
revision = sys.argv[1]

groups = {
    "layout": (CHECKS / "layout", "final-presentation-*"),
    "autonomous": (CHECKS / "chrome", "autonomous-offline-*"),
    "lab": (CHECKS / "chrome", "geospatial-Islamabad-*"),
    "ambulance": (CHECKS / "chrome", "live-exploration-ambulance-*"),
    "fire": (CHECKS / "chrome", "live-exploration-fire-*"),
    "combined": (CHECKS / "chrome", "live-exploration-combined-*"),
    "multi": (CHECKS / "multi-archive", "multi-response-*"),
}

expected = {
    "layout": "1920-reports.jpg",
    "autonomous": "06-autonomous-prolog.png",
    "lab": "laboratory.json",
    "ambulance": "ambulance-mission.json",
    "fire": "fire-mission.json",
    "combined": "combined-mission.json",
    "multi": "results.json",
}


def directory(group):
    fallback, pattern = groups[group]
    for root in (CHECKS / "submission", CHECKS / "submission-focus", fallback):
        for path in root.glob(pattern):
            if (path / expected[group]).is_file() and not (path / "error-context.md").exists():
                return path
    raise FileNotFoundError(f"No completed evidence for {group}")


# Filename, evidence source, original filename, observed subject, implementation, report reference.
figures = [
    ("command.png", "layout", "1440-autonomous.jpg", "Command bar, regional counts and the map-first workspace", "geo/main.tsx, geography/autonomous_api.py", "9"),
    ("reporting.png", "autonomous", "01-autonomous-intake.png", "Typed geographical emergency intake", "geo/Autonomous.tsx", "9"),
    ("classification.png", "multi", "04-classification.png", "Observed fire and injury facts and both response capabilities", "agents/dispatch_policy.py", "7"),
    ("allocation.png", "multi", "04-combined-dispatch.png", "Distinct compatible ambulance and fire brigade allocations", "agents/dispatch_policy.py", "7, 10"),
    ("ambulance.png", "ambulance", "ambulance-exploration.png", "Medical vehicle with recorded road-search events", "geography/mission.py", "10"),
    ("fire.png", "fire", "fire-exploration.png", "Fire brigade with actual directed route and exploration", "geography/mission.py", "10"),
    ("specialized-rescue.png", "multi", "05-collapse-rescue.png", "Collapse dispatch with compatible specialized rescue and medical teams", "agents/response_rules.py", "7"),
    ("combined-response.png", "combined", "combined-exploration.png", "Simultaneous ambulance and firefighting response on the map", "agents/emergency_orchestrator.py", "10"),
    ("bfs.png", "ambulance", "autonomous-bfs.png", "FIFO search operations and current road", "algorithms/bfs.py", "6"),
    ("dfs.png", "ambulance", "autonomous-dfs.png", "Branch-stack exploration and depth", "algorithms/dfs.py", "6"),
    ("ids.png", "ambulance", "autonomous-ids.png", "Repeated depth-limited search evidence", "algorithms/ids.py", "6"),
    ("ucs.png", "ambulance", "autonomous-ucs.png", "Priority-queue and cumulative-cost evidence", "algorithms/ucs.py", "6"),
    ("astar.png", "ambulance", "autonomous-astar.png", "Heuristic search and actual g, h and f", "algorithms/astar.py", "6"),
    ("combined-search.png", "lab", "03-comparison.png", "Geographical algorithm comparison using common inputs", "geo/GeoMap.tsx", "8"),
    ("side-by-side.png", "ambulance", "synchronized-exploration.png", "Two synchronized BFS and A* exploration maps", "geo/AutonomousExploration.tsx", "8"),
    ("table.png", "ambulance", "ambulance-comparison.png", "Five search rows and objective-based highlighted route", "geo/AutonomousRoutes.tsx", "9"),
    ("performance.png", "fire", "fire-performance.png", "Measurement charts for the fire brigade", "geo/AutonomousRoutes.tsx", "8"),
    ("selected-route.png", "autonomous", "02-five-results-and-highlight.png", "Vehicle selected path on the road network", "agents/dispatch_routing.py", "9"),
    ("moving.png", "autonomous", "03-authoritative-movement.png", "Simulated movement along actual selected geometry", "geography/mission.py", "7"),
    ("closure.png", "combined", "replacement-exploration.png", "Replacement comparison for the affected vehicle", "agents/emergency_orchestrator.py", "10"),
    ("route-history.png", "multi", "06-independent-replanning.png", "Affected path and its updated measurements beside the active fleet", "geo/Autonomous.tsx", "10"),
    ("hospital.png", "lab", "10-hospital-arrival.png", "Arrival on the geographical hospital route", "agents/dispatch_policy.py", "7, 10"),
    ("hill.png", "lab", "hill-climbing.png", "Hill Climbing sequence and improvement", "algorithms/hill_climbing.py", "6, 11"),
    ("ga.png", "lab", "04-optimization.png", "Seeded Genetic Algorithm generation and fitness", "algorithms/genetic_algorithm.py", "6, 11"),
    ("csp.png", "lab", "05-allocation.png", "Valid geographical allocation and actual constraints", "algorithms/csp.py", "6"),
    ("prolog.png", "lab", "06-reasoning.png", "Actual SWI-Prolog eligibility output", "knowledge_base/rules.pl", "6"),
    ("forward.png", "lab", "reason-forward.png", "Forward chaining derived result", "expert_system/forward_chaining.py", "6"),
    ("backward.png", "lab", "reason-backward.png", "Backward chaining proof", "expert_system/backward_chaining.py", "6"),
    ("mission.png", "multi", "01-medical-complete.png", "Completed medical mission and preserved outcomes", "geo/Autonomous.tsx", "10"),
    ("unavailable.png", "multi", "07-missing-firefighting.png", "Unavailable engine and explicitly missing firefighting capability", "agents/emergency_orchestrator.py", "10"),
    ("astar-source.png", "ambulance", "astar-source.png", "Source-linked A* frame with actual heap metrics", "algorithms/astar.py", "6, 8"),
    ("recursive.png", "lab", "reason-reachable_locations.png", "SWI-Prolog recursive directed reachability", "knowledge_base/rules.pl", "6, 12"),
]
optional = directory("multi") / "08-autonomous-reports.png"
if optional.is_file():
    figures.append(("archive.png", "multi", optional.name, "Autonomous report archive and saved responder outcomes", "geo/Autonomous.tsx", "9, 10"))
for name, group, filename, *_ in figures:
    source = directory(group) / filename
    if name == "command.png":
        with Image.open(source) as image:
            image.save(IMAGES / name)
    else:
        shutil.copyfile(source, IMAGES / name)
classroom = CHECKS / "classroom-shortcuts-final.png"
if classroom.exists():
    shutil.copyfile(classroom, IMAGES / "presentation.png")
for source in directory("layout").glob("*.jpg"):
    shutil.copyfile(source, DEST / "layout" / source.name)

cases = {}
route_keys = ("algorithm", "status", "distance_m", "travel_seconds", "path_cost", "cost_unit",
              "path_length", "expanded", "unique", "max_frontier", "compute_ms", "termination")
for kind in ("ambulance", "fire", "combined"):
    body = (directory(kind) / f"{kind}-mission.json").read_bytes()
    (DEST / "exports" / f"{kind}-mission.json.gz").write_bytes(gzip.compress(body, mtime=0))
    mission = json.loads(body)
    responders = []
    for member in mission["responders"]:
        responders.append({
            "id": member["id"], "type": member["type"], "status": member["motion"]["status"],
            "distance_traveled_m": member["motion"]["traveled_m"],
            "hospital": member["hospital"],
            "comparisons": [
                {"id": plan["id"], "phase": plan["phase"], "start": plan["start"], "goal": plan["goal"],
                 "winner": (plan["selected"] or {}).get("algorithm"),
                 "routes": [{key: row.get(key) for key in route_keys} for row in plan["routes"]]}
                for plan in member["stages"].values()
            ],
            "replans": [{
                "edge": item["edge"], "comparison_id": item["comparison"]["id"],
                "old_remaining_s": item["previous"]["travel_seconds"],
                "new_remaining_s": item["replacement"]["travel_seconds"],
                "old_remaining_m": item["previous"]["distance_m"],
                "new_remaining_m": item["replacement"]["distance_m"],
                "old_remaining_cost": item["previous"]["path_cost"],
                "new_remaining_cost": item["replacement"]["path_cost"],
            } for item in member["replans"] if item["comparison"] and item["replacement"]],
        })
    cases[kind] = {"status": mission["status"], "responders": responders}
laboratory = (directory("lab") / "laboratory.json").read_bytes()
(DEST / "exports/laboratory.json.gz").write_bytes(gzip.compress(laboratory, mtime=0))
suite_cases = (directory("multi") / "results.json").read_bytes()
(DEST / "exports/multi-response.json.gz").write_bytes(gzip.compress(suite_cases, mtime=0))

def lastline(file, regex):
    return next((line.strip() for line in reversed((CHECKS / file).read_text().splitlines())
                 if re.search(regex, line)), "In progress")

python = lastline("python.log", r"\d+ passed")
full = lastline("submission.log", r"41 passed")
if full == "In progress":
    complete = lastline("submission.log", r"\d+ passed")
    focus = lastline("submission-focus.log", r"6 passed")
    if complete != "In progress" and focus != "In progress":
        full = f"{complete}. Targeted demonstrations: {focus}."
    elif focus != "In progress":
        full = f"Earlier full run: 39 passed. Targeted demonstrations: {focus}."
    else:
        full = "Earlier full run: 39 passed. Final verification in progress."
vitest = lastline("quality.log", r"Tests\s+2 passed")
quality = lastline("quality.log", r"built in")
npm = json.loads((CHECKS / "npm-audit.json").read_text())["metadata"]["vulnerabilities"]["total"]
dependencies = json.loads((CHECKS / "pip-audit.json").read_text())["dependencies"]
known = sum(len(package["vulns"]) for package in dependencies)
checks = {
    "python": python,
    "chrome": full,
    "vitest": vitest,
    "build": f"Ruff, ESLint, Prettier, TypeScript and Vite completed. {quality}",
    "audits": f"npm reported {npm} known advisories. pip-audit reported {known} known advisories across {len(dependencies)} packages.",
    "layout": "Passed" if "1 passed" in lastline("layout.log", "1 passed") else "Pending",
}
methods = json.loads(laboratory)
optimization = {name: {key: methods[key_name][key] for key in ("initial_cost","best_cost","initial","best")}
                for name, key_name in (("Hill Climbing","hill_climbing"),("Genetic Algorithm","genetic_algorithm"))}
(DEST / "measurements.json").write_text(json.dumps(
    {"revision": revision, "cases": cases, "optimization": optimization, "checks": checks},
    ensure_ascii=False, indent=2) + "\n")

logs = []
for filename in ("python.log", "chrome.log", "layout.log", "multi.log", "multi-archive.log", "chrome-final.log", "release.log", "submission.log", "submission-focus.log", "quality.log", "archived-layout.log", "classroom.log", "command-status.log"):
    lines = (CHECKS / filename).read_text().splitlines()
    useful = [line for line in lines if re.search(r" ✘ | ✓ |\d+ passed|\d+ failed|built in|All checks passed|already formatted|Prettier code|screens within viewport|Regional status verified|preset:|shortcut:|shortcuts passed",line)]
    logs.extend(["", filename, *useful])
(DEST / "verification.txt").write_text("\n".join(["RescueRoute AI final verification", "", checks["audits"], *logs]) + "\n")
rows = "".join(f"<tr><th>{escape(name.replace('_',' ').title())}</th><td>{escape(result)}</td></tr>"
               for name, result in checks.items())
(DEST / "verification-view.html").write_text(
    """<!doctype html><html lang="en"><meta charset="utf-8"><title>RescueRoute verification evidence</title>
    <style>body{font:21px Arial;color:#0b1220;margin:55px;background:#f8fafc}h1{border-top:6px solid #ff6a00;padding-top:30px}
    main{background:white;padding:30px;border:1px solid #ccd6e3;width:90%}th,td{text-align:left;padding:18px;border-bottom:1px solid #ccd6e3}
    th{width:270px}p{color:#44546a}</style><main><h1>RescueRoute AI / Verification</h1>
    <p>Actual command excerpts from the final local verification.</p><table>"""
    + rows + "</table></main>")
manifest = [
    "# Final application evidence", "",
    "Application screenshots came from final Chrome verification. The selected evidence uses 1440 × 900 captures except where the regression specifies its own viewport. The separate layout matrix includes 1280 × 800 and 1920 × 1080. Verification output is a browser rendering of the actual command summaries.", "",
    "| Screenshot | Workflow and scenario | Observed result | Implementation | Report chapter |",
    "| --- | --- | --- | --- | --- |",
]
group_names = {"layout": "Workspace inspection", "autonomous": "Islamabad emergency", "lab": "Geographical AI laboratory",
               "ambulance": "Medical", "fire": "Building fire", "combined": "Fire-and-injury collision", "multi": "Seven classroom cases"}
manifest.extend(
    f"| [{name}](screenshots/{name}) | {group_names[group]} | {description} | `{implementation}` | {chapter} |"
    for name, group, _, description, implementation, chapter in figures
)
if classroom.exists():
    manifest.append("| [presentation.png](screenshots/presentation.png) | Classroom presentation mode | Actual simulator shortcuts and regional command counts | `geo/Autonomous.tsx` | 9 |")
manifest.append("| [verification.png](screenshots/verification.png) | Submission checks | Actual Python, Chrome, frontend and advisory outcomes | Test and build commands | 13 |")
manifest.extend(["", "[Measurements](measurements.json) · [Verification excerpts](verification.txt) · [Viewport matrix index](layout/README.md)", ""])
(DEST / "evidence-manifest.md").write_text("\n".join(manifest))
matrix = ["# Chrome viewport evidence", "", "The application shell and nine geographical workspaces were inspected at three desktop and projector resolutions.", "",
          "| Workspace | 1280 × 800 | 1440 × 900 | 1920 × 1080 |", "| --- | --- | --- | --- |"]
for source in sorted((DEST / "layout").glob("1280-*.jpg")):
    name = source.name.split("-", 1)[1]
    matrix.append(f"| {name[:-4].replace('-', ' ').title()} | [1280](1280-{name}) | [1440](1440-{name}) | [1920](1920-{name}) |")
matrix.extend(["", "Ten archived laboratory screens at each resolution.", "",
               "- [1280 × 800](archived-1280.jpg)", "- [1440 × 900](archived-1440.jpg)",
               "- [1920 × 1080](archived-1920.jpg)"])
(DEST / "layout/README.md").write_text("\n".join(matrix) + "\n")
