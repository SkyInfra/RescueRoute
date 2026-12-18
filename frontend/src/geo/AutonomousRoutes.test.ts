import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { RouteComparison, type Comparison } from './AutonomousRoutes';

test('renders all five statuses and explains a bounded search outcome', () => {
  const comparison: Comparison = {
    routes: [
      { algorithm: 'bfs', status: 'unreachable' },
      { algorithm: 'dfs', status: 'execution_limit', termination: 'Search deadline.' },
      { algorithm: 'ids', status: 'cancelled' },
      { algorithm: 'ucs', status: 'computing' },
    ],
  };
  const html = renderToStaticMarkup(
    createElement(RouteComparison, {
      title: 'Emergency response searches',
      comparison,
      inspect: () => {},
    }),
  );
  expect(html.match(/data-algorithm=/g)).toHaveLength(5);
  for (const label of [
    'No route found',
    'Execution limit reached',
    'Cancelled',
    'Computing',
    'Waiting',
  ]) {
    expect(html).toContain(label);
  }
  expect(html).toContain('Search deadline.');
  expect(html).not.toContain('AI SELECTED ROUTE');
});
