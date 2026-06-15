/**
 * Stage 3: Auto-Resolution Engine
 * Cascading Search: Adjacent Pooling -> Global Reserve -> Escalation
 */
export const resolveLoadBalance = (zoneId, zones, currentRoster, standbyPool) => {
  const targetZone = zones.find(z => z.id === zoneId);
  const activeShift = currentRoster.find(r => r.zoneId === zoneId && r.day === 1); 
  
  const currentStrength = activeShift ? activeShift.officers.length : 0;
  // Calculate new requirement based on spike
  const newRequired = Math.ceil(targetZone.size_s * targetZone.density_d * 0.7);
  const deficit = newRequired - currentStrength;

  if (deficit <= 0) return { success: true, logs: ["Deployment Optimal."] };

  let resolved = 0;
  let logs = [];

  // Step A: Adjacent Pooling [Stage 3.3.A]
  const neighbors = zones.filter(z => targetZone.adjacencies?.includes(z.id) && z.density_d < 4);
  neighbors.forEach(n => {
    if (resolved < deficit) {
      const take = 2; // Siphon threshold
      resolved += take;
      logs.push(`RE-ROUTE: ${take} units from ${n.name}`);
    }
  });

  // Step B: Global Reserve [Stage 3.3.B]
  if (resolved < deficit && standbyPool > 0) {
    const pull = Math.min(deficit - resolved, standbyPool);
    resolved += pull;
    logs.push(`DEPLOY: ${pull} units from Standby Pool`);
  }

  // Step C: Escalation [Stage 3.3.C]
  return { 
    success: resolved >= deficit, 
    logs, 
    deficit: Math.max(0, deficit - resolved) 
  };
};