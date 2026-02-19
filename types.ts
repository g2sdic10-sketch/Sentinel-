
export enum AccessLevel {
  NONE = 'NONE',
  ADMIN = 'ADMIN',
  HQ = 'HQ',
  PATROL = 'PATROL'
}

export interface Soldier {
  id: string;
  name: string;
  unit: string;
  camp: string;
  gmail: string;
  username?: string;
  password?: string;
  status: 'PENDING' | 'APPROVED';
  lat?: number;
  lng?: number;
}

export type PatrolMode = 'FOOT' | 'VEHICLE';

export interface PatrolData {
  id: string;
  unit: string;
  commander: string;
  camp: string;
  strength: number;
  mode: PatrolMode;
  lat: number;
  lng: number;
  startTime: string;
  distance: number;
  status: 'ACTIVE' | 'IDLE' | 'EMERGENCY';
  path: [number, number][];
}

export interface Camp {
  id: string;
  name: string;
  lat: number;
  lng: number;
  color: string;
}

export interface AuthState {
  level: AccessLevel;
  patrolId?: string;
  remoteMapEnabled: boolean;
}
