import { CreepKind, ElementType, GemColor } from './types';

export type SpriteKey =
  | 'tower_neutral'
  | 'tower_fire'
  | 'tower_water'
  | 'tower_thunder'
  | 'tower_wind'
  | 'tower_earth'
  | 'prop_palm'
  | 'prop_hut_brown'
  | 'prop_hut_orange'
  | 'prop_boulder'
  | 'creep_blue_fire'
  | 'creep_red_fire'
  | 'creep_earth_ball'
  | 'creep_wind_puff'
  | 'creep_thunder_bird'
  | 'creep_purple_boss'
  | 'gem_red'
  | 'gem_blue'
  | 'gem_white'
  | 'gem_yellow'
  | 'gem_green';

const ALL_KEYS: SpriteKey[] = [
  'tower_neutral',
  'tower_fire',
  'tower_water',
  'tower_thunder',
  'tower_wind',
  'tower_earth',
  'prop_palm',
  'prop_hut_brown',
  'prop_hut_orange',
  'prop_boulder',
  'creep_blue_fire',
  'creep_red_fire',
  'creep_earth_ball',
  'creep_wind_puff',
  'creep_thunder_bird',
  'creep_purple_boss',
  'gem_red',
  'gem_blue',
  'gem_white',
  'gem_yellow',
  'gem_green',
];

const cache = new Map<SpriteKey, HTMLImageElement>();
let started = false;

export const SPRITE_VERSION = 'v4';

export function getSpriteUrl(key: SpriteKey): string {
  const ext = key.startsWith('tower_') ? 'svg' : 'png';
  return `/sprites/${key}.${ext}?v=${SPRITE_VERSION}`;
}

export function preloadSprites(): void {
  if (started || typeof Image === 'undefined') return;
  started = true;

  for (const key of ALL_KEYS) {
    const img = new Image();
    img.src = getSpriteUrl(key);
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
  return `creep_${kind}` as SpriteKey;
}

export function getGemSpriteKey(color: GemColor): SpriteKey {
  return `gem_${color}` as SpriteKey;
}
