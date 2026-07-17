import { describe, expect, it } from 'vitest';
import { generateFinalRoster, largestRemainderAllocation, normalizeRank } from './scheduler';
import { resolveDeficit } from './chaosEngine';

const zones = [
  { id: 'A', name: 'Alpha', size_s: 2, density_d: 2, adjacencies: ['B'] },
  { id: 'B', name: 'Bravo', size_s: 8, density_d: 9, adjacencies: ['A'] },
];
const officers = [
  ...Array.from({ length: 6 }, (_, index) => ({ officer_id: `I-${index}`, name: `Inspector ${index}`, rank: 'Inspector', fatigue_score: 0 })),
  ...Array.from({ length: 34 }, (_, index) => ({ officer_id: `C-${index}`, name: `Constable ${index}`, rank: index % 4 === 0 ? 'Sub-Inspector' : 'Constable', fatigue_score: 0 })),
];

describe('scheduler', () => {
  it('uses largest remainder allocation without losing or creating units', () => {
    const allocation = largestRemainderAllocation(11, [{ id: 'A', weight: 1 }, { id: 'B', weight: 2 }, { id: 'C', weight: 3 }]);
    expect(Object.values(allocation).reduce((sum, value) => sum + value, 0)).toBe(11);
  });

  it('normalizes legacy rank labels before roster assignment', () => {
    expect(normalizeRank('Sub-Inspector')).toBe('SI');
  });

  it('keeps a real 15% reserve and assigns each deployable officer only once per day', () => {
    const result = generateFinalRoster(officers.length, zones, officers, { days: 1 });
    expect(result.reserveOfficers).toHaveLength(6);
    const deployed = result.roster.flatMap((entry) => entry.officers);
    expect(new Set(deployed.map((officer) => officer.officer_id)).size).toBe(deployed.length);
    expect(deployed).toHaveLength(officers.length - result.reserveOfficers.length);
  });

  it('uses actual reserve officers and reports unresolved demand instead of inventing people', () => {
    const roster = [{ zoneId: 'B', zoneName: 'Bravo', day: 1, shift: 'Morning', requiredUnits: 4, officers: [{ officer_id: 'assigned', rank: 'Constable' }] }];
    const reserve = [{ officer_id: 'reserve-1', rank: 'Constable' }, { officer_id: 'reserve-2', rank: 'Constable' }];
    const result = resolveDeficit('B', zones, roster, reserve);
    expect(result.success).toBe(false);
    expect(result.remainingShortfall).toBe(1);
    expect(result.patchedRoster[0].officers.map((officer) => officer.officer_id)).toEqual(['assigned', 'reserve-1', 'reserve-2']);
    expect(result.newReserveOfficers).toHaveLength(0);
  });
});
