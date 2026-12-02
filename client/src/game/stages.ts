import { ElementType, GridPoint, StageDefinition, WaveDef } from './types';

export const GRID_COLS = 16;
export const GRID_ROWS = 10;
export const TILE_SIZE = 56;
export const CANVAS_WIDTH = GRID_COLS * TILE_SIZE; // 896
export const CANVAS_HEIGHT = GRID_ROWS * TILE_SIZE; // 560

export const STAGES: StageDefinition[] = [
  {
    id: 1,
    name: 'Sunny Meadow',
    subtitle: 'A gentle winding path through the mushroom farm.',
    biome: 'meadow',
    difficulty: 'Gentle',
    startingGold: 320,
    startingLives: 20,
    totalWaves: 25,
    waypoints: [
      { col: 0, row: 2 },
      { col: 5, row: 2 },
      { col: 5, row: 7 },
      { col: 10, row: 7 },
      { col: 10, row: 2 },
      { col: 15, row: 2 },
    ],
    blockedTiles: [
      { col: 2, row: 5 },
      { col: 2, row: 6 },
      { col: 13, row: 6 },
      { col: 13, row: 7 },
    ],
    decorations: [
      { x: 140, y: 340, kind: 'tree', scale: 1.15, tint: '#5a9a4b' },
      { x: 760, y: 390, kind: 'tree', scale: 1.2, tint: '#4f8f43' },
      { x: 430, y: 95, kind: 'flower', scale: 1, tint: '#f7d060' },
      { x: 70, y: 470, kind: 'bush', scale: 1, tint: '#63a652' },
      { x: 670, y: 490, kind: 'flower', scale: 1, tint: '#f28482' },
    ],
    palette: {
      grassA: '#cde49e',
      grassB: '#c3dc92',
      pathFill: '#e8d2a6',
      pathBorder: '#b79663',
      accent: '#7cb556',
    },
    medalThresholds: { bronze: 2500, silver: 5500, gold: 9500 },
  },
  {
    id: 2,
    name: 'Clover Crossing',
    subtitle: 'Twin crossroads where central Gomphus towers shine.',
    biome: 'clover',
    difficulty: 'Classic',
    startingGold: 340,
    startingLives: 20,
    totalWaves: 25,
    waypoints: [
      { col: 0, row: 4 },
      { col: 11, row: 4 },
      { col: 11, row: 1 },
      { col: 6, row: 1 },
      { col: 6, row: 8 },
      { col: 12, row: 8 },
      { col: 12, row: 5 },
      { col: 15, row: 5 },
    ],
    blockedTiles: [
      { col: 2, row: 1 },
      { col: 2, row: 7 },
      { col: 14, row: 1 },
    ],
    decorations: [
      { x: 140, y: 84, kind: 'tree', scale: 1.1, tint: '#4e9453' },
      { x: 140, y: 420, kind: 'pond', scale: 1.0, tint: '#79b8d1' },
      { x: 810, y: 85, kind: 'tree', scale: 1.1, tint: '#5da65e' },
      { x: 240, y: 495, kind: 'flower', scale: 1, tint: '#ffffff' },
    ],
    palette: {
      grassA: '#bce0a2',
      grassB: '#b2d798',
      pathFill: '#e7d5b2',
      pathBorder: '#aa8e5e',
      accent: '#5ea164',
    },
    medalThresholds: { bronze: 3200, silver: 6800, gold: 11500 },
  },
  {
    id: 3,
    name: 'Whispering Marsh',
    subtitle: 'Misty reeds and hairpin bends favor slow & poison combos.',
    biome: 'marsh',
    difficulty: 'Tricky',
    startingGold: 360,
    startingLives: 20,
    totalWaves: 30,
    waypoints: [
      { col: 0, row: 1 },
      { col: 3, row: 1 },
      { col: 3, row: 8 },
      { col: 7, row: 8 },
      { col: 7, row: 1 },
      { col: 11, row: 1 },
      { col: 11, row: 8 },
      { col: 15, row: 8 },
    ],
    blockedTiles: [
      { col: 1, row: 5 },
      { col: 5, row: 4 },
      { col: 9, row: 5 },
      { col: 13, row: 3 },
    ],
    decorations: [
      { x: 84, y: 308, kind: 'pond', scale: 0.9, tint: '#6ca6a8' },
      { x: 308, y: 252, kind: 'stump', scale: 1, tint: '#7c5d41' },
      { x: 532, y: 308, kind: 'pond', scale: 0.9, tint: '#6ca6a8' },
      { x: 756, y: 196, kind: 'tree', scale: 1.15, tint: '#4c7c68' },
    ],
    palette: {
      grassA: '#a9cca9',
      grassB: '#9ec29f',
      pathFill: '#d6c7a1',
      pathBorder: '#8d7b56',
      accent: '#538a72',
    },
    medalThresholds: { bronze: 4500, silver: 9000, gold: 15000 },
  },
  {
    id: 4,
    name: 'Autumn Orchard',
    subtitle: 'Golden leaves swirl around a tight harvest spiral.',
    biome: 'orchard',
    difficulty: 'Expert',
    startingGold: 380,
    startingLives: 18,
    totalWaves: 30,
    waypoints: [
      { col: 0, row: 1 },
      { col: 14, row: 1 },
      { col: 14, row: 8 },
      { col: 2, row: 8 },
      { col: 2, row: 4 },
      { col: 11, row: 4 },
      { col: 11, row: 6 },
      { col: 6, row: 6 },
      { col: 6, row: 9 },
    ],
    blockedTiles: [
      { col: 8, row: 2 },
      { col: 4, row: 6 },
      { col: 13, row: 5 },
    ],
    decorations: [
      { x: 476, y: 140, kind: 'tree', scale: 1.05, tint: '#d4743b' },
      { x: 252, y: 364, kind: 'tree', scale: 1.0, tint: '#e09a3c' },
      { x: 756, y: 308, kind: 'bush', scale: 1.0, tint: '#c86b35' },
    ],
    palette: {
      grassA: '#dfca8a',
      grassB: '#d6bf7f',
      pathFill: '#eddcb9',
      pathBorder: '#a87d4b',
      accent: '#d4743b',
    },
    medalThresholds: { bronze: 5000, silver: 10500, gold: 17500 },
  },
  {
    id: 5,
    name: 'Starlight Summit',
    subtitle: 'Short alpine ridge — master elemental counters and accessories.',
    biome: 'summit',
    difficulty: 'Master',
    startingGold: 420,
    startingLives: 15,
    totalWaves: 35,
    waypoints: [
      { col: 0, row: 5 },
      { col: 4, row: 5 },
      { col: 4, row: 2 },
      { col: 8, row: 2 },
      { col: 8, row: 7 },
      { col: 12, row: 7 },
      { col: 12, row: 3 },
      { col: 15, row: 3 },
    ],
    blockedTiles: [
      { col: 2, row: 2 },
      { col: 6, row: 5 },
      { col: 10, row: 4 },
      { col: 14, row: 7 },
    ],
    decorations: [
      { x: 140, y: 140, kind: 'rock', scale: 1.15, tint: '#7b8fa3' },
      { x: 364, y: 308, kind: 'rock', scale: 1.05, tint: '#8b9eb2' },
      { x: 588, y: 252, kind: 'rock', scale: 1.05, tint: '#7b8fa3' },
      { x: 812, y: 420, kind: 'tree', scale: 1.1, tint: '#4b6e7d' },
    ],
    palette: {
      grassA: '#bfd1dc',
      grassB: '#b4c7d3',
      pathFill: '#e6e1d6',
      pathBorder: '#828e9b',
      accent: '#5c85a6',
    },
    medalThresholds: { bronze: 6500, silver: 13500, gold: 22000 },
  },
];

