import { create } from 'zustand';
import { clearSession, getStoredSession, saveSession, sentinelApi } from '../api/client';

const session = getStoredSession();

export const useSentinelStore = create((set, get) => ({
  isAuthenticated: Boolean(session.token),
  token: session.token,
  user: session.user,
  currentView: 'dashboard',
  isLoading: false,
  error: null,
  realtimeConnected: false,
  totalForce: 0,
  currentStandby: 0,
  reserveOfficers: [],
  zones: [],
  officers: [],
  roster: [],
  activeZoneId: null,
  auditLogs: [],

  login: async (username, password) => {
    set({ isLoading: true, error: null });
    try {
      const result = await sentinelApi.login(username, password);
      saveSession(result);
      set({ isAuthenticated: true, token: result.token, user: result.user, isLoading: false });
      return true;
    } catch (error) {
      set({ isLoading: false, error: error.message });
      return false;
    }
  },
  logout: () => {
    clearSession();
    set({ isAuthenticated: false, token: null, user: null, zones: [], officers: [], roster: [], auditLogs: [] });
  },
  setView: (currentView) => set({ currentView }),
  setRealtimeConnected: (realtimeConnected) => set({ realtimeConnected }),
  setActiveZoneId: (activeZoneId) => set({ activeZoneId }),
  clearError: () => set({ error: null }),

  initializeSystem: async () => {
    if (!get().token) return;
    set({ isLoading: true, error: null });
    try {
      const [{ zones }, { officers }, rosterResult] = await Promise.all([
        sentinelApi.getZones(),
        sentinelApi.getOfficers(),
        sentinelApi.generateRoster(30),
      ]);
      set({
        zones,
        officers,
        totalForce: officers.length,
        roster: rosterResult.roster,
        reserveOfficers: rosterResult.reserveOfficers,
        currentStandby: rosterResult.finalStandby,
        isLoading: false,
      });
    } catch (error) {
      if (error.status === 401) get().logout();
      set({ isLoading: false, error: error.message });
    }
  },

  updateZone: async (zoneId, changes, expectedVersion) => {
    set({ isLoading: true, error: null });
    try {
      const { zone } = await sentinelApi.updateZone(zoneId, changes, expectedVersion);
      set((state) => ({ zones: state.zones.map((item) => item.id === zone.id ? zone : item) }));
      const rosterResult = await sentinelApi.generateRoster(30);
      set({
        roster: rosterResult.roster,
        reserveOfficers: rosterResult.reserveOfficers,
        currentStandby: rosterResult.finalStandby,
        isLoading: false,
      });
      return zone;
    } catch (error) {
      set({ isLoading: false, error: error.message });
      throw error;
    }
  },

  simulateCollision: async (zoneId, expectedVersion) => {
    const results = await Promise.allSettled([
      sentinelApi.updateZone(zoneId, { size_s: 5 }, expectedVersion),
      sentinelApi.updateZone(zoneId, { size_s: 9 }, expectedVersion),
    ]);
    await get().initializeSystem();
    return results;
  },

  resolveIncident: async (zoneId, absencePercent) => {
    set({ isLoading: true, error: null });
    try {
      const result = await sentinelApi.resolveIncident(zoneId, absencePercent);
      set({
        roster: result.patchedRoster,
        reserveOfficers: result.newReserveOfficers,
        currentStandby: result.newReserveOfficers.length,
        isLoading: false,
      });
      return result;
    } catch (error) {
      set({ isLoading: false, error: error.message });
      throw error;
    }
  },

  loadAuditLogs: async () => {
    try {
      const { logs } = await sentinelApi.getAuditLogs();
      set({ auditLogs: logs });
    } catch (error) {
      set({ error: error.message });
    }
  },

  applyRealtimeZone: (zone) => set((state) => ({ zones: state.zones.map((item) => item.id === zone.id ? zone : item) })),
}));
