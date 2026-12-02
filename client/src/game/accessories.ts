import { AccessoryDef, AccessoryId } from './types';

export const ACCESSORIES: Record<AccessoryId, AccessoryDef> = {
  lightning_emblem: {
    id: 'lightning_emblem',
    name: 'Lightning Emblem',
    shortEffect: '10% Max Damage',
    description: '10% chance per shot to deal guaranteed maximum damage (+35% top-end).',
    color: '#eab308',
    icon: '⚡',
  },
  star_badge: {
    id: 'star_badge',
    name: 'Star Badge',
    shortEffect: '-20% Upgrade Cost',
    description: 'Reduces all future Gomphus level-up costs by 20%.',
    color: '#f59e0b',
    icon: '★',
  },
  angel_wing: {
    id: 'angel_wing',
    name: 'Angel Wing',
    shortEffect: '+15% Range',
    description: 'Extends this Gomphus tower attack range by 15%.',
    color: '#93c5fd',
    icon: '🪽',
  },
  burning_heart: {
    id: 'burning_heart',
    name: 'Burning Heart',
    shortEffect: '+15% Fire Rate',
    description: 'Increases attack speed by 15%.',
    color: '#ef4444',
    icon: '❤️‍🔥',
  },
  taurus: {
    id: 'taurus',
    name: 'Taurus Charm',
    shortEffect: '+15% Max Damage',
    description: 'Raises the tower upper damage ceiling by 15%.',
    color: '#d97706',
    icon: '♉',
  },
  four_leaf_clover: {
    id: 'four_leaf_clover',
    name: 'Four-Leaf Clover',
    shortEffect: '+4% Proc Chance',
    description: 'Boosts probability-based combo effects (Stun, Confuse, Teleport, Crits, Instant Death) by +4%.',
    color: '#22c55e',
    icon: '🍀',
  },
  angel_doll: {
    id: 'angel_doll',
    name: 'Angel Doll',
    shortEffect: '2x Kill Score',
    description: 'Doubles the score earned for every creep defeated by this Gomphus.',
    color: '#f472b6',
    icon: '🎎',
  },
  teardrop: {
    id: 'teardrop',
    name: 'Teardrop',
    shortEffect: 'No Weaknesses',
    description: 'Nullifies elemental resistance penalties against opposing or matching creeps.',
    color: '#38bdf8',
    icon: '💧',
  },
  golden_bell: {
    id: 'golden_bell',
    name: 'Golden Bell',
    shortEffect: '+2s Effect Duration',
    description: 'Extends Slow, Poison, Stun, and Confuse durations by +2 seconds.',
    color: '#fbbf24',
    icon: '🔔',
  },
  butcher_knife: {
    id: 'butcher_knife',
    name: 'Butcher Knife',
    shortEffect: '3% Chance for 5x Dmg',
    description: 'Grants a 3% chance on every hit to cleave for 5x damage.',
    color: '#94a3b8',
    icon: '🔪',
  },
};

export const ACCESSORY_LIST: AccessoryDef[] = Object.values(ACCESSORIES);

export function rollAccessoryChoices(count = 3): AccessoryDef[] {
  const pool = [...ACCESSORY_LIST];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
