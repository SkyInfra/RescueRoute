import { describe, expect, it } from 'vitest';
import { traceFrontier } from './SearchPages';
import type { Trace } from './types';

describe('search frontier display', () => {
  it('extracts real points from queues and priority heaps', () => {
    const event = { step: 1, event: 'expand_node', line: 30, algorithm: 'astar' } satisfies Trace;
    expect(traceFrontier({ ...event, frontier: [[1, 2], [3, 4, 5, 6, [2, 1]], []] })).toEqual([
      [1, 2],
      [2, 1],
    ]);
    expect(traceFrontier(undefined)).toEqual([]);
  });
});
