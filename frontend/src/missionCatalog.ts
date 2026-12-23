import type { Page } from './types';

export const missions = [
  {
    id: 'central',
    title: 'Central City Disaster Response',
    problem: 'Coordinate three specialist units as a river district loses key streets.',
    methods: 'Expert system · CSP · A*',
    difficulty: 'Advanced',
    motif: 'river',
  },
  {
    id: 'basic',
    title: 'Basic Ambulance Rescue',
    problem: 'Reach a patient and deliver them to the hospital.',
    methods: 'BFS · A*',
    difficulty: 'Introductory',
    motif: 'hospital',
  },
  {
    id: 'replan',
    title: 'Blocked Road Emergency',
    problem: 'Find a detour when a street closes during dispatch.',
    methods: 'A* · UCS',
    difficulty: 'Intermediate',
    motif: 'barrier',
  },
  {
    id: 'urban_fire',
    title: 'Urban Fire',
    problem: 'Send fire-equipped responders through the market district.',
    methods: 'CSP · UCS',
    difficulty: 'Intermediate',
    motif: 'fire',
  },
  {
    id: 'earthquake',
    title: 'Earthquake Response',
    problem: 'Reach isolated residents around a damaged crossing.',
    methods: 'UCS · A*',
    difficulty: 'Advanced',
    motif: 'bridge',
  },
  {
    id: 'multiple',
    title: 'Multiple Victim Rescue',
    problem: 'Coordinate rescue units with different equipment.',
    methods: 'CSP · A*',
    difficulty: 'Intermediate',
    motif: 'units',
  },
  {
    id: 'equipment',
    title: 'Intelligent Resource Allocation',
    problem: 'Match a trapped victim to a unit with extrication gear.',
    methods: 'CSP · Python KB',
    difficulty: 'Intermediate',
    motif: 'allocation',
  },
  {
    id: 'complete',
    title: 'Complete Disaster Mission',
    problem: 'Deliver four rescues across the original Central District.',
    methods: 'Python KB · CSP · A*',
    difficulty: 'Advanced',
    motif: 'district',
  },
] as const;

export const demonstrations: {
  page: Page;
  title: string;
  setup?: string;
  problem: string;
  reason: string;
  code?: string;
}[] = [
  {
    page: 'command',
    title: 'The rescue problem',
    problem: 'Road closures, injured residents and limited resources force different decisions.',
    reason: 'Use the city preview to identify the hospital, vehicles and urgent calls.',
  },
  {
    page: 'search',
    title: 'Breadth-first search',
    setup: 'bfs',
    problem: 'Find the fewest street crossings to the victim.',
    reason: 'A FIFO queue expands nearby cells before distant cells.',
    code: 'bfs',
  },
  {
    page: 'search',
    title: 'Depth-first search',
    setup: 'dfs',
    problem: 'Explore a route with side streets and dead ends.',
    reason: 'A stack exposes the active branch and the points where the search backtracks.',
    code: 'dfs',
  },
  {
    page: 'search',
    title: 'Iterative deepening',
    setup: 'ids',
    problem: 'Find the victim without committing to a wide frontier.',
    reason: 'Depth limits grow one step at a time. Watch the cutoff and the next pass.',
    code: 'ids',
  },
  {
    page: 'search',
    title: 'Uniform-cost search',
    setup: 'ucs',
    problem: 'The shortest-looking street crosses expensive hazards.',
    reason: 'The priority queue sorts by accumulated cost and reveals a cheaper detour.',
    code: 'ucs',
  },
  {
    page: 'search',
    title: 'A* search',
    setup: 'astar',
    problem: 'Reach the patient while estimating the remaining travel cost.',
    reason: 'Compare g, h and f in the actual priority queue.',
    code: 'astar',
  },
  {
    page: 'optimize',
    title: 'Hill Climbing',
    setup: 'hill',
    problem: 'Improve the order in which the unit visits patients.',
    reason: 'Watch a swap improve the same route-cost objective.',
    code: 'hill_climbing',
  },
  {
    page: 'optimize',
    title: 'Genetic Algorithm',
    setup: 'genetic',
    problem: 'Search many visiting sequences for a better rescue tour.',
    reason: 'Fitness, crossover and mutation are calculated in Python.',
    code: 'genetic_algorithm',
  },
  {
    page: 'allocation',
    title: 'CSP dispatch',
    setup: 'backtrack',
    problem: 'Several victims compete for eligible units.',
    reason: 'A tentative assignment can empty a later domain. The solver backtracks.',
    code: 'csp',
  },
  {
    page: 'knowledge',
    title: 'Python knowledge base',
    setup: 'prolog',
    problem: 'Which vehicles can reach the patient with the required equipment?',
    reason: 'Python knowledge base binds units and victims through rules over the same environment.',
  },
  {
    page: 'expert',
    title: 'Expert system',
    setup: 'prolog',
    problem: 'Explain why a critical victim receives high priority.',
    reason:
      'Python chains facts into conclusions. The Python knowledge base evaluates the rescue rules.',
    code: 'forward_chaining',
  },
  {
    page: 'live',
    title: 'Central City integrated mission',
    setup: 'central',
    problem: 'A fire, damaged streets and a new blockage hit the river district.',
    reason:
      'Run AI to plan at tick zero, then start movement and watch the affected unit hold and replan.',
    code: 'astar',
  },
];

export function routeOptions() {
  return new URLSearchParams(location.hash.split('?')[1]);
}
