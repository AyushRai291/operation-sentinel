import React, { useEffect, useState } from 'react';
import { useSentinelStore } from '../store/useSentinelStore';

const ZoneCard = ({ zone, onSimulateIncident, onUpdateZone, onMassAbsence, onSimulateCollision, disabled }) => {
  const activeZoneId = useSentinelStore((state) => state.activeZoneId);
  const setActiveZoneId = useSentinelStore((state) => state.setActiveZoneId);
  const [draft, setDraft] = useState({ size_s: zone.size_s, density_d: zone.density_d });
  const isSelected = activeZoneId === zone.id;
  const changed = draft.size_s !== zone.size_s || draft.density_d !== zone.density_d;

  useEffect(() => setDraft({ size_s: zone.size_s, density_d: zone.density_d }), [zone.size_s, zone.density_d]);

  return (
    <div onClick={() => setActiveZoneId(zone.id)} className={`p-4 border rounded-2xl mb-4 transition-all duration-300 ${isSelected ? 'border-blue-500 bg-blue-950/30 shadow-[0_0_15px_rgba(59,130,246,0.15)]' : zone.density_d > 7 ? 'border-red-500 bg-red-950/20' : 'border-gray-800 bg-black'}`}>
      <div className="flex justify-between items-center mb-4 border-b border-gray-800/50 pb-2">
        <div>
          <h3 className="font-bold uppercase tracking-tighter text-gray-200">{zone.name}</h3>
          <span className="text-[9px] font-mono text-gray-500">DB Version: v{zone.version}</span>
        </div>
        <span className={`text-[10px] px-2 py-1 font-mono rounded font-black tracking-widest ${draft.density_d > 7 ? 'bg-red-900 text-red-200 animate-pulse' : 'bg-green-900 text-green-200'}`}>
          S:{draft.size_s} | D:{draft.density_d}
        </span>
      </div>

      <label className="flex justify-between items-center text-xs font-mono mb-3">
        <span className="text-gray-500 uppercase font-black tracking-widest">Size</span>
        <input type="range" min="1" max="10" disabled={disabled} value={draft.size_s} onChange={(event) => setDraft((value) => ({ ...value, size_s: Number(event.target.value) }))} className="w-32 accent-blue-500 cursor-pointer" />
      </label>
      <label className="flex justify-between items-center text-xs font-mono mb-4">
        <span className="text-gray-500 uppercase font-black tracking-widest">Threat</span>
        <input type="range" min="1" max="10" disabled={disabled} value={draft.density_d} onChange={(event) => setDraft((value) => ({ ...value, density_d: Number(event.target.value) }))} className={`w-32 cursor-pointer ${draft.density_d >= 8 ? 'accent-red-500' : 'accent-amber-500'}`} />
      </label>

      <button disabled={!changed || disabled} onClick={(event) => { event.stopPropagation(); onUpdateZone(zone.id, draft, zone.version); }} className="w-full mb-2 py-2 text-[10px] font-black uppercase rounded-lg bg-blue-900/40 text-blue-300 border border-blue-800 disabled:opacity-30">
        Apply Risk Update
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button disabled={disabled} onClick={(event) => { event.stopPropagation(); onSimulateIncident(zone.id, zone.version); }} className="py-2.5 text-[10px] font-black uppercase rounded-lg bg-red-900/40 text-red-400 border border-red-800 disabled:opacity-40">Threat Spike</button>
        <button disabled={disabled} onClick={(event) => { event.stopPropagation(); onSimulateCollision(zone.id, zone.version); }} className="py-2.5 text-[10px] font-black uppercase rounded-lg bg-purple-900/40 text-purple-400 border border-purple-800 disabled:opacity-40">Test OCC</button>
        <button disabled={disabled} onClick={(event) => { event.stopPropagation(); onMassAbsence(zone.id); }} className="col-span-2 py-2 text-[10px] font-black uppercase rounded-lg bg-amber-900/20 text-amber-500 border border-amber-800/50 disabled:opacity-40">Simulate 10% Mass Absence</button>
      </div>
    </div>
  );
};

export default ZoneCard;
