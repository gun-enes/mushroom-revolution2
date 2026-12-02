import { CreepKind, ElementType, StageDefinition, WaveDef, WorldPoint } from './types';

export const VIEWPORT_WIDTH = 800;
export const VIEWPORT_HEIGHT = 520;

// Faithful World 1 map matched directly to the original Mushroom Revolution screenshot & minimap:
// Warm sandy island with a freeform curving gravel figure-8 / pretzel trail, tropical palm trees,
// pointed brown & orange mushroom houses, tall standing boulder, 45 waves, and 50 lives.
export const STAGES: StageDefinition[] = [
  {
    id: 1,
    name: 'World 1 — Sandy Island',
    subtitle: 'The classic curving gravel figure-8 trail from Mushroom Revolution.',
    worldWidth: 1180,
    worldHeight: 840,
    initialCamera: { x: 140, y: 0 },
    startingGold: 350,
    startingLives: 50,
    totalWaves: 45,
    pathWidth: 68,
    // Smooth Catmull-Rom control points matching the minimap curve & crossing in the original screenshot:
    // Enters top-center, winds down between the mushroom houses, loops left/down, crosses back up-right
    // into a wide right-side loop, then curves down-right to the red X goal!
    pathControlPoints: [
      { x: 430, y: -18 },
      { x: 438, y: 85 },
      { x: 455, y: 195 },
      { x: 488, y: 295 },
      { x: 425, y: 382 },
      { x: 265, y: 405 },
      { x: 165, y: 495 },
      { x: 175, y: 635 },
      { x: 315, y: 715 },
      { x: 468, y: 645 },
      { x: 525, y: 505 },
      { x: 585, y: 375 },
      { x: 745, y: 325 },
      { x: 925, y: 315 },
      { x: 1035, y: 225 },
      { x: 960, y: 115 },
      { x: 790, y: 118 },
      { x: 670, y: 225 },
      { x: 620, y: 355 },
      { x: 665, y: 495 },
      { x: 790, y: 605 },
      { x: 935, y: 695 },
      { x: 1065, y: 775 },
      { x: 1195, y: 855 },
    ],
    props: [
      // Top-left & top-center mushroom houses framing the entry (safely clear of gravel path)
      { x: 315, y: 108, kind: 'hut_brown', scale: 0.92, collisionRadius: 42 },
      { x: 545, y: 72, kind: 'hut_orange', scale: 0.88, collisionRadius: 38 },
      { x: 580, y: 112, kind: 'hut_brown', scale: 0.94, collisionRadius: 44 },

      // Top-right palm tree grove (clear of upper-right loop)
      { x: 680, y: 42, kind: 'palm', scale: 0.9, collisionRadius: 34 },
      { x: 755, y: 32, kind: 'palm', scale: 0.88, collisionRadius: 34 },
      { x: 1110, y: 70, kind: 'palm', scale: 0.96, collisionRadius: 36 },

      // Left side standing stone boulder + wildflowers (well clear of path)
      { x: 255, y: 300, kind: 'boulder', scale: 0.88, collisionRadius: 36 },
      { x: 250, y: 196, kind: 'flower_mix', scale: 1.0, collisionRadius: 0 },
      { x: 205, y: 240, kind: 'flower_yellow', scale: 1.0, collisionRadius: 0 },

      // Inside right-hand open pocket (below the right-side loop & right of the exit track)
      { x: 822, y: 428, kind: 'hut_brown', scale: 0.94, collisionRadius: 44 },
      { x: 792, y: 492, kind: 'palm', scale: 0.94, collisionRadius: 34 },
      { x: 865, y: 505, kind: 'palm', scale: 0.98, collisionRadius: 36 },
      { x: 945, y: 448, kind: 'palm', scale: 0.95, collisionRadius: 34 },
      { x: 912, y: 535, kind: 'flower_yellow', scale: 0.95, collisionRadius: 0 },
      { x: 965, y: 515, kind: 'flower_yellow', scale: 0.95, collisionRadius: 0 },

      // Inside the lower-left loop center (spacious open sand island)
      { x: 318, y: 562, kind: 'hut_brown', scale: 0.9, collisionRadius: 42 },
      { x: 392, y: 558, kind: 'flower_yellow', scale: 0.95, collisionRadius: 0 },

      // Inside the upper-right loop center
      { x: 855, y: 215, kind: 'palm', scale: 0.92, collisionRadius: 34 },
      { x: 915, y: 222, kind: 'flower_mix', scale: 1.0, collisionRadius: 0 },

      // Outer island perimeter props
      { x: 165, y: 80, kind: 'boulder', scale: 0.92, collisionRadius: 36 },
      { x: 78, y: 255, kind: 'palm', scale: 1.0, collisionRadius: 36 },
      { x: 78, y: 735, kind: 'palm', scale: 0.95, collisionRadius: 36 },
      { x: 565, y: 745, kind: 'palm', scale: 1.0, collisionRadius: 36 },
      { x: 645, y: 765, kind: 'hut_orange', scale: 0.9, collisionRadius: 40 },
      { x: 1065, y: 430, kind: 'boulder', scale: 0.9, collisionRadius: 36 },
      { x: 1110, y: 540, kind: 'palm', scale: 0.96, collisionRadius: 36 },
      { x: 1115, y: 660, kind: 'hut_brown', scale: 0.92, collisionRadius: 42 },
    ],
    medalThresholds: { bronze: 5000, silver: 12000, gold: 22000 },
  },
];

