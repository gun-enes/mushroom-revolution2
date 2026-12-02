import { ACCESSORIES } from './accessories';
import { ELEMENT_COLORS } from './elements';
import { GameEngine } from './engine';
import { resolveTowerBuild } from './recipes';
import {
  getCreepSpriteKey,
  getGemSpriteKey,
  getLoadedSprite,
  getTowerSpriteKey,
  preloadSprites,
  SpriteKey,
} from './sprites';
import { VIEWPORT_HEIGHT, VIEWPORT_WIDTH } from './stages';
import { Creep, MapProp, StageDefinition, Tower } from './types';

// Deterministic PRNG so the sand grain and gravel stones never shimmer between frames
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let cachedStageId: number | null = null;
let cachedTerrainCanvas: HTMLCanvasElement | null = null;

function buildTerrainCanvas(engine: GameEngine): HTMLCanvasElement {
  const { stage, pathSegments, totalPathLength } = engine;
  if (cachedTerrainCanvas && cachedStageId === stage.id) {
    return cachedTerrainCanvas;
  }

  const canvas = document.createElement('canvas');
  canvas.width = stage.worldWidth;
  canvas.height = stage.worldHeight;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(1337 + stage.id * 997);

  // 1. Warm sandy-cream base (matches the original screenshot sand tone)
  ctx.fillStyle = '#efe9d4';
  ctx.fillRect(0, 0, stage.worldWidth, stage.worldHeight);

  // Soft cloudy warm sand patches
  for (let i = 0; i < 65; i++) {
    const x = rand() * stage.worldWidth;
    const y = rand() * stage.worldHeight;
    const rx = 60 + rand() * 110;
    const ry = 40 + rand() * 80;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(222, 212, 182, 0.34)' : 'rgba(255, 252, 240, 0.38)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine sandy stipple texture across the whole island
  for (let i = 0; i < 6500; i++) {
    const x = rand() * stage.worldWidth;
    const y = rand() * stage.worldHeight;
    const r = 0.7 + rand() * 1.4;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(186, 174, 145, 0.28)'
        : i % 3 === 1
          ? 'rgba(205, 194, 165, 0.25)'
          : 'rgba(255, 253, 245, 0.32)';
    ctx.fillRect(x, y, r, r);
  }

  // 2. Soft faded sandy-gray road bed along the smooth Catmull-Rom curve
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(196, 189, 166, 0.45)';
  ctx.lineWidth = stage.pathWidth * 1.12;
  ctx.beginPath();
  if (pathSegments.length > 0) {
    ctx.moveTo(pathSegments[0].x1, pathSegments[0].y1);
    for (const seg of pathSegments) {
      ctx.lineTo(seg.x2, seg.y2);
    }
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(176, 169, 148, 0.38)';
  ctx.lineWidth = stage.pathWidth * 0.78;
  ctx.stroke();
  ctx.restore();

  // 3. Organic clustered gravel & pebble stones along the curved path (exact screenshot look!)
  const pebbleColors = ['#cbc4ae', '#b2aa94', '#97907c', '#dfd9c6', '#837c69', '#f2ede0', '#bdb59f'];
  const halfW = stage.pathWidth * 0.56;
  const samples = Math.floor(totalPathLength / 2.2);

  for (let i = 0; i <= samples; i++) {
    const dist = (i / samples) * totalPathLength;
    const pt = engine.getPointAtDistance(dist);
    // Cluster 5-7 pebbles per step with bell-curve lateral distribution for feathered edges
    const pebblesHere = 6;
    for (let k = 0; k < pebblesHere; k++) {
      const u = (rand() + rand() - 1) * halfW * 1.15;
      const v = (rand() - 0.5) * 8;
      const px = pt.x + u;
      const py = pt.y + v;
      const edgeFade = Math.abs(u) / (halfW * 1.15);
      if (edgeFade > 0.72 && rand() < 0.45) continue;

      const rx = 1.6 + rand() * 3.8;
      const ry = 1.2 + rand() * 2.7;
      const rot = rand() * Math.PI;
      const color = pebbleColors[Math.floor(rand() * pebbleColors.length)];

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      if (rx > 3.2) {
        ctx.strokeStyle = 'rgba(98, 92, 76, 0.32)';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 4. Red hand-drawn goal 'X' at the end of the trail
  const endPt = engine.getPointAtDistance(totalPathLength);
  ctx.save();
  ctx.translate(endPt.x, endPt.y);
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.lineTo(12, 12);
  ctx.moveTo(12, -12);
  ctx.lineTo(-12, 12);
  ctx.stroke();
  ctx.restore();

  cachedStageId = stage.id;
  cachedTerrainCanvas = canvas;
  return canvas;
}

export function renderGame(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  preloadSprites();
  const terrain = buildTerrainCanvas(engine);

  ctx.clearRect(0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT);

  ctx.save();
  ctx.translate(-engine.cameraX, -engine.cameraY);

  // 1. Pre-rendered sandy terrain + curved gravel path
  ctx.drawImage(terrain, 0, 0);

  // 2. Selected tower range & placement ghost
  drawPlacementAndSelection(ctx, engine);

  // 3. Spore bombs
  drawBombs(ctx, engine);

  // 4. Depth-sorted Props, Towers, and Creeps
  type DrawItem = { y: number; draw: () => void };
  const drawList: DrawItem[] = [];

  for (const prop of engine.stage.props) {
    drawList.push({
      y: prop.kind.startsWith('flower') ? -500 : prop.y + 18,
      draw: () => drawProp(ctx, prop),
    });
  }
  for (const tower of engine.towers) {
    drawList.push({
      y: tower.y + 12,
      draw: () => drawTower(ctx, engine, tower),
    });
  }
  for (const creep of engine.creeps) {
    drawList.push({
      y: creep.y + 10,
      draw: () => drawCreep(ctx, creep, engine.time),
    });
  }

  drawList.sort((a, b) => a.y - b.y);
  for (const item of drawList) {
    item.draw();
  }

  // 5. Projectiles & Particles
  drawProjectiles(ctx, engine);
  drawParticles(ctx, engine);

  // 6. Floating combat texts
  for (const ft of engine.floatingTexts) {
    const alpha = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(14 * ft.scale)}px "Fredoka", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#24160d';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();
}

function drawPlacementAndSelection(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const selected = engine.getSelectedTower();
  if (selected) {
    const stats = engine.getTowerStats(selected);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.strokeStyle = 'rgba(35, 90, 210, 0.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(selected.x, selected.y, stats.range, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (engine.placingTower && engine.hoverWorld) {
    const { x, y } = engine.hoverWorld;
    const valid = engine.canPlaceTowerAt(x, y);
    ctx.save();
    ctx.fillStyle = valid ? 'rgba(65, 195, 95, 0.22)' : 'rgba(225, 65, 65, 0.28)';
    ctx.strokeStyle = valid ? '#1e8a3b' : '#c92a2a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 132, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const ghost = getLoadedSprite('tower_neutral');
    if (ghost) {
      ctx.globalAlpha = valid ? 0.78 : 0.45;
      const h = 54;
      const w = (ghost.naturalWidth / ghost.naturalHeight) * h;
      ctx.drawImage(ghost, x - w / 2, y - h + 16, w, h);
    }
    ctx.restore();
  }
}

function drawProp(ctx: CanvasRenderingContext2D, prop: MapProp): void {
  ctx.save();
  ctx.translate(prop.x, prop.y);

  if (prop.kind === 'flower_yellow' || prop.kind === 'flower_mix') {
    drawFlowerTuft(ctx, prop.kind === 'flower_mix', prop.scale);
    ctx.restore();
    return;
  }

  const keyMap: Record<string, SpriteKey> = {
    palm: 'prop_palm',
    hut_brown: 'prop_hut_brown',
    hut_orange: 'prop_hut_orange',
    boulder: 'prop_boulder',
  };
  const sprite = getLoadedSprite(keyMap[prop.kind]);

  // Subtle sandy base shadow
  ctx.fillStyle = 'rgba(105, 92, 68, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 14 * prop.scale, 30 * prop.scale, 9 * prop.scale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (sprite) {
    const baseHeight = prop.kind === 'palm' ? 105 : prop.kind === 'boulder' ? 92 : 96;
    const h = baseHeight * prop.scale;
    const w = (sprite.naturalWidth / sprite.naturalHeight) * h;
    ctx.drawImage(sprite, -w / 2, -h + 18 * prop.scale, w, h);
  }
  ctx.restore();
}

function drawFlowerTuft(ctx: CanvasRenderingContext2D, mixed: boolean, scale: number): void {
  ctx.scale(scale, scale);
  const items = mixed
    ? [
        { x: -7, y: -6, c: '#ef4444' },
        { x: 0, y: -10, c: '#f97316' },
        { x: 8, y: -5, c: '#facc15' },
        { x: -1, y: -2, c: '#fb923c' },
      ]
    : [
        { x: -9, y: 2, c: '#f59e0b' },
        { x: -1, y: -11, c: '#facc15' },
        { x: 9, y: 0, c: '#f59e0b' },
      ];

  // Green blades
  ctx.strokeStyle = '#3f8f29';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const it of items) {
    ctx.beginPath();
    ctx.moveTo(it.x, it.y + 12);
    ctx.lineTo(it.x, it.y);
    ctx.moveTo(it.x, it.y + 11);
    ctx.lineTo(it.x - 5, it.y + 5);
    ctx.moveTo(it.x, it.y + 11);
    ctx.lineTo(it.x + 5, it.y + 5);
    ctx.stroke();

    // Blossom head
    ctx.fillStyle = it.c;
    ctx.beginPath();
    ctx.arc(it.x, it.y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(it.x, it.y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTower(ctx: CanvasRenderingContext2D, engine: GameEngine, tower: Tower): void {
  const build = resolveTowerBuild(tower.gems);
  const isSelected = engine.selectedTowerId === tower.id;
  const breath = Math.sin(engine.time * 3.5 + tower.x * 0.05) * 0.025;
  const scale = 1 + (tower.level - 1) * 0.045;

  ctx.save();
  ctx.translate(tower.x, tower.y);

  // Soft shadow on sand
  ctx.fillStyle = 'rgba(105, 92, 68, 0.26)';
  ctx.beginPath();
  ctx.ellipse(0, 15, 19 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isSelected) {
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 15, 23 * scale, 9 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle Pure elemental aura
  if (build.isPure && build.pureCount >= 2) {
    ctx.fillStyle = build.accentColor;
    ctx.globalAlpha = 0.22 + Math.sin(engine.time * 4) * 0.06;
    ctx.beginPath();
    ctx.arc(0, -4, 24 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const sprite = getLoadedSprite(getTowerSpriteKey(build.element));
  ctx.save();
  ctx.translate(0, 15 - tower.recoil * 3);
  ctx.scale(scale * (1 + breath + tower.recoil * 0.1), scale * (1 - breath - tower.recoil * 0.08));
  if (sprite) {
    const h = 54;
    const w = (sprite.naturalWidth / sprite.naturalHeight) * h;
    ctx.drawImage(sprite, -w / 2, -h, w, h);
  }
  ctx.restore();

  // Socketed gems rendered cleanly as miniature crystal icons at the shoulder
  if (tower.gems.length > 0) {
    const spacing = 12;
    const startX = -((tower.gems.length - 1) * spacing) / 2;
    tower.gems.forEach((g, idx) => {
      const gemImg = getLoadedSprite(getGemSpriteKey(g));
      const gx = startX + idx * spacing;
      if (gemImg) {
        ctx.drawImage(gemImg, gx - 5.5, 1, 11, 13);
      }
    });
  }

  // Floating accessory charm
  if (tower.accessory) {
    const acc = ACCESSORIES[tower.accessory];
    const floatY = Math.sin(engine.time * 4 + tower.y * 0.03) * 2;
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = acc.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(20, -24 + floatY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(acc.icon, 20, -20 + floatY);
  }

  // Exact original blue-outlined comic "LV.1" text at bottom-left of stem!
  ctx.font = '800 11px "Fredoka", "Comic Sans MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.6;
  ctx.strokeStyle = '#1424a8';
  ctx.strokeText(`LV.${tower.level}`, -14, 21);
  ctx.fillStyle = '#e8f4ff';
  ctx.fillText(`LV.${tower.level}`, -14, 21);

  ctx.restore();
}

function drawCreep(ctx: CanvasRenderingContext2D, creep: Creep, time: number): void {
  const bob = Math.abs(Math.sin(creep.bobPhase)) * 3.5;
  const r = creep.radius;

  ctx.save();
  ctx.translate(creep.x, creep.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(85, 76, 58, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.88, r * 0.85, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  if (creep.slowTimer > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.82, r + 3, r * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (creep.poisonTimer > 0) {
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.82, r + 1, r * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const sprite = getLoadedSprite(getCreepSpriteKey(creep.kind));
  ctx.save();
  ctx.translate(0, -bob);
  if (sprite) {
    const h = creep.isBoss ? 58 : 44;
    const w = (sprite.naturalWidth / sprite.naturalHeight) * h;
    if (creep.hitFlash > 0.25) ctx.filter = 'brightness(1.75)';
    ctx.drawImage(sprite, -w / 2, -h / 2 - 4, w, h);
    ctx.filter = 'none';
  }
  ctx.restore();

  // Status indicators
  const headY = -(creep.isBoss ? 32 : 24) - bob;
  if (creep.stunTimer > 0) {
    const a = time * 8;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 9, headY - 4, 3, 0, Math.PI * 2);
    ctx.arc(Math.cos(a + Math.PI) * 9, headY - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (creep.confuseTimer > 0) {
    ctx.fillStyle = '#22c55e';
    ctx.font = '700 13px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, headY - 3);
  }

  // Exact original thin black-bordered bright green HP bar!
  const barW = creep.isBoss ? 40 : 26;
  const barH = 4;
  const hpRatio = Math.max(0, creep.hp / creep.maxHp);
  ctx.fillStyle = '#0f0f0f';
  ctx.fillRect(-barW / 2 - 1, headY, barW + 2, barH + 2);
  ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#f59e0b' : '#ef4444';
  ctx.fillRect(-barW / 2, headY + 1, barW * hpRatio, barH);

  ctx.restore();
}

function drawBombs(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  for (const bomb of engine.bombs) {
    const pulse = 1 + Math.sin(engine.time * 20) * 0.12;
    ctx.save();
    ctx.translate(bomb.x, bomb.y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 0, bomb.radius * (1 - bomb.fuse / bomb.maxFuse) * 0.55 + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f2e24';
    ctx.strokeStyle = '#1f120b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(5, -9, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawProjectiles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  for (const proj of engine.projectiles) {
    if (proj.trail.length > 1) {
      ctx.strokeStyle = proj.color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = proj.radius;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(proj.trail[0].x, proj.trail[0].y);
      for (let i = 1; i < proj.trail.length; i++) ctx.lineTo(proj.trail[i].x, proj.trail[i].y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = proj.color;
    ctx.strokeStyle = '#3b281c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  for (const p of engine.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    if (p.kind === 'ghost' && p.spriteKey) {
      const sp = getLoadedSprite(p.spriteKey as SpriteKey);
      if (sp) {
        ctx.globalAlpha = alpha * 0.42;
        ctx.drawImage(sp, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    } else if (p.kind === 'ring') {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// Live clickable minimap rendered in the bottom-left wooden HUD frame!
export function renderMinimap(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const mw = ctx.canvas.width;
  const mh = ctx.canvas.height;
  const sx = mw / engine.stage.worldWidth;
  const sy = mh / engine.stage.worldHeight;

  ctx.clearRect(0, 0, mw, mh);

  // Sandy paper background
  ctx.fillStyle = '#efe8d3';
  ctx.fillRect(0, 0, mw, mh);

  // Curved gravel path on minimap
  ctx.strokeStyle = '#b7af99';
  ctx.lineWidth = Math.max(4, engine.stage.pathWidth * sx);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (engine.pathSegments.length > 0) {
    ctx.moveTo(engine.pathSegments[0].x1 * sx, engine.pathSegments[0].y1 * sy);
    for (const s of engine.pathSegments) {
      ctx.lineTo(s.x2 * sx, s.y2 * sy);
    }
  }
  ctx.stroke();

  // Red X at path exit (exact match to original minimap!)
  const end = engine.getPointAtDistance(engine.totalPathLength);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(end.x * sx - 3, end.y * sy - 3);
  ctx.lineTo(end.x * sx + 3, end.y * sy + 3);
  ctx.moveTo(end.x * sx + 3, end.y * sy - 3);
  ctx.lineTo(end.x * sx - 3, end.y * sy + 3);
  ctx.stroke();

  // Blue dots for Gomphus towers (exact match to original minimap!)
  ctx.fillStyle = '#1d4ed8';
  for (const t of engine.towers) {
    ctx.beginPath();
    ctx.arc(t.x * sx, t.y * sy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Red dots for Enemies (exact match to original minimap!)
  ctx.fillStyle = '#dc2626';
  for (const c of engine.creeps) {
    ctx.beginPath();
    ctx.arc(c.x * sx, c.y * sy, c.isBoss ? 3.2 : 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Viewport camera rectangle
  ctx.strokeStyle = 'rgba(72, 48, 26, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(
    engine.cameraX * sx,
    engine.cameraY * sy,
    VIEWPORT_WIDTH * sx,
    VIEWPORT_HEIGHT * sy
  );
}

export function resetTerrainCache(_stage?: StageDefinition): void {
  cachedStageId = null;
  cachedTerrainCanvas = null;
}
