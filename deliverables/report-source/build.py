"""Generate the A4 report from the editable content and captured application evidence."""
from html import escape
from pathlib import Path
import json
import subprocess
import tempfile

from pypdf import PdfReader, PdfWriter

ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path(__file__).resolve().parent
EVIDENCE = ROOT / "artifacts/final-report"
OUTPUT = SOURCE.parent / "SP25-BSE-024_SP25-BSE-025_RescueRoute_AI_Final_Project_Report.pdf"
TITLE = "Autonomous Multi-Emergency Response and Intelligent Route Optimization System"
STUDENTS = [("Muhammad Haseeb Akhtar", "SP25-BSE-024"), ("Maaz Ullah Khan", "SP25-BSE-025")]
AUTHOR = " and ".join(f"{name} ({registration})" for name, registration in STUDENTS)

pages = []
figures = []
tables = []
current = None
data = json.loads((EVIDENCE / "measurements.json").read_text())


def section(group, title, key, chapter=False, cover=False):
    global current
    current = {"group": group, "title": title, "key": key, "items": [],
               "chapter": chapter, "cover": cover}
    pages.append(current)


def raw(html):
    current["items"].append(html)


def p(*paragraphs):
    for paragraph in paragraphs:
        raw(f"<p>{paragraph}</p>")


def h(text):
    raw(f"<h2>{text}</h2>")


def note(text):
    raw(f'<aside class="callout"><p>{text}</p></aside>')


def listing(items):
    raw("<ul>" + "".join(f"<li>{item}</li>" for item in items) + "</ul>")


def table(title, headers, rows):
    index = len(tables) + 1
    key = f"table-{index}"
    tables.append((key, title, len(pages)))
    raw(
        f'<div id="{key}" class="tblcaption"><b>Table {index}.</b> {title}</div><table>'
        + "<thead><tr>" + "".join(f"<th>{item}</th>" for item in headers)
        + "</tr></thead><tbody>"
        + "".join("<tr>" + "".join(f"<td>{value}</td>" for value in row) + "</tr>" for row in rows)
        + "</tbody></table>"
    )


def figure(file, title, explanation, height=None):
    index = len(figures) + 1
    key = f"figure-{index}"
    figures.append((key, title, len(pages)))
    sizing = f' style="max-height:{height}mm"' if height else ""
    raw(
        f'<figure id="{key}"><img src="../../artifacts/final-report/screenshots/{file}" alt="{escape(title)}"{sizing}>'
        f"<figcaption><b>Figure {index}.</b> {title}. {explanation}</figcaption></figure>"
    )


