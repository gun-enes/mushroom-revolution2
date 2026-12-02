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

// Authentic Mushroom Revolution gem costs ($200 each)
export const GEM_META: Record<GemColor, GemMeta> = {
  red: {
    color: 'red',
    element: 'fire',
    gemName: 'Red Ruby',
    elementName: 'Fire',
    hex: '#e04f3e',
    lightHex: '#ff9685',
    darkHex: '#93261b',
    cost: 200,
  },
  blue: {
    color: 'blue',
    element: 'water',
    gemName: 'Blue Pearl',
    elementName: 'Water',
    hex: '#3b82d6',
    lightHex: '#93c5fd',
    darkHex: '#1d4c8a',
    cost: 200,
  },
  white: {
    color: 'white',
    element: 'thunder',
    gemName: 'White Diamond',
    elementName: 'Thunder',
    hex: '#f1f5f9',
    lightHex: '#ffffff',
    darkHex: '#94a3b8',
    cost: 200,
  },
  yellow: {
    color: 'yellow',
    element: 'wind',
    gemName: 'Yellow Topaz',
    elementName: 'Wind',
    hex: '#e8b339',
    lightHex: '#fde68a',
    darkHex: '#996a11',
    cost: 200,
  },
  green: {
    color: 'green',
    element: 'earth',
    gemName: 'Green Emerald',
    elementName: 'Earth',
    hex: '#4ca95c',
    lightHex: '#9ae6a8',
    darkHex: '#256332',
    cost: 200,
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

// Exact original Mushroom Revolution elemental circle:
// Fire > Earth > Wind > Thunder > Water > Fire
const STRONG_AGAINST: Record<Exclude<ElementType, 'neutral'>, Exclude<ElementType, 'neutral'>> = {
  fire: 'earth',
  earth: 'wind',
  wind: 'thunder',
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
    // Pure towers excel strongly against opposing weakness
    return 1.4 + Math.max(0, pureCount - 1) * 0.25;
  }

  if (hasTeardrop || pureCount >= 3) {
    // Teardrop or 3-gem Pure tower nullifies elemental weakness penalties
    return 1.0;
  }

  if (STRONG_AGAINST[targetEl] === attackEl) {
    return Math.min(1.0, 0.7 + Math.max(0, pureCount - 1) * 0.15);
  }

  if (attackEl === targetEl) {
    return Math.min(1.0, 0.8 + Math.max(0, pureCount - 1) * 0.1);
  }

  return 1.0;
}
