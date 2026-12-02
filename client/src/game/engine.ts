import { ACCESSORIES, rollAccessoryChoices } from './accessories';
import { ELEMENT_COLORS, GEM_META, getElementMultiplier } from './elements';
import { resolveTowerBuild } from './recipes';
import { getCreepSpriteKey } from './sprites';
import { buildStageWaves, sampleSplinePath, VIEWPORT_HEIGHT, VIEWPORT_WIDTH } from './stages';
import {
  AccessoryDef,
  AccessoryId,
  Creep,
  FloatingText,
  GemColor,
  MedalType,
  Particle,
  Projectile,
  RunSnapshot,
  SporeBomb,
  StageDefinition,
  TargetingMode,
  Tower,
  WaveDef,
  WorldPoint,
} from './types';

export const BASE_TOWER_COST = 100;

export interface ComputedTowerStats {
  minDamage: number;
  maxDamage: number;
  range: number;
  fireRate: number;
  maxSlots: number;
  maxLevel: number;
  upgradeCost: number | null;
  sellValue: number;
}

export interface EngineCallbacks {
  onHudChange: () => void;
  onSound: (
    event:
      | 'place'
      | 'gem'
      | 'upgrade'
      | 'shoot'
      | 'hit'
      | 'kill'
      | 'bomb'
      | 'wave'
      | 'accessory'
      | 'victory'
      | 'defeat'
      | 'life_lost'
  ) => void;
  onRecipeDiscovered: (recipeId: string) => void;
  onAccessoryMilestone: (choices: AccessoryDef[], waveCleared: number) => void;
  onStageEnd: (result: { cleared: boolean; score: number; wave: number; kills: number; medal: MedalType }) => void;
  onAutoSave: (snapshot: RunSnapshot) => void;
}

interface PathSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  length: number;
  startDist: number;
}

