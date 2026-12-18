"""Size-bounded local execution history, separate from operational reports."""

import csv
import io
import json
from gzip import compress, decompress
from uuid import UUID

from ..storage import session

LIMIT = 50
RAW_LIMIT = 3_500_000


def initialize(connection):
    connection.execute("""CREATE TABLE IF NOT EXISTS geo_executions (
        id TEXT PRIMARY KEY, region TEXT NOT NULL, algorithm TEXT NOT NULL,
        started TEXT NOT NULL, finished TEXT NOT NULL, status TEXT NOT NULL,
        compute_ms REAL NOT NULL, body BLOB NOT NULL)""")


def save(rows):
    with session() as connection:
        initialize(connection)
        for row in rows:
            body = json.dumps({"input": row["input"], "output": row["output"]}, allow_nan=False)
            if len(body.encode()) > RAW_LIMIT:
                row["output"] = {
                    key: value for key, value in row["output"].items() if key not in ("trace", "legs")
                }
                row["output"]["history_trace_omitted"] = True
                body = json.dumps({"input": row["input"], "output": row["output"]}, allow_nan=False)
            connection.execute(
                "INSERT OR REPLACE INTO geo_executions VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    row["id"],
                    row["region"],
                    row["algorithm"],
                    row["started"],
                    row["finished"],
                    row["status"],
                    row["compute_ms"],
                    compress(body.encode(), mtime=0),
                ),
            )
        connection.execute(
            "DELETE FROM geo_executions WHERE rowid IN (SELECT rowid FROM geo_executions ORDER BY rowid DESC LIMIT -1 OFFSET ?)",
            (LIMIT,),
        )


def list_runs(region):
    with session() as connection:
        initialize(connection)
        cursor = connection.execute(
            "SELECT id,region,algorithm,started,finished,status,compute_ms FROM geo_executions WHERE region=? ORDER BY rowid DESC",
            (region,),
        )
        names = [column[0] for column in cursor.description]
        return [dict(zip(names, row)) for row in cursor.fetchall()]


def read(identifier: UUID, region):
    with session() as connection:
        initialize(connection)
        row = connection.execute(
            "SELECT body FROM geo_executions WHERE id=? AND region=?", (identifier.hex, region)
        ).fetchone()
        return json.loads(decompress(row[0])) if row else None


def erase(region, identifier: UUID | None = None):
    with session() as connection:
        initialize(connection)
        if identifier:
            connection.execute(
                "DELETE FROM geo_executions WHERE region=? AND id=?", (region, identifier.hex)
            )
        else:
            connection.execute("DELETE FROM geo_executions WHERE region=?", (region,))


def csv_text(region):
    stream = io.StringIO()
    fields = ("id", "region", "algorithm", "started", "finished", "status", "compute_ms")
    writer = csv.DictWriter(stream, fieldnames=fields)
    writer.writeheader()
    writer.writerows(list_runs(region))
    return stream.getvalue()
