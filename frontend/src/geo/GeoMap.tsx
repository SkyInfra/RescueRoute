import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { GeoJSONSource, StyleSpecification } from 'maplibre-gl';
import { routeColors, routeDashes, type RouteGroup } from './AutonomousRoutes';
import type { ExplorationLayer } from './AutonomousExploration';
import type { MapResponder, RoutingGeometry } from './Autonomous';
import along from '@turf/along';
import length from '@turf/length';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import type { Feature, FeatureCollection, LineString, Point } from 'geojson';
import {
  type Camera,
  type Event,
  type MapData,
  type MapMode,
  type Mission,
  type Position,
  type Road,
  type Route,
  type Scenario,
} from './model';

export type MapView = { center: Position; zoom: number };
export type MapPick = {
  position: Position;
  edge?: string;
  facility?: string;
  name?: string;
  responder?: string;
};
type Props = {
  data: MapData;
  scenario: Scenario;
  route?: Route | null;
  frame?: Event;
  explored?: string[];
  reveal?: boolean;
  mission?: Mission | null;
  start?: string;
  goal?: string;
  follow?: boolean;
  onPick?: (pick: MapPick) => void;
  overlay?: { edges: string[]; color: string }[];
  autonomous?: boolean;
  pickingIncident?: boolean;
  candidateOpacity?: number;
  dispatchGroups?: RouteGroup[];
  dispatchPrefix?: string;
  dispatchSelection?: Route | null;
  dispatchFleet?: MapResponder[];
  otherDispatchFleet?: MapResponder[];
  dispatchIncidents?: { id: string; position?: Position | null }[];
  completedIncidents?: { id: string; position?: Position | null }[];
  parkedPositions?: Record<string, Position>;
  dispatchHistory?: boolean;
  dispatchSearch?: ExplorationLayer[];
  playbackRoutes?: boolean;
  highlight?: string[];
  fitToken: number;
  panel: boolean;
  overview: boolean;
  view?: MapView;
  onView?: (view: MapView) => void;
  preferRoute: boolean;
  visibleLayers: { explored: boolean; frontier: boolean; facilities: boolean };
  mode: MapMode;
  camera?: Camera;
  location?: Position;
  snappedLocation?: Position;
  routingGeometry?: RoutingGeometry;
  trackedPosition?: Position;
  onRoads?: (roads: Record<string, Road>) => void;
};
maplibregl.setWorkerUrl(workerUrl);
maplibregl.setWorkerCount(2);

const empty: FeatureCollection = { type: 'FeatureCollection', features: [] };
const baseStyle: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [
    {
      id: 'surface',
      type: 'background',
      paint: { 'background-color': '#e9eee5' },
    },
  ],
};
const highwayMajor = ['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link'];
const primary = ['secondary', 'tertiary', 'secondary_link', 'tertiary_link'];

function icon(
  map: maplibregl.Map,
  id: string,
  text: string,
  tint: string,
  background: string,
  marker = false,
) {
  if (map.hasImage(id)) return;
  const canvas = document.createElement('canvas');
  const measure = canvas.getContext('2d')!;
  measure.font = '600 12px Inter,sans-serif';
  const width = marker ? 30 : Math.min(220, Math.ceil(measure.measureText(text).width) + 16);
  const height = marker ? 30 : 23;
  canvas.width = width * 2;
  canvas.height = height * 2;
  const g = canvas.getContext('2d')!;
  g.scale(2, 2);
  g.fillStyle = background;
  g.strokeStyle = marker ? '#fffefa' : '#d9e3dc';
  g.lineWidth = marker ? 2.5 : 1;
  g.beginPath();
  if (marker) g.arc(width / 2, height / 2, 13, 0, Math.PI * 2);
  else g.roundRect(0.5, 0.5, width - 1, height - 1, 6);
  g.fill();
  g.stroke();
  g.font = marker ? '700 15px Inter,sans-serif' : '600 11px Inter,sans-serif';
  g.fillStyle = tint;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, width / 2, height / 2, width - 5);
  map.addImage(id, g.getImageData(0, 0, canvas.width, canvas.height), { pixelRatio: 2 });
}

