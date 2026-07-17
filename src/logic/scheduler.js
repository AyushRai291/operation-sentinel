const SHIFTS = ['Morning', 'Evening', 'Night'];
const LEAD_RANKS = new Set(['DSP', 'Inspector']);
const FIELD_RANKS = new Set(['DSP', 'Inspector', 'SI', 'ASI', 'Head Constable', 'Constable']);

export const normalizeRank = (rank = '') => ({
  'Sub-Inspector': 'SI',
  'Head-Constable': 'Head Constable',
}[rank] || rank);

export const largestRemainderAllocation = (total, weightedItems) => {
  if (!total || !weightedItems.length) return Object.fromEntries(weightedItems.map(({ id }) => [id, 0]));
  const weightTotal = weightedItems.reduce((sum, item) => sum + Math.max(0, item.weight || 0), 0);
  if (!weightTotal) return Object.fromEntries(weightedItems.map(({ id }) => [id, 0]));
  const provisional = weightedItems.map((item) => {
    const exact = (total * Math.max(0, item.weight || 0)) / weightTotal;
    return { id: item.id, units: Math.floor(exact), remainder: exact % 1 };
  });
  let remaining = total - provisional.reduce((sum, item) => sum + item.units, 0);
  provisional.sort((a, b) => b.remainder - a.remainder || a.id.localeCompare(b.id));
  for (let index = 0; index < remaining; index += 1) provisional[index % provisional.length].units += 1;
  return Object.fromEntries(provisional.map(({ id, units }) => [id, units]));
};

const zoneWeight = (zone) => 0.3 * Math.max(1, Number(zone.size_s) || 1) + 0.7 * Math.max(1, Number(zone.density_d) || 1);

const splitAcrossShifts = (zoneId, units) => largestRemainderAllocation(
  units,
  SHIFTS.map((shift) => ({ id: shift, weight: shift === 'Night' ? 0.9 : 1 })),
);

const selectReserve = (officers, reserveCount) => [...officers]
  .sort((a, b) => a.fatigue_score - b.fatigue_score || a.officer_id.localeCompare(b.officer_id))
  .slice(0, reserveCount);

export const generateFinalRoster = (totalForce, zones, baseOfficers = [], options = {}) => {
  const days = options.days || 30;
  if (!zones?.length) return { roster: [], reserveOfficers: [], finalStandby: 0, shortfalls: [], criticalAlert: null };

  const officers = baseOfficers.map((officer) => ({
    ...officer,
    rank: normalizeRank(officer.rank),
    fatigue_score: Number(officer.fatigue_score) || 0,
    assignments: 0,
  }));
  const fieldOfficers = officers.filter((officer) => FIELD_RANKS.has(officer.rank));
  const reserveTarget = Math.min(fieldOfficers.length, Math.floor(Math.max(0, totalForce) * 0.15));
  const reserveOfficers = selectReserve(fieldOfficers, reserveTarget);
  const reserveIds = new Set(reserveOfficers.map((officer) => officer.officer_id));
  const deployable = fieldOfficers.filter((officer) => !reserveIds.has(officer.officer_id));
  const allocation = largestRemainderAllocation(deployable.length, zones.map((zone) => ({ id: zone.id, weight: zoneWeight(zone) })));
  const roster = [];
  const shortfalls = [];

  for (let day = 1; day <= days; day += 1) {
    const assignedToday = new Set();
    for (const zone of zones) {
      const byShift = splitAcrossShifts(zone.id, allocation[zone.id]);
      for (const shift of SHIFTS) {
        const requiredUnits = byShift[shift];
        const candidates = deployable
          .filter((officer) => !assignedToday.has(officer.officer_id))
          .sort((a, b) => a.fatigue_score - b.fatigue_score || a.assignments - b.assignments || a.officer_id.localeCompare(b.officer_id));
        const squad = [];
        if (requiredUnits > 0) {
          const leader = candidates.find((officer) => LEAD_RANKS.has(officer.rank));
          if (leader) squad.push(leader);
          const ground = candidates.filter((officer) => officer !== leader).slice(0, Math.max(0, requiredUnits - squad.length));
          squad.push(...ground);
        }
        squad.forEach((officer) => {
          assignedToday.add(officer.officer_id);
          officer.assignments += 1;
          officer.fatigue_score = Math.min(10, officer.fatigue_score + (shift === 'Night' ? 1.5 : 0.75));
        });
        const missing = Math.max(0, requiredUnits - squad.length);
        if (missing) shortfalls.push({ day, shift, zoneId: zone.id, missing, reason: 'Insufficient eligible field officers' });
        roster.push({
          zoneId: zone.id,
          zoneName: zone.name,
          day,
          shift,
          requiredUnits,
          officers: squad.map((officer) => ({ ...officer, fatigue_score: Number(officer.fatigue_score.toFixed(1)) })),
          isCritical: Number(zone.density_d) >= 8,
          shortfall: missing,
        });
      }
    }
    deployable.forEach((officer) => { officer.fatigue_score = Math.max(0, officer.fatigue_score - 1); });
  }

  const criticalAlert = shortfalls.length
    ? `CAPACITY ALERT: ${shortfalls.reduce((sum, item) => sum + item.missing, 0)} assignment slots could not be filled.`
    : null;
  return { roster, reserveOfficers, finalStandby: reserveOfficers.length, shortfalls, criticalAlert };
};
