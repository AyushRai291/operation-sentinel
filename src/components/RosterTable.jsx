import React, { useState } from 'react';

const RosterTable = ({ roster }) => {
  const [selectedShift, setSelectedShift] = useState(null);

  // Tactical Color-Coding for Fatigue Levels
  const getFatigueColor = (score) => {
    if (score >= 8) return 'text-red-400 bg-red-950/50 border-red-800 animate-pulse'; // Critical
    if (score >= 4) return 'text-amber-400 bg-amber-950/50 border-amber-800'; // Warning
    return 'text-green-400 bg-green-950/50 border-green-800'; // Optimal
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-3xl p-4 md:p-6 min-h-[600px] xl:h-full flex flex-col shadow-2xl">
      <h2 className="text-xl font-black text-white mb-6 uppercase tracking-widest italic text-blue-500">
        Deployment Matrix
      </h2>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <table className="w-full text-left">
          <thead className="sticky top-0 bg-gray-900 text-[10px] text-gray-500 uppercase font-mono z-10">
            <tr>
              <th className="p-2 border-b border-gray-800">Day / Zone</th>
              <th className="p-2 border-b border-gray-800">Shift</th>
              <th className="p-2 border-b border-gray-800 text-center">Coverage</th>
              <th className="p-2 border-b border-gray-800 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="text-xs">
            {roster.slice(0, 100).map((r, i) => (
              <tr key={i} className="hover:bg-gray-800/50 transition-colors border-b border-gray-800/30">
                <td className="p-2 font-bold text-gray-300">Day {r.day} — {r.zoneName}</td>
                <td className="p-2">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-black ${r.shift === 'Night' ? 'bg-indigo-900 text-indigo-200' : 'bg-amber-900 text-amber-200'}`}>
                    {r.shift}
                  </span>
                </td>
                <td className={`p-2 text-center font-mono ${r.shortfall ? 'text-red-400' : 'text-green-400'}`}>
                  {r.officers.length}/{r.requiredUnits ?? r.officers.length}
                </td>
                <td className="p-2 text-right">
                  <button onClick={() => setSelectedShift(r)} className="text-blue-500 font-mono text-[10px] hover:text-blue-400 transition-all">
                    [INSPECT: {r.officers.length} UNITS]
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Stage 2.3: Upgraded Personnel Modal */}
      {selectedShift && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[9999] p-4 backdrop-blur-sm">
          <div className="bg-gray-900 border border-gray-700 w-full max-w-md rounded-3xl p-8 shadow-[0_0_40px_rgba(0,0,0,0.8)]">
            
            <div className="mb-6 border-b border-gray-800 pb-4">
              <h3 className="text-lg font-black text-blue-500 uppercase tracking-tighter">Tactical Briefing</h3>
              <p className="text-xs text-gray-400 font-mono">Day {selectedShift.day} | {selectedShift.zoneName} | {selectedShift.shift}</p>
            </div>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-2 custom-scrollbar mb-8">
              {selectedShift.officers.map(o => (
                <div key={o.officer_id} className="bg-black/60 p-3 rounded-xl border border-gray-800 flex justify-between items-center hover:border-gray-600 transition-all">
                  
                  {/* Officer Info */}
                  <div className="flex flex-col">
                    <span className={`text-xs font-black uppercase tracking-wide ${o.rank === 'Inspector' ? 'text-blue-400' : 'text-gray-200'}`}>
                      {o.rank} {o.name}
                    </span>
                    <span className="text-[10px] text-gray-600 font-mono mt-0.5">{o.officer_id}</span>
                  </div>

                  {/* Enhanced Fatigue Badge */}
                  <div className={`px-2.5 py-1 rounded border text-[10px] font-mono font-bold tracking-widest ${getFatigueColor(o.fatigue_score || 0)}`}>
                    FATIGUE: {o.fatigue_score || 0}
                  </div>

                </div>
              ))}
            </div>

            <button onClick={() => setSelectedShift(null)} className="w-full py-3 bg-gray-800 hover:bg-gray-700 rounded-xl font-bold text-xs uppercase tracking-widest text-white transition-all shadow-lg">
              Dismiss Briefing
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default RosterTable;