def diagram(title, description, steps):
    index = len(figures) + 1
    key = f"figure-{index}"
    figures.append((key, title, len(pages)))
    rows = []
    columns = 4 if len(steps) == 4 else 3
    for number, (name, detail) in enumerate(steps):
        index_in_row = number % columns
        x = index_in_row * (738 // columns)
        y = (number // columns) * 78
        width = 738 // columns - 25
        rows.append(f'<rect x="{x+1}" y="{y+4}" rx="7" width="{width}" height="54" fill="#edf3f9" stroke="#b9c8da"/>')
        if index_in_row + 1 < columns and number + 1 < len(steps):
            rows.append(f'<path d="M{x+width+2} {y+31}h16m-6 -5l6 5-6 5" stroke="#b54c12" stroke-width="2" fill="none"/>')
        rows.append(f'<text x="{x+10}" y="{y+25}" fill="#0b1220" font-weight="700" font-size="13">{escape(name)}</text>')
        rows.append(f'<text x="{x+10}" y="{y+43}" fill="#44546a" font-size="10">{escape(detail)}</text>')
    size = ((len(steps) - 1) // columns + 1) * 72
    raw(f'<figure class="diag" id="{key}"><svg role="img" aria-label="{escape(title)}" viewBox="0 0 740 {size}">{"".join(rows)}</svg>'
        f"<figcaption><b>Figure {index}.</b> {title}. {description}</figcaption></figure>")


def measured_chart(title, description, records):
    index = len(figures) + 1
    key = f"figure-{index}"
    figures.append((key, title, len(pages)))
    panels = [
        ("Distance (m)", "distance_m"), ("Estimated travel (s)", "travel_seconds"),
        ("Objective (s)", "path_cost"), ("Expanded nodes", "expanded"), ("Compute time (ms)", "compute_ms"),
    ]
    paints = {"bfs":"#195ab5", "dfs":"#6c39a5", "ids":"#986306", "ucs":"#008599", "astar":"#cf4b14"}
    markup = []
    for position, (label, field) in enumerate(panels):
        left, top = position % 2 * 371, position // 2 * 154
        maximum = max((record.get(field) or 0 for record in records), default=0)
        markup.append(f'<rect x="{left + 1}" y="{top + 2}" width="355" height="143" fill="#f2f6fa" stroke="#ced8e3" rx="6"/>')
        markup.append(f'<text x="{left + 12}" y="{top + 23}" fill="#0b1220" font-weight="700" font-size="15">{escape(label)}</text>')
        for index_in_panel, record in enumerate(records):
            method = record["algorithm"]
            value = record.get(field)
            y = top + 41 + index_in_panel * 18
            markup.append(f'<text x="{left + 12}" y="{y + 8}" font-size="12" fill="#44546a">{method.upper().replace("ASTAR", "A*")}</text>')
            if value is not None and maximum:
                bar = 190 * value / maximum
                markup.append(f'<rect x="{left + 61}" y="{y}" width="{bar:.2f}" height="9" class="chart-bar" fill="{paints[method]}"/>')
            places = 0 if field == "expanded" else 2
            markup.append(f'<text x="{left + 338}" y="{y + 8}" font-size="12" text-anchor="end" fill="#0b1220">{n(value, places)}</text>')
    raw(f'<figure class="diag" id="{key}"><svg role="img" aria-label="{escape(title)}" viewBox="0 0 742 462">{"".join(markup)}</svg>'
        f"<figcaption><b>Figure {index}.</b> {title}. {description}</figcaption></figure>")


def code(title, pseudocode):
    raw(f'<div class="codecaption">{escape(title)}</div><pre><code>{escape(pseudocode)}</code></pre>')


def excerpt(file, token, count):
    path = ROOT / "backend/app" / file
    lines = path.read_text().splitlines()
    start = next(index for index, line in enumerate(lines) if token in line)
    code(f"Repository excerpt from {file}, lines {start + 1}–{start + count}", "\n".join(lines[start:start + count]))


def academic():
    raw('<p class="meta">Department of Computer Science<br>BS Software Engineering · Fourth Semester<br>'
        'Artificial Intelligence (CSC262) · Fall 2026<br>Submission date 18 December 2026</p>')
    raw('<div class="students">' + "".join(f"<div><b>{name}</b>{registration}</div>" for name, registration in STUDENTS) + "</div>")


def n(value, places=2):
    return "—" if value is None else f"{value:,.{places}f}"


def route_rows(rows):
    return [[row["algorithm"].upper().replace("ASTAR", "A*"), row["status"].replace("_", " "),
             n(row.get("distance_m")), n(row.get("travel_seconds")), n(row.get("path_cost")),
             n(row.get("expanded"), 0), n(row.get("compute_ms"))] for row in rows]


def render():
    exec(compile((SOURCE / "content.py").read_text(), str(SOURCE / "content.py"), "exec"), globals())
    contents = '<ul class="toc">' + "".join(
        f'<li><a href="#{item["key"]}"><span>{escape(item["group"])} · {escape(item["title"])}</span><b>{i}</b></a></li>'
        for i, item in enumerate(pages, 1) if item["chapter"]
    ) + '</ul>'
    def registry(entries):
        return '<ul class="registry">' + "".join(
            f'<li><a href="#{key}"><span>{index}. {escape(title)}</span><b>{page}</b></a></li>'
            for index, (key, title, page) in enumerate(entries, 1)
        ) + '</ul>'
    body = []
    for item in pages:
        cover = item["cover"]
        header = '' if cover else f'<div class="kicker">{escape(item["group"])}</div><h1>{escape(item["title"])}</h1>'
        content = "".join(item["items"]).replace("{{CONTENTS}}", contents).replace(
            "{{FIGURES}}", registry(figures)).replace("{{TABLES}}", registry(tables))
        body.append(f'<section id="{item["key"]}" class="page{" cover" if cover else ""}">{header}{content}</section>')
    return (
        '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        f'<title>RescueRoute AI — {escape(TITLE)}</title><meta name="author" content="{escape(AUTHOR)}">'
        '<link rel="stylesheet" href="report.css"></head><body>' + "".join(body) + "</body></html>"
    )


if __name__ == "__main__":
    html = SOURCE / "report.html"
    html.write_text(render(), encoding="utf-8")
    with tempfile.TemporaryDirectory() as temp:
        draft = Path(temp) / "draft.pdf"
        subprocess.run(["node", str(SOURCE / "chrome-print.mjs"), str(html), str(draft)], check=True)
        report = PdfReader(draft)
        if len(report.pages) != len(pages):
            raise SystemExit(f"{len(pages)} authored pages rendered as {len(report.pages)}; check layout.")
        writer = PdfWriter(clone_from=report)
        writer.add_metadata({
            "/Title": f"RescueRoute AI — {TITLE}",
            "/Author": AUTHOR,
            "/Subject": "Artificial Intelligence Lab Project Report · CSC262 · Fall 2026 · COMSATS University Islamabad",
            "/Keywords": "RescueRoute AI, SP25-BSE-024, SP25-BSE-025, CSC262, geospatial routing, explainable AI",
        })
        writer.add_outline_item(title="Cover", page_number=0)
        for index, page in enumerate(pages[1:], 1):
            if page["chapter"]:
                writer.add_outline_item(title=f'{page["group"]} — {page["title"]}', page_number=index)
        with OUTPUT.open("wb") as stream:
            writer.write(stream)
    print(f"{len(pages)} pages | {len(figures)} figures | {len(tables)} tables")
    print(OUTPUT)
