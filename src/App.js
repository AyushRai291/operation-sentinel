import React, { useState, useEffect } from 'react';
import { useSentinelStore } from './store/useSentinelStore';
import { generateFinalRoster } from './logic/scheduler';
import { resolveDeficit } from './logic/chaosEngine';
import Login from './components/Login';
import ZoneCard from './components/ZoneCard';
import RosterTable from './components/RosterTable';
import HeatMap from './components/HeatMap';
import PersonnelView from './views/PersonnelView';
import AuditView from './views/AuditView';

const DashboardView = ({ handleUpdateZone, handleIncidentSpike, handleMassAbsence, handleSimulateCollision }) => {
  const { totalForce, currentStandby, zones, roster, addZone, updateForceComposition, forceConfig } = useSentinelStore();
  const safeConfig = forceConfig || { command: 2, managers: 15, ground: 85 };

  const handleCompChange = (type, val) => {
    const num = parseInt(val) || 0;
    const newComp = { ...safeConfig, [type]: num };
    updateForceComposition(newComp.command, newComp.managers, newComp.ground);
  };

  return (
    <div className="p-6 flex flex-col h-full gap-6">
      <div className="bg-gray-900/40 p-5 rounded-3xl border border-gray-800 grid grid-cols-1 md:grid-cols-5 gap-6 items-end shrink-0 shadow-lg">
        <div>
          <label className="block text-[10px] text-gray-500 uppercase font-black mb-2 tracking-widest">Command (DGP/IG)</label>
          <input type="number" min="0" value={safeConfig.command} onChange={(e) => handleCompChange('command', e.target.value)} className="w-full bg-black border border-gray-700 rounded-xl p-3 text-sm text-blue-400 font-mono focus:border-blue-500 outline-none transition-all" />
        </div>
        <div>
          <label className="block text-[10px] text-gray-500 uppercase font-black mb-2 tracking-widest">Managers (Inspectors)</label>
          <input type="number" min="0" value={safeConfig.managers} onChange={(e) => handleCompChange('managers', e.target.value)} className="w-full bg-black border border-gray-700 rounded-xl p-3 text-sm text-amber-400 font-mono focus:border-amber-500 outline-none transition-all" />
        </div>
        <div>
          <label className="block text-[10px] text-gray-500 uppercase font-black mb-2 tracking-widest">Ground (SI/Constables)</label>
          <input type="number" min="0" value={safeConfig.ground} onChange={(e) => handleCompChange('ground', e.target.value)} className="w-full bg-black border border-gray-700 rounded-xl p-3 text-sm text-white font-mono focus:border-white outline-none transition-all" />
        </div>
        <div className="p-3 border border-blue-900/30 rounded-2xl bg-blue-950/10 flex flex-col justify-center items-center">
          <span className="text-[9px] text-blue-400 font-black uppercase tracking-widest mb-1">Total Force (F)</span>
          <span className="text-2xl font-black text-white leading-none">{totalForce}</span>
        </div>
        <div className={`p-3 border rounded-2xl flex flex-col justify-center items-center transition-all ${currentStandby < 0 ? 'border-red-900/50 bg-red-950/20' : 'border-amber-900/30 bg-amber-950/10'}`}>
          <span className={`text-[9px] font-black uppercase tracking-widest mb-1 ${currentStandby < 0 ? 'text-red-500' : 'text-amber-500'}`}>Standby Reserve</span>
          <span className={`text-2xl font-black leading-none ${currentStandby < 0 ? 'text-red-500 animate-pulse' : 'text-amber-400'}`}>{currentStandby}</span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8 flex-1 min-h-0">
        <div className="col-span-4 flex flex-col gap-4 h-full">
          <div className="shrink-0"><HeatMap zones={zones} /></div>
          <div className="flex justify-between items-center px-2 shrink-0">
            <span className="text-xs font-black uppercase text-gray-500 tracking-widest">Active Zones (Z): {zones.length}</span>
            <button onClick={addZone} className="text-[10px] font-black uppercase bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-xl border border-gray-600 shadow-md">+ Add Sector</button>
          </div>
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-10">
            {zones.map(z => <ZoneCard key={z.id} zone={z} onUpdateZone={handleUpdateZone} onSimulateIncident={handleIncidentSpike} onMassAbsence={handleMassAbsence} onSimulateCollision={handleSimulateCollision} />)}
          </div>
        </div>
        <div className="col-span-8 h-full"><RosterTable roster={roster} /></div>
      </div>
    </div>
  );
};

