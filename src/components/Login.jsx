import React, { useState } from 'react';
import { useSentinelStore } from '../store/useSentinelStore';

const Login = () => {
  const loginAction = useSentinelStore((state) => state.login);
  const isLoading = useSentinelStore((state) => state.isLoading);
  
  const [badgeId, setBadgeId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');

    const isSuccess = await loginAction(badgeId, password);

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
            type="text" placeholder="USERNAME"
            autoComplete="username" required
            className="w-full bg-black border border-gray-800 rounded-xl p-4 text-sm text-blue-400 font-mono outline-none focus:border-blue-500"
            value={badgeId} onChange={(e) => setBadgeId(e.target.value)}
          />
          <input
            type="password" placeholder="PASSWORD"
            autoComplete="current-password" required minLength="8"
            className="w-full bg-black border border-gray-800 rounded-xl p-4 text-sm text-blue-400 font-mono outline-none focus:border-blue-500"
            value={password} onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" disabled={isLoading} className="w-full bg-blue-600 py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-500 transition-all disabled:opacity-50">
            {isLoading ? 'Authenticating...' : 'Initialize Uplink'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