let idCounter = 1;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${idCounter}`;
}

function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export class GameEngine {
  public readonly stage: StageDefinition;
  public readonly waves: WaveDef[];
  public readonly sampledPath: WorldPoint[];
  public readonly pathSegments: PathSegment[];
  public readonly totalPathLength: number;

  public gold: number;
  public lives: number;
  public maxLives: number;
  public score = 0;
  public kills = 0;
  public currentWave = 0;
  public waveActive = false;
  public nextWaveCountdown = 15; // Counts down automatically like original MR1 ("NEXT WAVE 41 SEC.")
  public speedMultiplier: 1 | 2 = 1;
  public paused = false;
  public finished = false;

  public cameraX: number;
  public cameraY: number;

  public gemInventory: Record<GemColor, number> = {
    red: 0,
    blue: 0,
    white: 0,
    yellow: 0,
    green: 0,
  };

  public towers: Tower[] = [];
  public creeps: Creep[] = [];
  public projectiles: Projectile[] = [];
  public bombs: SporeBomb[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public accessoryTray: AccessoryId[] = [];

  public selectedTowerId: string | null = null;
  public placingTower = false;
  public pendingGemColor: GemColor | null = null;
  public pendingAccessoryId: AccessoryId | null = null;
  public hoverWorld: WorldPoint | null = null;

  public time = 0;

  private spawnQueue: WaveDef | null = null;
  private spawnRemaining = 0;
  private spawnTimer = 0;
  private hudSyncTimer = 0;
  private callbacks: EngineCallbacks;

  constructor(stage: StageDefinition, callbacks: EngineCallbacks, snapshot?: RunSnapshot) {
    this.stage = stage;
    this.callbacks = callbacks;
    this.waves = buildStageWaves(stage);
    this.sampledPath = sampleSplinePath(stage.pathControlPoints, 20);

    this.pathSegments = [];
    let accDist = 0;
    for (let i = 0; i < this.sampledPath.length - 1; i++) {
      const a = this.sampledPath[i];
      const b = this.sampledPath[i + 1];
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      this.pathSegments.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, length, startDist: accDist });
      accDist += length;
    }
    this.totalPathLength = accDist;

    this.gold = stage.startingGold;
    this.lives = stage.startingLives;
    this.maxLives = stage.startingLives;
    this.cameraX = stage.initialCamera.x;
    this.cameraY = stage.initialCamera.y;
    this.clampCamera();

    if (snapshot && snapshot.stageId === stage.id) {
      this.importSnapshot(snapshot);
    }
  }

  public clampCamera(): void {
    const maxX = Math.max(0, this.stage.worldWidth - VIEWPORT_WIDTH);
    const maxY = Math.max(0, this.stage.worldHeight - VIEWPORT_HEIGHT);
    this.cameraX = Math.max(0, Math.min(maxX, this.cameraX));
    this.cameraY = Math.max(0, Math.min(maxY, this.cameraY));
  }

  public panCamera(dx: number, dy: number): void {
    this.cameraX += dx;
    this.cameraY += dy;
    this.clampCamera();
  }

  public centerCameraOn(worldX: number, worldY: number): void {
    this.cameraX = worldX - VIEWPORT_WIDTH / 2;
    this.cameraY = worldY - VIEWPORT_HEIGHT / 2;
    this.clampCamera();
  }

  public exportSnapshot(): RunSnapshot {
    return {
      stageId: this.stage.id,
      wave: this.currentWave,
      gold: this.gold,
      lives: this.lives,
      maxLives: this.maxLives,
      score: this.score,
      kills: this.kills,
      gemInventory: { ...this.gemInventory },
      towers: this.towers.map((t) => ({
        id: t.id,
        x: t.x,
        y: t.y,
        level: t.level,
        gems: [...t.gems],
        accessory: t.accessory,
        targeting: t.targeting,
        totalInvested: t.totalInvested,
        kills: t.kills,
        damageDealt: t.damageDealt,
      })),
      accessoryTray: [...this.accessoryTray],
    };
  }

  public importSnapshot(snap: RunSnapshot): void {
    this.currentWave = snap.wave;
    this.gold = snap.gold;
    this.lives = snap.lives;
    this.maxLives = snap.maxLives;
    this.score = snap.score;
    this.kills = snap.kills;
    if (snap.gemInventory) {
      this.gemInventory = { ...this.gemInventory, ...snap.gemInventory };
    }
    this.accessoryTray = [...(snap.accessoryTray || [])];
    this.towers = (snap.towers || [])
      .filter((t) => typeof t.x === 'number' && typeof t.y === 'number')
      .map((t) => ({
        ...t,
        cooldown: 0,
        angle: 0,
        recoil: 0,
      }));
  }

  public getPointAtDistance(dist: number): WorldPoint {
    const clamped = Math.max(0, Math.min(this.totalPathLength, dist));
    for (let i = 0; i < this.pathSegments.length; i++) {
      const seg = this.pathSegments[i];
      if (clamped <= seg.startDist + seg.length || i === this.pathSegments.length - 1) {
        const t = seg.length > 0 ? (clamped - seg.startDist) / seg.length : 0;
        return {
          x: seg.x1 + (seg.x2 - seg.x1) * t,
          y: seg.y1 + (seg.y2 - seg.y1) * t,
        };
      }
    }
    const last = this.pathSegments[this.pathSegments.length - 1];
    return { x: last.x2, y: last.y2 };
  }

  public distanceToPath(x: number, y: number): number {
    let minD = Infinity;
    for (let i = 0; i < this.pathSegments.length; i++) {
      const s = this.pathSegments[i];
      const d = pointToSegmentDist(x, y, s.x1, s.y1, s.x2, s.y2);
      if (d < minD) minD = d;
    }
    return minD;
  }

  public canPlaceTowerAt(x: number, y: number): boolean {
    const margin = 32;
    if (
      x < margin ||
      x > this.stage.worldWidth - margin ||
      y < margin ||
      y > this.stage.worldHeight - margin
    ) {
      return false;
    }
    if (this.distanceToPath(x, y) < this.stage.pathWidth * 0.56) {
      return false;
    }
    for (const t of this.towers) {
      if (Math.hypot(t.x - x, t.y - y) < 42) return false;
    }
    for (const p of this.stage.props) {
      if (p.collisionRadius > 0 && Math.hypot(p.x - x, p.y - y) < p.collisionRadius + 16) {
        return false;
      }
    }
    return true;
  }

  public getTowerAt(worldX: number, worldY: number): Tower | undefined {
    let closest: Tower | undefined;
    let bestD = 30;
    for (const t of this.towers) {
      const d = Math.hypot(t.x - worldX, t.y - worldY);
      if (d < bestD) {
        bestD = d;
        closest = t;
      }
    }
    return closest;
  }

  public getSelectedTower(): Tower | null {
    if (!this.selectedTowerId) return null;
    return this.towers.find((t) => t.id === this.selectedTowerId) || null;
  }

  public getEnemiesRemaining(): number {
    return this.spawnRemaining + this.creeps.length;
  }

  public getTowerStats(tower: Tower): ComputedTowerStats {
    const build = resolveTowerBuild(tower.gems);
    const maxSlots = Math.min(3, tower.level);
    const maxLevel = build.maxLevel;

    const levelMult = Math.pow(1.5, tower.level - 1);
    const gemBonus =
      1 + tower.gems.length * 0.18 + (build.isPure && build.pureCount >= 2 ? build.pureCount * 0.14 : 0);
    let minDamage = Math.round(14 * levelMult * gemBonus);
    let maxDamage = Math.round(20 * levelMult * gemBonus);
    let range = 132 + (tower.level - 1) * 14 + tower.gems.length * 7;
    let fireRate = 1.08 + (tower.level - 1) * 0.08;

    if (build.comboId === 'machine_gun') {
      fireRate *= 2.25;
      minDamage = Math.round(minDamage * 0.62);
      maxDamage = Math.round(maxDamage * 0.65);
    } else if (build.comboId === 'sniper') {
      range = Math.round(range * 1.75);
      minDamage = Math.round(minDamage * 1.45);
      maxDamage = Math.round(maxDamage * 1.45);
      fireRate *= 0.82;
    } else if (build.comboId === 'geminate') {
      minDamage = Math.round(minDamage * 0.72);
      maxDamage = Math.round(maxDamage * 0.72);
    } else if (build.comboId === 'big_splash') {
      fireRate *= 0.88;
    }

    if (tower.accessory === 'angel_wing') range = Math.round(range * 1.15);
    if (tower.accessory === 'burning_heart') fireRate *= 1.15;
    if (tower.accessory === 'taurus') maxDamage = Math.round(maxDamage * 1.15);

    let upgradeCost: number | null = null;
    if (tower.level < maxLevel) {
      const levelCosts = [150, 320, 700, 1500, 3600];
      const rawCost = levelCosts[Math.min(levelCosts.length - 1, tower.level - 1)];
      upgradeCost = tower.accessory === 'star_badge' ? Math.round(rawCost * 0.8) : rawCost;
    }

    return {
      minDamage,
      maxDamage,
      range,
      fireRate,
      maxSlots,
      maxLevel,
      upgradeCost,
      sellValue: Math.round(tower.totalInvested * 0.75),
    };
  }

  public placeTower(worldX: number, worldY: number): Tower | null {
    if (this.finished || this.gold < BASE_TOWER_COST || !this.canPlaceTowerAt(worldX, worldY)) {
      return null;
    }
    this.gold -= BASE_TOWER_COST;
    const tower: Tower = {
      id: nextId('gomphus'),
      x: Math.round(worldX),
      y: Math.round(worldY),
      level: 1,
      gems: [],
      accessory: null,
      targeting: 'first',
      cooldown: 0,
      angle: 0,
      recoil: 0,
      totalInvested: BASE_TOWER_COST,
      kills: 0,
      damageDealt: 0,
    };
    this.towers.push(tower);
    this.selectedTowerId = tower.id;
    this.placingTower = false;
    this.spawnBurst(tower.x, tower.y, '#d6c198', 10);
    this.callbacks.onSound('place');
    this.callbacks.onHudChange();
    return tower;
  }

  public buyGem(color: GemColor): boolean {
    const cost = GEM_META[color].cost;
    if (this.finished || this.gold < cost) return false;
    this.gold -= cost;
    this.gemInventory[color] += 1;
    this.callbacks.onSound('gem');
    this.callbacks.onHudChange();
    return true;
  }

  public upgradeTower(towerId: string): boolean {
    const tower = this.towers.find((t) => t.id === towerId);
    if (!tower) return false;
    const stats = this.getTowerStats(tower);
    if (stats.upgradeCost === null || this.gold < stats.upgradeCost) return false;

    this.gold -= stats.upgradeCost;
    tower.totalInvested += stats.upgradeCost;
    tower.level += 1;
    this.spawnBurst(tower.x, tower.y, '#fbbf24', 14);
    this.addFloatingText(tower.x, tower.y - 28, `LV.${tower.level}!`, '#fde047', 1.15);
    this.callbacks.onSound('upgrade');
    this.callbacks.onHudChange();
    return true;
  }

  public socketGem(towerId: string, color: GemColor, allowDirectPurchase = false): boolean {
    const tower = this.towers.find((t) => t.id === towerId);
    if (!tower) return false;
    const stats = this.getTowerStats(tower);
    if (tower.gems.length >= stats.maxSlots) return false;

    const meta = GEM_META[color];
    if (this.gemInventory[color] > 0) {
      this.gemInventory[color] -= 1;
      tower.totalInvested += meta.cost;
    } else if (allowDirectPurchase && this.gold >= meta.cost) {
      this.gold -= meta.cost;
      tower.totalInvested += meta.cost;
    } else {
      return false;
    }

    tower.gems.push(color);
    const build = resolveTowerBuild(tower.gems);
    if (tower.level > build.maxLevel) tower.level = build.maxLevel;
    if (build.recipeIdForCodex) this.callbacks.onRecipeDiscovered(build.recipeIdForCodex);

    this.pendingGemColor = null;
    this.spawnBurst(tower.x, tower.y, meta.hex, 16);
    this.addFloatingText(tower.x, tower.y - 28, build.name, build.accentColor, 1.05);
    this.callbacks.onSound('gem');
    this.callbacks.onHudChange();
    return true;
  }

  public equipAccessory(towerId: string, accessoryId: AccessoryId): boolean {
    const tower = this.towers.find((t) => t.id === towerId);
    if (!tower || tower.accessory !== null) return false;
    const idx = this.accessoryTray.indexOf(accessoryId);
    if (idx === -1) return false;

    this.accessoryTray.splice(idx, 1);
    tower.accessory = accessoryId;
    this.pendingAccessoryId = null;
    const def = ACCESSORIES[accessoryId];
    this.spawnBurst(tower.x, tower.y, def.color, 18);
    this.addFloatingText(tower.x, tower.y - 28, `${def.icon} ${def.name}`, def.color, 1.05);
    this.callbacks.onSound('accessory');
    this.callbacks.onHudChange();
    return true;
  }

  public addAccessoryToTray(accessoryId: AccessoryId): void {
    this.accessoryTray.push(accessoryId);
    this.callbacks.onSound('accessory');
    this.callbacks.onHudChange();
  }

  public setTowerTargeting(towerId: string, mode: TargetingMode): void {
    const tower = this.towers.find((t) => t.id === towerId);
    if (!tower) return;
    tower.targeting = mode;
    this.callbacks.onHudChange();
  }

  public sellTower(towerId: string): boolean {
    const idx = this.towers.findIndex((t) => t.id === towerId);
    if (idx === -1) return false;
    const tower = this.towers[idx];
    const stats = this.getTowerStats(tower);
    this.gold += stats.sellValue;
    this.towers.splice(idx, 1);
    if (this.selectedTowerId === towerId) this.selectedTowerId = null;
    this.spawnBurst(tower.x, tower.y, '#f59e0b', 12);
    this.addFloatingText(tower.x, tower.y - 16, `+$${stats.sellValue}`, '#fde047', 1.0);
    this.callbacks.onHudChange();
    return true;
  }

  public startNextWave(): boolean {
    if (this.finished || this.currentWave >= this.stage.totalWaves) return false;
    if (this.waveActive && this.spawnRemaining > 0) return false;

    this.currentWave += 1;
    const waveDef = this.waves[this.currentWave - 1];
    this.spawnQueue = waveDef;
    this.spawnRemaining = waveDef.count;
    this.spawnTimer = 0.05;
    this.waveActive = true;
    this.nextWaveCountdown = 45;
    this.callbacks.onSound('wave');
    this.callbacks.onHudChange();
    return true;
  }

  public getNextWavePreview(): WaveDef | null {
    if (this.currentWave >= this.waves.length) return null;
    return this.waves[this.currentWave];
  }

  public computeMedal(): MedalType {
    const t = this.stage.medalThresholds;
    if (this.score >= t.gold) return 'gold';
    if (this.score >= t.silver) return 'silver';
    if (this.score >= t.bronze) return 'bronze';
    return 'none';
  }

  public update(rawDt: number): void {
    if (this.paused || this.finished) return;
    const dt = Math.min(rawDt, 0.05) * this.speedMultiplier;
    this.time += dt;

    // Auto wave countdown timer (matches original "NEXT WAVE 41 SEC.")
    if (this.currentWave < this.stage.totalWaves && this.spawnRemaining <= 0) {
      this.nextWaveCountdown -= dt;
      if (this.nextWaveCountdown <= 0) {
        this.startNextWave();
      }
    }

    // 1. Spawning
    if (this.waveActive && this.spawnQueue && this.spawnRemaining > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnCreep(this.spawnQueue);
        this.spawnRemaining -= 1;
        this.spawnTimer = this.spawnQueue.spawnInterval;
      }
    }

    // 2. Update creeps
    for (let i = this.creeps.length - 1; i >= 0; i--) {
      const creep = this.creeps[i];
      creep.bobPhase += dt * 7;
      if (creep.hitFlash > 0) creep.hitFlash = Math.max(0, creep.hitFlash - dt * 5);

      if (creep.slowTimer > 0) {
        creep.slowTimer -= dt;
        if (creep.slowTimer <= 0) creep.slowFactor = 1;
      }
      if (creep.stunTimer > 0) creep.stunTimer -= dt;
      if (creep.confuseTimer > 0) creep.confuseTimer -= dt;

      // Subtle translucent ghost puff trail behind moving creeps (like the original screenshot!)
      creep.trailTimer -= dt;
      if (creep.trailTimer <= 0) {
        creep.trailTimer = 0.32;
        this.particles.push({
          x: creep.x + (Math.random() - 0.5) * 10,
          y: creep.y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 14,
          vy: -12 - Math.random() * 10,
          life: 0.55,
          maxLife: 0.55,
          size: creep.isBoss ? 18 : 13,
          color: ELEMENT_COLORS[creep.element],
          kind: 'ghost',
          spriteKey: getCreepSpriteKey(creep.kind),
        });
      }

      if (creep.poisonTimer > 0) {
        creep.poisonTimer -= dt;
        creep.hp -= creep.poisonDps * dt;
        if (Math.random() < dt * 4) {
          this.particles.push({
            x: creep.x + (Math.random() - 0.5) * 14,
            y: creep.y - 6,
            vx: (Math.random() - 0.5) * 12,
            vy: -18 - Math.random() * 14,
            life: 0.45,
            maxLife: 0.45,
            size: 3.5,
            color: '#a855f7',
            kind: 'dot',
          });
        }
        if (creep.hp <= 0) {
          const src = creep.poisonSourceId
            ? this.towers.find((t) => t.id === creep.poisonSourceId) || null
            : null;
          this.handleCreepKilled(creep, src);
          this.creeps.splice(i, 1);
          continue;
        }
      }

      if (creep.stunTimer <= 0) {
        const dir = creep.confuseTimer > 0 ? -0.65 : 1;
        const moveSpeed = creep.baseSpeed * creep.slowFactor * dir;
        creep.distanceAlongPath = Math.max(0, creep.distanceAlongPath + moveSpeed * dt);
        const pos = this.getPointAtDistance(creep.distanceAlongPath);
        creep.x = pos.x;
        creep.y = pos.y;
      }

      if (creep.distanceAlongPath >= this.totalPathLength) {
        const lifeLoss = creep.isBoss ? 3 : 1;
        this.lives = Math.max(0, this.lives - lifeLoss);
        this.creeps.splice(i, 1);
        this.callbacks.onSound('life_lost');
        this.addFloatingText(creep.x - 10, creep.y - 10, `-${lifeLoss} ♥`, '#ef4444', 1.2);
        this.callbacks.onHudChange();

        if (this.lives <= 0) {
          this.finishStage(false);
          return;
        }
      }
    }

    // 3. Towers firing
    for (const tower of this.towers) {
      if (tower.recoil > 0) tower.recoil = Math.max(0, tower.recoil - dt * 6);
      if (tower.cooldown > 0) tower.cooldown -= dt;
      if (tower.cooldown <= 0) {
        const stats = this.getTowerStats(tower);
        const target = this.pickTarget(tower, stats.range);
        if (target) {
          this.fireTower(tower, stats, target);
          tower.cooldown = 1 / stats.fireRate;
        }
      }
    }

    // 4. Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      const target = this.creeps.find((c) => c.id === proj.targetId);
      if (target) {
        proj.targetX = target.x;
        proj.targetY = target.y;
      }
      const dx = proj.targetX - proj.x;
      const dy = proj.targetY - proj.y;
      const dist = Math.hypot(dx, dy);
      const step = proj.speed * dt;

      proj.trail.push({ x: proj.x, y: proj.y });
      if (proj.trail.length > 6) proj.trail.shift();

      if (dist <= step + 8) {
        this.resolveProjectileHit(proj, target || null);
        this.projectiles.splice(i, 1);
      } else {
        proj.x += (dx / dist) * step;
        proj.y += (dy / dist) * step;
      }
    }

    // 5. Spore bombs
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const bomb = this.bombs[i];
      bomb.fuse -= dt;
      if (bomb.fuse <= 0) {
        this.detonateBomb(bomb);
        this.bombs.splice(i, 1);
      }
    }

    // 6. Particles & floating text
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'ring') p.size += dt * 115;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // 7. Wave cleared check
    if (this.waveActive && this.spawnRemaining <= 0 && this.creeps.length === 0) {
      this.waveActive = false;
      const waveBonus = 25 + this.currentWave * 5;
      this.gold += waveBonus;
      this.score += this.currentWave * 40;
      this.nextWaveCountdown = Math.min(this.nextWaveCountdown, 18);

      if (this.currentWave >= this.stage.totalWaves) {
        this.finishStage(true);
        return;
      }

      if (this.currentWave % 5 === 0) {
        const choices = rollAccessoryChoices(3);
        this.paused = true;
        this.callbacks.onAccessoryMilestone(choices, this.currentWave);
      }

      this.callbacks.onAutoSave(this.exportSnapshot());
      this.callbacks.onHudChange();
    }

    this.hudSyncTimer += rawDt;
    if (this.hudSyncTimer >= 0.25) {
      this.hudSyncTimer = 0;
      this.callbacks.onHudChange();
    }
  }

  private spawnCreep(wave: WaveDef): void {
    const start = this.getPointAtDistance(0);
    this.creeps.push({
      id: nextId('creep'),
      name: wave.label,
      kind: wave.kind,
      element: wave.element,
      isBoss: wave.isBoss,
      maxHp: wave.hp,
      hp: wave.hp,
      baseSpeed: wave.speed,
      bounty: wave.bounty,
      scoreValue: wave.scoreValue,
      radius: wave.isBoss ? 22 : 16,
      distanceAlongPath: 0,
      x: start.x,
      y: start.y,
      slowTimer: 0,
      slowFactor: 1,
      stunTimer: 0,
      confuseTimer: 0,
      poisonTimer: 0,
      poisonDps: 0,
      poisonSourceId: null,
      hitFlash: 0,
      bobPhase: Math.random() * Math.PI * 2,
      trailTimer: 0.2,
    });
  }

  private pickTarget(tower: Tower, range: number): Creep | null {
    const inRange = this.creeps.filter((c) => Math.hypot(c.x - tower.x, c.y - tower.y) <= range);
    if (inRange.length === 0) return null;
    if (tower.targeting === 'first') {
      return inRange.reduce((best, c) => (c.distanceAlongPath > best.distanceAlongPath ? c : best));
    }
    if (tower.targeting === 'strongest') {
      return inRange.reduce((best, c) => (c.hp > best.hp ? c : best));
    }
    if (tower.targeting === 'weakest') {
      return inRange.reduce((best, c) => (c.hp < best.hp ? c : best));
    }
    return inRange.reduce((best, c) =>
      Math.hypot(c.x - tower.x, c.y - tower.y) < Math.hypot(best.x - tower.x, best.y - tower.y) ? c : best
    );
  }

  private fireTower(tower: Tower, stats: ComputedTowerStats, target: Creep): void {
    const build = resolveTowerBuild(tower.gems);
    tower.angle = Math.atan2(target.y - tower.y, target.x - tower.x);
    tower.recoil = 1;

    if (build.comboId === 'plant_bomb') {
      const dmg = Math.round((stats.minDamage + stats.maxDamage) * 0.9);
      this.bombs.push({
        id: nextId('bomb'),
        sourceTowerId: tower.id,
        x: target.x + (Math.random() - 0.5) * 14,
        y: target.y + (Math.random() - 0.5) * 14,
        damage: dmg,
        radius: 82,
        element: build.element,
        pureCount: build.pureCount,
        accessory: tower.accessory,
        fuse: 1.05,
        maxFuse: 1.05,
      });
      this.callbacks.onSound('shoot');
      return;
    }

    const rollBaseDamage = (): number => {
      const cloverBonus = tower.accessory === 'four_leaf_clover' ? 0.04 : 0;
      if (tower.accessory === 'lightning_emblem' && Math.random() < 0.1 + cloverBonus) {
        return Math.round(stats.maxDamage * 1.35);
      }
      return Math.round(stats.minDamage + Math.random() * (stats.maxDamage - stats.minDamage));
    };

    const shots = build.comboId === 'geminate' ? 2 : 1;
    for (let s = 0; s < shots; s++) {
      const offset = shots === 2 ? (s === 0 ? -7 : 7) : 0;
      const perpX = -Math.sin(tower.angle) * offset;
      const perpY = Math.cos(tower.angle) * offset;

      this.projectiles.push({
        id: nextId('proj'),
        sourceTowerId: tower.id,
        x: tower.x + perpX,
        y: tower.y - 6 + perpY,
        targetId: target.id,
        targetX: target.x,
        targetY: target.y,
        speed: build.comboId === 'sniper' ? 700 : build.comboId === 'machine_gun' ? 500 : 410,
        damage: rollBaseDamage(),
        element: build.element,
        comboId: build.comboId,
        pureCount: build.pureCount,
        accessory: tower.accessory,
        color: build.accentColor || ELEMENT_COLORS[build.element],
        radius: build.comboId === 'big_splash' ? 7 : build.comboId === 'machine_gun' ? 4 : 5.5,
        trail: [],
      });
    }
    this.callbacks.onSound('shoot');
  }

  private resolveProjectileHit(proj: Projectile, directTarget: Creep | null): void {
    const tower = this.towers.find((t) => t.id === proj.sourceTowerId) || null;
    const cloverBonus = proj.accessory === 'four_leaf_clover' ? 0.04 : 0;
    const bellBonus = proj.accessory === 'golden_bell' ? 2.0 : 0;
    const hasTeardrop = proj.accessory === 'teardrop';

    const hitX = directTarget ? directTarget.x : proj.targetX;
    const hitY = directTarget ? directTarget.y : proj.targetY;

    if (proj.comboId === 'splash' || proj.comboId === 'big_splash') {
      const splashRadius = proj.comboId === 'big_splash' ? 110 : 70;
      const splashRatio = proj.comboId === 'big_splash' ? 0.8 : 0.65;
      this.particles.push({ x: hitX, y: hitY, vx: 0, vy: 0, life: 0.28, maxLife: 0.28, size: 16, color: proj.color, kind: 'ring' });
      for (let i = this.creeps.length - 1; i >= 0; i--) {
        const c = this.creeps[i];
        if (Math.hypot(c.x - hitX, c.y - hitY) <= splashRadius) {
          const mult = c.id === directTarget?.id ? 1.0 : splashRatio;
          this.applyDamageToCreep(c, proj.damage * mult, proj.element, proj.pureCount, hasTeardrop, proj.accessory, cloverBonus, tower);
        }
      }
      this.callbacks.onSound('hit');
      return;
    }

    if (!directTarget || !this.creeps.includes(directTarget)) return;

    let dmg = proj.damage;
    if (proj.comboId === 'double_damage' && Math.random() < 0.26 + cloverBonus) {
      dmg *= 2;
      this.addFloatingText(directTarget.x, directTarget.y - 20, '2x!', '#fb923c', 1.15);
    } else if (proj.comboId === 'triple_damage' && Math.random() < 0.26 + cloverBonus) {
      dmg *= 3;
      this.addFloatingText(directTarget.x, directTarget.y - 22, '3x!', '#ef4444', 1.3);
    }
    if (proj.comboId === 'life_steal') dmg += Math.round(directTarget.hp * 0.07);
    if (proj.comboId === 'money_steal') {
      const stolen = 2 + Math.floor(Math.random() * 4);
      this.gold += stolen;
      this.addFloatingText(directTarget.x, directTarget.y - 18, `+$${stolen}`, '#fde047', 0.9);
    }
    if (proj.comboId === 'instant_death' && Math.random() < 0.09 + cloverBonus) {
      if (directTarget.isBoss) {
        dmg += Math.round(directTarget.maxHp * 0.14);
        this.addFloatingText(directTarget.x, directTarget.y - 24, 'REAP!', '#cbd5e1', 1.2);
      } else {
        dmg = directTarget.hp + 9999;
        this.addFloatingText(directTarget.x, directTarget.y - 24, 'INSTANT!', '#ffffff', 1.2);
      }
    }

    if (proj.comboId === 'slow') {
      directTarget.slowFactor = Math.min(directTarget.slowFactor, 0.62);
      directTarget.slowTimer = Math.max(directTarget.slowTimer, 3.2 + bellBonus);
    } else if (proj.comboId === 'splash_slow') {
      this.particles.push({ x: hitX, y: hitY, vx: 0, vy: 0, life: 0.28, maxLife: 0.28, size: 16, color: '#38bdf8', kind: 'ring' });
      for (const c of this.creeps) {
        if (Math.hypot(c.x - hitX, c.y - hitY) <= 82) {
          c.slowFactor = Math.min(c.slowFactor, 0.55);
          c.slowTimer = Math.max(c.slowTimer, 3.6 + bellBonus);
        }
      }
    } else if (proj.comboId === 'poison') {
      directTarget.poisonTimer = Math.max(directTarget.poisonTimer, 4.5 + bellBonus);
      directTarget.poisonDps = Math.max(directTarget.poisonDps, proj.damage * 0.36);
      directTarget.poisonSourceId = proj.sourceTowerId;
    } else if (proj.comboId === 'splash_poison') {
      this.particles.push({ x: hitX, y: hitY, vx: 0, vy: 0, life: 0.3, maxLife: 0.3, size: 16, color: '#a855f7', kind: 'ring' });
      for (const c of this.creeps) {
        if (Math.hypot(c.x - hitX, c.y - hitY) <= 84) {
          c.poisonTimer = Math.max(c.poisonTimer, 4.8 + bellBonus);
          c.poisonDps = Math.max(c.poisonDps, proj.damage * 0.38);
          c.poisonSourceId = proj.sourceTowerId;
        }
      }
    } else if (proj.comboId === 'stun' && Math.random() < 0.24 + cloverBonus) {
      directTarget.stunTimer = Math.max(directTarget.stunTimer, (directTarget.isBoss ? 0.65 : 1.35) + bellBonus * 0.5);
      this.addFloatingText(directTarget.x, directTarget.y - 18, 'STUN!', '#2dd4bf', 0.95);
    } else if (proj.comboId === 'confuse' && Math.random() < 0.22 + cloverBonus) {
      directTarget.confuseTimer = Math.max(directTarget.confuseTimer, (directTarget.isBoss ? 0.9 : 2.2) + bellBonus * 0.6);
      this.addFloatingText(directTarget.x, directTarget.y - 18, 'CONFUSE!', '#86efac', 0.95);
    } else if (proj.comboId === 'teleport' && Math.random() < 0.17 + cloverBonus) {
      const warpBack = directTarget.isBoss ? 80 : 165;
      directTarget.distanceAlongPath = Math.max(0, directTarget.distanceAlongPath - warpBack);
      const pos = this.getPointAtDistance(directTarget.distanceAlongPath);
      this.spawnBurst(directTarget.x, directTarget.y, '#c4b5fd', 10);
      directTarget.x = pos.x;
      directTarget.y = pos.y;
      this.spawnBurst(directTarget.x, directTarget.y, '#a78bfa', 10);
      this.addFloatingText(directTarget.x, directTarget.y - 20, 'WARP!', '#c4b5fd', 1.0);
    }

    this.applyDamageToCreep(directTarget, dmg, proj.element, proj.pureCount, hasTeardrop, proj.accessory, cloverBonus, tower);
    this.spawnBurst(hitX, hitY, proj.color, 6);
    this.callbacks.onSound('hit');
  }

  private detonateBomb(bomb: SporeBomb): void {
    const tower = this.towers.find((t) => t.id === bomb.sourceTowerId) || null;
    const cloverBonus = bomb.accessory === 'four_leaf_clover' ? 0.04 : 0;
    const hasTeardrop = bomb.accessory === 'teardrop';
    this.particles.push({ x: bomb.x, y: bomb.y, vx: 0, vy: 0, life: 0.34, maxLife: 0.34, size: 18, color: '#f97316', kind: 'ring' });
    this.spawnBurst(bomb.x, bomb.y, '#fb923c', 14);
    this.callbacks.onSound('bomb');
    for (let i = this.creeps.length - 1; i >= 0; i--) {
      const c = this.creeps[i];
      if (Math.hypot(c.x - bomb.x, c.y - bomb.y) <= bomb.radius) {
        this.applyDamageToCreep(c, bomb.damage, bomb.element, bomb.pureCount, hasTeardrop, bomb.accessory, cloverBonus, tower);
      }
    }
  }

  private applyDamageToCreep(
    creep: Creep,
    rawDamage: number,
    element: Projectile['element'],
    pureCount: number,
    hasTeardrop: boolean,
    accessory: AccessoryId | null,
    cloverBonus: number,
    tower: Tower | null
  ): void {
    if (!this.creeps.includes(creep)) return;

    let finalDmg = rawDamage * getElementMultiplier(element, creep.element, pureCount, hasTeardrop);
    if (accessory === 'butcher_knife' && Math.random() < 0.03 + cloverBonus) {
      finalDmg *= 5;
      this.addFloatingText(creep.x, creep.y - 24, '5x!', '#f43f5e', 1.3);
    }

    finalDmg = Math.max(1, Math.round(finalDmg));
    creep.hp -= finalDmg;
    creep.hitFlash = 1;
    if (tower) tower.damageDealt += finalDmg;

    if (creep.hp <= 0) {
      this.handleCreepKilled(creep, tower);
      const stillIdx = this.creeps.indexOf(creep);
      if (stillIdx !== -1) this.creeps.splice(stillIdx, 1);
    }
  }

  private handleCreepKilled(creep: Creep, tower: Tower | null): void {
    let goldEarned = creep.bounty;
    let scoreEarned = creep.scoreValue;

    if (tower) {
      tower.kills += 1;
      const build = resolveTowerBuild(tower.gems);
      const cloverBonus = tower.accessory === 'four_leaf_clover' ? 0.04 : 0;

      if (build.comboId === 'wealth') goldEarned = Math.round(goldEarned * 1.4);
      else if (build.comboId === 'money_steal') goldEarned = Math.round(goldEarned * 1.3);

      if (
        (build.comboId === 'life_plus' && Math.random() < 0.09 + cloverBonus) ||
        (build.comboId === 'life_steal' && Math.random() < 0.1 + cloverBonus)
      ) {
        if (this.lives < this.maxLives) {
          this.lives += 1;
          this.addFloatingText(creep.x, creep.y - 24, '+1 ♥', '#4ade80', 1.2);
        }
      }

      if (tower.accessory === 'angel_doll') scoreEarned *= 2;
    }

    this.gold += goldEarned;
    this.score += scoreEarned;
    this.kills += 1;
    this.spawnBurst(creep.x, creep.y, ELEMENT_COLORS[creep.element], creep.isBoss ? 22 : 9);
    this.addFloatingText(creep.x, creep.y - 10, `+$${goldEarned}`, '#fde047', 0.9);
    this.callbacks.onSound('kill');
  }

  private finishStage(cleared: boolean): void {
    this.finished = true;
    this.waveActive = false;
    if (cleared) this.score += this.lives * 50;
    const medal = cleared ? this.computeMedal() : 'none';
    this.callbacks.onSound(cleared ? 'victory' : 'defeat');
    this.callbacks.onHudChange();
    this.callbacks.onStageEnd({
      cleared,
      score: this.score,
      wave: this.currentWave,
      kills: this.kills,
      medal,
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 80;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: 2.5 + Math.random() * 3,
        color,
        kind: 'dot',
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -30,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
      scale,
    });
  }
}
