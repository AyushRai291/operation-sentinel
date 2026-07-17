import React, { useEffect, useRef, useState } from 'react';
import { connectRealtime } from './api/client';
import Login from './components/Login';
import ZoneCard from './components/ZoneCard';
import RosterTable from './components/RosterTable';
import HeatMap from './components/HeatMap';
import { useSentinelStore } from './store/useSentinelStore';
import AuditView from './views/AuditView';
import PersonnelView from './views/PersonnelView';

const toneStyles = {
  blue: 'bg-blue-950/10 border-blue-900/40 text-blue-400',
  amber: 'bg-amber-950/10 border-amber-900/40 text-amber-400',
  slate: 'bg-slate-950/10 border-slate-800 text-slate-400',
  orange: 'bg-orange-950/10 border-orange-900/40 text-orange-400',
};

const StatCard = ({ label, value, tone }) => (
  <div className={`p-4 border rounded-2xl ${toneStyles[tone]}`}>
    <span className="block text-[9px] font-black uppercase tracking-widest mb-1">{label}</span>
    <span className="text-2xl font-black text-white">{value}</span>
  </div>
);

const DashboardView = ({ onUpdateZone, onIncidentSpike, onMassAbsence, onSimulateCollision }) => {
  const { totalForce, currentStandby, zones, roster, officers, isLoading, realtimeConnected } = useSentinelStore();
  const managers = officers.filter((officer) => ['DSP', 'Inspector'].includes(officer.rank)).length;
  const ground = officers.filter((officer) => ['SI', 'ASI', 'Head Constable', 'Constable'].includes(officer.rank)).length;

  return (
    <div className="p-4 md:p-6 flex flex-col min-h-full gap-6">
      <div className="bg-gray-900/40 p-4 md:p-5 rounded-3xl border border-gray-800 grid grid-cols-2 lg:grid-cols-5 gap-3 shadow-lg">
        <StatCard label="Total Force" value={totalForce} tone="blue" />
        <StatCard label="Managers" value={managers} tone="amber" />
        <StatCard label="Ground Units" value={ground} tone="slate" />
        <StatCard label="Standby Reserve" value={currentStandby} tone="orange" />
        <div className="p-4 border rounded-2xl bg-gray-950 border-gray-800 col-span-2 lg:col-span-1">
          <span className="block text-[9px] text-gray-500 font-black uppercase tracking-widest mb-2">Realtime Link</span>
          <span className={`text-xs font-black uppercase ${realtimeConnected ? 'text-green-400' : 'text-red-400'}`}>{realtimeConnected ? 'Connected' : 'Disconnected'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 flex-1 min-h-0">
        <div className="xl:col-span-5 flex flex-col gap-4 min-h-0">
          <HeatMap zones={zones} />
          <div className="flex justify-between items-center px-2">
            <span className="text-xs font-black uppercase text-gray-500 tracking-widest">Active Zones: {zones.length}</span>
            <span className="text-[9px] font-mono text-gray-600">PostgreSQL source</span>
          </div>
          <div className="xl:flex-1 xl:overflow-y-auto pr-1 custom-scrollbar pb-4">
            {zones.map((zone) => (
              <ZoneCard key={zone.id} zone={zone} disabled={isLoading} onUpdateZone={onUpdateZone} onSimulateIncident={onIncidentSpike} onMassAbsence={onMassAbsence} onSimulateCollision={onSimulateCollision} />
            ))}
          </div>
        </div>
        <div className="xl:col-span-7 min-h-0"><RosterTable roster={roster} /></div>
      </div>
    </div>
  );
};

function App() {
  const {
    isAuthenticated, token, user, logout, currentView, setView, isLoading, error, clearError,
    initializeSystem, updateZone, resolveIncident, simulateCollision, loadAuditLogs,
    applyRealtimeZone, setRealtimeConnected,
  } = useSentinelStore();
  const [alert, setAlert] = useState(null);
  const initializedToken = useRef(null);

  useEffect(() => {
    if (isAuthenticated && token && initializedToken.current !== token) {
      initializedToken.current = token;
      initializeSystem();
    }
    if (!isAuthenticated) initializedToken.current = null;
  }, [initializeSystem, isAuthenticated, token]);

  useEffect(() => {
    if (currentView === 'audit' && isAuthenticated) loadAuditLogs();
  }, [currentView, isAuthenticated, loadAuditLogs]);

  useEffect(() => {
    if (!error) return;
    setAlert({ type: 'critical', msg: error });
    clearError();
  }, [clearError, error]);

  useEffect(() => {
    if (!token) return undefined;
    const socket = connectRealtime(token, {
      connect: () => setRealtimeConnected(true),
      disconnect: () => setRealtimeConnected(false),
      'zone:updated': (zone) => applyRealtimeZone(zone),
      'incident:resolved': (event) => setAlert({ type: event.success ? 'warning' : 'critical', msg: `Incident ${event.zoneId}: ${event.remainingShortfall} unresolved unit(s).` }),
    });
    return () => {
      setRealtimeConnected(false);
      socket.disconnect();
    };
  }, [applyRealtimeZone, setRealtimeConnected, token]);

  const handleUpdateZone = async (zoneId, changes, version) => {
    try {
      const zone = await updateZone(zoneId, changes, version);
      setAlert({ type: 'blue', msg: `${zone.name} updated to version ${zone.version}; roster regenerated on server.` });
    } catch (updateError) {
      setAlert({ type: 'critical', msg: updateError.status === 409 ? 'Update rejected: another operator changed this zone. Refresh completed.' : updateError.message });
      if (updateError.status === 409) initializeSystem();
    }
  };

  const handleIncidentSpike = async (zoneId, version) => {
    try {
      await updateZone(zoneId, { density_d: 10 }, version);
      const result = await resolveIncident(zoneId, 10);
      setAlert({ type: result.success ? 'warning' : 'critical', msg: result.logs.join(' | ') });
    } catch (incidentError) {
      setAlert({ type: 'critical', msg: incidentError.message });
    }
  };

  const handleMassAbsence = async (zoneId) => {
    try {
      const result = await resolveIncident(zoneId, 10);
      setAlert({ type: result.success ? 'warning' : 'critical', msg: result.logs.join(' | ') });
    } catch (incidentError) {
      setAlert({ type: 'critical', msg: incidentError.message });
    }
  };

  const handleSimulateCollision = async (zoneId, version) => {
    const results = await simulateCollision(zoneId, version);
    const accepted = results.filter((result) => result.status === 'fulfilled').length;
    const rejected = results.length - accepted;
    setAlert({ type: rejected ? 'warning' : 'critical', msg: `OCC test: ${accepted} update accepted, ${rejected} stale update rejected.` });
  };

  if (!isAuthenticated) return <Login />;

  return (
    <div className="flex flex-col md:flex-row h-screen bg-black text-gray-100 font-sans overflow-hidden">
      <aside className="w-full md:w-64 bg-gray-950 border-b md:border-b-0 md:border-r border-gray-800 flex md:flex-col justify-between z-10 shadow-2xl shrink-0">
        <div className="flex md:block min-w-0 flex-1">
          <div className="p-4 md:p-6 md:border-b border-gray-800 shrink-0">
            <h1 className="text-xl md:text-2xl font-black text-blue-500 italic tracking-tighter leading-none">SENTINEL</h1>
            <p className="hidden md:block text-[9px] text-gray-500 font-mono uppercase mt-1">Command Network</p>
          </div>
          <nav className="p-2 md:p-4 flex md:block gap-1 md:space-y-2 overflow-x-auto">
            {[
              ['dashboard', 'Tactical Map'],
              ['personnel', 'Personnel'],
              ['audit', 'Audit Logs'],
            ].map(([view, label]) => (
              <button key={view} onClick={() => setView(view)} className={`shrink-0 md:w-full text-left px-3 md:px-4 py-3 rounded-xl text-[10px] md:text-xs font-black uppercase tracking-wider ${currentView === view ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-900'}`}>{label}</button>
            ))}
          </nav>
        </div>
        <div className="p-2 md:p-4 md:border-t border-gray-800 shrink-0">
          <div className="hidden md:block text-[9px] text-gray-600 font-mono mb-2 truncate">{user?.username}</div>
          <button onClick={logout} className="px-3 md:w-full py-3 bg-red-950/30 text-red-500 rounded-xl text-[10px] font-black uppercase border border-red-900">Logout</button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#050505]">
        {alert && (
          <div className={`p-3 font-mono text-xs flex justify-between items-center z-20 shadow-md shrink-0 ${alert.type === 'critical' ? 'bg-red-950 text-red-200 border-b border-red-700' : alert.type === 'blue' ? 'bg-blue-950 text-blue-200' : 'bg-amber-950 text-amber-200'}`}>
            <span className="font-black tracking-wide">{alert.msg}</span>
            <button onClick={() => setAlert(null)} className="text-white opacity-60 hover:opacity-100 font-bold ml-4">X</button>
          </div>
        )}
        {isLoading && <div className="h-1 bg-blue-600 animate-pulse shrink-0" />}
        <div className="flex-1 overflow-y-auto custom-scrollbar relative min-h-0">
          {currentView === 'dashboard' && <DashboardView onUpdateZone={handleUpdateZone} onIncidentSpike={handleIncidentSpike} onMassAbsence={handleMassAbsence} onSimulateCollision={handleSimulateCollision} />}
          {currentView === 'personnel' && <PersonnelView />}
          {currentView === 'audit' && <AuditView />}
        </div>
      </main>
    </div>
  );
}

export default App;
