
export interface Point {
  x: number;
  y: number;
}

export interface GameObject extends Point {
  radius: number;
  color: string;
}

export interface Projectile extends GameObject {
  vx: number;
  vy: number;
  damage: number;
  fromPlayer: boolean;
  life: number;
  isHoming?: boolean;
}

export interface Enemy extends GameObject {
  hp: number;
  maxHp: number;
  speed: number;
  type: 'basic' | 'radial' | 'tank' | 'charger' | 'wraith' | 'blob';
  lastShot: number;
  shootInterval: number;
  state?: any; // Used for timers, dash states, etc.
}

export interface XPGem extends GameObject {
  value: number;
  magnetized: boolean;
}

export interface Upgrade {
  id: string;
  name: string;
  description: string;
  effect: (stats: PlayerStats) => PlayerStats;
}

export interface PlayerStats {
  maxHp: number;
  hp: number;
  speed: number;
  fireRate: number; // bullets per second
  damage: number;
  bulletSpeed: number;
  bulletSize: number;
  xp: number;
  level: number;
  xpToNext: number;
  magnetRange: number;
}

export type GameStatus = 'MENU' | 'PLAYING' | 'UPGRADING' | 'GAMEOVER';
