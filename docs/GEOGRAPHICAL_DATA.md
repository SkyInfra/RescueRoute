# Pakistan geographical data and routing packs

V5 acquired the public Geofabrik Pakistan PBF on 18 December 2026 Pakistan time. The PBF reports replication timestamp `2026-12-17T21:20:51Z` and SHA-256 `d1b3226c635f37882ea7d7f203459e13b615455d36eb32337458498eee2f6090`. It is the public extract without contributor-account metadata. [Geofabrik Pakistan download](https://download.geofabrik.de/asia/pakistan.html)

Routing packs are bounded urban extracts. The bounds use west, south, east, north in WGS84. The city selector shows the chosen city and a dashed outline indicates its routing extent. The Islamabad and Rawalpindi city markers activate the same metropolitan pack. The Park Road lesson uses the separately verified V4 extract.

| Routing region | Bounds | Road vertices | Directed edges | Mapped facilities |
|---|---|---:|---:|---:|
| Islamabad–Rawalpindi | 72.93, 33.51, 73.24, 33.79 | 90,606 | 219,327 | 253 |
| Lahore | 74.19, 31.39, 74.48, 31.66 | 133,872 | 344,141 | 349 |
| Karachi | 66.89, 24.78, 67.26, 25.09 | 170,987 | 481,357 | 1,541 |
| Peshawar | 71.39, 33.91, 71.72, 34.11 | 31,216 | 78,573 | 106 |
| Faisalabad | 72.94, 31.30, 73.22, 31.56 | 57,535 | 162,760 | 134 |
| Multan | 71.32, 30.06, 71.63, 30.34 | 40,801 | 104,927 | 125 |
| Quetta | 66.88, 30.08, 67.13, 30.34 | 30,826 | 75,175 | 32 |
| Hyderabad | 68.22, 25.28, 68.52, 25.51 | 19,445 | 52,562 | 92 |
| Swabi | 72.36, 34.02, 72.58, 34.22 | 2,508 | 5,797 | 2 |
| Park Road classroom pack | 73.125, 33.636, 73.177, 33.671 | 1,254 | 2,697 | 9 |

See the [measurements file](../artifacts/v5/measurements.json) for compressed byte sizes, hospital counts, input digests, and per-city verified routes. The V4 source and digest are preserved in the [V4 audit](V4_COMPLETION_AUDIT.md) and original Git checkpoint.

## Build or update regional data

The installed application uses the shipped packs as-is. The optional preparation dependencies and these commands work with a supplied copy of the PBF.

```bash
.venv/bin/python -m pip install -r requirements-geography.txt
.venv/bin/python -m scripts.manage_regions download
.venv/bin/python -m scripts.extract_regions .local/geography/download/pakistan.osm.pbf .run/regions
.venv/bin/python -m scripts.build_regions .run/regions --output .run/prepared
.venv/bin/python -m scripts.manage_regions install swabi .run/prepared/swabi.json.gz
.venv/bin/python -m scripts.manage_regions verify swabi
```

In the dataset manager, **Update** downloads the fixed Geofabrik source, processes the chosen region in the background, validates the prepared gzip pack, and activates it atomically. The manager shows downloaded bytes and the processing stage. Cancelling stops the maintenance subprocess. **Remove** disables a routing pack locally, moves any override to a recovery directory, and preserves the bundled copy for **Restore bundled**. CLI changes can be picked up by restarting the app. The dataset catalog shows installed status and size. Disk and download limits apply before activation.

PyOsmium clips the PBF, and OSMnx prepares directed geometry and parallel arcs. Runtime search uses RescueRoute's Python algorithms. The offline country view includes simplified OSM motorways, trunks, and primary roads, plus Natural Earth boundaries and mapped place labels. Its dashed boxes show installed routing. For finer nationwide browsing, enable the online OpenFreeMap style explicitly. The app downloads no tiles for offline caching. [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/) · [OpenFreeMap integration and attribution](https://openfreemap.org/quick_start/)

## Licensing and interpretation

OpenStreetMap roads and facilities are © OpenStreetMap contributors and released under the ODbL. Retain attribution and the database share-alike obligations for derivative dataset distributions. Natural Earth context is public domain. The default shipped map requires no API keys. Satellite imagery and elevation rendering require a separately authorized provider and are unavailable in this release. [OpenStreetMap copyright and ODbL](https://www.openstreetmap.org/copyright) · [OSMF attribution guidance](https://osmfoundation.org/wiki/Attribution_Guidelines)

The project uses numeric posted speeds where available and otherwise applies road-class estimates. It models direction and parallel arcs, and filters known restricted-access ways. OSM completeness, transient traffic, and legal vehicle access require independent verification. Turn-restriction relations are outside the graph model. Hospital access is a nearby mapped road vertex, and facility records carry no verified live capacity, equipment, or status. Regional facility addresses are generally absent from the prepared packs.
