import { ACCESSORIES } from './accessories';
import { ELEMENT_COLORS, GEM_META } from './elements';
import { GameEngine } from './engine';
import { resolveTowerBuild } from './recipes';
import { getCreepSpriteKey, getLoadedSprite, getTowerSpriteKey, preloadSprites } from './sprites';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GRID_COLS, GRID_ROWS, TILE_SIZE } from './stages';
import { Creep, GemColor, StageDecoration, Tower } from './types';

const INK = '#26170e';

export function renderGame(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  preloadSprites();
  const { stage } = engine;

  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 1. Lush organic meadow ground
  drawTerrain(ctx, engine);

  // 2. Beveled winding dirt path with pebbles
  drawPath(ctx, engine);

  // 3. Placement grid & selected tower range
  drawPlacementAndSelection(ctx, engine);

  // 4. Start wooden signpost & Mother Mushroom Cottage
  drawStartAndFarm(ctx, engine);

  // 5. Ticking spore bombs
  drawBombs(ctx, engine);

  // 6. Depth-sorted Decorations, Towers, and Creeps
  type DrawItem = { y: number; draw: () => void };
  const drawList: DrawItem[] = [];

  for (const dec of stage.decorations) {
    drawList.push({
      y: dec.kind === 'pond' || dec.kind === 'flower' ? -1000 : dec.y + 12,
      draw: () => drawDecoration(ctx, dec, engine.time, stage.biome),
    });
  }
  for (const tower of engine.towers) {
    drawList.push({
      y: tower.y + 6,
      draw: () => drawTower(ctx, engine, tower),
    });
  }
  for (const creep of engine.creeps) {
    drawList.push({
      y: creep.y + 4,
      draw: () => drawCreep(ctx, creep, engine.time),
    });
  }

  drawList.sort((a, b) => a.y - b.y);
  for (const item of drawList) {
    item.draw();
  }

  // 7. Projectiles
  drawProjectiles(ctx, engine);

  // 8. Particles
  for (const p of engine.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 9. Floating texts
  for (const ft of engine.floatingTexts) {
    const alpha = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(14 * ft.scale)}px "Fredoka", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

function drawTerrain(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const { stage } = engine;
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, stage.palette.grassA);
  grad.addColorStop(1, stage.palette.grassB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  for (let i = 0; i < 18; i++) {
    const px = ((i * 197 + stage.id * 83) % (CANVAS_WIDTH - 80)) + 40;
    const py = ((i * 131 + stage.id * 59) % (CANVAS_HEIGHT - 80)) + 40;
    const rx = 42 + ((i * 23) % 36);
    const ry = 24 + ((i * 17) % 22);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 220, 0.14)' : 'rgba(52, 96, 36, 0.08)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, ((i * 37) % 10) * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      if (engine.pathTiles.has(`${col},${row}`)) continue;
      if ((col * 11 + row * 7 + stage.id) % 3 === 0) {
        const gx = col * TILE_SIZE + 12 + ((col * 29 + row * 13) % 30);
        const gy = row * TILE_SIZE + 16 + ((col * 17 + row * 23) % 28);
        ctx.strokeStyle = 'rgba(46, 92, 32, 0.34)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx - 3, gy - 5, gx - 5, gy - 7);
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx, gy - 6, gx + 1, gy - 8);
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx + 3, gy - 5, gx + 5, gy - 6);
        ctx.stroke();
      }
    }
  }
}

