/**
 * OPERATION SENTINEL: MASTER SCHEDULER
 * Enforces Hierarchy, Z-Score Math, Stage 4.2 Fatigue, 
 * Dynamic Standby & Critical Deficit Alerts.
 */
export const generateFinalRoster = (totalForce, zones, baseOfficers = []) => {
  if (!zones || zones.length === 0) return { roster: [], finalStandby: totalForce };

  const officers = baseOfficers.map(o => ({ ...o }));

  const ws = 0.3; // Size Weight
  const wd = 0.7; // Threat Weight

  let totalZScore = 0;
  let totalDensity = 0;

  const zonesWithScores = zones.map(z => {
    const score = ((ws * (z.size_s || 1)) + (wd * (z.density_d || 1))) / (ws + wd);
    totalZScore += score;
    totalDensity += (z.density_d || 1);
    return { ...z, score };
  }).sort((a, b) => b.density_d - a.density_d); 

  // --- 🔥 THE FIX: Lock the 'let' variable into a 'const' 🔥 ---
  // ESLint throws 'no-loop-func' if a loop function references an outer 'let'.
  // By assigning it to a constant here, ESLint knows it's perfectly safe.
  const safeTotalZScore = totalZScore;

  // Base peacetime reserve is 15% of total force
  const baseStandby = Math.floor(totalForce * 0.15);
  
  // Baseline "safe" density is around 4 per zone. Calculate how far past safe we are.
  const safeDensityBaseline = zones.length * 4;
  const excessThreat = Math.max(0, totalDensity - safeDensityBaseline);
  
  // Every point of excess map threat burns 3 units from the standby pool
  const stressDrain = excessThreat * 3; 
  const calculatedStandby = baseStandby - stressDrain;
  
  // Cap active deployment so we don't deploy units that don't exist
  const activeForceTotal = totalForce - Math.max(0, calculatedStandby);

  // Generate the critical alert string if we fall below 0
  let criticalAlert = null;
  if (calculatedStandby < 0) {
    criticalAlert = `DEFICIT DETECTED: Reserves at ${calculatedStandby}. Total map threat exceeds physical force capacity!`;
  }

  // Initialize base fatigue
  officers.forEach(o => {
    if (o.fatigue_score === undefined) o.fatigue_score = 0;
  });

  const managers = officers.filter(o => ['DSP', 'ASP', 'Inspector'].includes(o.rank));
  const groundUnits = officers.filter(o => ['SI', 'ASI', 'Head Constable', 'Constable'].includes(o.rank));

  const shifts = ['Morning', 'Evening', 'Night'];
  const roster = [];
  const availabilityMap = new Map();

  for (let day = 1; day <= 30; day++) {

    officers.forEach(o => {
      o.fatigue_score = Math.max(0, o.fatigue_score - 1);
    });

    zonesWithScores.forEach(zone => {
      // 👇 We now use 'safeTotalZScore' to calculate the required units
      const zoneReq = Math.floor((zone.score / safeTotalZScore) * activeForceTotal);

      shifts.forEach((shift, sIdx) => {
        const squad = [];
        const shiftStartHour = (day - 1) * 24 + sIdx * 8; 

        const lead = managers.find(o => {
          if (zone.density_d >= 7 && o.fatigue_score >= 6) return false; 
          return (shiftStartHour - (availabilityMap.get(o.officer_id) || -999)) >= 20;
        });

        if (lead) {
          squad.push({ ...lead, fatigue_score: lead.fatigue_score.toFixed(1) });
          availabilityMap.set(lead.officer_id, shiftStartHour);
          lead.fatigue_score += (shift === 'Night') ? 1.5 : 0.5;
        }

        const unitsPerShift = Math.floor(zoneReq / 3);
        let count = 0;

        groundUnits.forEach(o => {
          if (zone.density_d >= 7 && o.fatigue_score >= 6) return;

          if (count < unitsPerShift && (shiftStartHour - (availabilityMap.get(o.officer_id) || -999)) >= 16) {
            squad.push({ ...o, fatigue_score: o.fatigue_score.toFixed(1) });
            availabilityMap.set(o.officer_id, shiftStartHour);
            count++;
            o.fatigue_score += (shift === 'Night') ? 1.5 : 0.5;
          }
        });

        roster.push({ zoneId: zone.id, zoneName: zone.name, day, shift, officers: squad, isCritical: zone.density_d >= 8 });
      });
    });
  }
  
  return { roster, finalStandby: calculatedStandby, criticalAlert };
};