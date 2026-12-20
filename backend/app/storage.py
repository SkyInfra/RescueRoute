"""SQLite persistence for user scenarios and measured session reports."""

import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

DATABASE = Path(
    os.environ.get(
        "RESCUEROUTE_DATABASE",
        Path(__file__).resolve().parents[2] / ".local" / "rescueroute.sqlite3",
    )
)


@contextmanager
def session():
    DATABASE.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DATABASE) as connection:
        connection.execute(
            "CREATE TABLE IF NOT EXISTS scenarios (id TEXT PRIMARY KEY, body TEXT NOT NULL)"
        )
        connection.execute(
            """CREATE TABLE IF NOT EXISTS reports (
               id INTEGER PRIMARY KEY, kind TEXT NOT NULL, body TEXT NOT NULL,
               created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"""
        )
        yield connection


def save_scenario(identifier, scenario):
    with session() as connection:
        connection.execute(
            "INSERT INTO scenarios VALUES (?, ?)", (identifier, scenario.model_dump_json())
        )


def read_scenarios(identifier=None):
    with session() as connection:
        if identifier is not None:
            entry = connection.execute("SELECT body FROM scenarios WHERE id=?", (identifier,)).fetchone()
            return json.loads(entry[0]) if entry else None
        return [
            (key, json.loads(body))
            for key, body in connection.execute(
                "SELECT id, body FROM scenarios ORDER BY rowid DESC LIMIT 100"
            )
        ]


def record_report(kind, result):
    with session() as connection:
        connection.execute("INSERT INTO reports(kind,body) VALUES (?,?)", (kind, json.dumps(result)))
        connection.execute("DELETE FROM reports WHERE id <= (SELECT max(id)-150 FROM reports)")


def reports():
    with session() as connection:
        return [
            {"kind": kind, "created": created, "result": json.loads(body)}
            for kind, created, body in connection.execute(
                "SELECT kind, created, body FROM reports ORDER BY id DESC LIMIT 150"
            )
        ]


def autonomous_report(identifier):
    with session() as connection:
        entry = connection.execute(
            "SELECT body FROM reports WHERE kind = ? AND json_extract(body, '$.id') = ?",
            ("autonomous_mission", identifier),
        ).fetchone()
        return json.loads(entry[0]) if entry else None


def autonomous_report_index(region):
    with session() as connection:
        return [
            {
                "id": identifier,
                "status": status,
                "report": json.loads(body),
                "incident_position": json.loads(position) if position else None,
            }
            for identifier, status, body, position in connection.execute(
                """SELECT json_extract(body, '$.id'), json_extract(body, '$.status'),
                          json_extract(body, '$.report'), json_extract(body, '$.incident_position')
                   FROM reports WHERE kind = ? AND json_extract(body, '$.report.region') = ?
                   ORDER BY id DESC LIMIT 12""",
                ("autonomous_mission", region),
            )
        ]
