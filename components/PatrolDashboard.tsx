
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Square, ShieldAlert, Camera, Video, MessageCircle, LogOut, Navigation, Crosshair, WifiOff, Signal, Target, Satellite, Radio, Zap } from 'lucide-react';
import { PatrolData } from '../types';
import MapComponent from './MapComponent';

interface Props {
  patrols: PatrolData[];
  remoteMapEnabled: boolean;
}

const PatrolDashboard: React.FC<Props> = ({ patrols, remoteMapEnabled }) => {
  const [isActive, setIsActive] = useState(false);
  const [isSOS, setIsSOS] = useState(false);
  const [timer, setTimer] = useState(0);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>({ lat: 34.0522, lng: -118.2437 });
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [satCount, setSatCount] = useState(0);
  const [distance, setDistance] = useState(0);
  const [isBridgeActive, setIsBridgeActive] = useState(false);
  
  const wakeLockRef = useRef<any>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastCoords = useRef<{ lat: number; lng: number } | null>(null);

  // Helper: Haversine distance in KM
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; 
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Filter nearby patrols (within 10km)
  const nearbyPatrols = useMemo(() => {
    if (!coords) return [];
    return patrols.filter(p => {
      const dist = calculateDistance(coords.lat, coords.lng, p.lat, p.lng);
      return dist <= 10;
    });
  }, [patrols, coords]);

  useEffect(() => {
    let interval: number;
    let watchId: number;
    let satInterval: number;

    if (isActive) {
      interval = window.setInterval(() => setTimer(t => t + 1), 1000);
      satInterval = window.setInterval(() => {
        setSatCount(prev => Math.min(12, prev + (Math.random() > 0.6 ? 1 : 0)));
      }, 3000);

      if ("geolocation" in navigator) {
        watchId = navigator.geolocation.watchPosition(
          (pos) => {
            const newLat = pos.coords.latitude;
            const newLng = pos.coords.longitude;
            
            if (lastCoords.current) {
              const d = calculateDistance(lastCoords.current.lat, lastCoords.current.lng, newLat, newLng);
              if (d > 0.005) { // Only count if moved more than 5m
                setDistance(prev => prev + d);
                lastCoords.current = { lat: newLat, lng: newLng };
              }
            } else {
              lastCoords.current = { lat: newLat, lng: newLng };
            }

            setCoords({ lat: newLat, lng: newLng });
            setAccuracy(pos.coords.accuracy);
          },
          (err) => {
            console.error("GPS Error:", err);
            setAccuracy(null);
          },
          { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
        );
      }
      if ("wakeLock" in navigator) {
        (navigator as any).wakeLock?.request('screen').then((lock: any) => wakeLockRef.current = lock);
      }
    } else {
      setTimer(0);
      setAccuracy(null);
      setSatCount(0);
      setDistance(0);
      lastCoords.current = null;
      if (wakeLockRef.current) {
        wakeLockRef.current.release().then(() => wakeLockRef.current = null);
      }
    }
    return () => {
      clearInterval(interval);
      clearInterval(satInterval);
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [isActive]);

  const toggleBridge = async () => {
    if (!isBridgeActive) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (videoRef.current) videoRef.current.srcObject = stream;
        setIsBridgeActive(true);
      } catch (err) { alert("Camera Access Denied"); }
    } else {
      const stream = videoRef.current?.srcObject as MediaStream;
      stream?.getTracks().forEach(track => track.stop());
      setIsBridgeActive(false);
    }
  };

  const formatTimer = (s: number) => {
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getAccuracyColor = (acc: number | null) => {
    if (acc === null) return 'text-gray-700';
    if (acc < 10) return 'text-[#00ff41]';
    if (acc < 30) return 'text-[#ffea00]';
    return 'text-[#ff003c]';
  };

  const getAccuracyLabel = (acc: number | null) => {
    if (acc === null) return 'ACQUIRING...';
    if (acc < 10) return 'PRECISION_LOCKED';
    if (acc < 30) return 'SIGNAL_STABLE';
    return 'DEGRADED_LOCK';
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col relative overflow-hidden font-mono">
      {isActive && <div className="absolute inset-0 bg-emerald-500/5 animate-pulse pointer-events-none"></div>}
      
      {/* Tactical Header */}
      <header className="p-4 flex justify-between items-center border-b border-white/5 z-20 bg-black/80 backdrop-blur">
        <div className="flex items-center gap-4">
          <div className={`w-3 h-3 rounded-full ${isActive ? 'bg-emerald-500 shadow-[0_0_10px_#10b981] animate-pulse' : 'bg-gray-800'}`}></div>
          <div>
            <h1 className="font-black text-[11px] tracking-tighter uppercase leading-none">UNIT_PTL_04</h1>
            <p className="text-[8px] text-gray-600 tracking-[0.3em] uppercase mt-0.5">AUTH: APPROVED</p>
          </div>
        </div>
        
        <div className="flex gap-6 items-center">
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-2">
              <Satellite size={10} className={satCount > 0 ? "text-[#00f3ff]" : "text-gray-700"} />
              <span className="text-[10px] font-black tabular-nums">{satCount.toString().padStart(2, '0')}<span className="text-[7px] text-gray-500 ml-1">SATS</span></span>
            </div>
            <div className="text-[8px] text-gray-600 tracking-widest mt-1 uppercase">ORBITAL_SYNC</div>
          </div>
          <div className="h-8 w-[1px] bg-white/10"></div>
          <div className="flex flex-col items-end">
            <div className="text-[10px] text-emerald-400 font-black tracking-tighter">
               {coords ? `${coords.lat.toFixed(4)}N / ${coords.lng.toFixed(4)}W` : 'WAIT_SIGNAL...'}
            </div>
            <div className="text-[8px] text-gray-600 tracking-widest mt-1 uppercase">GEOSPATIAL_FIX</div>
          </div>
        </div>
      </header>

      {/* Main Tactical Workspace */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 space-y-8 z-10">
        
        {/* Radar View */}
        <div className="relative group">
          <div className="relative w-64 h-64 rounded-full border-2 border-white/5 overflow-hidden glass shadow-[0_0_50px_rgba(0,0,0,0.8)]">
            {remoteMapEnabled ? (
              <div className="absolute inset-0 grayscale contrast-125 brightness-50">
                 <MapComponent 
                    patrols={nearbyPatrols} 
                    showPaths={false}
                    center={coords ? [coords.lat, coords.lng] : undefined}
                    selfCoord={coords ? [coords.lat, coords.lng] : undefined}
                    zoom={15}
                 />
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/[0.02] text-gray-800 p-8 text-center gap-4">
                <Radio size={32} className="opacity-10 animate-pulse" />
                <div className="text-[8px] font-black uppercase tracking-[0.3em] opacity-40">COMM_RELAY_OFFLINE</div>
              </div>
            )}
            
            {/* Tactical Overlays */}
            <div className="absolute inset-0 pointer-events-none z-20 border-[0.5px] border-white/10 rounded-full"></div>
            <div className="absolute inset-[25%] border-[0.5px] border-white/5 rounded-full z-20"></div>
            <div className="absolute inset-[50%] border-[0.5px] border-white/5 rounded-full z-20"></div>
            <div className="absolute top-1/2 left-0 w-full h-[0.5px] bg-white/5 z-20"></div>
            <div className="absolute left-1/2 top-0 h-full w-[0.5px] bg-white/5 z-20"></div>
            
            {/* Radar Scan Line */}
            {isActive && <div className="absolute inset-0 bg-conic-radar opacity-10 animate-spin-slow pointer-events-none z-30"></div>}
            
            {/* Reticle */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40">
               <Crosshair size={24} className="text-[#00ff41] opacity-30" />
            </div>
          </div>
          
          {/* External Legend */}
          <div className="absolute -right-16 top-0 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-[#00ff41] rounded-full"></div>
              <span className="text-[7px] text-gray-500 font-bold">ALLIED</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-[#ff003c] rounded-full animate-ping"></div>
              <span className="text-[7px] text-gray-500 font-bold">SOS_ACT</span>
            </div>
          </div>
        </div>

        {/* INTEGRATED TELEMETRY HUB */}
        <div className="w-full max-w-sm glass border border-white/10 p-6 space-y-6 tactical-frame">
          
          {/* Signal Integrity Bar */}
          <div className="space-y-2">
            <div className="flex justify-between items-end px-1">
              <div className="flex items-center gap-2 text-[9px] font-black tracking-widest text-gray-500">
                <Signal size={12} className={accuracy !== null ? "text-[#00f3ff]" : "text-gray-800"} />
                SIGNAL_INTEGRITY
              </div>
              <div className={`text-[9px] font-black uppercase tracking-widest ${getAccuracyColor(accuracy)}`}>
                {getAccuracyLabel(accuracy)}
              </div>
            </div>
            <div className="flex gap-1 h-1.5 w-full bg-white/5 p-0.5 rounded-full overflow-hidden">
               {[1, 2, 3, 4, 5, 6, 7, 8].map(i => {
                 const segments = accuracy === null ? 0 : (accuracy < 5 ? 8 : accuracy < 10 ? 7 : accuracy < 20 ? 5 : accuracy < 35 ? 3 : 1);
                 const active = i <= segments;
                 return (
                   <div key={i} className={`flex-1 transition-all duration-1000 ${active ? (accuracy! < 15 ? 'bg-[#00ff41]' : accuracy! < 35 ? 'bg-yellow-400' : 'bg-red-500') : 'bg-transparent'}`}></div>
                 );
               })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {/* TIMER BLOCK */}
            <div className="flex flex-col items-center gap-1">
              <div className="text-[7px] text-gray-500 font-bold tracking-[0.2em]">MISSION_CLOCK</div>
              <div className={`text-2xl font-black tabular-nums tracking-tighter ${isActive ? 'text-white' : 'text-gray-800'}`}>
                {formatTimer(timer)}
              </div>
              <div className="h-0.5 w-8 bg-white/5"></div>
            </div>

            {/* REAL-TIME ACCURACY BLOCK */}
            <div className="flex flex-col items-center gap-1 relative">
              <div className="text-[7px] text-gray-500 font-bold tracking-[0.2em]">GPS_PRECISION</div>
              <div className={`text-4xl font-black tabular-nums tracking-tighter flex items-baseline ${getAccuracyColor(accuracy)}`}>
                {accuracy ? accuracy.toFixed(1) : '--.-'}
                <span className="text-[10px] ml-1 opacity-40">M</span>
              </div>
              
              {/* Pulse effect for High Accuracy */}
              {accuracy && accuracy < 10 && (
                <div className="absolute inset-x-0 -bottom-2 flex justify-center">
                  <div className="w-12 h-1 bg-[#00ff41]/20 animate-pulse rounded-full"></div>
                </div>
              )}
              
              <div className={`flex items-center gap-1 mt-1 ${getAccuracyColor(accuracy)} opacity-80`}>
                 <Target size={10} className={accuracy && accuracy < 10 ? "animate-spin-slow" : ""} />
                 <span className="text-[8px] font-black">LOCK_ON</span>
              </div>
            </div>

            {/* DISTANCE BLOCK */}
            <div className="flex flex-col items-center gap-1">
              <div className="text-[7px] text-gray-500 font-bold tracking-[0.2em]">TRAJECTORY_KM</div>
              <div className={`text-2xl font-black tabular-nums tracking-tighter ${isActive ? 'text-white' : 'text-gray-800'}`}>
                {distance.toFixed(2)}
              </div>
              <div className="h-0.5 w-8 bg-white/5"></div>
            </div>
          </div>
        </div>

        {/* PRIMARY COMMAND CONTROLS */}
        <div className="flex items-center gap-8">
          <button
            onClick={() => setIsActive(!isActive)}
            className={`group relative w-40 h-40 rounded-full flex flex-col items-center justify-center gap-3 transition-all active:scale-95 border-4 ${
              isActive 
                ? 'bg-red-500/5 border-red-500/20 text-red-500 shadow-[0_0_30px_rgba(239,68,68,0.2)]' 
                : 'bg-emerald-500/5 border-emerald-500/20 text-emerald-500 hover:border-emerald-500/40'
            }`}
          >
            <div className="absolute inset-0 rounded-full border border-white/5 scale-110 group-hover:scale-125 transition-transform duration-700"></div>
            {isActive ? <Square size={48} fill="currentColor" /> : <Play size={48} fill="currentColor" className="ml-2" />}
            <span className="font-black text-[9px] tracking-[0.4em] uppercase">
              {isActive ? 'HALT_OP' : 'START_OP'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 w-full max-w-xs">
          <button 
            onClick={() => setIsSOS(!isSOS)}
            className={`flex flex-col items-center justify-center p-5 rounded-xl gap-2 transition-all border ${
              isSOS 
                ? 'bg-red-600 border-white text-white animate-pulse shadow-[0_0_40px_rgba(220,38,38,0.5)]' 
                : 'bg-red-950/20 border-red-500/20 text-red-500 hover:bg-red-900/30'
            }`}
          >
            <ShieldAlert size={24} />
            <span className="text-[9px] font-black uppercase tracking-widest">EMERGENCY_SOS</span>
          </button>
          
          <button 
            onClick={toggleBridge}
            className={`flex flex-col items-center justify-center p-5 rounded-xl gap-2 transition-all border ${
              isBridgeActive 
                ? 'bg-[#00f3ff] border-white text-black' 
                : 'bg-white/5 border-white/10 text-gray-500 hover:bg-white/10 hover:text-white'
            }`}
          >
            {isBridgeActive ? <Video size={24} /> : <Camera size={24} />}
            <span className="text-[9px] font-black uppercase tracking-widest text-center">HQ_VIDEO_LINK</span>
          </button>
        </div>
      </main>

      {/* Video Stream Mini-Feed */}
      {isBridgeActive && (
        <div className="fixed bottom-24 right-6 w-36 h-48 bg-black border border-[#00f3ff] z-50 overflow-hidden tactical-frame shadow-2xl">
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover grayscale" />
          <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/60 px-2 py-0.5">
             <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-ping"></div>
             <span className="text-[7px] font-black text-white tracking-widest">BROADCASTING</span>
          </div>
          <div className="absolute bottom-2 right-2">
             <Zap size={10} className="text-[#00f3ff]" />
          </div>
        </div>
      )}

      {/* Tactical Navigation Bar */}
      <nav className="p-4 bg-black border-t border-white/5 flex justify-around items-center z-20">
        <button className="p-3 text-emerald-500 bg-white/5 rounded-lg border border-emerald-500/20"><Navigation size={22} /></button>
        <button className="p-3 text-gray-600 hover:text-white transition-colors"><MessageCircle size={22} /></button>
        <button className="p-3 text-gray-600 hover:text-[#ff003c] transition-colors" onClick={() => window.location.reload()}><LogOut size={22} /></button>
      </nav>
    </div>
  );
};

export default PatrolDashboard;
