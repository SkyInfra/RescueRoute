import type { FeatureCollection, LineString, Point, Polygon } from 'geojson';

export type Position = [number, number];
export type Algorithm = 'bfs' | 'dfs' | 'ids' | 'ucs' | 'astar';
export type Objective = 'distance' | 'time' | 'hazard';
export type Workspace =
  | 'autonomous'
  | 'operations'
  | 'search'
  | 'compare'
  | 'optimize'
  | 'allocation'
  | 'reason'
  | 'builder'
  | 'reports';
export type Equipment = 'medical' | 'fire' | 'extrication' | 'water';
export type UnitKind = 'ambulance' | 'firetruck' | 'rescue';
export type Category =
  | 'accident'
  | 'medical'
  | 'fire'
  | 'vehicle_fire'
  | 'collapse'
  | 'flood'
  | 'multiple'
  | 'infrastructure'
  | 'industrial'
  | 'unknown';
export type MapTool =
  'inspect' | 'incident' | 'start' | 'goal' | 'vehicle' | 'close' | 'hospital' | 'hazard' | 'traffic';
export type Conditions = {
  traffic?: Record<string, 'moderate' | 'heavy' | 'construction'>;
  closures: string[];
  hazards: Record<string, number>;
};
export type Emergency = {
  id: string;
  node: string;
  category: Category;
  severity: 'critical' | 'severe' | 'moderate';
  equipment: Equipment;
  vehicle_type: UnitKind;
  people: number;
  transport: boolean;
};
export type Vehicle = {
  id: string;
  node: string;
  kind: UnitKind;
  equipment: Equipment[];
  available: boolean;
  capacity: number;
  fuel: number;
};
export type Scenario = {
  region?: string;
  title: string;
  emergencies: Emergency[];
  units: Vehicle[];
  facility: string;
  hospital_capacity: number;
  hospital_available: boolean;
  conditions: Conditions;
};
export type Facility = {
  id: string;
  position: Position;
  kind: 'hospital' | 'clinic' | 'fire_station' | 'university';
  name: string;
  access_node: string | null;
  access_m: number | null;
  address?: string;
};
export type Road = {
  u: string;
  v: string;
  shape: Position[];
  corridor: string;
  name: string;
  length_m: number;
  travel_seconds: number;
  posted_speed: string;
  speed_kph: number;
  oneway: boolean;
  highway?: string;
};
export type MapData = {
  metadata: {
    name: string;
    acquired: string;
    region?: string;
    version?: string;
    source: string;
    bounds: [number, number, number, number];
    nodes: number;
    edges: number;
  };
  nodes: Record<string, Position>;
  roads: Record<string, Road>;
  facilities: Facility[];
  map: FeatureCollection<
    Point | LineString | Polygon,
    { kind: string; highway?: string; name?: string; facility?: string; corridor?: string }
  >;
};
export type Event = {
  event: string;
  step: number;
  line: number;
  depth?: number;
  depth_limit?: number;
  current_node?: string;
  neighbor?: string;
  edge_id?: string | null;
  frontier_edges?: string[];
  frontier?: unknown[];
  g?: number;
  h?: number;
  f?: number;
  explored_count?: number;
  [key: string]: unknown;
};
export type Route = {
  run_id?: string;
  execution_id?: string;
  unique?: number;
  max_depth?: number;
  trace_total?: number;
  iterations?: { limit: number; status: string; expansions: number }[];
  status: string;
  algorithm: Algorithm;
  path: string[];
  edge_ids: string[];
  distance_m: number;
  travel_seconds: number;
  path_cost: number | null;
  path_length: number | null;
  expanded: number;
  explored_edges: number;
  max_frontier: number;
  compute_ms: number;
  objective: Objective;
  cost_unit: string;
  trace?: Event[];
  trace_truncated: boolean;
};
export type Measures = Pick<Route, 'edge_ids' | 'distance_m' | 'travel_seconds' | 'path_cost'> & {
  cost_unit?: string;
};
export type Allocation = {
  execution_id?: string;
  compute_ms?: number;
  attempted?: number;
  unassigned?: string[];
  status: string;
  domains: Record<string, string[]>;
  assignments: Record<string, string>;
  trace: Event[];
  backtracks: number;
};
export type Mission = {
  region?: string;
  speed?: number;
  current_road?: string;
  destination?: string;
  hospital_name?: string;
  incident_node?: string;
  estimated_travel_s?: number | null;
  replan_count?: number;
  road_change?: { corridor?: string; name: string; affected: boolean; reopened: boolean };
  fleet?: Mission[];
  status: string;
  phase: string;
  algorithm: Algorithm;
  incident: string;
  vehicle: string | null;
  position: Position;
  bearing: number;
  seconds: number;
  traveled_m: number;
  remaining: Measures;
  route: Route | null;
  previous_edges: string[];
  allocation?: Allocation;
  replan?: {
    previous: Measures;
    replacement: Measures;
    distance_delta_m: number | null;
    time_delta_s: number | null;
  };
  closures: string[];
  events: { event: string; seconds: number; message: string }[];
};
export type Optimization = {
  execution_id?: string;
  compute_ms?: number;
  iterations?: number;
  termination?: string;
  improvement?: number;
  improvement_percent?: number;
  parameters?: Record<string, number>;
  status: string;
  algorithm: string;
  objective: Objective;
  unreachable?: string[][];
  initial?: string[];
  best?: string[];
  initial_edges?: string[];
  best_edges?: string[];
  initial_cost?: number;
  best_cost?: number;
  generations?: {
    step: number;
    best: number;
    average?: number;
    best_fitness?: number;
    average_fitness?: number;
    worst_fitness?: number;
  }[];
  trace?: Event[];
  legs?: Record<string, string[]>;
};
export type Inference = {
  execution_id?: string;
  compute_ms?: number;
  status?: string;
  road_scope?: string;
  engine: string;
  query?: string;
  facts: unknown[];
  bindings?: Record<string, string | number>[];
  conclusions?: string[];
  proof?: unknown;
  trace?: Event[];
  blocked: { vehicle: string; reasons: string[] }[];
  road_facts?: number;
};
export type Report = { created: string; kind: string; result: unknown };
export const algorithms: Algorithm[] = ['astar', 'ucs', 'bfs', 'dfs', 'ids'];
export const algorithmName: Record<Algorithm, string> = {
  astar: 'A*',
  ucs: 'UCS',
  bfs: 'BFS',
  dfs: 'DFS',
  ids: 'IDS',
};
export const algorithmDescription: Record<Algorithm, string> = {
  astar: 'Road cost + geographical lower bound',
  ucs: 'Lowest accumulated road cost',
  bfs: 'Fewest directed road segments',
  dfs: 'Explore one branch before backtracking',
  ids: 'Increasing depth limits on real roads',
};
export const categories: Record<Category, string> = {
  accident: 'Road accident',
  medical: 'Medical emergency',
  fire: 'Building fire',
  vehicle_fire: 'Vehicle fire',
  collapse: 'Building collapse',
  flood: 'Flood or natural disaster',
  unknown: 'Uncertain emergency',
  multiple: 'Multiple-location emergency',
  industrial: 'Industrial accident',
  infrastructure: 'Infrastructure disruption',
};
export const tools: Record<MapTool, string> = {
  inspect: 'Inspect map',
  incident: 'Place emergency',
  start: 'Set origin',
  goal: 'Set destination',
  vehicle: 'Place vehicle',
  close: 'Close road',
  hospital: 'Select hospital',
  hazard: 'Penalize road',
  traffic: 'Simulate traffic',
};
export const distance = (value: number) =>
  value >= 1000 ? `${(value / 1000).toFixed(2)} km` : `${Math.round(value)} m`;
