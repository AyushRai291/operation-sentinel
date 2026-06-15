import React from 'react';
import { useSentinelStore } from '../store/useSentinelStore';

const ZoneCard = ({ zone, onSimulateIncident, onUpdateZone, onMassAbsence, onSimulateCollision }) => {
  // 👇 FIX: Removed the unused setActiveZoneId variable completely
  const activeZoneId = useSentinelStore((state) => state.activeZoneId);
  const isSelected = activeZoneId === zone.id;

  return (
    <div className={`p-4 border rounded-2xl mb-4 transition-all duration-300 ${isSelected ? 'border-blue-500 bg-blue-950/30 shadow-[0_0_15px_rgba(59,130,246,0.15)]' : zone.density_d > 7 ? 'border-red-500 bg-red-950/20' : 'border-gray-800 bg-black'}`}>
      
      <div className="flex justify-between items-center mb-4 border-b border-gray-800/50 pb-2">
        <div>
          <h3 className="font-bold uppercase tracking-tighter text-gray-200">{zone.name}</h3>
          <span className="text-[9px] font-mono text-gray-500">DB Version: v{zone.version || 1}</span>
        </div>
        <span className={`text-[10px] px-2 py-1 font-mono rounded font-black tracking-widest ${zone.density_d > 7 ? 'bg-red-900 text-red-200 animate-pulse' : 'bg-green-900 text-green-200'}`}>
          S:{zone.size_s} | D:{zone.density_d}
        </span>
      </div>
      
      <div className="flex justify-between items-center text-xs font-mono mb-3">
        <span className="text-gray-500 uppercase font-black tracking-widest">Size (S)</span>
        <input 
          type="range" min="1" max="10" 
          value={zone.size_s || 1} 
          onChange={(e) => onUpdateZone(zone.id, { size_s: parseInt(e.target.value) }, zone.version)} 
          className="w-28 accent-blue-500 cursor-pointer" 
        />
      </div>

      <div className="flex justify-between items-center text-xs font-mono mb-5">
        <span className="text-gray-500 uppercase font-black tracking-widest">Threat (D)</span>
        <input 
          type="range" min="1" max="10" 
          value={zone.density_d || 1} 
          onChange={(e) => onUpdateZone(zone.id, { density_d: parseInt(e.target.value) }, zone.version)} 
          className={`w-28 cursor-pointer ${zone.density_d >= 8 ? 'accent-red-500' : 'accent-amber-500'}`} 
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => onSimulateIncident(zone.id, zone.version)} className="py-2.5 text-[10px] font-black uppercase rounded-lg bg-red-900/40 text-red-400 border border-red-800 hover:bg-red-800/60 transition-all shadow-md">
          Spike (D=10)
        </button>
        <button onClick={() => onSimulateCollision(zone.id, zone.version)} className="py-2.5 text-[10px] font-black uppercase rounded-lg bg-purple-900/40 text-purple-400 border border-purple-800 hover:bg-purple-800/60 transition-all">
          Test OCC Collision
        </button>
        <button onClick={() => onMassAbsence(zone.id)} className="col-span-2 py-2 text-[10px] font-black uppercase rounded-lg bg-amber-900/20 text-amber-500 border border-amber-800/50 hover:bg-amber-900/50 transition-all">
          Simulate 10% Mass Absence
        </button>
      </div>
    </div>
  );
};

export default ZoneCard;