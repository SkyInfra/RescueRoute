export type Point = [number, number];
export type Algorithm = 'bfs' | 'dfs' | 'ids' | 'ucs' | 'astar';
export const algorithms: Algorithm[] = ['bfs', 'dfs', 'ids', 'ucs', 'astar'];
export const names: Record<Algorithm, string> = {
  bfs: 'Breadth-first search',
  dfs: 'Depth-first search',
  ids: 'Iterative deepening',
  ucs: 'Uniform-cost search',
  astar: 'A* search',
};
export const terrains = [
  'road',
  'congested',
  'damaged',
  'danger',
  'blocked',
  'building',
  'commercial',
  'water',
  'park',
  'hospital',
  'station',
  'center',
  'bridge',
] as const;
export type Terrain = (typeof terrains)[number];
export type Equipment = 'medical' | 'fire' | 'extrication' | 'water';
export type Vehicle = {
  id: string;
  position: Point;
  kind: 'ambulance' | 'firetruck' | 'rescue';
  equipment: Equipment[];
  available: boolean;
  capacity: number;
  fuel: number;
  mission_limit: number;
  route?: Point[];
  tasks?: string[];
  onboard?: boolean;
};
export type Victim = {
  id: string;
  position: Point;
  severity: 'moderate' | 'severe' | 'critical';
  requires: Equipment;
  hospital: boolean;
  status?: string;
};
export type Incident = {
  position: Point;
  kind: 'fire' | 'earthquake' | 'flood' | 'blockage' | 'collapse';
  tick: number;
};
export type Scenario = {
  name: string;
  description: string;
  grid: Terrain[][];
  costs: Partial<Record<Terrain, number>>;
  vehicles: Vehicle[];
  victims: Victim[];
  incidents: Incident[];
  hospital_capacity: number;
  seed: number;
};
export type Preset = Pick<Scenario, 'name' | 'description'> & { id: string };
export type EventRow = { tick: number; event: string; message: string };
export type Trace = {
  step: number;
  event: string;
  line: number;
  algorithm: string;
  current_node?: Point;
  neighbor?: Point;
  visited?: Point[];
  frontier?: unknown[];
  g?: number;
  h?: number;
  f?: number;
  [key: string]: unknown;
};
export type Search = {
  run_id: string;
  algorithm: Algorithm;
  status: string;
  path: Point[];
  path_length: number | null;
  path_cost: number | null;
  expanded: number;
  unique: number;
  max_frontier: number;
  compute_ms: number;
  trace?: Trace[];
  trace_truncated: boolean;
};
export type Simulation = Pick<Scenario, 'grid' | 'vehicles' | 'victims' | 'name' | 'incidents'> & {
  state: string;
  description?: string;
  costs?: Scenario['costs'];
  plans?: Record<string, Search>;
  prepared?: boolean;
  tick: number;
  speed: number;
  algorithm: Algorithm;
  stats: {
    victims: number;
    rescued: number;
    unreachable: number;
    incidents: number;
    available: number;
    dispatched: number;
  };
  events: EventRow[];
  searches: Search[];
  last_search: Search | null;
};
export type Optimization = {
  algorithm: string;
  status: string;
  initial: string[];
  best?: string[];
  initial_path?: Point[];
  best_path?: Point[];
  route_legs?: Record<string, Point[]>;
  initial_cost?: number;
  best_cost?: number;
  improvement?: number;
  compute_ms?: number;
  history?: {
    step: number;
    best: number;
    average?: number;
    best_fitness?: number;
    average_fitness?: number;
    sequence: string[];
  }[];
  trace: Trace[];
  unreachable?: string[][];
};
export type Allocation = {
  status: string;
  domains: Record<string, string[]>;
  assignments: Record<string, string>;
  backtracks: number;
  trace: Trace[];
};
export type Knowledge = {
  rows: Record<string, string | number>[];
  facts: string[][];
  source: Record<string, string>;
};
export type Expert = {
  initial: unknown[];
  source?: string;
  compute_ms?: number;
  rule_count?: number;
  conclusion_count?: number;
  derived?: string[];
  proof?: unknown;
  goal?: string;
  trace?: Trace[];
  rows?: Knowledge['rows'];
  reasons?: Knowledge['rows'];
};
export type Report = {
  kind: string;
  created: string;
  result: Search[] | Simulation | Optimization | Allocation;
};
export type Page =
  | 'command'
  | 'live'
  | 'search'
  | 'compare'
  | 'optimize'
  | 'allocation'
  | 'knowledge'
  | 'expert'
  | 'analytics'
  | 'editor';