const ELEMENT_ROTATION: Exclude<ElementType, 'neutral'>[] = [
  'earth',
  'water',
  'fire',
  'wind',
  'thunder',
];

const CREEP_NAMES: Record<ElementType, { normal: string; fast: string; boss: string }> = {
  neutral: { normal: 'Pip Sprout', fast: 'Acorn Dasher', boss: 'Elder Truffle' },
  fire: { normal: 'Ember Imp', fast: 'Spark Fox', boss: 'Cinder King' },
  water: { normal: 'Dew Slime', fast: 'Ripple Frog', boss: 'Tide Leviathan' },
  thunder: { normal: 'Volt Moth', fast: 'Zap Hare', boss: 'Storm Golem' },
  wind: { normal: 'Breeze Puff', fast: 'Gale Swallow', boss: 'Tempest Roc' },
  earth: { normal: 'Moss Beetle', fast: 'Pebble Badger', boss: 'Bramble Titan' },
};

export function buildStageWaves(stage: StageDefinition): WaveDef[] {
  const waves: WaveDef[] = [];
  const stageScale = 1 + (stage.id - 1) * 0.2;

  for (let w = 1; w <= stage.totalWaves; w++) {
    const isBoss = w % 5 === 0;
    const isFast = !isBoss && w % 3 === 0;
    const element: ElementType =
      w === 1 ? 'neutral' : ELEMENT_ROTATION[(w + stage.id - 2) % ELEMENT_ROTATION.length];

    const hpCurve = Math.pow(1.17, w - 1) * 44 * stageScale;
    const count = isBoss ? Math.min(3, 1 + Math.floor(w / 15)) : isFast ? 14 + Math.floor(w * 0.45) : 10 + Math.floor(w * 0.4);
    const hp = Math.round(isBoss ? hpCurve * 6.8 : isFast ? hpCurve * 0.72 : hpCurve);
    const speed = isBoss ? 44 + stage.id * 2 : isFast ? 88 + Math.min(32, w * 0.9) : 62 + Math.min(26, w * 0.7);
    const bounty = Math.round((isBoss ? 55 + w * 4 : 9 + Math.floor(w * 0.85)) * (1 + (stage.id - 1) * 0.06));
    const scoreValue = Math.round(isBoss ? 220 + w * 18 : 22 + w * 4);
    const spawnInterval = isBoss ? 1.6 : isFast ? 0.52 : 0.78;
    const names = CREEP_NAMES[element];
    const label = isBoss ? names.boss : isFast ? names.fast : names.normal;

    waves.push({
      waveNumber: w,
      element,
      count,
      hp,
      speed,
      bounty,
      scoreValue,
      spawnInterval,
      isBoss,
      label,
    });
  }

  return waves;
}

export function getPathTileSet(stage: StageDefinition): Set<string> {
  const set = new Set<string>();
  const pts = stage.waypoints;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dc = Math.sign(b.col - a.col);
    const dr = Math.sign(b.row - a.row);
    let c = a.col;
    let r = a.row;
    set.add(`${c},${r}`);
    while (c !== b.col || r !== b.row) {
      c += dc;
      r += dr;
      set.add(`${c},${r}`);
    }
  }
  return set;
}

export function getStageById(id: number): StageDefinition {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}
