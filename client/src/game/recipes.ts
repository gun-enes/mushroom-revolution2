import { ComboId, ElementType, GemColor, GemRecipe } from './types';
import { GEM_META } from './elements';

export const GEM_RECIPES: GemRecipe[] = [
  // === 10 TWO-GEM COMBINATIONS ===
  {
    id: 'double_damage',
    name: 'Double Damage',
    gems: ['red', 'white'],
    tier: 2,
    element: 'fire',
    shortTag: '2x Crit',
    description: '26% chance to erupt for double damage on every shot.',
    accentColor: '#ef5343',
  },
  {
    id: 'slow',
    name: 'Slow',
    gems: ['blue', 'yellow'],
    tier: 2,
    element: 'wind',
    shortTag: 'Slow',
    description: 'Chilling breeze slows creeps by 38% for 3.2s.',
    accentColor: '#56b4d3',
  },
  {
    id: 'splash',
    name: 'Splash',
    gems: ['red', 'green'],
    tier: 2,
    element: 'earth',
    shortTag: 'AoE',
    description: 'Earthburst spores deal 65% splash damage in a 68px radius.',
    accentColor: '#c97836',
  },
  {
    id: 'confuse',
    name: 'Confuse',
    gems: ['white', 'green'],
    tier: 2,
    element: 'thunder',
    shortTag: 'Reverse',
    description: '22% chance to daze creeps, making them walk backward for 2.2s.',
    accentColor: '#98d68d',
  },
  {
    id: 'life_plus',
    name: 'Life Plus',
    gems: ['blue', 'white'],
    tier: 2,
    element: 'water',
    shortTag: '+Life',
    description: '9% chance on kill to restore +1 farm life (up to max lives).',
    accentColor: '#72b8ff',
  },
  {
    id: 'wealth',
    name: 'Wealth',
    gems: ['red', 'yellow'],
    tier: 2,
    element: 'fire',
    shortTag: '+Gold',
    description: 'Golden spores grant +40% bonus gold on every creep defeated.',
    accentColor: '#f3b733',
  },
  {
    id: 'poison',
    name: 'Poison',
    gems: ['red', 'blue'],
    tier: 2,
    element: 'water',
    shortTag: 'DoT',
    description: 'Coats targets in toxic spores that deal damage over 4.5s.',
    accentColor: '#8d5fd3',
  },
  {
    id: 'stun',
    name: 'Stun',
    gems: ['blue', 'green'],
    tier: 2,
    element: 'earth',
    shortTag: 'Stun',
    description: '24% chance to root and stun creeps in place for 1.35s.',
    accentColor: '#3ea88e',
  },
  {
    id: 'geminate',
    name: 'Geminate',
    gems: ['yellow', 'green'],
    tier: 2,
    element: 'wind',
    shortTag: 'Twin Shot',
    description: 'Fires twin wind-spores simultaneously for double hits.',
    accentColor: '#9ec945',
  },
  {
    id: 'machine_gun',
    name: 'Machine Gun',
    gems: ['white', 'yellow'],
    tier: 2,
    element: 'thunder',
    shortTag: 'Rapid',
    description: 'Overcharges firing speed by 2.25x for a relentless barrage.',
    accentColor: '#f7d86e',
  },

  // === 10 THREE-GEM COMBINATIONS ===
  {
    id: 'triple_damage',
    name: 'Triple Damage',
    gems: ['red', 'white', 'green'],
    tier: 3,
    element: 'fire',
    shortTag: '3x Crit',
    description: '26% chance to unleash a blazing triple-damage strike.',
    accentColor: '#ff4238',
  },
  {
    id: 'splash_slow',
    name: 'Splash Slow',
    gems: ['blue', 'yellow', 'green'],
    tier: 3,
    element: 'wind',
    shortTag: 'AoE Slow',
    description: 'Freezing gale slows all creeps in an 80px area by 45% for 3.6s.',
    accentColor: '#38bdf8',
  },
  {
    id: 'big_splash',
    name: 'Big Splash',
    gems: ['red', 'blue', 'green'],
    tier: 3,
    element: 'earth',
    shortTag: 'Mega AoE',
    description: 'Seismic blast deals 80% splash damage across a huge 108px radius.',
    accentColor: '#d96b27',
  },
  {
    id: 'teleport',
    name: 'Teleport',
    gems: ['white', 'yellow', 'green'],
    tier: 3,
    element: 'thunder',
    shortTag: 'Warp',
    description: '17% chance to warp creeps backward along the trail.',
    accentColor: '#a78bfa',
  },
  {
    id: 'life_steal',
    name: 'Life Steal',
    gems: ['red', 'blue', 'white'],
    tier: 3,
    element: 'water',
    shortTag: '%HP Drain',
    description: 'Drains an extra 7% of target current HP and can restore farm life on kill.',
    accentColor: '#e85d9e',
  },
  {
    id: 'money_steal',
    name: 'Money Steal',
    gems: ['red', 'white', 'yellow'],
    tier: 3,
    element: 'fire',
    shortTag: 'Pilfer',
    description: 'Pilfers gold on every hit (+2–5g) plus +30% bonus kill bounty.',
    accentColor: '#fbbf24',
  },
  {
    id: 'splash_poison',
    name: 'Splash Poison',
    gems: ['red', 'blue', 'yellow'],
    tier: 3,
    element: 'water',
    shortTag: 'AoE DoT',
    description: 'Bursts into a venom cloud infecting all creeps within 84px.',
    accentColor: '#a855f7',
  },
  {
    id: 'instant_death',
    name: 'Instant Death',
    gems: ['blue', 'white', 'green'],
    tier: 3,
    element: 'earth',
    shortTag: 'Execute',
    description: '9% chance to instantly vanquish creeps (deals 14% max HP to bosses).',
    accentColor: '#334155',
  },
  {
    id: 'plant_bomb',
    name: 'Plant Bomb',
    gems: ['red', 'yellow', 'green'],
    tier: 3,
    element: 'wind',
    shortTag: 'Bombs',
    description: 'Tosses ticking puffball bombs onto the path that blast nearby creeps.',
    accentColor: '#ea580c',
  },
  {
    id: 'sniper',
    name: 'Sniper',
    gems: ['blue', 'white', 'yellow'],
    tier: 3,
    element: 'thunder',
    shortTag: 'Long Range',
    description: 'Massive +75% attack range and +45% damage piercing bolts.',
    accentColor: '#60a5fa',
  },
];

