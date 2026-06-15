export const getDefaultZones = () => [
  { id: "Z-01", name: "Bistupur Compound", size_s: 4, density_d: 2, adjacencies: ["Z-02"], lat: 22.792, lng: 86.184 },
  { id: "Z-02", name: "Sakchi Market", size_s: 9, density_d: 8, adjacencies: ["Z-01", "Z-03"], lat: 22.803, lng: 86.200 },
  { id: "Z-03", name: "Mango Bridge", size_s: 6, density_d: 5, adjacencies: ["Z-02"], lat: 22.820, lng: 86.210 }
];

export const generateDynamicOfficers = (commandCount, managerCount, groundCount) => {
  const officers = [];
  let idCounter = 1;

  // Generate Command Level
  for (let i = 0; i < commandCount; i++) {
    officers.push({ officer_id: `HQ-00${idCounter++}`, name: `Command ${i+1}`, rank: "DGP", fatigue_score: 0 });
  }

  // Generate Zone Managers
  for (let i = 0; i < managerCount; i++) {
    officers.push({ officer_id: `MGR-${100 + idCounter++}`, name: `Inspector ${i+1}`, rank: "Inspector", fatigue_score: Math.floor(Math.random() * 4) });
  }

  // Generate Ground Units
  for (let i = 0; i < groundCount; i++) {
    const rank = i % 4 === 0 ? "Sub-Inspector" : "Constable";
    officers.push({ officer_id: `FLD-${500 + idCounter++}`, name: `${rank} ${i+1}`, rank: rank, fatigue_score: Math.floor(Math.random() * 5) });
  }

  return officers;
};