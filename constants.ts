
import { Upgrade } from './types';

export const WORLD_SIZE = 3000;
export const TILE_SIZE = 64;
export const INITIAL_XP_TO_NEXT = 100;

export const UPGRADES: Upgrade[] = [
  {
    id: 'dmg_up',
    name: 'Heavy Rounds',
    description: '+25% Bullet Damage',
    effect: (s) => ({ ...s, damage: s.damage * 1.25 })
  },
  {
    id: 'spd_up',
    name: 'Agility',
    description: '+15% Move Speed',
    effect: (s) => ({ ...s, speed: s.speed * 1.15 })
  },
  {
    id: 'fir_up',
    name: 'Rapid Fire',
    description: '+20% Fire Rate',
    effect: (s) => ({ ...s, fireRate: s.fireRate * 1.2 })
  },
  {
    id: 'hp_up',
    name: 'Vitality',
    description: '+20 Max HP & Heal',
    effect: (s) => ({ ...s, maxHp: s.maxHp + 20, hp: s.hp + 20 })
  },
  {
    id: 'mag_up',
    name: 'Magnetic Soul',
    description: '+50% Pickup Range',
    effect: (s) => ({ ...s, magnetRange: s.magnetRange * 1.5 })
  },
  {
    id: 'bul_up',
    name: 'Giant Orbs',
    description: '+30% Bullet Size',
    effect: (s) => ({ ...s, bulletSize: s.bulletSize * 1.3 })
  }
];
