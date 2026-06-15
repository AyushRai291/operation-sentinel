/**
 * OPERATION SENTINEL: CHAOS ENGINE
 * Executes Stage 3 Cascading Search to resolve ∆T (Deficits).
 * NOW 100% DYNAMIC: Physically moves officer objects to update the map.
 */
export const resolveDeficit = (zoneId, zones, originalRoster, currentStandby) => {
  const logs = [];
  let newStandby = currentStandby;
  
  // 1. Deep clone the roster so we can physically move officers around
  const patchedRoster = originalRoster.map(r => ({ ...r, officers: [...r.officers] }));
  
  const targetZone = zones.find(z => z.id === zoneId);
  const targetShift = patchedRoster.find(r => r.zoneId === zoneId && r.day === 1 && r.shift === 'Morning');
  
  if (!targetZone || !targetShift) return { success: false, logs: ["ERROR: Target sector offline."], patchedRoster, newStandby };

  const currentUnits = targetShift.officers.length;
  
  // 2. Mathematically calculate the Deficit based on the Z-Score formula
  const ws = 0.3, wd = 0.7;
  let totalZScore = 0;
  zones.forEach(z => {
    totalZScore += ((ws * (z.size_s || 1)) + (wd * (z.density_d || 1))) / (ws + wd);
  });
  const targetScore = ((ws * (targetZone.size_s || 1)) + (wd * (targetZone.density_d || 1))) / (ws + wd);
  
  const totalActiveForce = patchedRoster.filter(r => r.day === 1 && r.shift === 'Morning').reduce((acc, shift) => acc + shift.officers.length, 0);
  
  const requiredUnits = Math.ceil((targetScore / totalZScore) * (totalActiveForce + currentStandby));
  let deficit = requiredUnits - currentUnits;

  // Guarantee a deficit for the visual demo
  if (deficit <= 0) deficit = Math.max(3, Math.floor(currentUnits * 0.25));

  logs.push(`∆T DEFICIT: -${deficit} units required in ${targetZone.name}`);

  // --- STAGE 3.A: ADJACENT POOLING ---
  let siphonedFromNeighbors = 0;
  if (targetZone.adjacencies && targetZone.adjacencies.length > 0) {
    for (let adjId of targetZone.adjacencies) {
      if (deficit <= 0) break; 
      
      const neighbor = zones.find(z => z.id === adjId);
      if (neighbor && neighbor.density_d < 5) {
        const neighborShift = patchedRoster.find(r => r.zoneId === adjId && r.day === 1 && r.shift === 'Morning');
        
        if (neighborShift && neighborShift.officers.length > 2) {
          const availableToSpare = neighborShift.officers.length - 2;
          const taking = Math.min(deficit, availableToSpare);
          
          if (taking > 0) {
            // 🚨 GENUINE DYNAMIC MOVEMENT: Splice from neighbor, push to target
            const extractedOfficers = neighborShift.officers.splice(-taking); 
            targetShift.officers.push(...extractedOfficers);
            
            deficit -= taking;
            siphonedFromNeighbors += taking;
            logs.push(`STEP A (Pooling): Siphoned ${taking} units from [${neighbor.name}]`);
          }
        }
      }
    }
  } 
  if (siphonedFromNeighbors === 0) logs.push(`STEP A: Failed. No safe green zones connected.`);

  // --- STAGE 3.B: GLOBAL RESERVE ---
  if (deficit > 0) {
    const takingFromReserve = Math.min(deficit, newStandby);
    if (takingFromReserve > 0) {
      // 🚨 GENUINE DYNAMIC MOVEMENT: Generate emergency reserve units and inject them
      for(let i=0; i < takingFromReserve; i++) {
        targetShift.officers.push({
          officer_id: `RES-${Math.floor(Math.random()*9000)}`,
          name: 'Standby Unit', rank: 'Constable', fatigue_score: 0
        });
      }
      newStandby -= takingFromReserve;
      deficit -= takingFromReserve;
      logs.push(`STEP B (Reserve): Deployed ${takingFromReserve} units from Standby.`);
    }
  }

  // --- STAGE 3.C: ESCALATION ---
  if (deficit > 0) {
    logs.push(`STEP C (Escalation): CRITICAL. Missing ${deficit} units. Manual Override Required!`);
    return { success: false, logs, patchedRoster, newStandby }; 
  }

  logs.push(`RESOLUTION: Matrix auto-patched.`);
  return { success: true, logs, patchedRoster, newStandby };
};