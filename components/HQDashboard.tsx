
import React, { useState, useEffect, useRef } from 'react';
import { Activity, ShieldAlert, X, Navigation, Search, Play, Pause, History, Truck, Edit3, Save, Wifi, WifiOff, Ruler, Users2, Clock, LocateFixed, Trash2, Building2, User, ChevronRight, Timer, AlertTriangle, Crosshair, Mail } from 'lucide-react';
import { PatrolData, Camp, PatrolMode, Soldier } from '../types';
import MapComponent from './MapComponent';

const TACTICAL_FREQS = [
  { name: 'SIG_EMERALD', value: '#00ff41' },
  { name: 'SIG_COBALT', value: '#00f3ff' },
  { name: 'SIG_VIOLET', value: '#bc13fe' },
  { name: 'SIG_AMBER', value: '#ffea00' },
  { name: 'SIG_CRIMSON', value: '#ff003c' }
];

interface Props {
  patrols: PatrolData[];
  soldiers: Soldier[];
  camps: Camp[];
  setCamps: React.Dispatch<React.SetStateAction<Camp[]>>;
  remoteMapEnabled: boolean;
  onToggleMap: () => void;
  onUpdatePatrol: (id: string, updates: Partial<PatrolData>) => void;
  onDeletePatrol: (id: string) => void;
  onCreatePatrol: (newPatrol: Omit<PatrolData, 'id' | 'startTime' | 'distance' | 'status' | 'path'>) => void;
}

