import { CreepKind, ElementType, GridPoint, StageDefinition, WaveDef } from './types';

export const GRID_COLS = 16;
export const GRID_ROWS = 10;
export const TILE_SIZE = 56;
export const CANVAS_WIDTH = GRID_COLS * TILE_SIZE; // 896
export const CANVAS_HEIGHT = GRID_ROWS * TILE_SIZE; // 560

// All 10 Classic Worlds of Mushroom Revolution
export const STAGES: StageDefinition[] = [
  {
    id: 1,
    name: 'World 1 — Meadow Trail',
    subtitle: 'A gentle winding dirt path through the mushroom farm.',
    biome: 'meadow',
    difficulty: 'Gentle',
    startingGold: 420,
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
    name: 'World 2 — Clover Crossing',
    subtitle: 'Intersecting tracks where central Gomphus towers cover dual lanes.',
    biome: 'clover',
    difficulty: 'Gentle',
    startingGold: 440,
    startingLives: 20,
    totalWaves: 30,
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
      { col: 14, row: 8 },
    ],
    decorations: [
      { x: 140, y: 84, kind: 'tree', scale: 1.15, tint: '#4e9453' },
      { x: 140, y: 420, kind: 'pond', scale: 1.0, tint: '#79b8d1' },
      { x: 812, y: 84, kind: 'tree', scale: 1.12, tint: '#5da65e' },
      { x: 812, y: 476, kind: 'tree', scale: 1.1, tint: '#468a4b' },
      { x: 240, y: 495, kind: 'flower', scale: 1, tint: '#ffffff' },
    ],
    palette: {
      grassA: '#98d16e',
      grassB: '#8ec765',
      pathFill: '#ebd7b0',
      pathBorder: '#aa8e5e',
      accent: '#5ea164',
    },
    medalThresholds: { bronze: 3600, silver: 7500, gold: 13000 },
  },
  {
    id: 3,
    name: 'World 3 — Whispering Marsh',
    subtitle: 'Hairpin bends ideal for Slow, Poison, and Splash combos.',
    biome: 'marsh',
    difficulty: 'Classic',
    startingGold: 460,
    startingLives: 20,
    totalWaves: 35,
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
      { x: 308, y: 252, kind: 'rock', scale: 1, tint: '#7c8a7a' },
      { x: 532, y: 308, kind: 'pond', scale: 0.9, tint: '#6ca6a8' },
      { x: 756, y: 196, kind: 'tree', scale: 1.15, tint: '#4c8860' },
    ],
    palette: {
      grassA: '#8ec27e',
      grassB: '#83b874',
      pathFill: '#dccca3',
      pathBorder: '#8d7b56',
      accent: '#538a72',
    },
    medalThresholds: { bronze: 5000, silver: 10500, gold: 17500 },
  },
  {
    id: 4,
    name: 'World 4 — Autumn Orchard',
    subtitle: 'A golden harvest spiral where central clusters shine.',
    biome: 'orchard',
    difficulty: 'Classic',
    startingGold: 480,
    startingLives: 20,
    totalWaves: 40,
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
      { x: 476, y: 140, kind: 'tree', scale: 1.1, tint: '#d4743b' },
      { x: 252, y: 364, kind: 'tree', scale: 1.08, tint: '#e09a3c' },
      { x: 756, y: 308, kind: 'bush', scale: 1.0, tint: '#c86b35' },
    ],
    palette: {
      grassA: '#d4be74',
      grassB: '#c9b269',
      pathFill: '#eeddb8',
      pathBorder: '#a87d4b',
      accent: '#d4743b',
    },
    medalThresholds: { bronze: 6500, silver: 13500, gold: 22000 },
  },
  {
    id: 5,
    name: 'World 5 — Twin Loop Clearing',
    subtitle: 'Figure-eight forest clearing rewarding tight radius planning.',
    biome: 'meadow',
    difficulty: 'Tricky',
    startingGold: 500,
    startingLives: 20,
    totalWaves: 45,
    waypoints: [
      { col: 0, row: 2 },
      { col: 8, row: 2 },
      { col: 8, row: 7 },
      { col: 3, row: 7 },
      { col: 3, row: 4 },
      { col: 13, row: 4 },
      { col: 13, row: 8 },
      { col: 15, row: 8 },
    ],
    blockedTiles: [
      { col: 1, row: 6 },
      { col: 11, row: 1 },
      { col: 10, row: 7 },
    ],
    decorations: [
      { x: 84, y: 364, kind: 'tree', scale: 1.15, tint: '#4da33b' },
      { x: 644, y: 84, kind: 'tree', scale: 1.15, tint: '#479938' },
      { x: 588, y: 420, kind: 'rock', scale: 1.05, tint: '#7f8c7a' },
    ],
    palette: {
      grassA: '#99cf68',
      grassB: '#8fc55f',
      pathFill: '#e8cfa0',
      pathBorder: '#a4824c',
      accent: '#54ad42',
    },
    medalThresholds: { bronze: 8000, silver: 16500, gold: 27000 },
  },
  {
    id: 6,
    name: 'World 6 — Mossy Canyon',
    subtitle: 'Narrow terraced ledges with rocky obstacles along the gorge.',
    biome: 'marsh',
    difficulty: 'Tricky',
    startingGold: 520,
    startingLives: 18,
    totalWaves: 50,
    waypoints: [
      { col: 0, row: 8 },
      { col: 4, row: 8 },
      { col: 4, row: 2 },
      { col: 1, row: 2 },
      { col: 1, row: 5 },
      { col: 9, row: 5 },
      { col: 9, row: 1 },
      { col: 14, row: 1 },
      { col: 14, row: 7 },
      { col: 15, row: 7 },
    ],
    blockedTiles: [
      { col: 6, row: 2 },
      { col: 6, row: 7 },
      { col: 11, row: 4 },
      { col: 11, row: 7 },
    ],
    decorations: [
      { x: 364, y: 140, kind: 'rock', scale: 1.1, tint: '#7c8b85' },
      { x: 364, y: 420, kind: 'tree', scale: 1.12, tint: '#48825a' },
      { x: 644, y: 252, kind: 'rock', scale: 1.05, tint: '#7c8b85' },
      { x: 644, y: 420, kind: 'tree', scale: 1.1, tint: '#48825a' },
    ],
    palette: {
      grassA: '#92be8a',
      grassB: '#87b47f',
      pathFill: '#ded0aa',
      pathBorder: '#8c7a57',
      accent: '#4d8a68',
    },
    medalThresholds: { bronze: 10000, silver: 20500, gold: 34000 },
  },
  {
    id: 7,
    name: 'World 7 — Breeze Plateau',
    subtitle: 'Highland switchbacks where Wind & Sniper towers dominate.',
    biome: 'orchard',
    difficulty: 'Expert',
    startingGold: 540,
    startingLives: 18,
    totalWaves: 55,
    waypoints: [
      { col: 0, row: 1 },
      { col: 13, row: 1 },
      { col: 13, row: 3 },
      { col: 2, row: 3 },
      { col: 2, row: 6 },
      { col: 13, row: 6 },
      { col: 13, row: 8 },
      { col: 0, row: 8 },
    ],
    blockedTiles: [
      { col: 7, row: 2 },
      { col: 7, row: 5 },
      { col: 7, row: 7 },
    ],
    decorations: [
      { x: 420, y: 140, kind: 'tree', scale: 1.05, tint: '#d4743b' },
      { x: 420, y: 308, kind: 'rock', scale: 1.05, tint: '#8b8378' },
      { x: 420, y: 420, kind: 'tree', scale: 1.05, tint: '#e09a3c' },
    ],
    palette: {
      grassA: '#c9bd78',
      grassB: '#beb26d',
      pathFill: '#ece0be',
      pathBorder: '#9e7d4f',
      accent: '#cc8838',
    },
    medalThresholds: { bronze: 12000, silver: 24500, gold: 40000 },
  },
  {
    id: 8,
    name: 'World 8 — Starlight Summit',
    subtitle: 'Crisp alpine ridge demanding strong elemental counters.',
    biome: 'summit',
    difficulty: 'Expert',
    startingGold: 560,
    startingLives: 16,
    totalWaves: 60,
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
      grassA: '#b5cbd8',
      grassB: '#a9c1cf',
      pathFill: '#e6e1d6',
      pathBorder: '#7d8a98',
      accent: '#5c85a6',
    },
    medalThresholds: { bronze: 14500, silver: 29500, gold: 48000 },
  },
  {
    id: 9,
    name: 'World 9 — Thunder Basin',
    subtitle: 'Double-crossing storm ring — master Pure Lv.6 + accessories.',
    biome: 'clover',
    difficulty: 'Master',
    startingGold: 580,
    startingLives: 16,
    totalWaves: 65,
    waypoints: [
      { col: 0, row: 3 },
      { col: 12, row: 3 },
      { col: 12, row: 7 },
      { col: 4, row: 7 },
      { col: 4, row: 1 },
      { col: 9, row: 1 },
      { col: 9, row: 8 },
      { col: 15, row: 8 },
    ],
    blockedTiles: [
      { col: 2, row: 1 },
      { col: 2, row: 8 },
      { col: 14, row: 2 },
      { col: 14, row: 5 },
    ],
    decorations: [
      { x: 140, y: 84, kind: 'tree', scale: 1.12, tint: '#4c8e58' },
      { x: 140, y: 476, kind: 'rock', scale: 1.05, tint: '#758785' },
      { x: 812, y: 140, kind: 'tree', scale: 1.12, tint: '#437e4f' },
      { x: 812, y: 308, kind: 'rock', scale: 1.05, tint: '#758785' },
    ],
    palette: {
      grassA: '#8ec48c',
      grassB: '#83ba81',
      pathFill: '#e5d4b0',
      pathBorder: '#8c7a56',
      accent: '#4a8e64',
    },
    medalThresholds: { bronze: 17000, silver: 35000, gold: 56000 },
  },
  {
    id: 10,
    name: 'World 10 — Grand Farm Finale',
    subtitle: 'The iconic 70-wave ultimate test of every gem combo and charm.',
    biome: 'meadow',
    difficulty: 'Master',
    startingGold: 620,
    startingLives: 15,
    totalWaves: 70,
    waypoints: [
      { col: 0, row: 2 },
      { col: 13, row: 2 },
      { col: 13, row: 5 },
      { col: 3, row: 5 },
      { col: 3, row: 8 },
      { col: 11, row: 8 },
      { col: 11, row: 1 },
      { col: 6, row: 1 },
      { col: 6, row: 9 },
      { col: 15, row: 9 },
    ],
    blockedTiles: [
      { col: 1, row: 7 },
      { col: 14, row: 1 },
      { col: 14, row: 7 },
    ],
    decorations: [
      { x: 84, y: 420, kind: 'tree', scale: 1.18, tint: '#4da33b' },
      { x: 812, y: 84, kind: 'tree', scale: 1.18, tint: '#479938' },
      { x: 812, y: 420, kind: 'tree', scale: 1.12, tint: '#3f8f32' },
    ],
    palette: {
      grassA: '#99d164',
      grassB: '#8ec75a',
      pathFill: '#ead2a4',
      pathBorder: '#a38049',
      accent: '#54ad42',
    },
    medalThresholds: { bronze: 22000, silver: 44000, gold: 72000 },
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
  const stageScale = 1 + (stage.id - 1) * 0.14;

  for (let w = 1; w <= stage.totalWaves; w++) {
    const isBoss = w % 5 === 0;
    // Balanced exponential curve that scales gracefully from Wave 1 all the way to Wave 70
    const hpCurve = Math.pow(1.135, w - 1) * 48 * stageScale;

    if (isBoss) {
      const bossEl = BOSS_ELEMENTS[(Math.floor(w / 5) + stage.id - 2) % BOSS_ELEMENTS.length];
      const count = Math.min(3, 1 + Math.floor(w / 25));
      waves.push({
        waveNumber: w,
        kind: 'purple_boss',
        element: bossEl,
        count,
        hp: Math.round(hpCurve * 6.5),
        speed: 45 + Math.min(18, stage.id * 1.5 + w * 0.15),
        bounty: Math.round((75 + w * 6) * (1 + (stage.id - 1) * 0.05)),
        scoreValue: Math.round(230 + w * 20),
        spawnInterval: 1.65,
        isBoss: true,
        label: w >= 40 ? 'Overlord Boss' : 'Purple Boss',
      });
      continue;
    }

    const tmpl = CLASSIC_WAVE_CYCLE[(w - 1 + (stage.id - 1) * 2) % CLASSIC_WAVE_CYCLE.length];
    const count = Math.max(8, 10 + Math.floor(w * 0.25) + tmpl.countBonus);
    const hp = Math.round(hpCurve * tmpl.hpMult);
    const speed = Math.round((62 + Math.min(30, w * 0.45)) * tmpl.speedMult);
    const bounty = Math.round((14 + Math.floor(w * 1.35)) * (1 + (stage.id - 1) * 0.05));
    const scoreValue = Math.round(24 + w * 4);
    const spawnInterval = tmpl.speedMult > 1.2 ? 0.52 : 0.72;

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
