import React from 'react';
import { useSentinelStore } from '../store/useSentinelStore';

const AuditView = () => {
  const auditLogs = useSentinelStore((state) => state.auditLogs);

  return (
    <div className="p-6 h-full flex flex-col">
      <h2 className="text-2xl font-black text-white uppercase tracking-tighter mb-6 border-b border-gray-800 pb-4">
        System Audit Trail
      </h2>
      <div className="flex-1 bg-black border border-gray-800 rounded-2xl p-6 overflow-y-auto font-mono text-xs custom-scrollbar">
        {auditLogs.map((log, i) => (
          <div key={i} className="mb-3 flex gap-4 border-b border-gray-900 pb-2">
            <span className="text-gray-600 shrink-0">[{log.time}]</span>
            <span className={`shrink-0 font-black w-20 ${log.type === 'CRITICAL' ? 'text-purple-500' : log.type === 'DANGER' ? 'text-red-500' : log.type === 'WARNING' ? 'text-amber-500' : 'text-blue-500'}`}>
              {log.type}
            </span>
            <span className="text-gray-300">{log.msg}</span>
          </div>
        ))}
        {auditLogs.length === 0 && <div className="text-gray-600 italic">No logs recorded.</div>}
      </div>
    </div>
  );
};

export default AuditView;