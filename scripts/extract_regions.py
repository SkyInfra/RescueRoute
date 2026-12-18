"""Clip a local Pakistan PBF to bounded XML inputs without repeated downloads."""

import argparse
import json
from contextlib import ExitStack
from pathlib import Path
from xml.sax.saxutils import quoteattr

import osmium

from scripts.regions import REGIONS

AMENITIES = {"hospital", "clinic", "fire_station", "university"}
HIGHWAYS = {
    "motorway",
    "trunk",
    "primary",
    "secondary",
    "tertiary",
    "unclassified",
    "residential",
    "living_street",
    "service",
}
KEYS = {
    "name",
    "name:en",
    "amenity",
    "place",
    "highway",
    "maxspeed",
    "oneway",
    "junction",
    "motor_vehicle",
    "vehicle",
    "access",
    "area",
    "bridge",
    "tunnel",
    "layer",
    "ref",
    "service",
    "leisure",
    "natural",
    "landuse",
    "waterway",
    "addr:street",
    "addr:city",
    "addr:housenumber",
}


def contains(bounds, x, y):
    w, s, e, n = bounds
    return w <= x <= e and s <= y <= n


def tag_xml(tags):
    return "".join(f"<tag k={quoteattr(tag.k)} v={quoteattr(tag.v)}/>" for tag in tags if tag.k in KEYS)


def extract(source, target, registry):
    nodes = {city: {} for city in registry}
    national_roads = []
    with ExitStack() as stack:
        ways = {city: stack.enter_context((target / f"{city}.ways").open("w")) for city in registry}
        for obj in osmium.FileProcessor(source).with_locations():
            tags = obj.tags
            if obj.is_node():
                if not obj.location.valid() or not (
                    tags.get("amenity") in AMENITIES or tags.get("place")
                ):
                    continue
                for city, bounds in registry.items():
                    if contains(bounds, obj.lon, obj.lat):
                        nodes[city][obj.id] = (obj.lon, obj.lat, tag_xml(tags))
                continue
            if not obj.is_way():
                continue
            highway = tags.get("highway", "").removesuffix("_link")
            water = tags.get("waterway") in {"river", "riverbank"}
            if highway not in HIGHWAYS and tags.get("amenity") not in AMENITIES and not water:
                continue
            refs = [(n.ref, n.lon, n.lat) for n in obj.nodes if n.location.valid()]
            if len(refs) < 2:
                continue
            if highway in {"motorway", "trunk", "primary"}:
                coordinates = [[round(x, 4), round(y, 4)] for _, x, y in refs]
                simplified = [
                    p for i, p in enumerate(coordinates) if i % 4 == 0 or i == len(coordinates) - 1
                ]
                national_roads.append(
                    {
                        "type": "Feature",
                        "geometry": {"type": "LineString", "coordinates": simplified},
                        "properties": {
                            "kind": "road",
                            "highway": highway,
                            "name": tags.get("name:en", tags.get("name", "")),
                        },
                    }
                )
            xml = None
            for city, bounds in registry.items():
                if not any(contains(bounds, x, y) for _, x, y in refs):
                    continue
                if xml is None:
                    body = "".join(f'<nd ref="{key}"/>' for key, _, _ in refs)
                    xml = f'<way id="{obj.id}">{body}{tag_xml(tags)}</way>\n'
                ways[city].write(xml)
                for key, x, y in refs:
                    nodes[city].setdefault(key, (x, y, ""))
    for city in registry:
        tmp = target / f"{city}.ways"
        with (target / f"{city}.osm").open("w") as output, tmp.open() as input_file:
            output.write('<osm version="0.6" generator="RescueRoute regional preprocessing">\n')
            for key, (x, y, tag_data) in sorted(nodes[city].items()):
                output.write(f'<node id="{key}" lon="{x}" lat="{y}">{tag_data}</node>\n')
            for line in input_file:
                output.write(line)
            output.write("</osm>\n")
        tmp.unlink()
    (target / "national-roads.json").write_text(json.dumps(national_roads, separators=(",", ":")))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--region", choices=REGIONS, action="append")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    extract(args.source, args.output, {key: REGIONS[key][3] for key in args.region or REGIONS})


if __name__ == "__main__":
    main()
