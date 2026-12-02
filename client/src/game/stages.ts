import { CreepKind, ElementType, GridPoint, StageDefinition, WaveDef } from './types';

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
      { col: 7, row: 4 },
      { col: 1, row: 8 },
    ],
    decorations: [
      { x: 140, y: 312, kind: 'tree', scale: 1.2, tint: '#4da33b' },
      { x: 140, y: 368, kind: 'tree', scale: 1.05, tint: '#3f8f32' },
      { x: 756, y: 368, kind: 'tree', scale: 1.22, tint: '#4da33b' },
      { x: 756, y: 422, kind: 'tree', scale: 1.05, tint: '#3f8f32' },
      { x: 420, y: 252, kind: 'tree', scale: 1.08, tint: '#54ad42' },
      { x: 84, y: 476, kind: 'tree', scale: 1.15, tint: '#479938' },
      { x: 215, y: 60, kind: 'bush', scale: 1.0, tint: '#58b346' },
      { x: 675, y: 60, kind: 'bush', scale: 1.05, tint: '#4ca13c' },
      { x: 430, y: 78, kind: 'flower', scale: 1, tint: '#fde047' },
      { x: 660, y: 500, kind: 'flower', scale: 1, tint: '#fb7185' },
      { x: 310, y: 505, kind: 'flower', scale: 0.9, tint: '#ffffff' },
    ],
    palette: {
      grassA: '#9ed468',
      grassB: '#95cc5f',
      pathFill: '#e8cfa0',
      pathBorder: '#a8844c',
      accent: '#54ad42',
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

interface ClassicWaveTemplate {
  kind: CreepKind;
  element: ElementType;
  label: string;
  speedMult: number;
  hpMult: number;
  countBonus: number;
}

const CLASSIC_WAVE_CYCLE: ClassicWaveTemplate[] = [
  { kind: 'egg', element: 'neutral', label: 'Egg Sprout', speedMult: 1.0, hpMult: 0.95, countBonus: 0 },
  { kind: 'green_ball', element: 'earth', label: 'Green Ball', speedMult: 1.05, hpMult: 1.0, countBonus: 1 },
  { kind: 'snowball', element: 'water', label: 'Snowball', speedMult: 1.15, hpMult: 0.88, countBonus: 2 },
  { kind: 'crab', element: 'water', label: 'Snap Crab', speedMult: 0.95, hpMult: 1.15, countBonus: 0 },
  { kind: 'red_fire', element: 'fire', label: 'Red Fire', speedMult: 1.12, hpMult: 0.96, countBonus: 1 },
  { kind: 'butterfly', element: 'wind', label: 'Flutter Wing', speedMult: 1.32, hpMult: 0.78, countBonus: 3 },
  { kind: 'octopus', element: 'water', label: 'Ink Octopus', speedMult: 0.92, hpMult: 1.18, countBonus: 0 },
  { kind: 'rock_golem', element: 'earth', label: 'Rock Golem', speedMult: 0.82, hpMult: 1.38, countBonus: -2 },
  { kind: 'yellow_bird', element: 'thunder', label: 'Spark Bird', speedMult: 1.35, hpMult: 0.82, countBonus: 2 },
  { kind: 'blue_fire', element: 'water', label: 'Blue Fire', speedMult: 1.16, hpMult: 1.05, countBonus: 1 },
  { kind: 'electric_rod', element: 'thunder', label: 'Electric Rod', speedMult: 1.08, hpMult: 1.15, countBonus: 0 },
  { kind: 'mud_slime', element: 'earth', label: 'Mud Titan', speedMult: 0.85, hpMult: 1.32, countBonus: -1 },
];

const BOSS_ELEMENTS: Exclude<ElementType, 'neutral'>[] = ['earth', 'water', 'fire', 'wind', 'thunder'];

export function buildStageWaves(stage: StageDefinition): WaveDef[] {
  const waves: WaveDef[] = [];
  const stageScale = 1 + (stage.id - 1) * 0.2;

  for (let w = 1; w <= stage.totalWaves; w++) {
    const isBoss = w % 5 === 0;
    const hpCurve = Math.pow(1.17, w - 1) * 44 * stageScale;

    if (isBoss) {
      const bossEl = BOSS_ELEMENTS[(Math.floor(w / 5) + stage.id - 2) % BOSS_ELEMENTS.length];
      const count = Math.min(3, 1 + Math.floor(w / 15));
      waves.push({
        waveNumber: w,
        kind: 'purple_boss',
        element: bossEl,
        count,
        hp: Math.round(hpCurve * 6.8),
        speed: 45 + stage.id * 2,
        bounty: Math.round((55 + w * 4) * (1 + (stage.id - 1) * 0.06)),
        scoreValue: Math.round(230 + w * 18),
        spawnInterval: 1.65,
        isBoss: true,
        label: w >= 20 ? 'Overlord Boss' : 'Purple Boss',
      });
      continue;
    }

    const tmpl = CLASSIC_WAVE_CYCLE[(w - 1 + (stage.id - 1) * 2) % CLASSIC_WAVE_CYCLE.length];
    const count = Math.max(7, 10 + Math.floor(w * 0.38) + tmpl.countBonus);
    const hp = Math.round(hpCurve * tmpl.hpMult);
    const speed = Math.round((62 + Math.min(26, w * 0.72)) * tmpl.speedMult);
    const bounty = Math.round((9 + Math.floor(w * 0.85)) * (1 + (stage.id - 1) * 0.06));
    const scoreValue = Math.round(22 + w * 4);
    const spawnInterval = tmpl.speedMult > 1.2 ? 0.54 : 0.76;

    waves.push({
      waveNumber: w,
      kind: tmpl.kind,
      element: tmpl.element,
      count,
      hp,
      speed,
      bounty,
      scoreValue,
      spawnInterval,
      isBoss: false,
      label: tmpl.label,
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