function responderIcons(map: maplibregl.Map) {
  for (const [kind, tint] of [
    ['ambulance', '#1d4ed8'],
    ['firetruck', '#b43c18'],
    ['rescue', '#63369a'],
  ]) {
    if (map.hasImage(kind)) continue;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 76;
    const context = canvas.getContext('2d')!;
    context.scale(2, 2);
    context.fillStyle = tint;
    context.strokeStyle = '#ffffff';
    context.lineWidth = 2.4;
    context.beginPath();
    context.arc(19, 19, 16, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.moveTo(8, 14);
    context.lineTo(21, 14);
    context.lineTo(21, 17);
    context.lineTo(26, 17);
    context.lineTo(30, 22);
    context.lineTo(30, 25);
    context.lineTo(8, 25);
    context.closePath();
    context.fill();
    context.fillStyle = tint;
    for (const x of [13, 25]) {
      context.beginPath();
      context.arc(x, 25, 2.5, 0, Math.PI * 2);
      context.fill();
    }
    context.lineWidth = 1.8;
    context.strokeStyle = tint;
    context.beginPath();
    if (kind === 'ambulance') {
      context.moveTo(11, 19);
      context.lineTo(18, 19);
      context.moveTo(14.5, 15.5);
      context.lineTo(14.5, 22.5);
    } else if (kind === 'firetruck') {
      context.moveTo(10, 21);
      context.lineTo(19, 16);
      context.moveTo(12, 22);
      context.lineTo(21, 17);
    } else {
      context.moveTo(10, 21);
      context.lineTo(14, 16);
      context.lineTo(18, 21);
    }
    context.stroke();
    map.addImage(kind, context.getImageData(0, 0, 76, 76), { pixelRatio: 2 });
  }
  icon(map, 'heading', '▲', '#fff', '#0b1220', true);
}

function addLayers(map: maplibregl.Map, data: MapData) {
  const roadSeen = new Set<string>();
  const features = data.map.features.filter((feature) => {
    if (feature.properties.kind !== 'road') return true;
    const key = feature.properties.corridor;
    if (!key || roadSeen.has(key)) return false;
    roadSeen.add(key);
    return true;
  });
  map.addSource('base', { type: 'geojson', data: { type: 'FeatureCollection', features } });
  map.addSource('street-detail', { type: 'geojson', data: empty });
  map.addLayer({
    id: 'land',
    type: 'fill',
    source: 'base',
    filter: ['==', ['geometry-type'], 'Polygon'],
    paint: {
      'fill-color': [
        'match',
        ['get', 'kind'],
        'building',
        '#d7dfd8',
        'water',
        '#a8ccd5',
        'park',
        '#d8e5cc',
        '#e4e9de',
      ],
      'fill-outline-color': '#d6e0d7',
      'fill-opacity': 0.84,
    },
  });
  map.addLayer({
    id: 'stream',
    type: 'line',
    source: 'base',
    filter: ['==', ['get', 'kind'], 'waterway'],
    paint: { 'line-color': '#a0c5d4', 'line-width': 1.6 },
  });
  const type: maplibregl.ExpressionSpecification = ['get', 'highway'];
  const weight: maplibregl.ExpressionSpecification = [
    'interpolate',
    ['linear'],
    ['zoom'],
    12,
    ['match', type, highwayMajor, 3.4, primary, 2.4, 1.35],
    17,
    ['match', type, highwayMajor, 12, primary, 9, 5],
  ];
  map.addLayer({
    id: 'road-casing',
    type: 'line',
    source: 'base',
    filter: ['==', ['get', 'kind'], 'road'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#a4b7ac', 'line-width': weight },
  });
  map.addLayer({
    id: 'roads',
    type: 'line',
    source: 'base',
    filter: ['==', ['get', 'kind'], 'road'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': ['match', type, highwayMajor, '#f5d69e', primary, '#fff8df', '#fffefa'],
      'line-width': [
        'interpolate',
        ['linear'],
        ['zoom'],
        12,
        ['match', type, highwayMajor, 2.65, primary, 1.65, 0.66],
        17,
        ['match', type, highwayMajor, 10.2, primary, 7.2, 3.6],
      ],
    },
  });
  map.addLayer({
    id: 'road-hit',
    type: 'line',
    source: 'base',
    filter: ['==', ['get', 'kind'], 'road'],
    paint: { 'line-color': '#000', 'line-opacity': 0.001, 'line-width': 15 },
  });

  const [w, s, e, n] = data.metadata.bounds;
  map.addSource('routing-bounds', {
    type: 'geojson',
    data: {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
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
    },
  });
  map.addLayer({
    id: 'routing-boundary',
    type: 'line',
    source: 'routing-bounds',
    paint: { 'line-color': '#527d75', 'line-width': 1.4, 'line-dasharray': [4, 3] },
  });
  map.addLayer({
    id: 'detail-roads',
    type: 'line',
    source: 'street-detail',
    minzoom: 13.5,
    paint: { 'line-color': '#f8fbf7', 'line-width': 1.6 },
  });
  map.addLayer({
    id: 'detail-hit',
    type: 'line',
    source: 'street-detail',
    minzoom: 13.5,
    paint: { 'line-color': '#000', 'line-opacity': 0.001, 'line-width': 13 },
  });
  const names: Feature<Point>[] = [];
  const named = new Set<string>();
  for (const feature of features) {
    const source = feature.properties;
    if (names.length > 170) break;
    if (
      !source.name ||
      (source.kind === 'road' &&
        !highwayMajor.includes(source.highway ?? '') &&
        !primary.includes(source.highway ?? ''))
    )
      continue;
    const key = source.kind + ':' + source.name;
    if (named.has(key)) continue;
    named.add(key);
    const point =
      feature.geometry.type === 'Point'
        ? feature.geometry
        : feature.geometry.type === 'LineString'
          ? along(feature.geometry, length(feature) / 2).geometry
          : null;
    if (!point) continue;
    const id = 'label-' + names.length;
    icon(
      map,
      id,
      source.name,
      source.kind === 'hospital' ? '#125b62' : '#314e48',
      source.kind === 'hospital' ? '#e8faf3' : '#f5f8ed',
    );
    names.push({
      type: 'Feature',
      geometry: point,
      properties: {
        image: id,
        facility: source.facility ?? '',
        kind: source.kind,
        campus: source.name.includes('COMSATS'),
        rank: source.kind === 'hospital' || source.name.includes('COMSATS') ? 0 : 1,
      },
    });
  }
  map.addSource('map-names', { type: 'geojson', data: { type: 'FeatureCollection', features: names } });
  map.addLayer({
    id: 'base-labels',
    type: 'symbol',
    source: 'map-names',
    layout: {
      'icon-image': ['get', 'image'],
      'icon-size': 1,
      'icon-padding': 3,
      'symbol-sort-key': ['get', 'rank'],
      'icon-offset': ['case', ['get', 'campus'], ['literal', [-55, -22]], ['literal', [0, 0]]],
    },
  });

  map.addSource('operation-lines', { type: 'geojson', data: empty });
  for (const [category, color, width] of [
    ['exploration', '#4e9ccb', 3],
    ['frontier', '#8256b6', 3.8],
    ['candidate', '#e8aa36', 5],
    ['old', '#677883', 4],
    ['overlay', '#427f83', 5],
    ['route', '#1767bc', 5.7],
    ['hazard', '#ba791f', 5],
    ['closed', '#c13f44', 5.8],
  ] as const) {
    map.addLayer({
      id: 'ops-' + category,
      type: 'line',
      source: 'operation-lines',
      filter: ['==', ['get', 'kind'], category],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': category === 'overlay' ? ['coalesce', ['get', 'color'], color] : color,
        'line-width': width,
        'line-opacity': category === 'exploration' ? 0.75 : 1,
        ...(category === 'closed' || category === 'old' ? { 'line-dasharray': [1.7, 1.15] } : {}),
      },
    });
  }
  for (const [algorithm, color] of Object.entries(routeColors)) {
    const dashes = routeDashes[algorithm as keyof typeof routeDashes];
    const offset = { bfs: -5, dfs: -3, ids: 2, ucs: 4, astar: 6 }[algorithm];
    for (const [part, tint, width, opacity, dash] of [
      ['roads', color, 3.4, 0.77, dashes],
      ['event', color, 6, 0.92, dashes],
      ['frontier', color, 2.5, 0.8, [0.5, 1.6]],
      ['rejected', '#ac2545', 4.5, 0.9, [0.6, 1.25]],
    ] as const) {
      const id = `search-${algorithm}-${part}`;
      map.addLayer(
        {
          id,
          type: 'line',
          source: 'operation-lines',
          filter: ['==', ['get', 'kind'], id],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': tint,
            'line-width': width,
            'line-opacity': opacity,
            'line-dasharray': [...dash],
            'line-offset': offset ?? 0,
          },
        },
        'ops-old',
      );
    }
    map.addLayer(
      {
        id: 'dispatch-' + algorithm,
        type: 'line',
        source: 'operation-lines',
        filter: ['==', ['get', 'kind'], 'dispatch-' + algorithm],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': color,
          'line-width': 2.6,
          'line-opacity': 0.43,
          'line-dasharray': dashes,
        },
      },
      'ops-closed',
    );
  }
  for (const [id, color, width] of [
    ['dispatch-outline', '#f9fff6', 11],
    ['dispatch-selected', '#167047', 7],
  ] as const) {
    map.addLayer(
      {
        id,
        type: 'line',
        source: 'operation-lines',
        filter: ['in', ['get', 'kind'], ['literal', ['dispatch-selected', 'other-dispatch-selected']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color':
            id === 'dispatch-selected'
              ? ['case', ['==', ['get', 'kind'], 'other-dispatch-selected'], '#536e87', color]
              : color,
          'line-width': width,
        },
      },
      'ops-closed',
    );
  }
  icon(map, 'incident', '!', '#fff', '#be3e41', true);
  icon(map, 'completed-incident', '✓', '#fff', '#566675', true);
  icon(map, 'station', '+', '#fff', '#176377', true);
  icon(map, 'hospital', '+', '#176377', '#f6fff8', true);
  icon(map, 'origin', 'A', '#fff', '#163e68', true);
  icon(map, 'destination', 'B', '#fff', '#1e7570', true);
  icon(map, 'current', '•', '#fff', '#ac741d', true);
  icon(map, 'vehicle', '➤', '#fff', '#1767bc', true);
  responderIcons(map);
  icon(map, 'private-location', '•', '#fff', '#7847a9', true);
  icon(map, 'routing-location', '+', '#fff', '#176377', true);
  icon(map, 'unit', '•', '#fff', '#345e7e', true);
  icon(map, 'rejected', '×', '#fff', '#ae343b', true);
  icon(map, 'assigned', '✓', '#fff', '#25755f', true);
  map.addSource('operation-points', { type: 'geojson', data: empty });
  map.addLayer({
    id: 'dispatch-search-nodes',
    type: 'circle',
    source: 'operation-points',
    filter: ['has', 'searchNode'],
    paint: {
      'circle-radius': ['match', ['get', 'searchNode'], 'current', 7, 'frontier', 4, 2.5],
      'circle-color': ['get', 'color'],
      'circle-opacity': ['match', ['get', 'searchNode'], 'frontier', 0.28, 0.85],
      'circle-stroke-width': ['match', ['get', 'searchNode'], 'current', 2, 'frontier', 1.2, 0],
      'circle-stroke-color': [
        'case',
        ['==', ['get', 'searchNode'], 'current'],
        '#fffefa',
        ['get', 'color'],
      ],
    },
  });
  map.addLayer({
    id: 'hospital-points',
    type: 'symbol',
    source: 'operation-points',
    filter: ['==', ['get', 'image'], 'hospital'],
    layout: { 'icon-image': 'hospital', 'icon-size': 0.78, 'icon-allow-overlap': false },
  });
  map.addLayer({
    id: 'operation-points',
    type: 'symbol',
    source: 'operation-points',
    filter: [
      'all',
      ['has', 'image'],
      ['!=', ['get', 'image'], 'hospital'],
      ['!=', ['get', 'image'], 'heading'],
    ],
    layout: {
      'icon-image': ['get', 'image'],
      'icon-size': [
        'interpolate',
        ['linear'],
        ['zoom'],
        10,
        0.68,
        16,
        ['case', ['get', 'selected'], 1.16, 0.89],
      ],
      'icon-allow-overlap': true,
      'icon-rotate': ['coalesce', ['get', 'bearing'], 0],
      'icon-offset': [
        'match',
        ['get', 'image'],
        'firetruck',
        ['literal', [13, -10]],
        'rescue',
        ['literal', [-13, 11]],
        ['literal', [0, 0]],
      ],
    },
  });
  map.addLayer({
    id: 'dispatch-heading',
    type: 'symbol',
    source: 'operation-points',
    filter: ['==', ['get', 'image'], 'heading'],
    layout: {
      'icon-image': 'heading',
      'icon-size': 0.47,
      'icon-allow-overlap': true,
      'icon-offset': [0, -44],
      'icon-rotate': ['get', 'bearing'],
      'icon-rotation-alignment': 'map',
    },
  });
}
function updateLayers(map: maplibregl.Map, props: Props) {
  const data = props.data;
  const positionOf = (node: string) => props.routingGeometry?.nodes[node] ?? data.nodes[node];
  const lines: Feature<LineString>[] = [];
  const used = new Set<string>();
  // Closures belong to the selected mission, including all its active responders.
  const closures = props.autonomous
    ? (props.dispatchFleet?.find(({ motion }) =>
        ['moving', 'paused', 'unreachable'].includes(motion.status),
      )?.motion.closures ?? [])
    : (props.mission?.closures ?? props.scenario.conditions.closures);
  const corridor = (id: string) => (props.routingGeometry?.roads[id] ?? data.roads[id])?.corridor;
  const blocked = new Set(closures.map(corridor).filter(Boolean));
  const unavailable = (id: string) => blocked.has(corridor(id)) || closures.includes(id);
  const emit = (keys: string[], kind: string, color?: string) => {
    if (
      props.autonomous &&
      kind.startsWith('dispatch-') &&
      kind !== 'dispatch-selected' &&
      keys.some(unavailable)
    )
      return;
    for (const key of keys) {
      if (
        props.autonomous &&
        (kind === 'old' || kind.startsWith('search-') || kind === 'dispatch-selected') &&
        unavailable(key)
      )
        continue;
      const road = props.routingGeometry?.roads[key] ?? data.roads[key];
      const token =
        kind +
        ':' +
        (kind.startsWith('dispatch-') || kind.startsWith('search-') ? key : (road?.corridor ?? key));
      if (!road || used.has(token)) continue;
      used.add(token);
      lines.push({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: road.shape },
        properties: { kind, color, edge: key },
      });
    }
  };
  const points: Feature<Point>[] = [];
  const point = (
    coords: Position | undefined,
    image: string,
    selected = false,
    bearing?: number,
    facility?: string,
    vehicleLabel?: string,
    responder?: string,
  ) => {
    if (coords)
      points.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: coords },
        properties: { image, selected, bearing, facility, vehicleLabel, responder },
      });
  };
  if (props.visibleLayers.explored) emit(props.explored ?? [], 'exploration');
  if (props.visibleLayers.frontier) emit(props.frame?.frontier_edges ?? [], 'frontier');
  if (typeof props.frame?.edge_id === 'string') emit([props.frame.edge_id], 'candidate');
  if (!props.autonomous || props.dispatchHistory) emit(props.mission?.previous_edges ?? [], 'old');
  if (props.dispatchHistory && props.dispatchFleet && props.dispatchFleet.length > 1)
    props.dispatchFleet.forEach(({ motion }) => emit(motion.previous_edges ?? [], 'old'));
  const vehicles = [...(props.dispatchFleet ?? []), ...(props.otherDispatchFleet ?? [])];
  const onMap = new Map(vehicles.map((entry) => [entry.id, entry]));
  props.mission?.fleet?.forEach((unit) => emit(unit.remaining.edge_ids, 'overlay', '#278b8a'));
  if (props.frame?.event === 'reject' && props.frame.edge_id) emit([props.frame.edge_id], 'closed');
  props.overlay?.forEach((layer) => emit(layer.edges, 'overlay', layer.color));
  if (props.autonomous) {
    for (const layer of props.dispatchSearch ?? []) {
      const kind = 'search-' + layer.algorithm;
      if (props.visibleLayers.explored) emit(layer.roads, kind + '-roads');
      if (props.visibleLayers.frontier) emit(layer.frame?.frontier_edges ?? [], kind + '-frontier');
      if (layer.frame?.edge_id)
        emit([layer.frame.edge_id], kind + (layer.frame.event === 'reject' ? '-rejected' : '-event'));
      if (props.playbackRoutes) emit(layer.route, 'dispatch-' + layer.algorithm);
      const addSearchNode = (id: string, searchNode: string) => {
        const coordinates = positionOf(id);
        if (coordinates)
          points.push({
            type: 'Feature',
            geometry: { type: 'Point', coordinates },
            properties: { searchNode, color: routeColors[layer.algorithm] },
          });
      };
      if (props.visibleLayers.explored) layer.visited.forEach((id) => addSearchNode(id, 'visited'));
      if (props.visibleLayers.frontier) layer.frontier.forEach((id) => addSearchNode(id, 'frontier'));
      if (layer.frame?.current_node) addSearchNode(layer.frame.current_node, 'current');
    }
    map.getContainer().dataset.searchRoads = JSON.stringify(
      lines
        .filter((feature) => feature.properties?.kind.startsWith('search-'))
        .map((feature) => [feature.properties?.kind, feature.properties?.edge]),
    );
    map.getContainer().dataset.searchNodes = String(points.length);
    for (const group of props.dispatchGroups ?? []) {
      const prefix = props.dispatchPrefix ? [props.dispatchPrefix] : [];
      emit([...prefix, ...group.edge_ids], 'dispatch-' + group.algorithms[0]);
    }
    const displayed = (entry: MapResponder) => {
      if (!['moving', 'paused'].includes(entry.motion.status)) return [];
      const edges = entry.motion.route?.edge_ids ?? [];
      // Keep the complete plan for review. Once a traveled edge closes, draw only navigation ahead.
      if (props.dispatchFleet?.includes(entry) && edges.some(unavailable))
        return entry.motion.remaining?.edge_ids?.filter((id) => !unavailable(id)) ?? [];
      return edges;
    };
    if (props.dispatchFleet?.length) {
      for (const responder of props.dispatchFleet) emit(displayed(responder), 'dispatch-selected');
    } else {
      emit(props.dispatchSelection?.edge_ids ?? [], 'dispatch-selected');
    }
    for (const responder of props.otherDispatchFleet ?? []) {
      if (['moving', 'paused'].includes(responder.motion.status))
        emit(responder.motion.route?.edge_ids ?? [], 'other-dispatch-selected');
    }
    map.getContainer().dataset.dispatchVehicles = JSON.stringify(
      [...onMap.values()].map((entry) => ({
        id: entry.id,
        type: entry.type,
        position: entry.motion.position,
        edges: displayed(entry),
      })),
    );
    map.getContainer().dataset.dispatchIncidents = JSON.stringify(
      props.dispatchIncidents?.filter(({ position }) => position).map(({ id }) => id) ?? [],
    );
    map.getContainer().dataset.completedIncidents = JSON.stringify(
      props.completedIncidents?.filter(({ position }) => position).map(({ id }) => id) ?? [],
    );
    map.getContainer().dataset.dispatchEndpoints = JSON.stringify(
      [props.start, props.goal].filter(Boolean),
    );
    const selected = lines.filter((feature) => feature.properties?.kind === 'dispatch-selected');
    map.getContainer().dataset.selectedRouteEdges = selected
      .map((feature) => feature.properties?.edge)
      .join(',');
    map.getContainer().dataset.otherRouteEdges = lines
      .filter((feature) => feature.properties?.kind === 'other-dispatch-selected')
      .map((feature) => feature.properties?.edge)
      .join(',');
    map.getContainer().dataset.candidateRouteGroups = String(
      new Set(
        lines
          .filter(
            (feature) =>
              feature.properties?.kind.startsWith('dispatch-') &&
              feature.properties.kind !== 'dispatch-selected',
          )
          .map((feature) => feature.properties?.kind),
      ).size,
    );
    map.getContainer().dataset.simulatedPosition = props.mission?.position.join(',') ?? '';
  } else {
    for (const key of [
      'dispatchIncidents',
      'completedIncidents',
      'dispatchEndpoints',
      'dispatchVehicles',
      'selectedRouteEdges',
      'otherRouteEdges',
      'candidateRouteGroups',
      'searchRoads',
      'searchNodes',
      'simulatedPosition',
    ])
      delete map.getContainer().dataset[key];
    if (props.reveal) emit(props.route?.edge_ids ?? [], 'route');
    if (props.mission && props.mission.status !== 'ready')
      emit(props.mission.remaining.edge_ids, 'route');
  }
  emit(
    [
      ...Object.keys(props.scenario.conditions.hazards),
      ...Object.keys(props.scenario.conditions.traffic ?? {}),
    ],
    'hazard',
  );
  emit(closures, 'closed');
  map.getContainer().dataset.closedEdges = JSON.stringify(
    lines.filter((line) => line.properties?.kind === 'closed').map((line) => line.properties?.edge),
  );
  props.scenario.emergencies.forEach((incident) =>
    point(data.nodes[incident.node], 'incident', props.highlight?.includes(incident.id)),
  );
  props.completedIncidents?.forEach(({ position }) =>
    point(position ?? undefined, 'completed-incident'),
  );
  props.dispatchIncidents?.forEach(({ position }) => point(position ?? undefined, 'incident'));
  props.scenario.units
    .filter(
      (unit) =>
        unit.id !== props.mission?.vehicle &&
        !onMap.has(unit.id) &&
        !props.mission?.fleet?.some((active) => active.vehicle === unit.id),
    )
    .forEach((unit) => {
      const active = props.highlight?.includes(unit.id);
      const marker =
        active && props.frame?.event === 'reject'
          ? 'rejected'
          : active && props.frame?.event === 'assign'
            ? 'assigned'
            : 'unit';
      point(props.parkedPositions?.[unit.id] ?? data.nodes[unit.node], marker, active);
    });
  for (const [id, position] of Object.entries(props.parkedPositions ?? {}))
    if (!onMap.has(id) && !props.scenario.units.some((unit) => unit.id === id)) point(position, 'unit');
  if (props.visibleLayers.facilities)
    data.facilities
      .filter((item) => item.kind === 'hospital')
      .forEach((item) => {
        const selected = item.id === props.scenario.facility;
        point(item.position, selected ? 'station' : 'hospital', selected, undefined, item.id);
      });
  if (props.start) point(positionOf(props.start), 'origin');
  if (props.goal) point(positionOf(props.goal), 'destination');
  if (props.frame?.current_node) point(data.nodes[props.frame.current_node], 'current', true);
  if (props.location) point(props.location, 'private-location', true);
  if (props.snappedLocation) point(props.snappedLocation, 'routing-location', true);
  props.mission?.fleet
    ?.filter((unit) => unit.vehicle !== props.mission?.vehicle)
    .forEach((unit) => point(unit.position, 'vehicle', true, unit.bearing - 90));
  if (onMap.size) {
    for (const entry of onMap.values()) {
      point(
        entry.motion.position,
        entry.type,
        entry.id === props.mission?.vehicle,
        0,
        undefined,
        undefined,
        entry.id,
      );
      point(
        entry.motion.position,
        'heading',
        false,
        entry.motion.bearing,
        undefined,
        undefined,
        entry.id,
      );
    }
  } else if (props.mission?.position) {
    point(props.mission.position, 'vehicle', true, props.mission.bearing - 90);
  }
  (map.getSource('operation-lines') as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: lines,
  });
  (map.getSource('operation-points') as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: points,
  });
}