export const duration = (value: number) => {
  const seconds = Math.round(value);
  return seconds >= 60 ? `${Math.floor(seconds / 60)}m ${seconds % 60}s` : `${seconds} s`;
};
export const metric = (value: number | null | undefined) =>
  value == null ? '—' : new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(value);
export const label = (value: string) => value.replaceAll('_', ' ');
export function file(name: string, data: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
export class GeoRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly outcome?: string,
  ) {
    super(message);
  }
}
export async function geoApi<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(
    `/api/geo/${path}`,
    body === undefined
      ? undefined
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        },
  );
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const detail = data?.detail;
    throw new GeoRequestError(
      typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(' · ')
          : `Local service returned HTTP ${response.status}.`,
      response.status,
      response.headers.get('X-Execution-Outcome') ?? undefined,
    );
  }
  return response.json() as Promise<T>;
}

export type City = {
  id: string;
  name: string;
  province: string;
  region: string;
  center: Position;
  installed: boolean;
};
export type Pack = {
  id: string;
  name: string;
  province: string;
  bounds: [number, number, number, number];
  bytes: number;
  installed: boolean;
};
export type Catalog = { cities: City[]; regions: Pack[] };
export type LocationMatch = {
  name: string;
  kind: string;
  position: Position;
  facility?: string;
  node?: string;
  edge?: string;
};
export type HospitalMatch = Facility & {
  straight_m: number;
  road_m: number | null;
  eta_s: number | null;
};
export type HistoryRow = {
  id: string;
  region: string;
  algorithm: string;
  status: string;
  started: string;
  finished: string;
  compute_ms: number;
};
export type RunData = { input: Record<string, unknown>; output: Record<string, unknown> };
export type MapMode = 'street' | 'dark' | 'analysis';
export type Camera = { points: Position[]; token: number; avoidPanel?: boolean };
