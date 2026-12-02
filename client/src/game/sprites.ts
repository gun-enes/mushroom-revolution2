import { CreepKind, ElementType } from './types';

export type SpriteKey =
  | 'tower_neutral'
  | 'tower_fire'
  | 'tower_water'
  | 'tower_thunder'
  | 'tower_wind'
  | 'tower_earth'
  | 'env_tree_green'
  | 'env_tree_autumn'
  | 'env_cottage'
  | 'env_boulder'
  | 'creep_egg'
  | 'creep_green_ball'
  | 'creep_snowball'
  | 'creep_crab'
  | 'creep_octopus'
  | 'creep_red_fire'
  | 'creep_blue_fire'
  | 'creep_butterfly'
  | 'creep_yellow_bird'
  | 'creep_rock_golem'
  | 'creep_electric_rod'
  | 'creep_purple_boss';

const ALL_KEYS: SpriteKey[] = [
  'tower_neutral',
  'tower_fire',
  'tower_water',
  'tower_thunder',
  'tower_wind',
  'tower_earth',
  'env_tree_green',
  'env_tree_autumn',
  'env_cottage',
  'env_boulder',
  'creep_egg',
  'creep_green_ball',
  'creep_snowball',
  'creep_crab',
  'creep_octopus',
  'creep_red_fire',
  'creep_blue_fire',
  'creep_butterfly',
  'creep_yellow_bird',
  'creep_rock_golem',
  'creep_electric_rod',
  'creep_purple_boss',
];

const cache = new Map<SpriteKey, HTMLImageElement>();
let started = false;

export function preloadSprites(): void {
  if (started || typeof Image === 'undefined') return;
  started = true;

  for (const key of ALL_KEYS) {
    const img = new Image();
    img.src = `/sprites/${key}.png`;
    cache.set(key, img);
  }
}

export function getLoadedSprite(key: SpriteKey): HTMLImageElement | null {
  if (!started) preloadSprites();
  const img = cache.get(key);
  if (!img || !img.complete || img.naturalWidth === 0) return null;
  return img;
}

export function getTowerSpriteKey(element: ElementType): SpriteKey {
  return `tower_${element}` as SpriteKey;
}

export function getCreepSpriteKey(kind: CreepKind): SpriteKey {
  if (kind === 'mud_slime') return 'creep_rock_golem';
  return `creep_${kind}` as SpriteKey;
}