function applyMode(map: maplibregl.Map, mode: MapMode) {
  map.setPaintProperty(
    'surface',
    'background-color',
    mode === 'dark' ? '#1b2731' : mode === 'analysis' ? '#edf0f1' : '#e9eee5',
  );
  map.setPaintProperty('roads', 'line-opacity', mode === 'analysis' ? 0.65 : 1);
  map.setPaintProperty(
    'land',
    'fill-opacity',
    mode === 'dark' ? 0.27 : mode === 'analysis' ? 0.22 : 0.84,
  );
  map.setPaintProperty('road-casing', 'line-color', mode === 'dark' ? '#47606b' : '#a4b7ac');
  map.setPaintProperty('detail-roads', 'line-color', mode === 'dark' ? '#516472' : '#f8fbf7');
}

function positionCamera(map: maplibregl.Map, camera?: Camera) {
  if (!camera?.points.length) return;
  if (camera.points.length === 1) {
    map.easeTo({
      center: camera.points[0],
      zoom: Math.max(14, map.getZoom()),
      duration: 380,
      bearing: 0,
    });
    return;
  }
  const bounds = new maplibregl.LngLatBounds(camera.points[0], camera.points[0]);
  camera.points.forEach((point) => bounds.extend(point));
  const host = map.getContainer();
  const panel =
    camera.avoidPanel && host.clientWidth > 650
      ? host.closest('.geo-main')?.querySelector('.decision-panel')?.getBoundingClientRect()
      : undefined;
  const right = panel
    ? Math.min(
        host.clientWidth - 160,
        Math.max(105, host.getBoundingClientRect().right - panel.left + 28),
      )
    : 105;
  map.fitBounds(bounds, {
    padding: { top: 65, bottom: 100, left: 55, right },
    duration: 420,
    maxZoom: 17,
    bearing: 0,
  });
}