// Smooth Catmull-Rom spline sampler -> dense list of WorldPoints
export function sampleSplinePath(points: WorldPoint[], segmentsPerSpan = 20): WorldPoint[] {
  if (points.length < 2) return [...points];
  const sampled: WorldPoint[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    for (let s = 0; s < segmentsPerSpan; s++) {
      const t = s / segmentsPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;

      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);

      sampled.push({ x, y });
    }
  }
  sampled.push(points[points.length - 1]);
  return sampled;
}

interface ClassicWaveTemplate {
  kind: CreepKind;
  element: ElementType;
  label: string;
  speedMult: number;
  hpMult: number;
  countBonus: number;
}

const WAVE_CYCLE: ClassicWaveTemplate[] = [
  { kind: 'blue_fire', element: 'water', label: 'Blue Fire', speedMult: 1.0, hpMult: 0.92, countBonus: 0 },
  { kind: 'earth_ball', element: 'earth', label: 'Moss Ball', speedMult: 0.95, hpMult: 1.08, countBonus: 0 },
  { kind: 'blue_fire', element: 'water', label: 'Blue Flame', speedMult: 1.06, hpMult: 1.0, countBonus: 2 },
  { kind: 'red_fire', element: 'fire', label: 'Red Fire', speedMult: 1.12, hpMult: 0.98, countBonus: 1 },
  { kind: 'wind_puff', element: 'wind', label: 'Breeze Puff', speedMult: 1.24, hpMult: 0.85, countBonus: 3 },
  { kind: 'thunder_bird', element: 'thunder', label: 'Spark Bird', speedMult: 1.28, hpMult: 0.88, countBonus: 2 },
];

const BOSS_ELEMENTS: Exclude<ElementType, 'neutral'>[] = ['water', 'earth', 'fire', 'wind', 'thunder'];

export function buildStageWaves(stage: StageDefinition): WaveDef[] {
  const waves: WaveDef[] = [];

  for (let w = 1; w <= stage.totalWaves; w++) {
    const isBoss = w % 5 === 0;
    const hpCurve = Math.pow(1.145, w - 1) * 46;

    if (isBoss) {
      const bossEl = BOSS_ELEMENTS[(Math.floor(w / 5) - 1) % BOSS_ELEMENTS.length];
      const count = Math.min(3, 1 + Math.floor(w / 20));
      waves.push({
        waveNumber: w,
        kind: 'purple_boss',
        element: bossEl,
        count,
        hp: Math.round(hpCurve * 6.4),
        speed: 48 + Math.min(18, w * 0.25),
        bounty: Math.round(70 + w * 6),
        scoreValue: Math.round(240 + w * 22),
        spawnInterval: 1.7,
        isBoss: true,
        label: w >= 30 ? 'Overlord Boss' : 'Boss Monster',
      });
      continue;
    }

    const tmpl = WAVE_CYCLE[(w - 1) % WAVE_CYCLE.length];
    const count = Math.max(8, 10 + Math.floor(w * 0.28) + tmpl.countBonus);
    const hp = Math.round(hpCurve * tmpl.hpMult);
    const speed = Math.round((64 + Math.min(28, w * 0.5)) * tmpl.speedMult);
    const bounty = Math.round(13 + Math.floor(w * 1.25));
    const scoreValue = Math.round(28 + w * 5);
    const spawnInterval = tmpl.speedMult > 1.2 ? 0.56 : 0.78;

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

export function getStageById(id: number): StageDefinition {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}
