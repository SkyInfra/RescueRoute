import { useEffect, useRef, useState } from 'react';
import * as maplibre from 'maplibre-gl';
import type { FeatureCollection } from 'geojson';
import { Globe2, MapPin, RefreshCw, X } from 'lucide-react';
import { geoApi, type Catalog, type City } from './model';

type Verification = {
  name: string;
  source: string;
  acquired: string;
  version: string;
  nodes: number;
  edges: number;
  facilities: number;
  bounds: number[];
  bytes: number;
};

export function RegionSelector({
  catalog,
  label,
  disabled,
  onCity,
  onCountry,
  onManager,
}: {
  catalog?: Catalog;
  label: string;
  disabled: boolean;
  onCity: (city?: City) => void;
  onCountry: () => void;
  onManager: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  return (
    <div className="region-selector">
      <button aria-expanded={open} onClick={() => setOpen(!open)} disabled={disabled}>
        <MapPin size={14} />
        {label}
      </button>
      {open && (
        <div className="region-menu">
          <input
            aria-label="Search cities"
            placeholder="Search Pakistan cities"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button
            onClick={() => {
              onCountry();
              setOpen(false);
            }}
          >
            <Globe2 size={14} /> Browse Pakistan
          </button>
          <button
            onClick={() => {
              onCity();
              setOpen(false);
            }}
          >
            COMSATS / Park Road classroom pack
          </button>
          <div className="region-options">
            {catalog?.cities
              .filter((city) => city.name.toLowerCase().includes(query.toLowerCase()))
              .map((city) => (
                <button
                  key={city.id}
                  disabled={!city.installed}
                  onClick={() => {
                    onCity(city);
                    setOpen(false);
                  }}
                >
                  {city.name}
                  <small>{city.installed ? 'Offline routing' : 'Browsing only'}</small>
                </button>
              ))}
          </div>
          <button
            onClick={() => {
              onManager();
              setOpen(false);
            }}
          >
            Manage routing datasets
          </button>
        </div>
      )}
    </div>
  );
}

export function DatasetManager({
  catalog,
  onCity,
  onClose,
  refresh,
}: {
  catalog?: Catalog;
  onCity: (city?: City) => void;
  onClose: () => void;
  refresh: () => void;
}) {
  const [details, setDetails] = useState<Verification>();
  const [state, setState] = useState('');
  const [job, setJob] = useState<{
    phase: string;
    action?: string;
    region?: string;
    bytes?: number;
    total?: number;
    detail?: string;
  }>();
  const previous = useRef('');
  const working = !!job && !['idle', 'complete', 'failed', 'cancelled'].includes(job.phase);
  useEffect(() => {
    let alive = true;
    function read() {
      geoApi<NonNullable<typeof job>>('dataset/jobs')
        .then((next) => {
          if (!alive) return;
          setJob(next);
          if (next.phase === 'complete' && previous.current !== 'complete') refresh();
          previous.current = next.phase;
        })
        .catch((error) => {
          if (alive) setState(error.message);
        });
    }
    read();
    const timer = setInterval(read, 1100);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [refresh]);
  async function maintain(region: string, action: 'update' | 'remove' | 'restore') {
    if (
      action === 'remove' &&
      !window.confirm('Disable this region locally? The bundled pack can be restored.')
    )
      return;
    if (
      action === 'update' &&
      !window.confirm('Download up to 220 MB from Geofabrik and rebuild this routing pack locally?')
    )
      return;
    try {
      setJob(await geoApi(`dataset/jobs/${action}?region=${region}`, {}));
      setState('');
    } catch (error) {
      setState((error as Error).message);
    }
  }

  async function verify(region: string) {
    setState('Validating the installed pack…');
    setDetails(undefined);
    try {
      setDetails(await geoApi<Verification>(`dataset?region=${region}`));
      setState('Pack verified.');
    } catch (error) {
      setState((error as Error).message);
    }
  }
  return (
    <section className="geo-modal" role="dialog" aria-label="Routing dataset manager">
      <header>
        <h2>Routing datasets</h2>
        <button aria-label="Close dataset manager" onClick={onClose}>
          <X size={17} />
        </button>
      </header>
      <p>
        OpenStreetMap routing is available inside the published bounds. Installed packs work offline.
        Dataset tools in the repository prepare and validate updates.
      </p>
      {job?.phase && job.phase !== 'idle' && (
        <p role="status">
          {catalog?.regions.find((pack) => pack.id === job.region)?.name ?? job.region} ·{' '}
          {job.phase === 'complete'
            ? job.action === 'remove'
              ? 'Disabled locally'
              : 'Validated and available'
            : job.phase.replaceAll('_', ' ')}
          {job.bytes != null ? ` · ${(job.bytes / 1_000_000).toFixed(1)} MB` : ''}
          {job.total ? ` / ${(job.total / 1_000_000).toFixed(1)} MB` : ''}
          {job.detail && ` · ${job.detail}`}
          {working && (
            <button
              onClick={() => geoApi('dataset/cancel', {}).catch((error) => setState(error.message))}
            >
              Cancel dataset task
            </button>
          )}
        </p>
      )}
      {state && <p role="status">{state}</p>}
      {details && (
        <div className="reading">
          <strong>{details.name}</strong>
          <p>
            {details.nodes.toLocaleString()} intersections · {details.edges.toLocaleString()} directed
            roads · {details.facilities} facilities
          </p>
          <p>
            Bounds {details.bounds.join(', ')} · {details.version ?? 'Park Road classroom release'}
          </p>
          <small>Acquired {details.acquired} · OpenStreetMap / ODbL</small>
        </div>
      )}
      <div className="dataset-list">
        {catalog?.regions.map((pack) => (
          <div key={pack.id}>
            <div>
              <strong>{pack.name}</strong>
              <small>
                {pack.province} ·{' '}
                {pack.installed
                  ? `${(pack.bytes / 1_000_000).toFixed(2)} MB installed`
                  : 'Install locally'}
              </small>
            </div>
            <button disabled={!pack.installed} onClick={() => verify(pack.id)}>
              <RefreshCw size={13} /> Verify
            </button>
            <button
              disabled={!pack.installed}
              onClick={() => {
                onCity(catalog.cities.find((city) => city.region === pack.id));
                onClose();
              }}
            >
              Activate
            </button>
            {pack.id !== 'park-road' && (
              <div className="dataset-actions">
                <button disabled={working} onClick={() => maintain(pack.id, 'update')}>
                  {pack.installed ? 'Update' : 'Download'}
                </button>
                {pack.installed ? (
                  <button disabled={working} onClick={() => maintain(pack.id, 'remove')}>
                    Remove
                  </button>
                ) : (
                  <button disabled={working} onClick={() => maintain(pack.id, 'restore')}>
                    Restore bundled
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export function CountryOverview({
  catalog,
  close,
  activate,
}: {
  catalog?: Catalog;
  close: () => void;
  activate: (city: City) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [online, setOnline] = useState(false);
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState('');
  const selected = useRef(activate);
  selected.current = activate;
  useEffect(() => {
    if (!host.current) return;
    setFailure('');
    setReady(false);
    const controller = new AbortController();
    const map = new maplibre.Map({
      container: host.current,
      center: [69.6, 29.8],
      zoom: 4.8,
      minZoom: 4,
      maxZoom: 18,
      renderWorldCopies: false,
      style: online
        ? 'https://tiles.openfreemap.org/styles/liberty'
        : {
            version: 8,
            sources: {},
            layers: [{ id: 'water', type: 'background', paint: { 'background-color': '#cedfe5' } }],
          },
    });
    const markers: maplibre.Marker[] = [];
    const resize = new ResizeObserver(() => map.resize());
    resize.observe(host.current);
    map.addControl(new maplibre.NavigationControl(), 'top-right');
    map.on('error', () => {
      if (online) setFailure('The online map could not load. Return to the offline country map.');
    });
    map.on('load', async () => {
      try {
        if (!online) {
          const response = await fetch('/api/geo/overview', { signal: controller.signal });
          if (!response.ok) throw Error('The offline country geometry could not load.');
          const data = (await response.json()) as FeatureCollection;
          if (controller.signal.aborted) return;
          map.addSource('country', { type: 'geojson', data });
          map.addLayer({
            id: 'countries',
            type: 'fill',
            source: 'country',
            filter: ['==', ['get', 'kind'], 'country'],
            paint: {
              'fill-color': ['match', ['get', 'name'], 'Pakistan', '#eae5cf', '#edecea'],
              'fill-outline-color': '#b1b8a6',
            },
          });
          map.addLayer({
            id: 'national-roads',
            type: 'line',
            source: 'country',
            filter: ['==', ['get', 'kind'], 'road'],
            paint: {
              'line-color': [
                'match',
                ['get', 'highway'],
                'motorway',
                '#b16b39',
                'trunk',
                '#c69058',
                '#b5a680',
              ],
              'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.45, 10, 2],
              'line-opacity': 0.7,
            },
          });
          const packs =
            catalog?.regions
              .filter((pack) => pack.installed)
              .map((pack) => {
                const [w, s, e, n] = pack.bounds;
                return {
                  type: 'Feature' as const,
                  properties: {},
                  geometry: {
                    type: 'Polygon' as const,
                    coordinates: [
                      [
                        [w, s],
                        [e, s],
                        [e, n],
                        [w, n],
                        [w, s],
                      ],
                    ],
                  },
                };
              }) ?? [];
          map.addSource('packs', {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: packs },
          });
          map.addLayer({
            id: 'packs',
            type: 'line',
            source: 'packs',
            paint: { 'line-color': '#164c73', 'line-width': 1.3, 'line-dasharray': [2, 2] },
          });
        }
        for (const city of catalog?.cities ?? []) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'country-pin';
          button.textContent = city.name;
          button.disabled = !city.installed;
          button.onclick = () => selected.current(city);
          const offset: [number, number] =
            city.id === 'islamabad'
              ? [19, -19]
              : city.id === 'rawalpindi'
                ? [32, 12]
                : city.id === 'swabi'
                  ? [-9, -15]
                  : [0, 0];
          markers.push(
            new maplibre.Marker({ element: button, offset }).setLngLat(city.center).addTo(map),
          );
        }
        map.once('idle', () => setReady(true));
      } catch (error) {
        if (!controller.signal.aborted) setFailure((error as Error).message);
      }
    });
    return () => {
      controller.abort();
      resize.disconnect();
      markers.forEach((marker) => marker.remove());
      map.remove();
    };
  }, [online, catalog]);
  return (
    <section className="country-overlay" aria-label="Pakistan geographical overview">
      <div className="map-host" ref={host} />
      <div className="country-toolbar">
        <div>
          <strong>Pakistan map</strong>
          <small>
            {online ? 'Online street browsing' : 'Offline main roads · dashed routing boundaries'}
          </small>
        </div>
        <button aria-pressed={online} onClick={() => setOnline(!online)}>
          {online ? 'Use offline map' : 'Browse online streets'}
        </button>
        <button onClick={close}>
          <X size={15} /> Return to workspace
        </button>
        {(!ready || failure) && <span role="status">{failure || 'Loading geography…'}</span>}
      </div>
      <span className="country-attribution">
        <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> ·{' '}
        {online ? (
          <a href="https://openfreemap.org/">OpenFreeMap / OpenMapTiles</a>
        ) : (
          <a href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth</a>
        )}
      </span>
    </section>
  );
}
