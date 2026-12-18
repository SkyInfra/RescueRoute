"""Download a fixed source, validate local packs, and manage recoverable installations."""

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from time import monotonic
from urllib.error import URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from uuid import uuid4

from backend.app.geography.network import read_pack
from backend.app.geography.registry import COVERAGE, DATA_HOME, bundle_path, pack_path
from scripts.build_regions import SOURCE

MAX_DOWNLOAD = 220_000_000


class RegionalRedirect(HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, message, headers, new_url):
        target = urlsplit(new_url)
        if (
            target.scheme != "https"
            or target.hostname != "download.geofabrik.de"
            or target.port not in (None, 443)
        ):
            raise ValueError("Redirect outside the approved geographical source.")
        return super().redirect_request(request, fp, code, message, headers, new_url)


def download():
    cache = DATA_HOME / "download"
    cache.mkdir(parents=True, exist_ok=True)
    output = cache / "pakistan.osm.pbf"
    temporary = cache / "pakistan.osm.pbf.part"
    request = Request(
        SOURCE, headers={"User-Agent": "RescueRouteAI/5 local university dataset preparation"}
    )
    try:
        deadline = monotonic() + 310
        opener = build_opener(RegionalRedirect())
        for attempt in range(2):
            try:
                with opener.open(request, timeout=45) as response, temporary.open("wb") as file:
                    final = urlsplit(response.geturl())
                    if final.scheme != "https" or final.hostname != "download.geofabrik.de":
                        raise ValueError("Download redirected outside the approved geographical source.")
                    total = int(response.headers.get("Content-Length", 0))
                    size = 0
                    if total > MAX_DOWNLOAD:
                        raise ValueError("The source advertises a download beyond the size cap.")
                    while block := response.read(1024 * 512):
                        size += len(block)
                        if size > MAX_DOWNLOAD:
                            raise ValueError("The source exceeded the download cap.")
                        if monotonic() >= deadline:
                            raise ValueError("The Geofabrik transfer reached the download time limit.")
                        file.write(block)
                        print(
                            json.dumps({"phase": "download", "bytes": size, "total": total}), flush=True
                        )
                    if total and size != total:
                        raise ConnectionError("Geofabrik sent an incomplete file.")
                break
            except (TimeoutError, ConnectionError, URLError) as error:
                if attempt or monotonic() >= deadline:
                    raise ValueError(
                        "Geofabrik could not finish the download. Retry later or restore the bundled pack."
                    ) from error
                print(json.dumps({"phase": "retrying_download", "bytes": 0}), flush=True)
        with temporary.open("rb") as file:
            if b"OSMHeader" not in file.read(32):
                raise ValueError("The downloaded file is not an OSM PBF.")
        os.replace(temporary, output)
        return output
    finally:
        temporary.unlink(missing_ok=True)


def install(region, path):
    if region == "park-road":
        raise ValueError("The bundled Park Road classroom pack is unchanged by regional installations.")
    if not path.name.endswith(".json.gz"):
        raise ValueError("Install a gzip-compressed RescueRoute JSON pack.")
    active = DATA_HOME / "active"
    active.mkdir(parents=True, exist_ok=True)
    target = active / f"{region}.json.gz"
    temporary = active / f"{region}-{uuid4().hex}.json.gz"
    try:
        if path.stat().st_size > MAX_DOWNLOAD:
            raise ValueError("The compressed file exceeds the installation cap.")
        shutil.copyfile(path, temporary)
        extract = read_pack(temporary, region)
        os.replace(temporary, target)
        (DATA_HOME / f"{region}.disabled").unlink(missing_ok=True)
    finally:
        temporary.unlink(missing_ok=True)
    return extract.metadata


def remove(region):
    if region == "park-road":
        raise ValueError("The Park Road classroom pack stays available for offline demonstration.")
    DATA_HOME.mkdir(parents=True, exist_ok=True)
    override = DATA_HOME / "active" / f"{region}.json.gz"
    if override.exists():
        archive = DATA_HOME / "recovery"
        archive.mkdir(parents=True, exist_ok=True)
        override.replace(archive / f"{region}-{uuid4().hex}.json.gz")
    (DATA_HOME / f"{region}.disabled").touch()


def restore(region):
    extract = read_pack(bundle_path(region), region)
    override = DATA_HOME / "active" / f"{region}.json.gz"
    if override.exists():
        remove(region)
    (DATA_HOME / f"{region}.disabled").unlink(missing_ok=True)
    return extract.metadata


def update(region):
    if region == "park-road":
        raise ValueError("Use a regional pack for expandable geographical coverage.")
    try:
        import osmium  # noqa: F401
        import osmnx  # noqa: F401
    except ImportError as exc:
        raise ValueError("Install requirements-geography.txt before preparing a regional pack.") from exc
    source = download()
    directory = DATA_HOME / "build" / region
    print(json.dumps({"phase": "extracting"}), flush=True)
    subprocess.run(
        [
            sys.executable,
            "-m",
            "scripts.extract_regions",
            str(source),
            str(directory),
            "--region",
            region,
        ],
        check=True,
    )
    print(json.dumps({"phase": "preparing"}), flush=True)
    subprocess.run(
        [
            sys.executable,
            "-m",
            "scripts.build_regions",
            str(directory),
            "--region",
            region,
            "--output",
            str(directory),
        ],
        check=True,
    )
    print(json.dumps({"phase": "validating"}), flush=True)
    result = install(region, directory / f"{region}.json.gz")
    print(
        json.dumps({"phase": "complete", "nodes": result["nodes"], "edges": result["edges"]}), flush=True
    )
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    actions.add_parser("download")
    for command in ("verify", "install", "remove", "restore", "update"):
        typed = actions.add_parser(command)
        typed.add_argument("region", choices=COVERAGE)
        if command == "install":
            typed.add_argument("file", type=Path)
    args = parser.parse_args()
    if args.action == "download":
        print(download())
    elif args.action == "update":
        print(update(args.region))
    elif args.action == "verify":
        print(read_pack(pack_path(args.region), args.region).metadata)
    elif args.action == "install":
        print(install(args.region, args.file))
    elif args.action == "remove":
        remove(args.region)
        print("Disabled locally. Bundled data and any displaced local pack can be recovered.")
    else:
        print(restore(args.region))


if __name__ == "__main__":
    main()