export function GeoMap(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const { data } = props;
  useEffect(() => {
    if (!host.current) return;
    const [west, south, east, north] = data.metadata.bounds;
    const isPark = (data.metadata.region ?? 'park-road') === 'park-road';
    const displayBounds: maplibregl.LngLatBoundsLike =
      props.overview || !isPark
        ? [
            [west, south],
            [east, north],
          ]
        : [
            [73.141, 33.64],
            [73.174, 33.663],
          ];
    const room = host.current.clientWidth > 880 && props.panel && !props.overview ? 350 : 0;
    const map = new maplibregl.Map({
      container: host.current,
      style: baseStyle,
      bounds: displayBounds,
      fitBoundsOptions: { padding: { top: 65, left: 44, right: 38 + room, bottom: 80 } },
      maxZoom: 19,
      minZoom: 10,
      maxPitch: 0,
      renderWorldCopies: false,
      attributionControl: false,
    });
    if (props.overview && isPark) map.jumpTo({ center: [73.154, 33.65], zoom: 13.3 });
    mapRef.current = map;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let request: AbortController | undefined;
    let lastWindow = '';
    function detail() {
      if (isPark || props.overview || map.getZoom() < 13.6 || !map.getSource('street-detail')) return;
      const box = map.getBounds();
      const center = map.getCenter();
      const w = Math.floor(center.lng / 0.02) * 0.02;
      const s = Math.floor(center.lat / 0.02) * 0.02;
      const west = Math.max(w - 0.025, box.getWest() - 0.02),
        south = Math.max(s - 0.025, box.getSouth() - 0.02);
      const east = Math.min(w + 0.045, box.getEast() + 0.02),
        north = Math.min(s + 0.045, box.getNorth() + 0.02);
      const key = `${w}:${s}`;
      if (key === lastWindow) return;
      lastWindow = key;
      request?.abort();
      request = new AbortController();
      const signal = request.signal;
      fetch(
        `/api/geo/street-detail?region=${data.metadata.region}&west=${west}&south=${south}&east=${east}&north=${north}`,
        { signal },
      )
        .then((response) => {
          if (!response.ok) throw Error();
          return response.json() as Promise<Record<string, Road>>;
        })
        .then((roads) => {
          if (signal.aborted) return;
          const ids = new Set<string>();
          const features: Feature<LineString>[] = Object.entries(roads).flatMap(([edge, road]) => {
            if (ids.has(road.corridor)) return [];
            ids.add(road.corridor);
            return [
              {
                type: 'Feature',
                geometry: { type: 'LineString', coordinates: road.shape },
                properties: { edge, name: road.name },
              },
            ];
          });
          (map.getSource('street-detail') as GeoJSONSource)?.setData({
            type: 'FeatureCollection',
            features,
          });
          latest.current.onRoads?.(roads);
        })
        .catch(() => {
          if (!signal.aborted) lastWindow = '';
        });
    }
    map.on('moveend', () => {
      const center = map.getCenter();
      latest.current.onView?.({ center: [center.lng, center.lat], zoom: map.getZoom() });
      clearTimeout(timer);
      timer = setTimeout(detail, 300);
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: 105 }), 'bottom-left');
    const resize = new ResizeObserver(() => map.resize());
    resize.observe(host.current);
    map.on('load', () => {
      addLayers(map, data);
      applyMode(map, latest.current.mode);
      positionCamera(map, latest.current.camera);
      detail();
      updateLayers(map, latest.current);
      map.once('idle', () => host.current?.setAttribute('data-map-loaded', 'true'));
    });
    map.on('click', (event) => {
      const features = map.getLayer('road-hit')
        ? map.queryRenderedFeatures(event.point, {
            layers: ['operation-points', 'hospital-points', 'base-labels', 'detail-hit', 'road-hit'],
          })
        : [];
      const remaining = latest.current.mission?.remaining.edge_ids;
      const route =
        latest.current.preferRoute && remaining?.length && map.getLayer('ops-route')
          ? map
              .queryRenderedFeatures(
                [
                  [event.point.x - 7, event.point.y - 7],
                  [event.point.x + 7, event.point.y + 7],
                ],
                { layers: ['ops-route'] },
              )
              .find((item) => remaining.includes(item.properties.edge))
          : undefined;
      const dispatchRoad =
        latest.current.autonomous && !latest.current.pickingIncident
          ? map
              .queryRenderedFeatures(event.point, { layers: ['ops-closed', 'dispatch-selected'] })
              .find((item) => item.properties.edge)
          : undefined;
      const edge =
        dispatchRoad ||
        route ||
        features.find((item) => ['road-hit', 'detail-hit'].includes(item.layer.id));
      const facility = features.find((item) => item.properties?.facility);
      const responder = features.find((item) => item.properties?.responder);
      latest.current.onPick?.({
        position: [event.lngLat.lng, event.lngLat.lat],
        edge: edge?.properties.edge,
        facility: facility?.properties.facility,
        responder: responder?.properties.responder,
        name: edge?.properties.name,
      });
    });
    return () => {
      resize.disconnect();
      clearTimeout(timer);
      request?.abort();
      mapRef.current = null;
      map.remove();
    };
  }, [data.map]);
  useEffect(() => {
    if (mapRef.current?.getSource('operation-lines')) updateLayers(mapRef.current, props);
  }, [props]);
  useEffect(() => {
    if (!props.fitToken || !mapRef.current || !host.current) return;
    const [w, s, e, n] = data.metadata.bounds;
    const inset = host.current.clientWidth > 880 && props.panel && !props.overview ? 350 : 0;
    mapRef.current.fitBounds(
      [
        [w, s],
        [e, n],
      ],
      { padding: { left: 35, right: 35 + inset, top: 55, bottom: 78 }, duration: 250, bearing: 0 },
    );
  }, [props.fitToken, props.overview, props.panel, data.map]);
  const synchronized = props.view;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !synchronized) return;
    const center = map.getCenter();
    if (
      Math.abs(center.lng - synchronized.center[0]) + Math.abs(center.lat - synchronized.center[1]) >
        1e-6 ||
      Math.abs(map.getZoom() - synchronized.zoom) > 1e-5
    )
      map.jumpTo(synchronized);
  }, [synchronized]);
  useEffect(() => {
    if (mapRef.current?.getLayer('roads')) applyMode(mapRef.current, props.mode);
  }, [props.mode]);
  useEffect(() => {
    if (mapRef.current?.getLayer('roads')) positionCamera(mapRef.current, props.camera);
  }, [props.camera]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !props.autonomous) return;
    function apply() {
      for (const method of Object.keys(routeColors)) {
        if (map?.getLayer('dispatch-' + method))
          map.setPaintProperty(
            'dispatch-' + method,
            'line-opacity',
            latest.current.candidateOpacity ?? 0.43,
          );
      }
    }
    if (map.getLayer('dispatch-bfs')) apply();
    else map.once('load', apply);
    return () => {
      map.off('load', apply);
    };
  }, [props.candidateOpacity, props.autonomous, data.map]);
  const labels = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const map = mapRef.current;
    const container = labels.current;
    if (!map || !container) return;
    // Place each label in the nearest free screen slot, anchored at its true GPS point.
    function place() {
      if (!map || !container) return;
      const fleet = [
        ...(latest.current.dispatchFleet ?? []),
        ...(latest.current.otherDispatchFleet ?? []),
      ];
      const anchors = fleet.map((item) => map.project(item.motion.position));
      const boxes = anchors.map(({ x, y }) => ({ x, y, w: 23, h: 21 }));
      Array.from(container.children).forEach((element, i) => {
        const button = element as HTMLButtonElement;
        const anchor = anchors[i];
        if (!anchor) return;
        button.style.fontSize = map.getZoom() < 13 ? '10px' : '12px';
        const w = button.offsetWidth / 2 + 4;
        const h = button.offsetHeight / 2 + 2;
        for (let slot = 0; slot < 40; slot++) {
          const x = anchor.x + (slot % 2 ? 1 : -1) * (w + 21);
          const y = anchor.y + (Math.floor(slot / 2) % 2 ? 1 : -1) * (25 + Math.floor(slot / 4) * 2 * h);
          if (x < w || x > container.clientWidth - w || y < h || y > container.clientHeight - h)
            continue;
          if (boxes.some((box) => Math.abs(box.x - x) < box.w + w && Math.abs(box.y - y) < box.h + h))
            continue;
          boxes.push({ x, y, w, h });
          button.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)';
          const line = button.firstElementChild as HTMLElement;
          const dx = anchor.x - x,
            dy = anchor.y - y;
          line.style.width = Math.hypot(dx, dy) + 'px';
          line.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
          return;
        }
        button.style.transform = 'translate(-500px,-500px)';
      });
    }
    place();
    map.on('move', place);
    return () => {
      map.off('move', place);
    };
  }, [props.dispatchFleet, props.otherDispatchFleet, data.map]);
  const followPosition = props.follow ? (props.trackedPosition ?? props.mission?.position) : undefined;
  useEffect(() => {
    if (followPosition && mapRef.current?.getSource('operation-points')) {
      mapRef.current.jumpTo({ center: followPosition });
    }
  }, [followPosition]);
  return (
    <div
      className="geographic-map"
      role="region"
      aria-label={
        data.metadata.region === 'park-road'
          ? 'Islamabad geographical map'
          : `${data.metadata.name} geographical map`
      }
    >
      <div className="map-host" ref={host} />
      <div ref={labels} className="fleet-labels">
        {[...(props.dispatchFleet ?? []), ...(props.otherDispatchFleet ?? [])].map(
          ({ id, type, motion }) => (
            <button
              key={id}
              aria-pressed={props.mission?.vehicle === id}
              title={[
                id,
                type,
                motion.status,
                motion.status === 'unreachable'
                  ? 'Blocked'
                  : motion.status === 'paused' && !motion.route
                    ? 'Awaiting presentation'
                    : Math.round(motion.remaining?.travel_seconds ?? 0) + ' s remaining',
              ].join(' · ')}
              onClick={() => props.onPick?.({ position: motion.position, responder: id })}
            >
              <i />
              <span>{id.replaceAll('_', ' ')}</span>
            </button>
          ),
        )}
      </div>
      <a
        className="map-attribution"
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
      >
        © OpenStreetMap contributors · ODbL
      </a>
    </div>
  );
}