function drawPath(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const { stage } = engine;
  const pts = stage.waypoints.map((w) => ({
    x: w.col * TILE_SIZE + TILE_SIZE / 2,
    y: w.row * TILE_SIZE + TILE_SIZE / 2,
  }));

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const tracePath = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  };

  ctx.strokeStyle = '#5c4124';
  ctx.lineWidth = TILE_SIZE * 0.9;
  tracePath();
  ctx.stroke();

  ctx.strokeStyle = stage.palette.pathBorder;
  ctx.lineWidth = TILE_SIZE * 0.82;
  tracePath();
  ctx.stroke();

  ctx.strokeStyle = stage.palette.pathFill;
  ctx.lineWidth = TILE_SIZE * 0.68;
  tracePath();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 248, 224, 0.38)';
  ctx.lineWidth = TILE_SIZE * 0.32;
  tracePath();
  ctx.stroke();

  const stepCount = Math.floor(engine.totalPathLength / 42);
  for (let i = 1; i < stepCount; i++) {
    const p = engine.getPointAtDistance(i * 42);
    const ox = ((i * 37) % 24) - 12;
    const oy = ((i * 53) % 20) - 10;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(138, 102, 58, 0.38)' : 'rgba(255, 250, 232, 0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x + ox, p.y + oy, 3.2, 2.1, i * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPlacementAndSelection(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  if (engine.placingTower) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 240, 0.3)';
    ctx.lineWidth = 1;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (engine.canPlaceTowerAt(c, r)) {
          ctx.strokeRect(c * TILE_SIZE + 2, r * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        }
      }
    }
    ctx.restore();
  }

  const selected = engine.getSelectedTower();
  if (selected) {
    const stats = engine.getTowerStats(selected);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 252, 220, 0.18)';
    ctx.strokeStyle = 'rgba(255, 244, 160, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(selected.x, selected.y, stats.range, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (engine.hoverTile && engine.placingTower) {
    const { col, row } = engine.hoverTile;
    const valid = engine.canPlaceTowerAt(col, row);
    const cx = col * TILE_SIZE + TILE_SIZE / 2;
    const cy = row * TILE_SIZE + TILE_SIZE / 2;

    ctx.save();
    ctx.fillStyle = valid ? 'rgba(74, 222, 128, 0.3)' : 'rgba(239, 68, 68, 0.34)';
    ctx.strokeStyle = valid ? '#15803d' : '#b91c1c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(col * TILE_SIZE + 3, row * TILE_SIZE + 3, TILE_SIZE - 6, TILE_SIZE - 6, 8);
    ctx.fill();
    ctx.stroke();

    if (valid) {
      ctx.beginPath();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.arc(cx, cy, 122, 0, Math.PI * 2);
      ctx.stroke();

      const ghost = getLoadedSprite('tower_neutral');
      if (ghost) {
        ctx.globalAlpha = 0.65;
        ctx.drawImage(ghost, cx - 26, cy - 30, 52, 52);
      }
    }
    ctx.restore();
  }
}

