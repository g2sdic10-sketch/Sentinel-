
import React, { useState, useEffect } from 'react';
import { Upload, Users, CheckCircle2, Mail, Trash2, Loader2, FileText, ShieldAlert, Terminal, Cpu, Database, UserPlus, HardDrive } from 'lucide-react';
import { Soldier } from '../types';
import { parseSoldierData, generateProvisioning } from '../services/geminiService';

interface Props {
  soldiers: Soldier[];
  setSoldiers: React.Dispatch<React.SetStateAction<Soldier[]>>;
}

const AdminDashboard: React.FC<Props> = ({ soldiers, setSoldiers }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);

  const addLog = (msg: string) => {
    setLogs(prev => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 19)]);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    addLog(`AI_KRNL: INITIATING SCAN ON [${file.name.toUpperCase()}]`);
    
    // Simulating context extraction for demonstration
    const mockPdfText = `
      John Doe, Unit 10A, Camp Alpha, john.doe@gmail.com
      Sarah Connor, Unit 10B, Camp Bravo, sarah.c@gmail.com
      Marcus Wright, Unit 10A, Camp Alpha, mwright@gmail.com
      Kyle Reese, Unit 12C, Camp Delta, reese@gmail.com
    `;

    try {
      const parsed = await parseSoldierData(mockPdfText);
      addLog(`AI_KRNL: EXTRACTION COMPLETE. ${parsed.length} SIGNATURES IDENTIFIED.`);
      setSoldiers(prev => [...prev, ...parsed]);
    } catch (err) {
      addLog(`ERR: SIGNAL INTERFERENCE DETECTED during extraction.`);
    } finally {
      setIsProcessing(false);
    }
  };

  const approveAll = () => {
    setIsProcessing(true);
    addLog(`SYS_ADMIN: INITIATING PROVISIONING PROTOCOL 0x44881...`);
    
    setTimeout(() => {
      const provisioned = soldiers.map(s => {
        if (s.status === 'PENDING') {
          const p = generateProvisioning(s);
          addLog(`PROV_SIG: KEY_GEN FOR [${p.username}]`);
          return p;
        }
        return s;
      });
      
      setSoldiers(provisioned);
      setIsProcessing(false);
      setShowSuccess(true);
      addLog(`COMMS: DISPATCHING SECURE CREDENTIALS VIA ENCRYPTED BURST...`);
      setTimeout(() => setShowSuccess(false), 4000);
    }, 1500);
  };

  const removeSoldier = (id: string) => {
    setSoldiers(prev => prev.filter(s => s.id !== id));
    addLog(`SYS_ADMIN: PURGED RECORD_${id.substring(0,8).toUpperCase()}`);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white p-8 relative overflow-hidden">
      {/* BACKGROUND DECORATION */}
      <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-emerald-500/5 blur-[120px] pointer-events-none"></div>
      
      <header className="flex justify-between items-end mb-12 border-b-2 border-white/5 pb-8 relative z-10">
        <div className="tactical-frame px-6 py-2">
          <div className="text-[9px] text-[#00ff41] font-black tracking-[0.4em] opacity-60">[AUTH_LVL_4: ROOT_ADMIN]</div>
          <h1 className="text-5xl font-black tracking-tighter glow-green">SENTINEL_ADMIN_OS</h1>
        </div>
        <div className="flex gap-8 items-center">
          <div className="glass border-l-4 border-l-[#00ff41] px-6 py-4 flex items-center gap-6">
            <Users className="text-[#00ff41]" size={28} />
            <div>
              <div className="text-[9px] text-gray-500 font-black tracking-widest uppercase mb-1">Personnel_Strata</div>
              <div className="text-2xl font-black mono text-white">{soldiers.length.toString().padStart(3, '0')}</div>
            </div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 relative z-10">
        {/* LEFT CONTROL COLUMN */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass p-8 border-t-2 border-t-[#00f3ff] tactical-frame relative">
             <div className="absolute -top-3 left-6 px-2 bg-black text-[9px] font-black text-[#00f3ff] tracking-widest">[DATA_INGEST]</div>
            <div className="border-2 border-dashed border-white/10 rounded-none p-10 text-center hover:border-[#00ff41]/50 transition-all cursor-pointer group bg-white/[0.02] relative overflow-hidden">
              <input
                type="file"
                id="pdf-upload"
                className="hidden"
                accept=".pdf,.txt"
                onChange={handleFileUpload}
              />
              <label htmlFor="pdf-upload" className="cursor-pointer space-y-4 block">
                <HardDrive className="text-gray-600 group-hover:text-[#00ff41] transition-all mx-auto group-hover:scale-110" size={48} />
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-white tracking-[0.2em] uppercase">UPLOAD_ROSTER_STREAM</p>
                  <p className="text-[9px] text-gray-600 font-mono tracking-tighter">SUPPORTED: PDF / TXT / RAW</p>
                </div>
              </label>
            </div>
          </div>

          <div className="glass p-8 border-t-2 border-t-[#00ff41] tactical-frame relative h-80 flex flex-col">
            <div className="absolute -top-3 left-6 px-2 bg-black text-[9px] font-black text-[#00ff41] tracking-widest">[SYSTEM_LOGS]</div>
            <div className="flex-1 bg-black/60 p-4 font-mono text-[9px] overflow-y-auto space-y-2 custom-scrollbar border border-white/5">
              {logs.length === 0 ? (
                <div className="text-gray-700 italic tracking-widest">&gt;&gt; WAITING FOR DATA SIGNAL...</div>
              ) : (
                logs.map((log, i) => (
                  <div key={i} className={`flex gap-2 ${log.includes('ERR') ? 'text-[#ff003c]' : log.includes('PROV') ? 'text-[#00f3ff]' : log.includes('AI') ? 'text-[#00ff41]' : 'text-gray-500'}`}>
                    <span className="opacity-30">&gt;&gt;</span>
                    <span>{log}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            onClick={approveAll}
            disabled={soldiers.length === 0 || isProcessing}
            className="w-full bg-[#00ff41] hover:bg-[#00ff41]/80 disabled:bg-white/5 disabled:text-gray-700 text-black font-black py-5 transition-all flex items-center justify-center gap-4 uppercase text-[11px] tracking-[0.3em] shadow-[0_0_30px_rgba(0,255,65,0.2)] group"
          >
            {isProcessing ? <Loader2 className="animate-spin" /> : <ShieldAlert size={20} className="group-hover:animate-pulse" />}
            INITIALIZE_PROVISIONING
          </button>
        </div>

        {/* MAIN REGISTRY AREA */}
        <div className="lg:col-span-3">
          <div className="glass border-t-2 border-t-[#00f3ff] tactical-frame relative overflow-hidden">
            <div className="absolute top-2 right-4 text-[8px] text-gray-600 font-black tracking-widest">SIG_TABLE_v2.0</div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-white/[0.03] text-[9px] font-black tracking-[0.3em] text-gray-500 uppercase">
                  <tr className="border-b border-white/10">
                    <th className="px-8 py-6">[STATUS]</th>
                    <th className="px-8 py-6">[SIGNATURE_ID]</th>
                    <th className="px-8 py-6">[ASSIGN_LOC]</th>
                    <th className="px-8 py-6">[CONTACT_SIG]</th>
                    <th className="px-8 py-6">[GENERATED_KEY]</th>
                    <th className="px-8 py-6 w-10"></th>
                  </tr>
                </thead>
                <tbody className="mono text-[10px]">
                  {soldiers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-8 py-48 text-center text-gray-800 font-black uppercase tracking-[0.5em] animate-pulse">
                        &lt; NO_SIGNALS_DETECTED_IN_SECTOR &gt;
                      </td>
                    </tr>
                  ) : (
                    soldiers.map((s) => (
                      <tr key={s.id} className="border-b border-white/5 hover:bg-[#00ff41]/5 transition-all group">
                        <td className="px-8 py-5">
                          <div className={`inline-flex items-center gap-2 px-3 py-1 font-black tracking-widest border ${s.status === 'APPROVED' ? 'text-[#00ff41] border-[#00ff41]/30 bg-[#00ff41]/10' : 'text-[#ffea00] border-[#ffea00]/30 bg-[#ffea00]/10'}`}>
                             <div className={`w-1.5 h-1.5 rounded-full ${s.status === 'APPROVED' ? 'bg-[#00ff41] shadow-[0_0_8px_#00ff41]' : 'bg-[#ffea00] shadow-[0_0_8px_#ffea00]'}`}></div>
                             {s.status}
                          </div>
                        </td>
                        <td className="px-8 py-5 font-black text-white text-xs tracking-tight uppercase group-hover:text-[#00ff41]">{s.name}</td>
                        <td className="px-8 py-5">
                          <div className="text-gray-400 font-bold uppercase tracking-tighter">[{s.unit}]</div>
                          <div className="text-[8px] text-gray-600 mt-1">NODE: {s.camp.toUpperCase()}</div>
                        </td>
                        <td className="px-8 py-5 text-gray-500 lowercase font-mono opacity-80">{s.gmail}</td>
                        <td className="px-8 py-5">
                          {s.username ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-gray-600 font-black text-[8px]">ID:</span>
                                <span className="text-[#00f3ff] font-black glow-cyan">{s.username}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-gray-600 font-black text-[8px]">KEY:</span>
                                <span className="text-gray-400 font-bold">{s.password}</span>
                              </div>
                            </div>
                          ) : (
                            <div className="text-gray-800 font-black tracking-widest animate-pulse italic">PENDING_AUTH...</div>
                          )}
                        </td>
                        <td className="px-8 py-5">
                          <button
                            onClick={() => removeSoldier(s.id)}
                            className="opacity-20 group-hover:opacity-100 text-[#ff003c] hover:scale-125 transition-all p-2"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* DISPATCH NOTIFICATION */}
      {showSuccess && (
        <div className="fixed bottom-12 right-12 glass border-l-8 border-l-[#00ff41] px-10 py-6 shadow-[0_0_60px_rgba(0,255,65,0.2)] flex items-center gap-6 animate-scale-in tactical-frame">
          <div className="p-3 bg-[#00ff41] text-black rounded-none">
            <Mail size={24} />
          </div>
          <div className="flex flex-col">
            <span className="font-black uppercase text-xs tracking-[0.2em] text-[#00ff41]">DISPATCH_SUCCESSFUL</span>
            <span className="text-[9px] text-gray-500 font-bold uppercase tracking-widest mt-1">Personnel credentials transmitted via burst signal</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
