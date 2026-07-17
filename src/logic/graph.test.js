import { describe, expect, it } from 'vitest';
import { breadthFirstZones, reconstructPath, shortestZonePaths } from './graph';

const zones = [
  { id: 'A', adjacencies: ['B', 'C'] },
  { id: 'B', adjacencies: ['A', 'D'] },
  { id: 'C', adjacencies: ['A', 'D'] },
  { id: 'D', adjacencies: ['B', 'C'] },
];

describe('graph algorithms', () => {
  it('traverses reachable sectors in breadth-first order', () => {
    expect(breadthFirstZones('A', zones)).toEqual(['A', 'B', 'C', 'D']);
  });

  it('calculates weighted shortest paths and reconstructs the route', () => {
    const costs = { 'A-B': 7, 'A-C': 2, 'B-D': 1, 'C-D': 2 };
    const { distances, previous } = shortestZonePaths('A', zones, (from, to) => costs[`${from.id}-${to.id}`] || costs[`${to.id}-${from.id}`]);
    expect(distances.D).toBe(4);
    expect(reconstructPath('D', previous)).toEqual(['A', 'C', 'D']);
  });
});
