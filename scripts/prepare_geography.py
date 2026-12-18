"""Prepare the bounded OSM extract. OSMnx prepares topology only; routing is local Python."""

import argparse
import gzip
import hashlib
import json
import re
import tempfile
import xml.etree.ElementTree as ET
from datetime import UTC, datetime
from pathlib import Path

import osmnx as ox

BOUNDS = (73.125, 33.636, 73.177, 33.671)
ROAD_TYPES = {
    "motorway": 100,
    "trunk": 80,
    "primary": 60,
    "secondary": 45,
    "tertiary": 40,
    "unclassified": 30,
    "residential": 30,
    "living_street": 15,
    "service": 15,
}
FACILITY_TYPES = {"hospital", "clinic", "fire_station", "university"}
BLOCKED_ACCESS = {"private", "no", "customers", "permit"}


def tags(element):
    return {tag.attrib["k"]: tag.attrib["v"] for tag in element.findall("tag")}


def in_bounds(point):
    x, y = point
    return BOUNDS[0] <= x <= BOUNDS[2] and BOUNDS[1] <= y <= BOUNDS[3]


def coordinate(x, y):
    return [round(float(x), 7), round(float(y), 7)]


def feature(identifier, kind, geometry, properties):
    return {
        "type": "Feature",
        "id": identifier,
        "geometry": {"type": kind, "coordinates": geometry},
        "properties": properties,
    }


def first(value, default=""):
    # OSMnx aggregates different way tags into unordered lists during simplification.
    if isinstance(value, list):
        return min(map(str, value), default=default)
    return str(value) if value is not None else default


