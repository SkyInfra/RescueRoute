"""Prepare and verify compressed routable packs from bounded OSM XML files."""

import argparse
import subprocess
import sys
from datetime import UTC, datetime
from pathlib import Path

from scripts.regions import REGIONS

SOURCE = "https://download.geofabrik.de/asia/pakistan-latest.osm.pbf"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_dir", type=Path)
    parser.add_argument("--region", choices=REGIONS, action="append")
    parser.add_argument("--output", type=Path, default=Path("data/geography"))
    parser.add_argument("--acquired", default=datetime.now(UTC).date().isoformat())
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    for region in args.region or REGIONS:
        name, _, _, bounds = REGIONS[region]
        subprocess.run(
            [
                sys.executable,
                "scripts/prepare_geography.py",
                str(args.source_dir / f"{region}.osm"),
                "--source-url",
                SOURCE,
                "--acquired",
                args.acquired,
                "--version",
                f"osm-{args.acquired}",
                "--bounds",
                *(str(value) for value in bounds),
                "--name",
                name,
                "--output",
                str(args.output / f"{region}.json.gz"),
            ],
            check=True,
        )


if __name__ == "__main__":
    main()
