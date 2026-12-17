# Islamabad geographical data

The bundled WGS84 extract covers longitude 73.125 to 73.177° E and latitude 33.636 to 33.671° N around COMSATS University Islamabad, Park Road, Chak Shahzad, and Tarlai. It contains 1,254 retained intersections and 2,697 directed road segments. It does not cover Rawalpindi. The source data was acquired on 17 December 2026. [OpenStreetMap bounded source extract](https://api.openstreetmap.org/api/0.6/map?bbox=73.125,33.636,73.177,33.671)

The Overpass servers queried during preparation returned errors. The shipped cache comes from a single bounded OpenStreetMap API response. Its SHA-256 is `a563923b7e44a1f2b5c6415ba0910615491f36223c90119bf5c23385d3bb2bc5`. Use a supplied local export or one bounded Overpass export to rebuild. The preparation script strips contributor metadata, retains selected driving and contextual map tags, clips ways at the boundary, and uses OSMnx 2.2.0 to consolidate non-intersection vertices while preserving edge geometries. The result carries source way identifiers, posted speed tags where available, mapped one-way direction, physical corridor IDs, and separate IDs for parallel directed arcs. Routing executes in the project's Python algorithms. [OSMnx user reference](https://osmnx.readthedocs.io/en/latest/user-reference.html)

```bash
.venv/bin/python -m pip install -r requirements-geography.txt
.venv/bin/python scripts/prepare_geography.py /path/to/your-bounded.osm \
  --acquired 2026-12-17 \
  --source-url 'https://api.openstreetmap.org/api/0.6/map?bbox=73.125,33.636,73.177,33.671'
```

The release includes the prepared GeoJSON-compatible graph bundle under `data/geography/islamabad.json`. Two independent builds from the saved source produced identical bytes. The bundle SHA-256 is `9a9a335468417117dafafaf379bdb61827a46947e3eb0176cf19bfe306c8654d`. FastAPI validates it and MapLibre draws vector layers locally. No public tiles, font endpoints, or basemap service requests are needed. The interface shows the cached map and backend connection separately. A request to an attribution link opens the external OpenStreetMap website only when chosen.

| Mapped hospital | Facility identifier |
|---|---|
| Shakeela Shabir Hospital | `n1668718996` |
| Begam Jan Hospital | `n1668719004` |
| HBS General Hospital | `n7417878942` |
| Islamabad Medical Complex | `w263922691` |

The four names above are OpenStreetMap labels. Road access uses the nearest retained road vertex within 200 metres, and point selection requires a vertex within 175 metres. Geographic proximity does not verify entrances or road access permissions. The dataset purposely excludes an OSM fire-station tag named “fire extinguisher”, which does not establish a verifiable fire station. The rescue units in the exercise are simulated. Live hospital status, bed availability, traffic, speed changes, emergencies, road closures, and GPS locations are outside the dataset.

Where a supported numeric posted speed is present, routing uses it. Else it uses a documented class default in `scripts/prepare_geography.py`. Times are model estimates. OSM completeness, local vehicle access restrictions, and intersection turn restrictions require independent verification for operational use. The graph models direction and parallel arcs. It does not include OSM turn-restriction relations or emergency priority maneuvers.

The bundled geographical database is derived from © OpenStreetMap contributors and distributed under the ODbL. Preserve attribution and the database share-alike obligations when redistributing a derivative. The application source is separate from the OSM database. [OpenStreetMap copyright and ODbL](https://www.openstreetmap.org/copyright) · [OSMF attribution guidelines](https://osmfoundation.org/wiki/Attribution_Guidelines)
