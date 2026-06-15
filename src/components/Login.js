import React, { useState } from 'react';
import { useSentinelStore } from '../store/useSentinelStore';

const Login = () => {
  // Use the selector pattern to get the login function correctly
  const loginAction = useSentinelStore((state) => state.login);
  
  const [badgeId, setBadgeId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleAuth = (e) => {
    e.preventDefault();
    setError('');

    // Call the store function
    const isSuccess = loginAction(badgeId, password);

    if (!isSuccess) {
      setError('CRITICAL: ACCESS DENIED. CREDENTIALS INVALID.');
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-gray-950 border border-gray-800 rounded-3xl p-10 shadow-2xl text-center">
        <h1 className="text-3xl font-black text-blue-500 italic tracking-tighter mb-2">OPERATION SENTINEL</h1>
        <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-8">Authorization Required</p>

        {error && (
          <div className="mb-6 p-3 bg-red-950/30 border border-red-500 text-red-500 text-[10px] font-mono animate-pulse">
            {error}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          <input 
            type="text" placeholder="BADGE ID (ADMIN)" 
            className="w-full bg-black border border-gray-800 rounded-xl p-4 text-sm text-blue-400 font-mono outline-none focus:border-blue-500"
            value={badgeId} onChange={(e) => setBadgeId(e.target.value)}
          />
          <input 
            type="password" placeholder="PASSCODE (SENTINEL)" 
            className="w-full bg-black border border-gray-800 rounded-xl p-4 text-sm text-blue-400 font-mono outline-none focus:border-blue-500"
            value={password} onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" className="w-full bg-blue-600 py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-500 transition-all">
            Initialize Uplink
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;