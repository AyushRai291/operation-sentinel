const byId = (zones) => new Map(zones.map((zone) => [zone.id, zone]));

export const breadthFirstZones = (startZoneId, zones, canVisit = () => true) => {
  const zoneMap = byId(zones);
  if (!zoneMap.has(startZoneId)) return [];

  const visited = new Set([startZoneId]);
  const queue = [startZoneId];
  const ordered = [];

  while (queue.length) {
    const zoneId = queue.shift();
    const zone = zoneMap.get(zoneId);
    ordered.push(zoneId);
    for (const neighborId of zone.adjacencies || []) {
      const neighbor = zoneMap.get(neighborId);
      if (neighbor && !visited.has(neighborId) && canVisit(neighbor, zone)) {
        visited.add(neighborId);
        queue.push(neighborId);
      }
    }
  }
  return ordered;
};

export const shortestZonePaths = (startZoneId, zones, edgeCost = () => 1) => {
  const zoneMap = byId(zones);
  if (!zoneMap.has(startZoneId)) return { distances: {}, previous: {} };

  const distances = Object.fromEntries(zones.map((zone) => [zone.id, Infinity]));
  const previous = {};
  const unvisited = new Set(zoneMap.keys());
  distances[startZoneId] = 0;

  while (unvisited.size) {
    let currentId = null;
    for (const candidateId of unvisited) {
      if (currentId === null || distances[candidateId] < distances[currentId]) currentId = candidateId;
    }
    if (currentId === null || distances[currentId] === Infinity) break;
    unvisited.delete(currentId);
    const current = zoneMap.get(currentId);

    for (const neighborId of current.adjacencies || []) {
      if (!unvisited.has(neighborId) || !zoneMap.has(neighborId)) continue;
      const candidate = distances[currentId] + edgeCost(current, zoneMap.get(neighborId));
      if (candidate < distances[neighborId]) {
        distances[neighborId] = candidate;
        previous[neighborId] = currentId;
      }
    }
  }
  return { distances, previous };
};

export const reconstructPath = (targetZoneId, previous) => {
  const path = [targetZoneId];
  let current = targetZoneId;
  while (previous[current]) {
    current = previous[current];
    path.unshift(current);
  }
  return path;
};
