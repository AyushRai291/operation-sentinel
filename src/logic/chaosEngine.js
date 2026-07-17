import { breadthFirstZones } from './graph.js';

const cloneRoster = (roster) => roster.map((entry) => ({ ...entry, officers: [...entry.officers] }));

export const resolveDeficit = (zoneId, zones, originalRoster, reserveOfficers = []) => {
  const logs = [];
  const patchedRoster = cloneRoster(originalRoster);
  const targetZone = zones.find((zone) => zone.id === zoneId);
  const targetShift = patchedRoster.find((entry) => entry.zoneId === zoneId && entry.day === 1 && entry.shift === 'Morning');
  if (!targetZone || !targetShift) return { success: false, logs: ['ERROR: Target sector offline.'], patchedRoster, newReserveOfficers: reserveOfficers, remainingShortfall: 0 };

  let deficit = Math.max(0, (targetShift.requiredUnits || targetShift.officers.length) - targetShift.officers.length);
  if (!deficit) return { success: true, logs: ['NO ACTION: Target deployment already meets its required strength.'], patchedRoster, newReserveOfficers: reserveOfficers, remainingShortfall: 0 };
  logs.push(`DEFICIT: ${deficit} units required in ${targetZone.name}.`);

  const reachable = breadthFirstZones(zoneId, zones, (candidate) => Number(candidate.density_d) < Number(targetZone.density_d));
  for (const donorZoneId of reachable.slice(1)) {
    if (!deficit) break;
    const donor = patchedRoster.find((entry) => entry.zoneId === donorZoneId && entry.day === 1 && entry.shift === 'Morning');
    if (!donor) continue;
    const protectedStrength = donor.requiredUnits || donor.officers.length;
    const spare = Math.max(0, donor.officers.length - protectedStrength);
    if (!spare) continue;
    const transfer = donor.officers.slice(-Math.min(spare, deficit));
    donor.officers.splice(-transfer.length, transfer.length);
    targetShift.officers.push(...transfer);
    deficit -= transfer.length;
    logs.push(`BFS POOLING: moved ${transfer.length} unit(s) from ${donor.zoneName}.`);
  }

  const newReserveOfficers = [...reserveOfficers];
  if (deficit && newReserveOfficers.length) {
    const transfer = newReserveOfficers.splice(0, Math.min(deficit, newReserveOfficers.length));
    targetShift.officers.push(...transfer);
    deficit -= transfer.length;
    logs.push(`RESERVE DEPLOYMENT: committed ${transfer.length} actual standby unit(s).`);
  }
  if (deficit) logs.push(`ESCALATION: ${deficit} unit(s) remain unavailable; manual mutual-aid request required.`);
  return { success: deficit === 0, logs, patchedRoster, newReserveOfficers, remainingShortfall: deficit };
};