function gemSignature(gems: GemColor[]): string {
  return [...gems].sort().join('+');
}

const RECIPE_MAP = new Map<string, GemRecipe>();
for (const recipe of GEM_RECIPES) {
  RECIPE_MAP.set(gemSignature(recipe.gems), recipe);
}

export interface ResolvedTowerBuild {
  comboId: ComboId;
  name: string;
  element: ElementType;
  isPure: boolean;
  pureCount: number;
  maxLevel: number;
  accentColor: string;
  description: string;
  recipeIdForCodex: string | null;
}

export function resolveTowerBuild(gems: GemColor[]): ResolvedTowerBuild {
  if (gems.length === 0) {
    return {
      comboId: 'basic',
      name: 'Gomphus',
      element: 'neutral',
      isPure: true,
      pureCount: 0,
      maxLevel: 6,
      accentColor: '#a67c52',
      description: 'Humble brown mushroom. Upgrade to unlock up to 3 gem sockets.',
      recipeIdForCodex: null,
    };
  }

  const unique = new Set(gems);
  if (unique.size === 1) {
    const color = gems[0];
    const meta = GEM_META[color];
    const pureLabel = gems.length === 1 ? meta.elementName : `Pure ${meta.elementName}`;
    return {
      comboId: `pure_${color}` as ComboId,
      name: `${pureLabel} Gomphus`,
      element: meta.element,
      isPure: true,
      pureCount: gems.length,
      maxLevel: 6,
      accentColor: meta.hex,
      description:
        gems.length >= 2
          ? `Pure ${meta.elementName} build (max Lv.6). Amplified elemental advantage & base damage.`
          : `Attuned to ${meta.elementName}. Add matching gems for Pure Lv.6, or mix colors for special combos.`,
      recipeIdForCodex: gems.length >= 2 ? `pure_${color}` : null,
    };
  }

  // Unpure: check exact 2-gem or 3-gem combo
  const exact = RECIPE_MAP.get(gemSignature(gems));
  if (exact) {
    return {
      comboId: exact.id,
      name: `${exact.name} Gomphus`,
      element: exact.element,
      isPure: false,
      pureCount: 0,
      maxLevel: 5,
      accentColor: exact.accentColor,
      description: exact.description,
      recipeIdForCodex: exact.id,
    };
  }

  // Fallback for 3 gems with 2 matching + 1 different (e.g. R + R + B -> uses the 2-color pair R+B with boosted power!)
  const distinctColors = Array.from(unique);
  if (distinctColors.length === 2) {
    const pair = RECIPE_MAP.get(gemSignature(distinctColors));
    if (pair) {
      return {
        comboId: pair.id,
        name: `Empowered ${pair.name}`,
        element: pair.element,
        isPure: false,
        pureCount: 1,
        maxLevel: 5,
        accentColor: pair.accentColor,
        description: `${pair.description} (+18% power from extra matching gem.)`,
        recipeIdForCodex: pair.id,
      };
    }
  }

  return {
    comboId: 'basic',
    name: 'Hybrid Gomphus',
    element: GEM_META[gems[0]].element,
    isPure: false,
    pureCount: 0,
    maxLevel: 5,
    accentColor: GEM_META[gems[0]].hex,
    description: 'Mixed elemental mushroom.',
    recipeIdForCodex: null,
  };
}

export function getRecipeById(id: string): GemRecipe | undefined {
  return GEM_RECIPES.find((r) => r.id === id);
}
