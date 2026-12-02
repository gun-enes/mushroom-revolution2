import { ElementType, GemColor } from './types';

export interface GemMeta {
  color: GemColor;
  element: Exclude<ElementType, 'neutral'>;
  gemName: string;
  elementName: string;
  hex: string;
  lightHex: string;
  darkHex: string;
  cost: number;
}

export const GEM_META: Record<GemColor, GemMeta> = {
  red: {
    color: 'red',
    element: 'fire',
    gemName: 'Red Ruby',
    elementName: 'Fire',
    hex: '#e04f3e',
    lightHex: '#ff9685',
    darkHex: '#93261b',
    cost: 65,
  },
  blue: {
    color: 'blue',
    element: 'water',
    gemName: 'Blue Pearl',
    elementName: 'Water',
    hex: '#3b82d6',
    lightHex: '#93c5fd',
    darkHex: '#1d4c8a',
    cost: 65,
  },
  white: {
    color: 'white',
    element: 'thunder',
    gemName: 'White Diamond',
    elementName: 'Thunder',
    hex: '#f1f5f9',
    lightHex: '#ffffff',
    darkHex: '#94a3b8',
    cost: 70,
  },
  yellow: {
    color: 'yellow',
    element: 'wind',
    gemName: 'Yellow Topaz',
    elementName: 'Wind',
    hex: '#e8b339',
    lightHex: '#fde68a',
    darkHex: '#996a11',
    cost: 65,
  },
  green: {
    color: 'green',
    element: 'earth',
    gemName: 'Green Emerald',
    elementName: 'Earth',
    hex: '#4ca95c',
    lightHex: '#9ae6a8',
    darkHex: '#256332',
    cost: 65,
  },
};

export const GEM_ORDER: GemColor[] = ['red', 'blue', 'white', 'yellow', 'green'];

export const ELEMENT_COLORS: Record<ElementType, string> = {
  neutral: '#a67c52',
  fire: '#e04f3e',
  water: '#3b82d6',
  thunder: '#d8e2ee',
  wind: '#e8b339',
  earth: '#4ca95c',
};

export const ELEMENT_LABELS: Record<ElementType, string> = {
  neutral: 'Neutral',
  fire: 'Fire',
  water: 'Water',
  thunder: 'Thunder',
  wind: 'Wind',
  earth: 'Earth',
};

// Classic 5-element advantage cycle:
// Fire > Wind > Earth > Thunder > Water > Fire
const STRONG_AGAINST: Record<Exclude<ElementType, 'neutral'>, Exclude<ElementType, 'neutral'>> = {
  fire: 'wind',
  wind: 'earth',
  earth: 'thunder',
  thunder: 'water',
  water: 'fire',
};

export function getElementMultiplier(
  attackEl: ElementType,
  targetEl: ElementType,
  pureCount: number,
  hasTeardrop: boolean
): number {
  if (attackEl === 'neutral' || targetEl === 'neutral') {
    return 1.0;
  }

  if (STRONG_AGAINST[attackEl] === targetEl) {
    // Pure towers excel against weak elements
    return 1.35 + Math.max(0, pureCount - 1) * 0.22;
  }

  if (hasTeardrop) {
    return 1.0;
  }

  if (STRONG_AGAINST[targetEl] === attackEl) {
    // Resisted, slightly softened by Pure gem stacking
    return Math.min(0.95, 0.72 + Math.max(0, pureCount - 1) * 0.08);
  }

  if (attackEl === targetEl) {
    return Math.min(0.96, 0.82 + Math.max(0, pureCount - 1) * 0.06);
  }

  return 1.0;
}