const HQDashboard: React.FC<Props> = ({ patrols, soldiers, camps, setCamps, remoteMapEnabled, onToggleMap, onUpdatePatrol, onDeletePatrol, onCreatePatrol }) => {
  const [selectedPatrol, setSelectedPatrol] = useState<PatrolData | null>(null);
  const [selectedCamp, setSelectedCamp] = useState<Camp | null>(null);
  const [selectedSoldier, setSelectedSoldier] = useState<Soldier | null>(null);
  const [activeFeed, setActiveFeed] = useState<'UNITS' | 'STATIONS' | 'PERSONNEL'>('UNITS');
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ unit: '', commander: '' });
  
  const [isDropMode, setIsDropMode] = useState(false);
  const [isCreateMode, setIsCreateMode] = useState(false);
  const [createForm, setCreateForm] = useState({
    unit: '',
    commander: '',
    camp: camps[0]?.name || '',
    strength: 4,
    mode: 'FOOT' as PatrolMode,
    lat: 34.0522,
    lng: -118.2437
  });
  const [isAlarmActive, setIsAlarmActive] = useState(false);
  const [pendingDrop, setPendingDrop] = useState<{lat: number, lng: number} | null>(null);
  const [dropName, setDropName] = useState('');
  const [dropFreq, setDropFreq] = useState(TACTICAL_FREQS[0].value);

  const [isReplay, setIsReplay] = useState(false);
  const [replayIdx, setReplayIdx] = useState(0);
  const [replayActive, setReplayActive] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const replayTimer = useRef<number | null>(null);

  const [mapCenter, setMapCenter] = useState<[number, number] | undefined>(undefined);
  const [mapZoom, setMapZoom] = useState<number>(13);

  // Live duration calculation
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const calculateDuration = (startTimeStr: string) => {
    try {
      const now = new Date();
      const [time, modifier] = startTimeStr.split(' ');
      let [hours, minutes, seconds] = time.split(':').map(Number);
      if (modifier === 'PM' && hours < 12) hours += 12;
      if (modifier === 'AM' && hours === 12) hours = 0;
      
      const startDate = new Date();
      startDate.setHours(hours, minutes, seconds, 0);
      
      const diff = Math.floor((now.getTime() - startDate.getTime()) / 1000);
      if (diff < 0) return "00:00:00";
      
      const h = Math.floor(diff / 3600).toString().padStart(2, '0');
      const m = Math.floor((diff % 3600) / 60).toString().padStart(2, '0');
      const s = (diff % 60).toString().padStart(2, '0');
      return `${h}:${m}:${s}`;
    } catch (e) {
      return "--:--:--";
    }
  };

  useEffect(() => {
    if (replayActive && isReplay && selectedPatrol) {
      replayTimer.current = window.setInterval(() => {
        setReplayIdx(p => (p >= selectedPatrol.path.length - 1 ? 0 : p + 1));
      }, 200 / playbackSpeed);
    } else if (replayTimer.current) clearInterval(replayTimer.current);
    return () => { if (replayTimer.current) clearInterval(replayTimer.current); };
  }, [replayActive, isReplay, selectedPatrol, playbackSpeed]);

  const mapClick = (lat: number, lng: number) => {
    if (isDropMode) {
      setPendingDrop({ lat, lng });
    } else {
      setSelectedPatrol(null);
      setSelectedCamp(null);
      setSelectedSoldier(null);
      setIsReplay(false);
      setReplayActive(false);
      setReplayIdx(0);
    }
  };

  const finalizeDrop = () => {
    if (!pendingDrop || !dropName) return;
    setCamps(prev => [...prev, { id: `C-${Date.now()}`, name: dropName, lat: pendingDrop.lat, lng: pendingDrop.lng, color: dropFreq }]);
    setPendingDrop(null); setIsDropMode(false); setDropName('');
  };

  const handleCreatePatrol = (e: React.FormEvent) => {
    e.preventDefault();
    onCreatePatrol(createForm);
    setIsCreateMode(false);
    setCreateForm({
      unit: '',
      commander: '',
      camp: camps[0]?.name || '',
      strength: 4,
      mode: 'FOOT',
      lat: 34.0522,
      lng: -118.2437
    });
  };

  const startEditing = (p: PatrolData, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedPatrol(p);
    setEditingId(p.id);
    setEditForm({ unit: p.unit, commander: p.commander });
  };

  const saveEdit = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    onUpdatePatrol(id, editForm);
    setEditingId(null);
    if (selectedPatrol?.id === id) {
      setSelectedPatrol({ ...selectedPatrol, ...editForm });
    }
  };

  const handleDelete = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (confirm(`SYSTEM_ALERT: Decommissioning Unit ${id}. Proceed?`)) {
      onDeletePatrol(id);
      setSelectedPatrol(null);
    }
  };

  const toggleAlarm = () => {
    setIsAlarmActive(!isAlarmActive);
  };

  const centerOnEmergencies = () => {
    const emergencies = patrols.filter(p => p.status === 'EMERGENCY');
    if (emergencies.length > 0) {
      const avgLat = emergencies.reduce((acc, p) => acc + p.lat, 0) / emergencies.length;
      const avgLng = emergencies.reduce((acc, p) => acc + p.lng, 0) / emergencies.length;
      setMapCenter([avgLat, avgLng]);
      setMapZoom(15);
    }
  };

  const filteredPatrols = patrols.filter(p => 
    p.unit.includes(query.toUpperCase()) || 
    p.commander.includes(query.toUpperCase()) ||
    p.status.includes(query.toUpperCase())
  );

  const filteredCamps = camps.filter(c => 
    c.name.includes(query.toUpperCase())
  );

  const filteredSoldiers = soldiers.filter(s => 
    s.name.includes(query.toUpperCase()) ||
    s.unit.includes(query.toUpperCase()) ||
    s.camp.includes(query.toUpperCase())
  );

  const alertCount = patrols.filter(p => p.status === 'EMERGENCY').length;

  return (
    <div className={`relative h-screen w-screen bg-black overflow-hidden flex flex-col font-mono text-[11px] transition-colors duration-500 ${isAlarmActive ? 'border-8 border-[#ff003c]' : ''}`}>
      
      {/* System Alarm Overlay */}
      {isAlarmActive && (
        <div className="absolute inset-0 z-10 pointer-events-none bg-[#ff003c]/10 animate-pulse transition-opacity"></div>
      )}

      <div className="absolute inset-0 z-0">
        <MapComponent 
          patrols={isReplay && selectedPatrol ? [{...selectedPatrol, lat: selectedPatrol.path[replayIdx][0], lng: selectedPatrol.path[replayIdx][1], status: 'IDLE'}] : patrols}
          soldiers={soldiers}
          camps={camps}
          onPatrolClick={(p) => { setSelectedPatrol(p); setSelectedCamp(null); setSelectedSoldier(null); }}
          onCampClick={(c) => { setSelectedCamp(c); setSelectedPatrol(null); setSelectedSoldier(null); }}
          onSoldierClick={(s) => { setSelectedSoldier(s); setSelectedPatrol(null); setSelectedCamp(null); }}
          onMapClick={mapClick}
          showPaths={true}
          center={mapCenter}
          zoom={mapZoom}
        />
      </div>

      <div className="absolute top-6 left-6 right-6 h-16 pointer-events-none z-20 flex justify-between items-center gap-4">
        <div className="glass h-full flex items-center gap-12 px-8 border-l-4 border-l-[#00f3ff] pointer-events-auto tactical-frame">
          <div className="flex flex-col">
            <span className="text-[9px] text-gray-500 font-black opacity-60 tracking-[0.4em] mb-0.5 uppercase">[KERN_SYST]</span>
            <span className="text-sm font-black text-[#00f3ff] glow-cyan tracking-[0.2em] uppercase">SENTINEL_HQ_ACTIVE</span>
          </div>
          <div className="hidden lg:flex gap-10 border-l border-white/10 pl-10 items-center h-full">
            <div className="flex flex-col">
              <span className="text-[8px] text-gray-600 font-bold tracking-widest uppercase">Nodes</span>
              <span className="text-base font-black text-white">{patrols.length}</span>
            </div>
            <div className="flex items-center gap-4 bg-white/5 px-4 py-2 border border-white/10">
              <div className="flex flex-col">
                <span className="text-[8px] text-gray-600 font-bold tracking-widest uppercase">Field_Relay</span>
                <span className={`text-[10px] font-black ${remoteMapEnabled ? 'text-[#00ff41]' : 'text-[#ff003c]'}`}>
                  {remoteMapEnabled ? 'BROADCASTING' : 'OFFLINE'}
                </span>
              </div>
              <button onClick={onToggleMap} className={`p-2 transition-all ${remoteMapEnabled ? 'bg-[#00ff41] text-black' : 'bg-white/10 text-gray-500'}`}>
                {remoteMapEnabled ? <Wifi size={16} /> : <WifiOff size={16} />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex gap-4 pointer-events-auto h-full items-center">
          <button 
            onClick={toggleAlarm}
            className={`px-8 h-full flex items-center gap-3 border-2 font-black text-[11px] tracking-widest transition-all glass ${isAlarmActive ? 'bg-[#ff003c] text-white border-white animate-pulse' : 'border-[#ff003c] text-[#ff003c] hover:bg-[#ff003c]/10'}`}
          >
            <ShieldAlert size={18} />
            {isAlarmActive ? 'HALT_ALARM' : 'BROADCAST_SECTOR_SOS'}
          </button>
          
          <button 
            onClick={() => setIsDropMode(!isDropMode)}
            className={`px-8 h-full glass border-2 transition-all font-black text-[11px] tracking-widest ${isDropMode ? 'border-[#ffea00] text-[#ffea00] bg-[#ffea00]/10 animate-pulse' : 'border-[#00f3ff] text-[#00f3ff] hover:bg-[#00f3ff]/10'}`}
          >
            {isDropMode ? '[X] ABORT_DEPLOY' : '[+] STATION_DROP'}
          </button>

          <button 
            onClick={() => setIsCreateMode(true)}
            className="px-8 h-full glass border-2 border-[#00ff41] text-[#00ff41] hover:bg-[#00ff41]/10 transition-all font-black text-[11px] tracking-widest"
          >
            [+] NEW_PATROL
          </button>
        </div>
      </div>

      {!selectedPatrol && !selectedCamp && !isDropMode && (
        <div className="absolute top-28 right-6 bottom-6 w-80 z-20 pointer-events-none animate-in fade-in slide-in-from-right duration-500">
          <div className="glass h-full p-4 pointer-events-auto flex flex-col gap-4 border-t-2 border-[#00f3ff] tactical-frame">
            {isAlarmActive && (
              <button 
                onClick={centerOnEmergencies}
                className="w-full py-3 bg-[#ff003c] text-white font-black text-[10px] tracking-widest flex items-center justify-center gap-2 hover:bg-red-700 transition-colors animate-bounce"
              >
                <Crosshair size={14} /> CENTER_ON_SOS_UNITS
              </button>
            )}

            <div className="flex gap-1 bg-white/5 p-1">
              <button onClick={() => setActiveFeed('UNITS')} className={`flex-1 py-2 font-black tracking-widest border-b-2 transition-all ${activeFeed === 'UNITS' ? 'border-[#00f3ff] text-[#00f3ff]' : 'border-transparent text-gray-600'}`}>UNITS</button>
              <button onClick={() => setActiveFeed('STATIONS')} className={`flex-1 py-2 font-black tracking-widest border-b-2 transition-all ${activeFeed === 'STATIONS' ? 'border-[#00f3ff] text-[#00f3ff]' : 'border-transparent text-gray-600'}`}>STATIONS</button>
              <button onClick={() => setActiveFeed('PERSONNEL')} className={`flex-1 py-2 font-black tracking-widest border-b-2 transition-all ${activeFeed === 'PERSONNEL' ? 'border-[#00f3ff] text-[#00f3ff]' : 'border-transparent text-gray-600'}`}>PERSONNEL</button>
            </div>

            <div className="relative group/search">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within/search:text-[#00f3ff] transition-colors" size={14} />
              <input 
                type="text" 
                placeholder="[SEARCH: UNIT, CMD, STATUS]" 
                value={query}
                onChange={e => setQuery(e.target.value.toUpperCase())}
                className="w-full bg-black/50 border border-white/10 p-2.5 pl-9 pr-10 text-[10px] font-black text-[#00f3ff] placeholder:text-gray-800 focus:outline-none focus:border-[#00f3ff] transition-all"
              />
              {query && <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-white"><X size={12} /></button>}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1">
              {activeFeed === 'UNITS' ? (
                filteredPatrols.map(p => (
                  <div key={p.id} onClick={() => setSelectedPatrol(p)} className={`p-4 border bg-white/[0.02] hover:bg-white/10 cursor-pointer group transition-all relative overflow-hidden ${p.status === 'EMERGENCY' ? 'border-[#ff003c] bg-[#ff003c]/5' : 'border-white/10'}`}>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className={`font-black ${p.status === 'EMERGENCY' ? 'text-[#ff003c]' : 'text-[#00f3ff]'} group-hover:glow-cyan`}>[{p.unit}]</span>
                          <span className={`text-[8px] font-black px-1 py-0.5 ${p.status === 'EMERGENCY' ? 'bg-[#ff003c] text-white animate-pulse' : 'bg-white/5 text-gray-500'}`}>{p.status}</span>
                        </div>
                        <div className="text-[9px] text-gray-600 mt-2 font-bold tracking-widest uppercase">SIG_CMD: {p.commander}</div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <ChevronRight size={16} className={`text-gray-700 transition-all ${p.status === 'EMERGENCY' ? 'text-[#ff003c]' : 'group-hover:text-[#00f3ff] group-hover:translate-x-1'}`} />
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                           <button 
                             onClick={(e) => startEditing(p, e)}
                             className="p-1.5 bg-white/5 border border-white/10 text-[#00f3ff] hover:bg-[#00f3ff]/20 transition-colors"
                             title="Modify Unit"
                           >
                             <Edit3 size={12} />
                           </button>
                           <button 
                             onClick={(e) => handleDelete(p.id, e)}
                             className="p-1.5 bg-white/5 border border-white/10 text-[#ff003c] hover:bg-[#ff003c]/20 transition-colors"
                             title="Decommission Unit"
                           >
                             <Trash2 size={12} />
                           </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : activeFeed === 'STATIONS' ? (
                filteredCamps.map(c => (
                  <div key={c.id} onClick={() => setSelectedCamp(c)} className="p-4 border border-white/10 bg-white/[0.02] hover:bg-white/10 cursor-pointer flex items-center gap-4 group transition-all">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color, boxShadow: `0 0 10px ${c.color}` }}></div>
                    <span className="font-black text-white group-hover:text-[#00f3ff]">[{c.name}]</span>
                  </div>
                ))
              ) : (
                filteredSoldiers.map(s => (
                  <div key={s.id} onClick={() => setSelectedSoldier(s)} className="p-4 border border-white/10 bg-white/[0.02] hover:bg-white/10 cursor-pointer flex items-center gap-4 group transition-all">
                    <div className="w-8 h-8 flex items-center justify-center bg-[#00f3ff]/10 border border-[#00f3ff]/30">
                      <User size={16} className="text-[#00f3ff]" />
                    </div>
                    <div className="flex-1">
                      <div className="font-black text-white group-hover:text-[#00f3ff]">{s.name}</div>
                      <div className="text-[8px] text-gray-500 font-bold uppercase tracking-widest mt-1">UNIT: {s.unit} | CAMP: {s.camp}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {isCreateMode && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-8 bg-black/90 backdrop-blur-xl pointer-events-auto">
          <div className="glass w-full max-w-2xl p-10 border-t-4 border-[#00ff41] tactical-frame animate-scale-in relative">
            <button onClick={() => setIsCreateMode(false)} className="absolute top-6 right-6 text-gray-500 hover:text-white transition-colors"><X size={24} /></button>
            
            <div className="mb-8">
              <div className="text-[10px] text-gray-500 font-black tracking-[0.5em] mb-1 uppercase">[UNIT_DEPLOYMENT_PROTOCOL]</div>
              <h2 className="text-4xl font-black text-[#00ff41] tracking-tighter glow-green uppercase">INIT_NEW_PATROL</h2>
            </div>

            <form onSubmit={handleCreatePatrol} className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[9px] text-gray-500 font-black uppercase tracking-widest">Unit_ID</label>
                  <input 
                    required
                    value={createForm.unit}
                    onChange={e => setCreateForm({...createForm, unit: e.target.value.toUpperCase()})}
                    placeholder="E.G. UNIT_777"
                    className="w-full bg-black border border-white/20 p-3 text-white font-black focus:border-[#00ff41] focus:outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] text-gray-500 font-black uppercase tracking-widest">Commander</label>
                  <input 
                    required
                    value={createForm.commander}
                    onChange={e => setCreateForm({...createForm, commander: e.target.value.toUpperCase()})}
                    placeholder="E.G. MAJOR_K"
                    className="w-full bg-black border border-white/20 p-3 text-white font-black focus:border-[#00ff41] focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[9px] text-gray-500 font-black uppercase tracking-widest">Nexus_Camp</label>
                  <select 
                    value={createForm.camp}
                    onChange={e => setCreateForm({...createForm, camp: e.target.value})}
                    className="w-full bg-black border border-white/20 p-3 text-white font-black focus:border-[#00ff41] focus:outline-none transition-all"
                  >
                    {camps.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] text-gray-500 font-black uppercase tracking-widest">Personnel_Count</label>
                  <input 
                    type="number"
                    min="1"
                    max="50"
                    value={createForm.strength}
                    onChange={e => setCreateForm({...createForm, strength: parseInt(e.target.value)})}
                    className="w-full bg-black border border-white/20 p-3 text-white font-black focus:border-[#00ff41] focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-[9px] text-gray-500 font-black uppercase tracking-widest">Mode</label>
                  <div className="flex gap-2">
                    <button 
                      type="button"
                      onClick={() => setCreateForm({...createForm, mode: 'FOOT'})}
                      className={`flex-1 py-2 text-[10px] font-black border transition-all ${createForm.mode === 'FOOT' ? 'bg-[#00ff41] text-black border-[#00ff41]' : 'text-gray-500 border-white/10'}`}
                    >FOOT</button>
                    <button 
                      type="button"
                      onClick={() => setCreateForm({...createForm, mode: 'VEHICLE'})}
                      className={`flex-1 py-2 text-[10px] font-black border transition-all ${createForm.mode === 'VEHICLE' ? 'bg-[#00ff41] text-black border-[#00ff41]' : 'text-gray-500 border-white/10'}`}
                    >VEHICLE</button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] text-gray-500 font-black uppercase tracking-widest">Initial_Lat</label>
                  <input 
                    type="number"
                    step="0.0001"
                    value={createForm.lat}
                    onChange={e => setCreateForm({...createForm, lat: parseFloat(e.target.value)})}
                    className="w-full bg-black border border-white/20 p-3 text-white font-black focus:border-[#00ff41] focus:outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] text-gray-500 font-black uppercase tracking-widest">Initial_Lng</label>
                  <input 
                    type="number"
                    step="0.0001"
                    value={createForm.lng}
                    onChange={e => setCreateForm({...createForm, lng: parseFloat(e.target.value)})}
                    className="w-full bg-black border border-white/20 p-3 text-white font-black focus:border-[#00ff41] focus:outline-none transition-all"
                  />
                </div>
              </div>

              <button 
                type="submit"
                className="w-full py-5 bg-[#00ff41] text-black font-black text-[12px] tracking-[0.3em] uppercase hover:bg-[#00ff41]/80 transition-all shadow-[0_0_30px_rgba(0,255,65,0.4)]"
              >
                AUTHORIZE_DEPLOYMENT
              </button>
            </form>
          </div>
        </div>
      )}

      {selectedSoldier && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-8 bg-black/80 backdrop-blur-md pointer-events-auto overflow-y-auto">
          <div className="glass w-full max-w-2xl p-10 border-t-4 border-[#00ff41] tactical-frame animate-scale-in my-auto relative">
            <button onClick={() => setSelectedSoldier(null)} className="absolute top-6 right-6 text-gray-500 hover:text-white transition-colors z-50"><X size={24} /></button>
            
            <div className="flex flex-col gap-8">
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 bg-[#00ff41]/10 border-2 border-[#00ff41] flex items-center justify-center relative tactical-frame">
                  <User size={48} className="text-[#00ff41] glow-green" />
                  <div className="absolute -bottom-2 -right-2 w-6 h-6 bg-[#00ff41] flex items-center justify-center">
                    <ShieldAlert size={14} className="text-black" />
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-500 font-black tracking-[0.5em] mb-1 uppercase">[PERSONNEL_SIG]</div>
                  <h2 className="text-4xl font-black text-white tracking-tighter glow-green uppercase">{selectedSoldier.name}</h2>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="px-2 py-0.5 bg-[#00ff41] text-black text-[9px] font-black tracking-widest uppercase">{selectedSoldier.status}</span>
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">ID: {selectedSoldier.id}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-white/[0.02] border border-white/10">
                  <div className="text-[8px] text-gray-500 font-black mb-1 uppercase tracking-widest">Assigned_Unit</div>
                  <div className="text-lg font-black text-[#00f3ff] uppercase">{selectedSoldier.unit}</div>
                </div>
                <div className="p-4 bg-white/[0.02] border border-white/10">
                  <div className="text-[8px] text-gray-500 font-black mb-1 uppercase tracking-widest">Base_Nexus</div>
                  <div className="text-lg font-black text-white uppercase">{selectedSoldier.camp}</div>
                </div>
                <div className="p-4 bg-white/[0.02] border border-white/10">
                  <div className="text-[8px] text-gray-500 font-black mb-1 uppercase tracking-widest">Comms_Signal</div>
                  <div className="text-[10px] font-black text-gray-400 lowercase">{selectedSoldier.gmail}</div>
                </div>
                <div className="p-4 bg-white/[0.02] border border-white/10">
                  <div className="text-[8px] text-gray-500 font-black mb-1 uppercase tracking-widest">Last_Known_Pos</div>
                  <div className="text-[10px] font-black text-white mono">
                    {selectedSoldier.lat?.toFixed(5)}N / {selectedSoldier.lng?.toFixed(5)}W
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={() => {
                    if (selectedSoldier.lat && selectedSoldier.lng) {
                      setMapCenter([selectedSoldier.lat, selectedSoldier.lng]);
                      setMapZoom(17);
                      setSelectedSoldier(null);
                    }
                  }}
                  className="flex-1 py-4 bg-[#00ff41] text-black font-black text-[11px] tracking-widest uppercase hover:bg-[#00ff41]/80 transition-all flex items-center justify-center gap-2"
                >
                  <LocateFixed size={16} /> CENTER_ON_PERSONNEL
                </button>
                <button className="flex-1 py-4 bg-white/5 border border-white/10 text-white font-black text-[11px] tracking-widest uppercase hover:bg-white/10 transition-all flex items-center justify-center gap-2">
                  <Mail size={16} /> SEND_DIRECT_COMMS
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedPatrol && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-8 bg-black/80 backdrop-blur-md pointer-events-auto overflow-y-auto">
          <div className="glass w-full max-w-5xl p-10 border-t-4 border-[#00f3ff] tactical-frame animate-scale-in my-auto relative">
             <button onClick={() => { setSelectedPatrol(null); setIsReplay(false); setEditingId(null); }} className="absolute top-6 right-6 text-gray-500 hover:text-white transition-colors z-50"><X size={24} /></button>
             
             <div className="flex flex-col md:flex-row gap-12">
               <div className="w-full md:w-72 space-y-4">
                 <div className="aspect-square border-2 border-[#00f3ff]/20 bg-[#00f3ff]/5 flex flex-col items-center justify-center relative tactical-frame overflow-hidden">
                   <div className="absolute top-2 left-2 text-[8px] text-[#00f3ff]/30 uppercase tracking-widest">[SIGNAL_TELEM]</div>
                   <div className="absolute inset-0 opacity-10">
                     <div className="w-full h-full bg-[radial-gradient(circle_at_center,_var(--neon-cyan)_1px,_transparent_1px)] bg-[length:20px_20px]"></div>
                   </div>
                   {selectedPatrol.mode === 'VEHICLE' ? <Truck size={80} className="text-[#00f3ff] glow-cyan z-10" /> : <Navigation size={80} className="text-[#00f3ff] glow-cyan z-10" />}
                   <span className="mt-6 text-[11px] font-black text-[#00f3ff] tracking-[0.4em] uppercase z-10">{selectedPatrol.mode}_UNIT</span>
                   <div className={`absolute bottom-4 px-4 py-1 text-[10px] font-black tracking-widest z-10 ${selectedPatrol.status === 'EMERGENCY' ? 'bg-[#ff003c] text-white animate-pulse' : 'bg-[#00ff41] text-black'}`}>
                      {selectedPatrol.status}
                   </div>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-2">
                    {editingId === selectedPatrol.id ? (
                      <button onClick={() => saveEdit(selectedPatrol.id)} className="col-span-2 py-4 bg-[#00ff41] text-black font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,255,65,0.3)]"><Save size={14}/> COMMIT_CHANGES</button>
                    ) : (
                      <>
                        <button onClick={() => startEditing(selectedPatrol)} className="py-3 bg-white/5 border border-white/10 text-white font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 hover:bg-[#00f3ff]/20 transition-all"><Edit3 size={14}/> MODIFY</button>
                        <button onClick={() => handleDelete(selectedPatrol.id)} className="py-3 bg-white/5 border border-white/10 text-[#ff003c] font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 hover:bg-[#ff003c]/20 transition-all"><Trash2 size={14}/> PURGE</button>
                      </>
                    )}
                 </div>
               </div>
               
               <div className="flex-1 space-y-8">
                 <div>
                   <div className="text-[10px] text-gray-500 font-black tracking-[0.5em] mb-1 uppercase">[UNIT_IDENTIFICATION]</div>
                   {editingId === selectedPatrol.id ? (
                     <input 
                       value={editForm.unit} 
                       onChange={e => setEditForm({...editForm, unit: e.target.value.toUpperCase()})}
                       className="bg-black border-2 border-[#00f3ff] text-5xl font-black text-white w-full px-4 py-2 focus:outline-none"
                     />
                   ) : (
                     <h2 className="text-7xl font-black text-white tracking-tighter glow-cyan leading-none">{selectedPatrol.unit}</h2>
                   )}
                 </div>
                 
                 <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
                   <div className="p-5 bg-white/[0.02] border border-white/10 relative overflow-hidden group">
                     <div className="absolute top-0 left-0 w-1 h-full bg-[#00f3ff]/40 group-hover:bg-[#00f3ff] transition-all"></div>
                     <div className="text-[9px] text-gray-500 font-black mb-2 flex items-center gap-2 uppercase tracking-widest"><User size={12}/> [COMMANDER]</div>
                     {editingId === selectedPatrol.id ? (
                       <input 
                         value={editForm.commander} 
                         onChange={e => setEditForm({...editForm, commander: e.target.value.toUpperCase()})}
                         className="bg-black border border-white/20 text-sm font-black text-white w-full p-2 focus:border-[#00f3ff] focus:outline-none"
                       />
                     ) : (
                       <div className="text-lg font-black text-white uppercase tracking-tight">{selectedPatrol.commander}</div>
                     )}
                   </div>

                   <div className="p-5 bg-white/[0.02] border border-white/10 relative overflow-hidden group">
                     <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500/40 group-hover:bg-emerald-500 transition-all"></div>
                     <div className="text-[9px] text-gray-500 font-black mb-2 flex items-center gap-2 uppercase tracking-widest"><Building2 size={12}/> [NEXUS_CAMP]</div>
                     <div className="text-lg font-black text-[#00ff41] uppercase tracking-tight">{selectedPatrol.camp}</div>
                   </div>

                   <div className="p-5 bg-white/[0.02] border border-white/10 relative overflow-hidden group">
                     <div className="absolute top-0 left-0 w-1 h-full bg-[#bc13fe]/40 group-hover:bg-[#bc13fe] transition-all"></div>
                     <div className="text-[9px] text-gray-500 font-black mb-2 flex items-center gap-2 uppercase tracking-widest"><Users2 size={12}/> [STRENGTH]</div>
                     <div className="text-lg font-black text-white uppercase tracking-tight">{selectedPatrol.strength} OPS</div>
                   </div>

                   <div className="p-5 bg-white/[0.02] border border-white/10 relative overflow-hidden group">
                     <div className="absolute top-0 left-0 w-1 h-full bg-[#ffea00]/40 group-hover:bg-[#ffea00] transition-all"></div>
                     <div className="text-[9px] text-gray-500 font-black mb-2 flex items-center gap-2 uppercase tracking-widest"><Timer size={12}/> [DURATION]</div>
                     <div className="text-lg font-black text-white mono">{calculateDuration(selectedPatrol.startTime)}</div>
                     <div className="text-[8px] text-gray-600 mt-1 uppercase tracking-widest">START: {selectedPatrol.startTime}</div>
                   </div>

                   <div className="p-5 bg-white/[0.02] border border-white/10 relative overflow-hidden group">
                     <div className="absolute top-0 left-0 w-1 h-full bg-[#00f3ff]/40 group-hover:bg-[#00f3ff] transition-all"></div>
                     <div className="text-[9px] text-gray-500 font-black mb-2 flex items-center gap-2 uppercase tracking-widest"><Ruler size={12}/> [DISTANCE]</div>
                     <div className="text-lg font-black text-white mono">{selectedPatrol.distance.toFixed(2)} KM</div>
                   </div>

                   <div className="p-5 bg-white/[0.02] border border-white/10 relative overflow-hidden group">
                     <div className="absolute top-0 left-0 w-1 h-full bg-[#ff003c]/40 group-hover:bg-[#ff003c] transition-all"></div>
                     <div className="text-[9px] text-gray-500 font-black mb-2 flex items-center gap-2 uppercase tracking-widest"><LocateFixed size={12}/> [GPS_COORDS]</div>
                     <div className="text-xs font-black text-white mono leading-tight">
                       {selectedPatrol.lat.toFixed(5)}N<br/>
                       {selectedPatrol.lng.toFixed(5)}W
                     </div>
                   </div>
                 </div>

                 <div className="flex gap-4 pt-4">
                   <button 
                     onClick={() => setIsReplay(!isReplay)} 
                     className={`flex-1 py-5 border-2 font-black tracking-widest text-[11px] uppercase flex items-center justify-center gap-3 transition-all ${isReplay ? 'bg-[#00f3ff]/20 border-[#00f3ff] text-[#00f3ff] shadow-[0_0_30px_rgba(0,243,255,0.2)]' : 'border-white/10 text-gray-600 hover:border-[#00f3ff]/50 hover:text-white'}`}
                   >
                     <History size={16} /> {isReplay ? 'DISABLE_TRAIL_RECON' : 'ACTIVATE_HISTORICAL_TRAIL'}
                   </button>
                 </div>
               </div>
             </div>
             
             {isReplay && (
                <div className="mt-16 border-t-2 border-dashed border-white/10 pt-10 flex flex-col items-center animate-in slide-in-from-bottom duration-500">
                   <div className="flex items-center gap-4 mb-6">
                      <div className="text-[10px] font-black text-[#00f3ff] tracking-[0.4em] uppercase animate-pulse">Telemetry_Stream_Reconstruction</div>
                   </div>
                   
                   <div className="flex flex-col sm:flex-row gap-6 items-center bg-white/5 p-6 border border-white/10 tactical-frame w-full max-w-2xl">
                      <button onClick={() => setReplayActive(!replayActive)} className={`p-5 transition-all ${replayActive ? 'bg-[#ff003c] text-white shadow-[0_0_20px_#ff003c]' : 'bg-[#00f3ff] text-black hover:scale-105 shadow-[0_0_20px_#00f3ff]'}`}>
                         {replayActive ? <Pause size={28} /> : <Play size={28} />}
                      </button>
                      
                      <div className="flex-1 w-full space-y-3">
                         <div className="flex justify-between items-end">
                            <span className="text-[8px] text-gray-500 font-bold uppercase tracking-widest">Buffer_Index</span>
                            <span className="text-xl font-black text-white mono">{replayIdx + 1} <span className="text-gray-700 text-sm">/ {selectedPatrol.path.length}</span></span>
                         </div>
                         <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-[#00f3ff] transition-all duration-300" style={{ width: `${((replayIdx + 1) / selectedPatrol.path.length) * 100}%` }}></div>
                         </div>
                      </div>
                      
                      <div className="h-12 w-[1px] bg-white/10 mx-2 hidden sm:block"></div>
                      
                      <div className="flex flex-col gap-1">
                         <span className="text-[8px] text-gray-600 font-bold text-center uppercase tracking-widest">Speed</span>
                         <div className="flex gap-1">
                            {[1, 2, 4, 8].map(s => (
                              <button 
                                key={s} 
                                onClick={() => setPlaybackSpeed(s)}
                                className={`px-3 py-1 text-[9px] font-black border transition-all ${playbackSpeed === s ? 'bg-[#00f3ff] text-black border-[#00f3ff] glow-cyan' : 'text-gray-500 border-white/10 hover:border-white/30'}`}
                              >
                                {s}X
                              </button>
                            ))}
                         </div>
                      </div>
                   </div>
                   
                   <div className="mt-4 grid grid-cols-2 gap-8 text-[9px] font-black text-gray-500 uppercase tracking-widest">
                      <div className="flex items-center gap-2"><Activity size={12}/> SIGNAL_STRENGTH: 98%</div>
                      <div className="flex items-center gap-2"><Clock size={12}/> RECON_ACCURACY: HIGH</div>
                   </div>
                </div>
             )}
          </div>
        </div>
      )}

      {(alertCount > 0 || isAlarmActive) && (
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none w-full max-w-4xl px-6">
          <div className={`text-white p-6 border-l-8 border-white flex items-center justify-between shadow-[0_0_60px_rgba(255,0,60,0.7)] animate-pulse transition-colors ${isAlarmActive ? 'bg-black border-[#ff003c]' : 'bg-[#ff003c]'}`}>
            <div className="flex items-center gap-8">
               <ShieldAlert size={56} className={isAlarmActive ? 'text-[#ff003c]' : 'text-white'} />
               <div className="flex flex-col">
                  <span className={`text-4xl font-black tracking-tighter uppercase leading-none mb-1 ${isAlarmActive ? 'text-[#ff003c]' : 'text-white'}`}>
                    {isAlarmActive ? 'GLOBAL_SECTOR_ALARM' : 'PRIORITY_SOS'}
                  </span>
                  <span className="text-[11px] font-black tracking-[0.4em] opacity-90 uppercase">
                    {alertCount} Units Reporting Emergency Status
                  </span>
               </div>
            </div>
            {isAlarmActive && (
              <div className="flex items-center gap-3 px-6 py-2 bg-[#ff003c] text-white font-black text-[10px] tracking-widest">
                <AlertTriangle size={16} /> BROADCASTING_EMERGENCY_SIGNALS...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HQDashboard;
