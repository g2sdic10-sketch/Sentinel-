
import React, { useEffect, useRef, useState } from 'react';
import * as L from 'leaflet';
import { PatrolData, Camp, Soldier } from '../types';

interface Props {
  patrols: PatrolData[];
  soldiers?: Soldier[];
  camps?: Camp[];
  onPatrolClick?: (p: PatrolData) => void;
  onCampClick?: (c: Camp) => void;
  onSoldierClick?: (s: Soldier) => void;
  onMapClick?: (lat: number, lng: number) => void;
  showPaths?: boolean;
  center?: [number, number];
  zoom?: number;
  selfCoord?: [number, number];
}

const MapComponent: React.FC<Props> = ({ patrols, soldiers = [], camps = [], onPatrolClick, onCampClick, onSoldierClick, onMapClick, showPaths = true, center, zoom = 13, selfCoord }) => {
  const [map, setMap] = useState<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const patrolMarkers = useRef<Record<string, L.Marker>>({});
  const campMarkers = useRef<Record<string, L.Marker>>({});
  const soldierMarkers = useRef<Record<string, L.Marker>>({});
  const polylines = useRef<Record<string, L.Polyline>>({});
  const selfMarker = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || map) return;

    const initialCenter: [number, number] = center || [34.0522, -118.2437];
    const m = L.map(containerRef.current, {
      center: initialCenter,
      zoom: zoom,
      zoomControl: false,
      attributionControl: false,
      fadeAnimation: true,
      markerZoomAnimation: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(m);

    m.on('click', (e: L.LeafletMouseEvent) => {
      onMapClick?.(e.latlng.lat, e.latlng.lng);
    });

    setMap(m);

    return () => {
      m.remove();
    };
  }, []);

  // Update center/zoom if they change
  useEffect(() => {
    if (map && center) {
      map.setView(center, zoom, { animate: true });
    }
  }, [map, center, zoom]);

  // Sync Self Marker
  useEffect(() => {
    if (!map || !selfCoord) {
      if (selfMarker.current) {
        selfMarker.current.remove();
        selfMarker.current = null;
      }
      return;
    }

    const icon = L.divIcon({
      className: 'self-tactical-icon',
      html: `
        <div class="relative w-8 h-8 flex items-center justify-center">
          <div class="absolute inset-0 bg-[#00f3ff]/20 border border-[#00f3ff] rotate-45 animate-pulse"></div>
          <div class="w-3 h-3 bg-[#00f3ff] rotate-45 shadow-[0_0_15px_#00f3ff] z-10"></div>
          <div class="absolute -bottom-8 whitespace-nowrap text-[8px] font-black px-2 py-0.5 bg-[#00f3ff] text-black tracking-widest shadow-xl uppercase">
            SELF_POS
          </div>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    if (selfMarker.current) {
      selfMarker.current.setLatLng(selfCoord).setIcon(icon);
    } else {
      selfMarker.current = L.marker(selfCoord, { icon, zIndexOffset: 1000 }).addTo(map);
    }
  }, [map, selfCoord]);

  useEffect(() => {
    if (!map) return;

    // --- SYNC STATION NODES ---
    const activeCampIds = camps.map(c => c.id);
    Object.keys(campMarkers.current).forEach(id => {
      if (!activeCampIds.includes(id)) {
        campMarkers.current[id].remove();
        delete campMarkers.current[id];
      }
    });

    camps.forEach(camp => {
      const icon = L.divIcon({
        className: 'camp-tactical-icon',
        html: `
          <div class="relative flex items-center justify-center group cursor-pointer" style="width: 44px; height: 44px;">
            <div class="absolute inset-0 bg-white/10 border-2 border-white/20 rotate-45 group-hover:border-[#00f3ff] transition-all"></div>
            <div class="w-9 h-9 flex items-center justify-center transition-all group-hover:scale-110" style="background-color: ${camp.color}44; border: 2px solid ${camp.color}; box-shadow: 0 0 15px ${camp.color}66;">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
            </div>
            <div class="absolute -bottom-10 whitespace-nowrap bg-black border border-white/30 text-[9px] font-black px-3 py-1 tracking-widest text-white pointer-events-none group-hover:border-[#00f3ff] group-hover:text-[#00f3ff] shadow-2xl">
              [${camp.name}]
            </div>
          </div>
        `,
        iconSize: [44, 44],
        iconAnchor: [22, 22]
      });

      if (campMarkers.current[camp.id]) {
        campMarkers.current[camp.id].setLatLng([camp.lat, camp.lng]).setIcon(icon);
      } else {
        campMarkers.current[camp.id] = L.marker([camp.lat, camp.lng], { icon })
          .addTo(map)
          .on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            onCampClick?.(camp);
          });
      }
    });

    // --- SYNC SOLDIER NODES ---
    const activeSoldierIds = soldiers.filter(s => s.lat && s.lng).map(s => s.id);
    Object.keys(soldierMarkers.current).forEach(id => {
      if (!activeSoldierIds.includes(id)) {
        soldierMarkers.current[id].remove();
        delete soldierMarkers.current[id];
      }
    });

    soldiers.forEach(soldier => {
      if (!soldier.lat || !soldier.lng) return;

      const icon = L.divIcon({
        className: 'soldier-tactical-icon',
        html: `
          <div class="relative w-3 h-3 flex items-center justify-center group cursor-pointer">
            <div class="absolute inset-0 bg-[#00ff41]/40 border border-[#00ff41] rounded-full group-hover:scale-150 transition-all"></div>
            <div class="w-1.5 h-1.5 bg-[#00ff41] rounded-full z-10"></div>
            <div class="absolute -bottom-6 opacity-0 group-hover:opacity-100 whitespace-nowrap bg-black/80 text-[7px] font-black px-1.5 py-0.5 text-[#00ff41] tracking-widest border border-[#00ff41]/30 transition-all">
              ${soldier.name}
            </div>
          </div>
        `,
        iconSize: [12, 12],
        iconAnchor: [6, 6]
      });

      if (soldierMarkers.current[soldier.id]) {
        soldierMarkers.current[soldier.id].setLatLng([soldier.lat, soldier.lng]).setIcon(icon);
      } else {
        soldierMarkers.current[soldier.id] = L.marker([soldier.lat, soldier.lng], { icon })
          .addTo(map)
          .on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            onSoldierClick?.(soldier);
          });
      }
    });

    // --- SYNC PATROL NODES ---
    const activePatrolIds = patrols.map(p => p.id);
    Object.keys(patrolMarkers.current).forEach(id => {
      if (!activePatrolIds.includes(id)) {
        patrolMarkers.current[id].remove();
        delete patrolMarkers.current[id];
        polylines.current[id]?.remove();
        delete polylines.current[id];
      }
    });

    patrols.forEach(patrol => {
      let mainColor = '#00ff41';
      let effectClass = '';

      if (patrol.status === 'EMERGENCY') {
        mainColor = '#ff003c';
        effectClass = 'animate-ping opacity-80';
      }

      const icon = L.divIcon({
        className: 'patrol-tactical-icon',
        html: `
          <div class="relative w-5 h-5 flex items-center justify-center">
            <div class="absolute inset-0 rounded-full ${effectClass}" style="background-color: ${mainColor}"></div>
            <div class="w-4 h-4 rounded-full border-2 border-white shadow-[0_0_15px_${mainColor}] z-10" style="background-color: ${mainColor}"></div>
            <div class="absolute -top-7 whitespace-nowrap text-[9px] font-black px-2 py-0.5 bg-black/90 border border-white/20 text-white tracking-widest shadow-xl">
              ${patrol.unit}
            </div>
          </div>
        `,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      });

      if (patrolMarkers.current[patrol.id]) {
        patrolMarkers.current[patrol.id].setLatLng([patrol.lat, patrol.lng]).setIcon(icon);
        if (showPaths && polylines.current[patrol.id]) {
          polylines.current[patrol.id].setLatLngs(patrol.path);
        }
      } else {
        patrolMarkers.current[patrol.id] = L.marker([patrol.lat, patrol.lng], { icon })
          .addTo(map)
          .on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            onPatrolClick?.(patrol);
          });
        
        if (showPaths) {
          polylines.current[patrol.id] = L.polyline(patrol.path, { 
            color: mainColor, 
            weight: 1, 
            opacity: 0.35,
            dashArray: '8, 8'
          }).addTo(map);
        }
      }
    });
  }, [map, patrols, soldiers, camps, showPaths, onPatrolClick, onCampClick, onSoldierClick]);

  return <div ref={containerRef} className="w-full h-full z-0" />;
};

export default MapComponent;