function drawDecoration(
  ctx: CanvasRenderingContext2D,
  dec: StageDecoration,
  time: number,
  biome: string
): void {
  ctx.save();
  ctx.translate(dec.x, dec.y);

  if (dec.kind === 'tree') {
    const isAutumn = biome === 'orchard' || dec.tint.startsWith('#d') || dec.tint.startsWith('#e');
    const sprite = getLoadedSprite(isAutumn ? 'env_tree_autumn' : 'env_tree_green');
    const sway = Math.sin(time * 1.35 + dec.x * 0.04) * 0.025;

    ctx.fillStyle = 'rgba(30, 44, 18, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 17 * dec.scale, 23 * dec.scale, 8.5 * dec.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (sprite) {
      const h = 68 * dec.scale;
      const w = (sprite.naturalWidth / sprite.naturalHeight) * h;
      ctx.translate(0, 18 * dec.scale);
      ctx.rotate(sway);
      ctx.drawImage(sprite, -w / 2, -h, w, h);
    }
  } else if (dec.kind === 'rock' || dec.kind === 'bush' || dec.kind === 'stump') {
    const sprite = getLoadedSprite('env_boulder');
    ctx.fillStyle = 'rgba(28, 36, 20, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 13 * dec.scale, 24 * dec.scale, 8 * dec.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (sprite) {
      const w = (dec.kind === 'bush' ? 46 : 54) * dec.scale;
      const h = (sprite.naturalHeight / sprite.naturalWidth) * w;
      ctx.drawImage(sprite, -w / 2, -h + 15 * dec.scale, w, h);
    }
  } else if (dec.kind === 'pond') {
    ctx.scale(dec.scale, dec.scale);
    ctx.fillStyle = '#4e8ca1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 29, 18, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = dec.tint;
    ctx.beginPath();
    ctx.ellipse(-1, -1, 24, 14, 0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4da33b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(9, 2, 6, 0.3, Math.PI * 2 - 0.3);
    ctx.lineTo(9, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.scale(dec.scale, dec.scale);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.fillStyle = dec.tint;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 5.2, Math.sin(a) * 5.2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStartAndFarm(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const start = engine.getPointAtDistance(0);
  const end = engine.getPointAtDistance(engine.totalPathLength);

  // Wooden signpost at entry
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.fillStyle = '#7c4d2b';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillRect(-3, -18, 6, 28);
  ctx.strokeRect(-3, -18, 6, 28);
  ctx.fillStyle = '#e8b35a';
  ctx.beginPath();
  ctx.moveTo(-10, -18);
  ctx.lineTo(13, -18);
  ctx.lineTo(22, -11);
  ctx.lineTo(13, -4);
  ctx.lineTo(-10, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Giant Mother Mushroom Cottage at goal
  ctx.save();
  ctx.translate(end.x, end.y);
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 17, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const cottage = getLoadedSprite('env_cottage');
  if (cottage) {
    const h = 64;
    const w = (cottage.naturalWidth / cottage.naturalHeight) * h;
    ctx.drawImage(cottage, -w / 2, -h + 20, w, h);
  }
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
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(6, -10, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawGemJewel(ctx: CanvasRenderingContext2D, color: GemColor, x: number, y: number, r: number): void {
  const meta = GEM_META[color];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = meta.hex;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;

  if (color === 'blue') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (color === 'white') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.25);
    ctx.lineTo(r * 0.95, 0);
    ctx.lineTo(0, r * 1.25);
    ctx.lineTo(-r * 0.95, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(-r * 0.28, -r * 0.3, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTower(ctx: CanvasRenderingContext2D, engine: GameEngine, tower: Tower): void {
  const build = resolveTowerBuild(tower.gems);
  const isSelected = engine.selectedTowerId === tower.id;
  const breath = Math.sin(engine.time * 3.8 + tower.col * 0.9) * 0.035;
  const scale = 0.96 + (tower.level - 1) * 0.055;
  const sx = scale * (1 + breath + tower.recoil * 0.12);
  const sy = scale * (1 - breath - tower.recoil * 0.1);

  ctx.save();
  ctx.translate(tower.x, tower.y);

  // Selection ring
  if (isSelected) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 14, 24, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(35, 25, 14, 0.27)';
  ctx.beginPath();
  ctx.ellipse(0, 15, 20 * scale, 7.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pure elemental glowing aura
  if (build.isPure && build.pureCount >= 2) {
    ctx.fillStyle = build.accentColor;
    ctx.globalAlpha = 0.26 + Math.sin(engine.time * 4.5) * 0.08;
    ctx.beginPath();
    ctx.arc(0, -1, 26 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Illustrated Gomphus Sprite
  const sprite = getLoadedSprite(getTowerSpriteKey(build.element));
  ctx.save();
  ctx.translate(0, 15 - tower.recoil * 3);
  ctx.scale(sx, sy);

  if (sprite) {
    const h = 50;
    const w = (sprite.naturalWidth / sprite.naturalHeight) * h;
    ctx.drawImage(sprite, -w / 2, -h, w, h);
  } else {
    ctx.fillStyle = build.accentColor;
    ctx.beginPath();
    ctx.arc(0, -22, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Socketed gems cleanly displayed across the cap brim
  if (tower.gems.length > 0) {
    const spacing = 11;
    const startX = -((tower.gems.length - 1) * spacing) / 2;
    tower.gems.forEach((g, idx) => {
      drawGemJewel(ctx, g, startX + idx * spacing, -21, 4.3);
    });
  }

  ctx.restore();

  // Level badge pill
  ctx.fillStyle = '#2d1c12';
  ctx.beginPath();
  ctx.roundRect(-14, 14, 28, 12, 5);
  ctx.fill();
  ctx.fillStyle = tower.level >= 6 ? '#fde047' : '#fef3c7';
  ctx.font = '700 9px "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Lv.${tower.level}`, 0, 23);

  // Floating Accessory charm badge
  if (tower.accessory) {
    const acc = ACCESSORIES[tower.accessory];
    const floatY = Math.sin(engine.time * 4 + tower.row) * 2.5;
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = acc.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(19, -18 + floatY, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(acc.icon, 19, -14 + floatY);
  }

  ctx.restore();
}

function drawCreep(ctx: CanvasRenderingContext2D, creep: Creep, time: number): void {
  const isFlying = creep.kind === 'butterfly' || creep.kind === 'yellow_bird' || creep.kind === 'electric_rod';
  const bob = isFlying
    ? 5 + Math.sin(creep.bobPhase * 1.1) * 4
    : Math.abs(Math.sin(creep.bobPhase)) * 4;
  const tilt = isFlying ? Math.sin(creep.bobPhase * 0.7) * 0.08 : Math.sin(creep.bobPhase * 0.5) * 0.09;
  const r = creep.radius;

  ctx.save();
  ctx.translate(creep.x, creep.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.78, r * 0.9, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boss elemental aura ring
  if (creep.isBoss) {
    ctx.strokeStyle = ELEMENT_COLORS[creep.element];
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.7, r + 6, r * 0.48, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Slow frost ring
  if (creep.slowTimer > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.72, r + 4, r * 0.44, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Poison ring
  if (creep.poisonTimer > 0) {
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.72, r + 2, r * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(0, -bob);
  ctx.rotate(tilt);

  const sprite = getLoadedSprite(getCreepSpriteKey(creep.kind));
  if (sprite) {
    const targetH = creep.isBoss ? 52 : 34;
    const targetW = (sprite.naturalWidth / sprite.naturalHeight) * targetH;
    if (creep.hitFlash > 0.25) {
      ctx.filter = 'brightness(1.9)';
    }
    ctx.drawImage(sprite, -targetW / 2, -targetH / 2 - 2, targetW, targetH);
    ctx.filter = 'none';
  } else {
    ctx.fillStyle = ELEMENT_COLORS[creep.element];
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Stun stars or Confuse indicator
  const headY = -(creep.isBoss ? 30 : 21) - bob;
  if (creep.stunTimer > 0) {
    const a = time * 8;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 9, headY, 3, 0, Math.PI * 2);
    ctx.arc(Math.cos(a + Math.PI) * 9, headY, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (creep.confuseTimer > 0) {
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 14px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, headY);
  }

  // Crisp HP bar
  const barW = creep.isBoss ? 46 : 30;
  const barH = 5;
  const hpRatio = Math.max(0, creep.hp / creep.maxHp);
  ctx.fillStyle = INK;
  ctx.fillRect(-barW / 2 - 1, headY - 8, barW + 2, barH + 2);
  ctx.fillStyle = hpRatio > 0.5 ? '#4ade80' : hpRatio > 0.25 ? '#facc15' : '#ef4444';
  ctx.fillRect(-barW / 2, headY - 7, barW * hpRatio, barH);

  ctx.restore();
}

function drawProjectiles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  for (const proj of engine.projectiles) {
    if (proj.trail.length > 1) {
      ctx.strokeStyle = proj.color;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = proj.radius * 1.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(proj.trail[0].x, proj.trail[0].y);
      for (let i = 1; i < proj.trail.length; i++) {
        ctx.lineTo(proj.trail[i].x, proj.trail[i].y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = proj.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(proj.x - proj.radius * 0.3, proj.y - proj.radius * 0.3, proj.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
}
