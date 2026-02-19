
import React, { useState, useEffect } from 'react';
import GateKeeper from './components/GateKeeper';
import AdminDashboard from './components/AdminDashboard';
import HQDashboard from './components/HQDashboard';
import PatrolDashboard from './components/PatrolDashboard';
import { AuthState, AccessLevel, PatrolData, Camp, PatrolMode, Soldier } from './types';

const App: React.FC = () => {
  const [auth, setAuth] = useState<AuthState>({ 
    level: AccessLevel.NONE, 
    remoteMapEnabled: false 
  });

  const [camps, setCamps] = useState<Camp[]>([
    { id: 'camp-1', name: 'NEXUS_ALPHA', lat: 34.0522, lng: -118.2437, color: '#00ff41' },
    { id: 'camp-2', name: 'GHOST_BASE', lat: 34.0722, lng: -118.2637, color: '#00f3ff' }
  ]);

  const [patrols, setPatrols] = useState<PatrolData[]>([]);
  const [soldiers, setSoldiers] = useState<Soldier[]>([]);

  // Initialize shared mock data
  useEffect(() => {
    // Initial Soldiers
    const initialSoldiers: Soldier[] = [
      { id: 's1', name: 'SGT. JOHNSON', unit: 'UNIT_001', camp: 'NEXUS_ALPHA', gmail: 'johnson@gmail.com', status: 'APPROVED', lat: 34.0522, lng: -118.2437 },
      { id: 's2', name: 'CPL. MILLER', unit: 'UNIT_001', camp: 'NEXUS_ALPHA', gmail: 'miller@gmail.com', status: 'APPROVED', lat: 34.0522, lng: -118.2437 },
      { id: 's3', name: 'PVT. DAVIS', unit: 'UNIT_002', camp: 'GHOST_BASE', gmail: 'davis@gmail.com', status: 'APPROVED', lat: 34.0722, lng: -118.2637 },
      { id: 's4', name: 'LT. RIPLEY', unit: 'UNIT_003', camp: 'NEXUS_ALPHA', gmail: 'ripley@gmail.com', status: 'APPROVED', lat: 34.0522, lng: -118.2437 },
    ];
    setSoldiers(initialSoldiers);

    const initial = Array.from({ length: 15 }, (_, i) => {
      const lat = 34.0522 + (Math.random() - 0.5) * 0.1;
      const lng = -118.2437 + (Math.random() - 0.5) * 0.1;
      return {
        id: `PTL-${100 + i}`,
        unit: `UNIT_${(i + 1).toString().padStart(3, '0')}`,
        commander: `OFFICER_${String.fromCharCode(65 + i)}`,
        camp: camps[i % camps.length].name,
        strength: Math.floor(Math.random() * 8) + 2,
        mode: Math.random() > 0.5 ? 'FOOT' : 'VEHICLE' as PatrolMode,
        lat, lng,
        startTime: new Date(Date.now() - (Math.random() * 7200000)).toLocaleTimeString(),
        distance: Math.random() * 8,
        status: Math.random() > 0.92 ? 'EMERGENCY' : 'ACTIVE' as any,
        path: Array.from({ length: 60 }, () => [lat + (Math.random()-0.5)*0.01, lng + (Math.random()-0.5)*0.01] as [number, number])
      };
    });
    setPatrols(initial);

    const int = setInterval(() => {
      setPatrols(prev => {
        const nextPatrols = prev.map(p => {
          const mv = 0.0004;
          const nL = p.lat + (Math.random() - 0.5) * mv;
          const nG = p.lng + (Math.random() - 0.5) * mv;
          return { ...p, lat: nL, lng: nG, path: [...p.path.slice(-100), [nL, nG] as [number, number]] };
        });

        // Sync soldiers to their units
        setSoldiers(sPrev => sPrev.map(s => {
          const unit = nextPatrols.find(p => p.unit === s.unit);
          if (unit) {
            // Add a small offset so they aren't exactly on top of each other
            const offset = (parseInt(s.id.replace(/\D/g, '') || '0') % 5) * 0.0001;
            return { ...s, lat: unit.lat + offset, lng: unit.lng + offset };
          }
          return s;
        }));

        return nextPatrols;
      });
    }, 5000);
    return () => clearInterval(int);
  }, [camps]);

  const handleUnlock = (level: AccessLevel) => {
    setAuth(prev => ({ ...prev, level }));
  };

  const toggleRemoteMap = () => {
    setAuth(prev => ({ ...prev, remoteMapEnabled: !prev.remoteMapEnabled }));
  };

  const updatePatrol = (id: string, updates: Partial<PatrolData>) => {
    setPatrols(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const deletePatrol = (id: string) => {
    setPatrols(prev => prev.filter(p => p.id !== id));
  };

  const createPatrol = (newPatrol: Omit<PatrolData, 'id' | 'startTime' | 'distance' | 'status' | 'path'>) => {
    const patrol: PatrolData = {
      ...newPatrol,
      id: `PTL-${Date.now().toString().slice(-4)}`,
      startTime: new Date().toLocaleTimeString(),
      distance: 0,
      status: 'ACTIVE',
      path: [[newPatrol.lat, newPatrol.lng]]
    };
    setPatrols(prev => [...prev, patrol]);
  };

  const renderContent = () => {
    switch (auth.level) {
      case AccessLevel.ADMIN:
        return <AdminDashboard soldiers={soldiers} setSoldiers={setSoldiers} />;
      case AccessLevel.HQ:
        return (
          <HQDashboard 
            patrols={patrols} 
            soldiers={soldiers}
            camps={camps} 
            setCamps={setCamps}
            remoteMapEnabled={auth.remoteMapEnabled}
            onToggleMap={toggleRemoteMap}
            onUpdatePatrol={updatePatrol}
            onDeletePatrol={deletePatrol}
            onCreatePatrol={createPatrol}
          />
        );
      case AccessLevel.PATROL:
        return (
          <PatrolDashboard 
            patrols={patrols} 
            remoteMapEnabled={auth.remoteMapEnabled} 
          />
        );
      default:
        return <GateKeeper onUnlock={handleUnlock} />;
    }
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-emerald-500 selection:text-white">
      {renderContent()}
    </div>
  );
};

export default App;