function App() {
  const { 
    isAuthenticated, logout, currentView, setView, addLog,
    totalForce, zones, setZones, roster, setRoster, 
    currentStandby, setCurrentStandby, officers, 
    initializeSystem, updateZoneSecure, updateZoneSync
  } = useSentinelStore();
  
  const [alert, setAlert] = useState(null);

  useEffect(() => { initializeSystem(); }, [initializeSystem]);
  
  useEffect(() => {
    if (zones.length > 0 && officers.length > 0) {
      // Destructure the new criticalAlert from the updated scheduler
      const { roster: newRoster, finalStandby, criticalAlert } = generateFinalRoster(totalForce, zones, officers);
      
      setRoster(newRoster); 
      setCurrentStandby(finalStandby);
      
      // Flash the alert if we hit a negative deficit, clear it if we recover
      if (criticalAlert) {
        setAlert({ type: 'critical', msg: criticalAlert });
      } else {
        setAlert(prev => prev?.msg?.includes('DEFICIT DETECTED') ? null : prev);
      }
    }
    // We keep 'zones' instead of 'zones.length' to satisfy ESLint
  }, [zones, totalForce, officers, setRoster, setCurrentStandby]); 

  // Detailed Slider Delta Tracking
  const handleUpdateZone = (id, data) => {
    const oldShifts = roster.filter(r => r.day === 1 && r.shift === 'Morning');
    const oldStandby = currentStandby;

    const updatedZones = updateZoneSync(id, data);
    const { roster: newRoster, finalStandby, criticalAlert } = generateFinalRoster(totalForce, updatedZones, officers);
    
    const newShifts = newRoster.filter(r => r.day === 1 && r.shift === 'Morning');
    const targetZone = updatedZones.find(z => z.id === id);

    setRoster(newRoster); 
    setCurrentStandby(finalStandby);

    // If we are in deficit, override the standard slider tracing alerts with the red deficit warning
    if (criticalAlert) {
      setAlert({ type: 'critical', msg: criticalAlert });
      return; 
    }

    const oldTarget = oldShifts.find(r => r.zoneId === id);
    const newTarget = newShifts.find(r => r.zoneId === id);
    const diff = (newTarget ? newTarget.officers.length : 0) - (oldTarget ? oldTarget.officers.length : 0);

    if (diff > 0) {
      const sources = [];
      if (finalStandby < oldStandby) sources.push(`Reserve (-${oldStandby - finalStandby})`);
      
      newShifts.forEach(nShift => {
        if (nShift.zoneId !== id) {
          const oShift = oldShifts.find(r => r.zoneId === nShift.zoneId);
          const oCount = oShift ? oShift.officers.length : 0;
          if (nShift.officers.length < oCount) {
            sources.push(`${nShift.zoneName} (-${oCount - nShift.officers.length})`);
          }
        }
      });
      
      const trace = sources.length > 0 ? ` Sourced from: ${sources.join(', ')}` : '';
      setAlert({ type: "warning", msg: `DYNAMIC RECALCULATION: +${diff} units assigned to ${targetZone.name}.${trace}` });
      
    } else if (diff < 0) {
      const destinations = [];
      if (finalStandby > oldStandby) destinations.push(`Reserve (+${finalStandby - oldStandby})`);
      
      newShifts.forEach(nShift => {
        if (nShift.zoneId !== id) {
          const oShift = oldShifts.find(r => r.zoneId === nShift.zoneId);
          const oCount = oShift ? oShift.officers.length : 0;
          if (nShift.officers.length > oCount) {
            destinations.push(`${nShift.zoneName} (+${nShift.officers.length - oCount})`);
          }
        }
      });

      const trace = destinations.length > 0 ? ` Reallocated to: ${destinations.join(', ')}` : '';
      setAlert({ type: "blue", msg: `DYNAMIC RECALCULATION: ${Math.abs(diff)} units released from ${targetZone.name}.${trace}` });
    } else {
      setAlert({ type: "blue", msg: `DYNAMIC RECALCULATION: Z-Score updated for ${targetZone.name}. Unit count stable.` });
    }
  };

  const handleIncidentSpike = async (zId, ver) => {
    try {
      const updZones = await updateZoneSecure(zId, { density_d: 10 }, ver);
      setZones(updZones);
      const state = useSentinelStore.getState(); 
      const res = resolveDeficit(zId, updZones, state.roster, state.currentStandby);
      
      setRoster(res.patchedRoster); 
      setCurrentStandby(res.newStandby); 
      
      setAlert({ type: res.success ? "warning" : "critical", msg: `CRISIS: ${res.logs.join(" | ")}` });
      addLog(res.success ? 'WARNING' : 'CRITICAL', `Spike. ${res.logs.join(" ")}`);
    } catch (e) { setAlert({ type: "critical", msg: e.message }); }
  };

  const handleSimulateCollision = async (zId, ver) => {
    setAlert({ type: "warning", msg: "Simulating Admin Collision..." });
    try {
      const pA = updateZoneSecure(zId, { size_s: 5 }, ver);
      const pB = updateZoneSecure(zId, { size_s: 9 }, ver);
      await Promise.all([pA, pB]);
    } catch (e) { setAlert({ type: "critical", msg: e.message }); }
  };

  const handleMassAbsence = (zId) => {
    const state = useSentinelStore.getState();
    const tempRoster = state.roster.map(r => (r.zoneId === zId && r.day === 1 && r.shift === 'Morning') ? { ...r, officers: r.officers.slice(Math.ceil(r.officers.length * 0.1)) } : r);
    
    const res = resolveDeficit(zId, state.zones, tempRoster, state.currentStandby);
    
    setRoster(res.patchedRoster); 
    setCurrentStandby(res.newStandby); 
    
    setAlert({ type: res.success ? "danger" : "critical", msg: `ABSENCE: ${res.logs.join(" | ")}` });
    addLog(res.success ? 'DANGER' : 'CRITICAL', `Absence. ${res.logs.join(" ")}`);
  };

  if (!isAuthenticated) return <Login />;

  return (
    <div className="flex h-screen bg-black text-gray-100 font-sans overflow-hidden">
      <div className="w-64 bg-gray-950 border-r border-gray-800 flex flex-col justify-between z-10 shadow-2xl shrink-0">
        <div>
          <div className="p-6 border-b border-gray-800">
            <h1 className="text-2xl font-black text-blue-500 italic tracking-tighter leading-none">SENTINEL</h1>
            <p className="text-[9px] text-gray-500 font-mono uppercase mt-1">Command Network v1.0</p>
          </div>
          <nav className="p-4 space-y-2">
            <button onClick={() => setView('dashboard')} className={`w-full text-left px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${currentView === 'dashboard' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-500 hover:bg-gray-900'}`}>Tactical Map</button>
            <button onClick={() => setView('personnel')} className={`w-full text-left px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${currentView === 'personnel' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-500 hover:bg-gray-900'}`}>Personnel DB</button>
            <button onClick={() => setView('audit')} className={`w-full text-left px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${currentView === 'audit' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-500 hover:bg-gray-900'}`}>Audit Logs</button>
          </nav>
        </div>
        <div className="p-4 border-t border-gray-800"><button onClick={logout} className="w-full py-3 bg-red-950/30 text-red-500 hover:bg-red-900/50 rounded-xl text-[10px] font-black uppercase border border-red-900">Terminate Uplink</button></div>
      </div>

      <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#050505]">
        {alert && (
          <div className={`p-3 font-mono text-xs flex justify-between items-center z-20 shadow-md shrink-0 ${alert.type === 'critical' ? 'bg-purple-900 text-purple-200 border-b-2 border-purple-500 animate-pulse' : alert.type === 'danger' ? 'bg-red-900 text-red-200' : alert.type === 'blue' ? 'bg-blue-900 text-blue-200' : 'bg-amber-900 text-amber-200'}`}>
            <span className="font-black tracking-wider">[{alert.type.toUpperCase()}] {alert.msg}</span>
            <button onClick={() => setAlert(null)} className="text-white opacity-50 hover:opacity-100 font-bold ml-4">X</button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto custom-scrollbar relative h-full">
          {currentView === 'dashboard' && <DashboardView handleUpdateZone={handleUpdateZone} handleIncidentSpike={handleIncidentSpike} handleMassAbsence={handleMassAbsence} handleSimulateCollision={handleSimulateCollision} />}
          {currentView === 'personnel' && <PersonnelView />}
          {currentView === 'audit' && <AuditView />}
        </div>
      </div>
    </div>
  );
}

export default App;