export type GemColor = 'red' | 'blue' | 'white' | 'yellow' | 'green';

export type ElementType = 'neutral' | 'fire' | 'water' | 'thunder' | 'wind' | 'earth';

export type TargetingMode = 'first' | 'strongest' | 'weakest' | 'closest';

export type MedalType = 'none' | 'bronze' | 'silver' | 'gold';

export type CreepKind =
  | 'egg'
  | 'green_ball'
  | 'snowball'
  | 'crab'
  | 'octopus'
  | 'red_fire'
  | 'blue_fire'
  | 'butterfly'
  | 'yellow_bird'
  | 'rock_golem'
  | 'electric_rod'
  | 'mud_slime'
  | 'purple_boss';

export type ComboId =
  | 'basic'
  | 'pure_red'
  | 'pure_blue'
  | 'pure_white'
  | 'pure_yellow'
  | 'pure_green'
  | 'double_damage'
  | 'slow'
  | 'splash'
  | 'confuse'
  | 'life_plus'
  | 'wealth'
  | 'poison'
  | 'stun'
  | 'geminate'
  | 'machine_gun'
  | 'triple_damage'
  | 'splash_slow'
  | 'big_splash'
  | 'teleport'
  | 'life_steal'
  | 'money_steal'
  | 'splash_poison'
  | 'instant_death'
  | 'plant_bomb'
  | 'sniper';

export type AccessoryId =
  | 'lightning_emblem'
  | 'star_badge'
  | 'angel_wing'
  | 'burning_heart'
  | 'taurus'
  | 'four_leaf_clover'
  | 'angel_doll'
  | 'teardrop'
  | 'golden_bell'
  | 'butcher_knife';

export interface GemRecipe {
  id: ComboId;
  name: string;
  gems: GemColor[];
  tier: 2 | 3;
  element: ElementType;
  shortTag: string;
  description: string;
  accentColor: string;
}

export interface AccessoryDef {
  id: AccessoryId;
  name: string;
  shortEffect: string;
  description: string;
  color: string;
  icon: string;
}

export interface GridPoint {
  col: number;
  row: number;
}

export interface Tower {
  id: string;
  col: number;
  row: number;
  x: number;
  y: number;
  level: number;
  gems: GemColor[];
  accessory: AccessoryId | null;
  targeting: TargetingMode;
  cooldown: number;
  angle: number;
  recoil: number;
  totalInvested: number;
  kills: number;
  damageDealt: number;
}

export interface Creep {
  id: string;
  name: string;
  kind: CreepKind;
  element: ElementType;
  isBoss: boolean;
  maxHp: number;
  hp: number;
  baseSpeed: number;
  bounty: number;
  scoreValue: number;
  radius: number;
  pathIndex: number;
  distanceAlongPath: number;
  x: number;
  y: number;
  slowTimer: number;
  slowFactor: number;
  stunTimer: number;
  confuseTimer: number;
  poisonTimer: number;
  poisonDps: number;
  poisonSourceId: string | null;
  hitFlash: number;
  bobPhase: number;
}

export interface Projectile {
  id: string;
  sourceTowerId: string;
  x: number;
  y: number;
  targetId: string;
  targetX: number;
  targetY: number;
  speed: number;
  damage: number;
  element: ElementType;
  comboId: ComboId;
  pureCount: number;
  accessory: AccessoryId | null;
  color: string;
  radius: number;
  trail: Array<{ x: number; y: number }>;
}

export interface SporeBomb {
  id: string;
  sourceTowerId: string;
  x: number;
  y: number;
  damage: number;
  radius: number;
  element: ElementType;
  pureCount: number;
  accessory: AccessoryId | null;
  fuse: number;
  maxFuse: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'dot' | 'ring' | 'spark' | 'leaf';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface WaveDef {
  waveNumber: number;
  kind: CreepKind;
  element: ElementType;
  count: number;
  hp: number;
  speed: number;
  bounty: number;
  scoreValue: number;
  spawnInterval: number;
  isBoss: boolean;
  label: string;
}

export interface StageDecoration {
  x: number;
  y: number;
  kind: 'tree' | 'flower' | 'rock' | 'pond' | 'bush' | 'stump';
  scale: number;
  tint: string;
}

export interface StageDefinition {
  id: number;
  name: string;
  subtitle: string;
  biome: 'meadow' | 'clover' | 'marsh' | 'orchard' | 'summit';
  difficulty: 'Gentle' | 'Classic' | 'Tricky' | 'Expert' | 'Master';
  startingGold: number;
  startingLives: number;
  totalWaves: number;
  waypoints: GridPoint[];
  blockedTiles: GridPoint[];
  decorations: StageDecoration[];
  palette: {
    grassA: string;
    grassB: string;
    pathFill: string;
    pathBorder: string;
    accent: string;
  };
  medalThresholds: {
    bronze: number;
    silver: number;
    gold: number;
  };
}

export interface RunSnapshot {
  stageId: number;
  wave: number;
  gold: number;
  lives: number;
  maxLives: number;
  score: number;
  kills: number;
  towers: Array<{
    id: string;
    col: number;
    row: number;
    level: number;
    gems: GemColor[];
    accessory: AccessoryId | null;
    targeting: TargetingMode;
    totalInvested: number;
    kills: number;
    damageDealt: number;
  }>;
  accessoryTray: AccessoryId[];
}

export interface StageRecord {
  stageId: number;
  bestScore: number;
  bestWave: number;
  medal: MedalType;
  cleared: boolean;
  updatedAt?: string;
}

export interface PersistentState {
  profile: {
    id: string;
    playerName: string;
    unlockedStage: number;
    totalKills: number;
    totalScore: number;
    soundEnabled: boolean;
  };
  stageRecords: StageRecord[];
  discoveredRecipes: string[];
  activeRun: {
    stageId: number;
    wave: number;
    updatedAt: string;
    state: RunSnapshot;
  } | null;
}
