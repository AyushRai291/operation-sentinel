import React from 'react';
import { useSentinelStore } from '../store/useSentinelStore';

const PersonnelView = () => {
  const officers = useSentinelStore((state) => state.officers);

  return (
    <div className="p-6">
      <h2 className="text-2xl font-black text-white uppercase tracking-tighter mb-6 border-b border-gray-800 pb-4">
        Personnel Database
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {officers.map(o => (
          <div key={o.officer_id} className="bg-gray-900 border border-gray-800 p-4 rounded-xl flex flex-col justify-between hover:border-blue-500 transition-colors">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className={`text-[10px] font-black uppercase tracking-widest ${['DGP', 'IG', 'Inspector', 'DSP'].includes(o.rank) ? 'text-amber-500' : 'text-blue-400'}`}>{o.rank}</span>
                <h3 className="text-sm font-bold text-white uppercase">{o.name}</h3>
              </div>
              <span className="text-[9px] text-gray-500 font-mono">{o.officer_id}</span>
            </div>
            <div className={`px-2 py-1 text-center rounded border text-[10px] font-mono font-bold ${o.fatigue_score >= 8 ? 'text-red-400 bg-red-950/50 border-red-800 animate-pulse' : o.fatigue_score >= 4 ? 'text-amber-400 bg-amber-950/50 border-amber-800' : 'text-green-400 bg-green-950/50 border-green-800'}`}>
              LIVE FATIGUE: {Number(o.fatigue_score).toFixed(1)}/10
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PersonnelView;