def main():
    global BOUNDS  # Selected only inside the standalone preparation process.
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Local OSM XML or Overpass JSON with way geometry")
    parser.add_argument("--source-url", required=True)
    parser.add_argument("--acquired", default=datetime.now(UTC).date().isoformat())
    parser.add_argument("--output", type=Path, default=Path("data/geography/islamabad.json"))
    parser.add_argument("--bounds", nargs=4, type=float, metavar=("WEST", "SOUTH", "EAST", "NORTH"))
    parser.add_argument("--name", default="Islamabad · COMSATS / Park Road")
    parser.add_argument("--version")
    args = parser.parse_args()
    if args.bounds:
        BOUNDS = tuple(args.bounds)
    original = args.source.read_bytes()
    if not original or len(original) > 160_000_000:
        raise SystemExit("Expected a bounded OSM extract of at most 160 MB.")
    if original.lstrip().startswith(b"{"):
        source = overpass_xml(json.loads(original))
    else:
        if b"<!DOCTYPE" in original.upper() or b"<!ENTITY" in original.upper():
            raise SystemExit("OSM XML document types and entity declarations are disabled.")
        source = ET.fromstring(original)
    if source.tag != "osm":
        raise SystemExit("The input is not an OSM extract.")

    all_nodes = {element.get("id"): element for element in source.findall("node")}
    points = {
        key: coordinate(node.get("lon"), node.get("lat"))
        for key, node in all_nodes.items()
        if node.get("lon") is not None and node.get("lat") is not None
    }
    raw_graph = ET.Element("osm", version="0.6", generator="RescueRoute bounded preparation")
    allowed = {
        "highway",
        "name",
        "name:en",
        "maxspeed",
        "oneway",
        "junction",
        "bridge",
        "tunnel",
        "layer",
        "ref",
        "service",
    }
    ox.settings.useful_tags_way = sorted(set(ox.settings.useful_tags_way) | allowed)
    seen_nodes = set()
    overlays, facilities, places = [], [], []
    for node in all_nodes.values():
        key = node.attrib["id"]
        info = tags(node)
        if key not in points or not in_bounds(points[key]):
            continue
        if mapped_facility(info):
            facilities.append(facility(f"n{key}", points[key], info))
        if info.get("place") and info.get("name"):
            places.append({"name": info["name"], "position": points[key]})
    for way in source.findall("way"):
        info = tags(way)
        key = way.attrib["id"]
        nodes = [item.attrib["ref"] for item in way.findall("nd")]
        coords = [points[node] for node in nodes if node in points]
        if not coords or not any(in_bounds(coord) for coord in coords):
            continue
        if mapped_facility(info):
            middle = coordinate(
                sum(p[0] for p in coords) / len(coords), sum(p[1] for p in coords) / len(coords)
            )
            if in_bounds(middle):
                facilities.append(facility(f"w{key}", middle, info))
        land = (
            "water"
            if info.get("natural") == "water" or info.get("waterway") == "riverbank"
            else "park"
            if info.get("leisure") == "park"
            or info.get("landuse") in {"grass", "forest", "farmland", "recreation_ground"}
            else "building"
            if info.get("building")
            else None
        )
        if land and len(coords) >= 4 and coords[0] == coords[-1] and all(in_bounds(p) for p in coords):
            overlays.append(feature(f"area-{key}", "Polygon", [coords], {"kind": land}))
        if (
            info.get("waterway") in {"stream", "river", "drain"}
            and len(coords) >= 2
            and all(in_bounds(p) for p in coords)
        ):
            overlays.append(feature(f"water-{key}", "LineString", coords, {"kind": "waterway"}))
        highway = info.get("highway", "")
        access = info.get("motor_vehicle", info.get("vehicle", info.get("access")))
        if (
            highway.removesuffix("_link") not in ROAD_TYPES
            or access in BLOCKED_ACCESS
            or info.get("area") == "yes"
            or info.get("oneway") == "reversible"
        ):
            continue
        # Retain a boundary buffer of one OSM vertex so roads reach the edge of the extract.
        keep = [
            node in points
            and any(n in points and in_bounds(points[n]) for n in nodes[max(0, i - 1) : i + 2])
            for i, node in enumerate(nodes)
        ]
        groups, current = [], []
        for node, included in zip(nodes, keep):
            if included:
                current.append(node)
            elif current:
                groups.append(current)
                current = []
        if current:
            groups.append(current)
        for i, group in enumerate(groups):
            if len(group) < 2:
                continue
            # Synthetic XML way IDs only split the original way at the extract boundary.
            # Runtime provenance uses the original way ID retained in the ref mapping.
            way_id = int(key) * 1000 + i
            entry = ET.SubElement(raw_graph, "way", id=str(way_id))
            for node in group:
                seen_nodes.add(node)
                ET.SubElement(entry, "nd", ref=node)
            for tag, value in info.items():
                if tag in allowed:
                    ET.SubElement(entry, "tag", k=tag, v=value)
    raw_graph[:0] = [
        ET.Element("node", id=key, lon=str(points[key][0]), lat=str(points[key][1]))
        for key in sorted(seen_nodes, key=int)
    ]
    with tempfile.TemporaryDirectory() as directory:
        path = Path(directory) / "roads.osm"
        ET.ElementTree(raw_graph).write(path, encoding="utf-8")
        graph = ox.graph_from_xml(path, simplify=True, retain_all=True)
    nodes = {str(key): coordinate(node["x"], node["y"]) for key, node in graph.nodes(data=True)}
    edges = []
    for source_id, target_id, key, edge in sorted(graph.edges(keys=True, data=True)):
        if source_id == target_id:
            continue
        u, v = str(source_id), str(target_id)
        shape = (
            [coordinate(*point) for point in edge["geometry"].coords]
            if "geometry" in edge
            else [nodes[u], nodes[v]]
        )
        if shape[0] != nodes[u] and shape[-1] == nodes[u]:
            shape.reverse()
        if shape[0] != nodes[u] or shape[-1] != nodes[v]:
            raise ValueError("OSMnx edge geometry did not match its endpoints.")
        way_ids = edge["osmid"] if isinstance(edge["osmid"], list) else [edge["osmid"]]
        highway = first(edge["highway"], "unclassified")
        speed_text = first(edge.get("maxspeed"))
        speed_match = re.fullmatch(r"([0-9]+)(?:\s*(mph|km/h|kph))?", speed_text)
        speed = (
            float(speed_match[1]) * (1.609344 if speed_match[2] == "mph" else 1) if speed_match else 0
        )
        speed = speed if 0 < speed <= 130 else 0
        corridor = hashlib.sha256(repr(min(shape, shape[::-1])).encode()).hexdigest()[:16]
        edges.append(
            {
                "id": f"{u}:{v}:{key}",
                "u": u,
                "v": v,
                "shape": shape,
                "corridor": corridor,
                "highway": highway,
                "name": first(edge.get("name:en")) or first(edge.get("name")),
                "length_m": round(edge["length"], 3),
                "speed_kph": speed or ROAD_TYPES.get(highway.removesuffix("_link"), 25),
                "posted_speed": speed_text,
                "oneway": bool(edge.get("oneway")),
                "osm_ways": sorted({int(way_id) // 1000 for way_id in way_ids}),
            }
        )
    data = {
        "metadata": {
            "name": args.name,
            "source": args.source_url,
            "acquired": args.acquired,
            "bounds": list(BOUNDS),
            "input_sha256": hashlib.sha256(original).hexdigest(),
            "license": "ODbL",
            "nodes": len(nodes),
            "edges": len(edges),
            "osmnx": ox.__version__,
        },
        "nodes": nodes,
        "edges": edges,
        "features": overlays,
        "facilities": facilities,
        "places": places,
    }
    if not edges or not any(item["kind"] == "hospital" and item["name"] for item in facilities):
        raise SystemExit("The extract did not contain an adequate road network and named hospital.")
    if args.version:
        data["metadata"]["version"] = args.version
    args.output.parent.mkdir(parents=True, exist_ok=True)
    temporary = args.output.with_suffix(".tmp")
    payload = (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    temporary.write_bytes(
        gzip.compress(payload, compresslevel=6, mtime=0) if args.output.suffix == ".gz" else payload
    )
    temporary.replace(args.output)
    print(data["metadata"])
    print(f"{len(facilities)} mapped facilities")


def mapped_facility(info):
    name = info.get("name:en", info.get("name", "")).strip().casefold()
    return info.get("amenity") in FACILITY_TYPES and name != "fire extinguisher"


def facility(identifier, position, info):
    return {
        "id": identifier,
        "position": position,
        "kind": info["amenity"],
        "name": info.get("name:en", info.get("name", "")),
    }


def overpass_xml(data):
    root = ET.Element("osm", version="0.6", generator="Overpass")
    known = {}
    for item in data.get("elements", []):
        kind = item.get("type")
        if kind == "node":
            element = known.get(item["id"])
            if element is None:
                element = ET.SubElement(
                    root, "node", id=str(item["id"]), lon=str(item["lon"]), lat=str(item["lat"])
                )
                known[item["id"]] = element
        elif (
            kind == "way"
            and len(item.get("nodes", [])) == len(item.get("geometry", []))
            and item.get("geometry")
        ):
            element = ET.SubElement(root, "way", id=str(item["id"]))
            for identifier, coord in zip(item["nodes"], item["geometry"]):
                if identifier not in known:
                    known[identifier] = ET.SubElement(
                        root, "node", id=str(identifier), lon=str(coord["lon"]), lat=str(coord["lat"])
                    )
                ET.SubElement(element, "nd", ref=str(identifier))
        else:
            continue
        for key, value in item.get("tags", {}).items():
            ET.SubElement(element, "tag", k=key, v=value)
    return root


if __name__ == "__main__":
    main()
