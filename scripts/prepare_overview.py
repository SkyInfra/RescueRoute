"""Assemble the offline country overview from Natural Earth and OSM linework."""

import argparse
import gzip
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("countries", type=Path)
    parser.add_argument("places", type=Path)
    parser.add_argument("roads", type=Path)
    parser.add_argument("--output", type=Path, default=Path("data/geography/pakistan-overview.json.gz"))
    args = parser.parse_args()
    countries = [
        {
            "type": "Feature",
            "geometry": row["geometry"],
            "properties": {"name": row["properties"]["NAME"], "kind": "country"},
        }
        for row in json.loads(args.countries.read_bytes())["features"]
        if row["properties"]["ADM0_A3"] in {"PAK", "AFG", "IND", "IRN", "CHN", "NPL", "TJK"}
    ]
    places = [
        {
            "type": "Feature",
            "geometry": row["geometry"],
            "properties": {"name": row["properties"]["nameascii"], "kind": "place"},
        }
        for row in json.loads(args.places.read_bytes())["features"]
        if row["properties"]["adm0_a3"] == "PAK"
    ]
    roads = json.loads(args.roads.read_bytes())
    payload = {"type": "FeatureCollection", "features": countries + roads + places}
    args.output.write_bytes(gzip.compress(json.dumps(payload, separators=(",", ":")).encode(), mtime=0))
    print(len(countries), len(places), len(roads))


if __name__ == "__main__":
    main()
