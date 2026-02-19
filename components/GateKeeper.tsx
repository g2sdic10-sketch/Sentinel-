
import React, { useState, useEffect } from 'react';
import { ShieldAlert, Terminal, Lock, ShieldCheck, Cpu } from 'lucide-react';
import { MASTER_KEYS, LOCKOUT_DURATION, MAX_ATTEMPTS } from '../constants';
import { AccessLevel } from '../types';

interface Props {
  onUnlock: (level: AccessLevel) => void;
}

const GateKeeper: React.FC<Props> = ({ onUnlock }) => {
  const [key, setKey] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const lastLock = localStorage.getItem('sentinel_lock_time');
    if (lastLock) {
      const elapsed = Date.now() - parseInt(lastLock);
      if (elapsed < LOCKOUT_DURATION) {
        setIsLocked(true);
        setTimeLeft(LOCKOUT_DURATION - elapsed);
      }
    }
  }, []);

  useEffect(() => {
    let timer: number;
    if (isLocked && timeLeft > 0) {
      timer = window.setInterval(() => {
        setTimeLeft(prev => prev - 1000);
      }, 1000);
    } else if (timeLeft <= 0 && isLocked) {
      setIsLocked(false);
      localStorage.removeItem('sentinel_lock_time');
      setAttempts(0);
    }
    return () => clearInterval(timer);
  }, [isLocked, timeLeft]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase();
    setKey(val);

    if (val.length === 8) {
      if (val === MASTER_KEYS.ADMIN) {
        onUnlock(AccessLevel.ADMIN);
      } else if (val === MASTER_KEYS.HQ) {
        onUnlock(AccessLevel.HQ);
      } else if (val === MASTER_KEYS.PATROL) {
        onUnlock(AccessLevel.PATROL);
      } else {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        setError(`AUTH_ERR: INVALID_KEY_ENTRY (${newAttempts}/${MAX_ATTEMPTS})`);
        setKey('');
        if (newAttempts >= MAX_ATTEMPTS) {
          setIsLocked(true);
          setTimeLeft(LOCKOUT_DURATION);
          localStorage.setItem('sentinel_lock_time', Date.now().toString());
        }
      }
    }
  };

  const formatTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#050505] p-6">
      <div className="absolute top-10 left-10 flex items-center gap-3 opacity-30">
        <Cpu className="text-[#00f3ff]" size={20} />
        <span className="text-[10px] font-black tracking-[0.4em] text-white">SENTINEL_KRNL_v2.5</span>
      </div>

      {isLocked ? (
        <div className="text-center space-y-8 animate-pulse">
          <ShieldAlert size={80} className="text-[#ff003c] mx-auto mb-4 glow-red" />
          <h1 className="text-[#ff003c] font-black text-3xl tracking-[0.3em]">SYSTEM_LOCKOUT_ACTIVE</h1>
          <div className="text-6xl font-black text-white mono tabular-nums">{formatTime(timeLeft)}</div>
          <p className="text-gray-600 uppercase text-xs font-bold tracking-widest">Unauthorized Access Detected. Re-attempt Protocol after cooldown.</p>
        </div>
      ) : (
        <div className="w-full max-w-md flex flex-col items-center gap-12">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-[#00f3ff]/10 border border-[#00f3ff]/30 flex items-center justify-center mx-auto mb-6 rotate-45">
               <Lock className="text-[#00f3ff] -rotate-45" size={32} />
            </div>
            <h1 className="text-4xl font-black text-white tracking-tighter glow-cyan">SENTINEL_TRACK</h1>
            <p className="text-[10px] text-gray-500 font-bold tracking-[0.3em] uppercase">Enter Authorization Key to Continue</p>
          </div>

          <div className="w-full relative group">
            <input
              type="password"
              value={key}
              onChange={handleInputChange}
              maxLength={8}
              autoFocus
              autoComplete="off"
              className="w-full bg-black/40 border-b-2 border-white/10 text-white text-5xl text-center font-mono tracking-[0.5em] py-6 focus:outline-none focus:border-[#00f3ff] transition-all placeholder:text-white/5 uppercase"
              placeholder="••••••••"
            />
            <div className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-gradient-to-r from-transparent via-[#00f3ff] to-transparent scale-x-0 group-focus-within:scale-x-100 transition-transform duration-700"></div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-[#ff003c] font-black text-[10px] tracking-widest uppercase bg-[#ff003c]/10 px-4 py-2 border border-[#ff003c]/30">
               <ShieldAlert size={14} />
               {error}
            </div>
          )}

          {/* Quick Access Panel for Demo Purpose */}
          <div className="glass w-full p-6 space-y-4 tactical-frame mt-8">
            <div className="flex items-center gap-2 text-[9px] font-black text-[#00ff41] tracking-widest mb-2">
              <Terminal size={12} />
              AUTHENTICATION_HELPER_V1
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button onClick={() => onUnlock(AccessLevel.ADMIN)} className="flex justify-between items-center bg-white/5 p-3 hover:bg-[#00ff41]/10 border border-white/10 hover:border-[#00ff41]/30 transition-all group">
                <span className="text-[10px] font-black tracking-widest text-gray-400 group-hover:text-white">ADMIN_PORTAL</span>
                <span className="text-[10px] font-mono text-[#00ff41]">{MASTER_KEYS.ADMIN}</span>
              </button>
              <button onClick={() => onUnlock(AccessLevel.HQ)} className="flex justify-between items-center bg-white/5 p-3 hover:bg-[#00f3ff]/10 border border-white/10 hover:border-[#00f3ff]/30 transition-all group">
                <span className="text-[10px] font-black tracking-widest text-gray-400 group-hover:text-white">HQ_MONITOR</span>
                <span className="text-[10px] font-mono text-[#00f3ff]">{MASTER_KEYS.HQ}</span>
              </button>
              <button onClick={() => onUnlock(AccessLevel.PATROL)} className="flex justify-between items-center bg-white/5 p-3 hover:bg-[#ffea00]/10 border border-white/10 hover:border-[#ffea00]/30 transition-all group">
                <span className="text-[10px] font-black tracking-widest text-gray-400 group-hover:text-white">PATROL_UNIT</span>
                <span className="text-[10px] font-mono text-[#ffea00]">{MASTER_KEYS.PATROL}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GateKeeper;
