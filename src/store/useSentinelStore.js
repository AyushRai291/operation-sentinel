import { create } from 'zustand';
import { getDefaultZones, generateDynamicOfficers } from './mock_data_generation';

export const useSentinelStore = create((set, get) => ({
  isAuthenticated: false,
  currentView: 'dashboard', 
  
  login: (id, pass) => {
    if (id.toUpperCase() === 'ADMIN' && pass === 'SENTINEL') {
      set({ isAuthenticated: true, auditLogs: [{ time: new Date().toLocaleTimeString(), type: 'SUCCESS', msg: 'Admin authenticated.' }] });
      return true;
    }
    return false;
  },
  logout: () => set({ isAuthenticated: false, currentView: 'dashboard' }),
  setView: (view) => set({ currentView: view }),

  totalForce: 0,
  currentStandby: 0,
  zones: [],
  officers: [],
  roster: [],
  activeZoneId: null,
  auditLogs: [], 
  forceConfig: { command: 2, managers: 15, ground: 85 }, 

  addLog: (type, msg) => set((state) => ({ 
    auditLogs: [{ time: new Date().toLocaleTimeString(), type, msg }, ...state.auditLogs] 
  })),

  setZones: (zones) => set({ zones }),
  setRoster: (roster) => set({ roster }),
  setCurrentStandby: (standby) => set({ currentStandby: standby }),
  setActiveZoneId: (id) => set({ activeZoneId: id }),

  addZone: () => set((state) => {
    const newId = `Z-0${state.zones.length + 1}`;
    const prevZone = state.zones[state.zones.length - 1]; 
    const newZone = { 
      id: newId, name: `Sector ${state.zones.length + 1}`, 
      size_s: 5, density_d: 5, adjacencies: prevZone ? [prevZone.id] : [], 
      lat: 22.8046 + (Math.random() - 0.5) * 0.05, lng: 86.2029 + (Math.random() - 0.5) * 0.05, version: 1 
    };
    const updatedZones = state.zones.map(z => prevZone && z.id === prevZone.id ? { ...z, adjacencies: [...z.adjacencies, newId] } : z);
    return { zones: [...updatedZones, newZone] };
  }),

  updateZoneSync: (zoneId, newData) => {
    const updatedZones = get().zones.map(z => z.id === zoneId ? { ...z, ...newData } : z);
    set({ zones: updatedZones });
    return updatedZones;
  },

  updateZoneSecure: async (zoneId, newData, expectedVersion) => {
    await new Promise(res => setTimeout(res, 300)); 
    const state = get();
    const targetZone = state.zones.find(z => z.id === zoneId);
    if (targetZone.version !== expectedVersion) {
      get().addLog('CRITICAL', `OCC LOCK: Concurrency collision prevented.`);
      throw new Error(`CONCURRENCY CONFLICT: Database Locked.`);
    }
    const updatedZones = state.zones.map(z => z.id === zoneId ? { ...z, ...newData, version: z.version + 1 } : z);
    set({ zones: updatedZones });
    return updatedZones;
  },

  // 🚨 FIXED: Now perfectly synchronizes your inputs with total forces!
  updateForceComposition: (command, managers, ground) => {
    const newOfficers = generateDynamicOfficers(command, managers, ground);
    set({ 
      officers: newOfficers, 
      totalForce: newOfficers.length, 
      currentStandby: Math.floor(newOfficers.length * 0.15),
      forceConfig: { command, managers, ground } 
    });
  },

  initializeSystem: () => {
    const initialOfficers = generateDynamicOfficers(2, 15, 85);
    const rawZones = getDefaultZones();
    const versionedZones = rawZones.map((z, index) => {
      const adjacencies = [];
      if (index > 0) adjacencies.push(rawZones[index - 1].id);
      if (index < rawZones.length - 1) adjacencies.push(rawZones[index + 1].id);
      return { ...z, version: 1, adjacencies };
    });

    set({ 
      zones: versionedZones, officers: initialOfficers, totalForce: initialOfficers.length, 
      currentStandby: Math.floor(initialOfficers.length * 0.15), forceConfig: { command: 2, managers: 15, ground: 85 }, 
      auditLogs: [{ time: new Date().toLocaleTimeString(), type: 'SYSTEM', msg: 'System Initialized.' }]
    });
  }
}));