"""Fixed catalogue of routing regions and separate city browsing locations."""

import os
from pathlib import Path
from typing import Literal

from scripts.regions import REGIONS

Region = Literal[
    "park-road",
    "metro",
    "lahore",
    "karachi",
    "peshawar",
    "faisalabad",
    "multan",
    "quetta",
    "hyderabad",
    "swabi",
]
ROOT = Path(__file__).resolve().parents[3] / "data/geography"
DATA_HOME = Path(os.environ.get("RESCUEROUTE_GEOGRAPHY_HOME", ROOT.parents[1] / ".local/geography"))
DEFAULT_REGION = "park-road"
PARK = (73.125, 33.636, 73.177, 33.671)
COVERAGE = {
    DEFAULT_REGION: ("COMSATS / Park Road", "Islamabad Capital Territory", (73.152, 33.652), PARK),
    **REGIONS,
}
CITIES = {
    "islamabad": ("Islamabad", "metro", (73.0479, 33.6844)),
    "rawalpindi": ("Rawalpindi", "metro", (73.0479, 33.5651)),
    **{key: (value[0], key, value[2]) for key, value in REGIONS.items() if key != "metro"},
}


def bundle_path(region: Region):
    if region not in COVERAGE:
        raise ValueError("Unknown routing region.")
    return ROOT / ("islamabad.json" if region == DEFAULT_REGION else f"{region}.json.gz")


def pack_path(region: Region):
    bundled = bundle_path(region)
    if (DATA_HOME / f"{region}.disabled").is_file():
        return DATA_HOME / "unavailable" / bundled.name
    local = DATA_HOME / "active" / bundled.name
    return local if local.is_file() else bundled


def catalog():
    return {
        "cities": [
            {
                "id": key,
                "name": name,
                "region": region,
                "center": center,
                "province": COVERAGE[region][1],
                "installed": pack_path(region).is_file(),
            }
            for key, (name, region, center) in CITIES.items()
        ],
        "regions": [
            {
                "id": key,
                "name": name,
                "province": province,
                "center": center,
                "bounds": bounds,
                "installed": pack_path(key).is_file(),
                "bytes": pack_path(key).stat().st_size if pack_path(key).is_file() else 0,
            }
            for key, (name, province, center, bounds) in COVERAGE.items()
        ],
    }
