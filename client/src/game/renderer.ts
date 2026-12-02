import { ACCESSORIES } from './accessories';
import { ELEMENT_COLORS, GEM_META } from './elements';
import { GameEngine } from './engine';
import { resolveTowerBuild } from './recipes';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GRID_COLS, GRID_ROWS, TILE_SIZE } from './stages';
import { Creep, StageDecoration, Tower } from './types';

const INK = '#3b281c';

export function renderGame(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const { stage } = engine;

  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 1. Hand-drawn checkered meadow ground
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const isAlt = (col + row) % 2 === 0;
      ctx.fillStyle = isAlt ? stage.palette.grassA : stage.palette.grassB;
      ctx.fillRect(col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE);

      // Subtle grass tuft texture on deterministic tiles
      if ((col * 13 + row * 7) % 5 === 0 && !engine.pathTiles.has(`${col},${row}`)) {
        const gx = col * TILE_SIZE + 14 + ((col * 17) % 24);
        const gy = row * TILE_SIZE + 20 + ((row * 19) % 22);
        ctx.strokeStyle = 'rgba(72, 108, 48, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 3, gy - 6);
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + 3, gy - 5);
        ctx.stroke();
      }
    }
  }

  // 2. Winding storybook dirt path
  drawPath(ctx, engine);

  // 3. Stage decorations (trees, ponds, flowers, rocks)
  for (const dec of stage.decorations) {
    drawDecoration(ctx, dec, engine.time);
  }

  // 4. Start signpost & cozy Mushroom Farm Cottage at the goal
  drawStartAndFarm(ctx, engine);

  // 5. Hover tile / placement preview / selected tower range
  drawPlacementAndSelection(ctx, engine);

  // 6. Ticking spore bombs on the path
  for (const bomb of engine.bombs) {
    const pulse = 1 + Math.sin(engine.time * 18) * 0.12;
    ctx.save();
    ctx.translate(bomb.x, bomb.y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, bomb.radius * (1 - bomb.fuse / bomb.maxFuse) * 0.55 + 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5c3b28';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing fuse spark
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(6, -9, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 7. Towers & Creeps depth-sorted by Y for storybook overlap
  type DrawItem = { y: number; draw: () => void };
  const drawList: DrawItem[] = [];

  for (const tower of engine.towers) {
    drawList.push({
      y: tower.y,
      draw: () => drawTower(ctx, engine, tower),
    });
  }
  for (const creep of engine.creeps) {
    drawList.push({
      y: creep.y,
      draw: () => drawCreep(ctx, creep, engine.time),
    });
  }
  drawList.sort((a, b) => a.y - b.y);
  for (const item of drawList) {
    item.draw();
  }

  // 8. Projectiles
  for (const proj of engine.projectiles) {
    if (proj.trail.length > 1) {
      ctx.strokeStyle = proj.color;
      ctx.globalAlpha = 0.38;
      ctx.lineWidth = proj.radius * 1.1;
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
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(proj.x - proj.radius * 0.3, proj.y - proj.radius * 0.3, proj.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // 9. Particles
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

  // 10. Floating damage / gold / proc texts
  for (const ft of engine.floatingTexts) {
    const alpha = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(14 * ft.scale)}px "Fredoka", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#2d1c12';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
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

  // Outer ink border
  ctx.strokeStyle = stage.palette.pathBorder;
  ctx.lineWidth = TILE_SIZE * 0.84;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();

  // Inner warm sandy fill
  ctx.strokeStyle = stage.palette.pathFill;
  ctx.lineWidth = TILE_SIZE * 0.7;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();

  // Subtle dashed center trail
  ctx.strokeStyle = 'rgba(130, 94, 52, 0.22)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 9]);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.restore();
}

function drawDecoration(ctx: CanvasRenderingContext2D, dec: StageDecoration, time: number): void {
  ctx.save();
  ctx.translate(dec.x, dec.y);
  ctx.scale(dec.scale, dec.scale);

  if (dec.kind === 'tree') {
    const sway = Math.sin(time * 1.4 + dec.x) * 1.6;
    ctx.fillStyle = 'rgba(40, 30, 20, 0.16)';
    ctx.beginPath();
    ctx.ellipse(2, 18, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7d5434';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(-6, 0, 12, 18);
    ctx.strokeRect(-6, 0, 12, 18);

    ctx.fillStyle = dec.tint;
    ctx.beginPath();
    ctx.arc(sway, -10, 20, 0, Math.PI * 2);
    ctx.arc(-12 + sway * 0.7, -2, 14, 0, Math.PI * 2);
    ctx.arc(12 + sway * 0.7, -2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (dec.kind === 'pond') {
    ctx.fillStyle = dec.tint;
    ctx.strokeStyle = '#4f8596';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 17, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-8, -3, 7, 0.2, 2.2);
    ctx.stroke();
  } else if (dec.kind === 'rock') {
    ctx.fillStyle = dec.tint;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, 10);
    ctx.lineTo(-12, -10);
    ctx.lineTo(6, -14);
    ctx.lineTo(18, 4);
    ctx.lineTo(12, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (dec.kind === 'stump') {
    ctx.fillStyle = dec.tint;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 6, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d4b183';
    ctx.beginPath();
    ctx.ellipse(0, -2, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (dec.kind === 'bush') {
    ctx.fillStyle = dec.tint;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-9, 3, 11, 0, Math.PI * 2);
    ctx.arc(9, 3, 11, 0, Math.PI * 2);
    ctx.arc(0, -4, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Flower cluster
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.fillStyle = dec.tint;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 5, Math.sin(a) * 5, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStartAndFarm(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const start = engine.getPointAtDistance(0);
  const end = engine.getPointAtDistance(engine.totalPathLength);

  // Start Banner
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.fillStyle = '#7c4d2b';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillRect(-3, -20, 6, 28);
  ctx.strokeRect(-3, -20, 6, 28);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(3, -19);
  ctx.lineTo(22, -13);
  ctx.lineTo(3, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Cozy Mushroom Farm House at goal
  ctx.save();
  ctx.translate(end.x, end.y);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // House body
  ctx.fillStyle = '#fff5e1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-14, -4, 28, 20, 6);
  ctx.fill();
  ctx.stroke();

  // Red spotted mushroom roof
  ctx.fillStyle = '#d9483b';
  ctx.beginPath();
  ctx.arc(0, -4, 21, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff8eb';
  ctx.beginPath();
  ctx.arc(-8, -12, 3.5, 0, Math.PI * 2);
  ctx.arc(7, -14, 3, 0, Math.PI * 2);
  ctx.arc(1, -8, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Door
  ctx.fillStyle = '#8b5a2b';
  ctx.beginPath();
  ctx.roundRect(-5, 4, 10, 12, [5, 5, 0, 0]);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPlacementAndSelection(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const selected = engine.getSelectedTower();
  if (selected) {
    const stats = engine.getTowerStats(selected);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 250, 230, 0.18)';
    ctx.strokeStyle = 'rgba(255, 240, 170, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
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
    ctx.fillStyle = valid ? 'rgba(74, 222, 128, 0.28)' : 'rgba(239, 68, 68, 0.32)';
    ctx.strokeStyle = valid ? '#16a34a' : '#dc2626';
    ctx.lineWidth = 2;
    ctx.fillRect(col * TILE_SIZE + 2, row * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.strokeRect(col * TILE_SIZE + 2, row * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);

    if (valid) {
      ctx.beginPath();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.arc(cx, cy, 122, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawTower(ctx: CanvasRenderingContext2D, engine: GameEngine, tower: Tower): void {
  const build = resolveTowerBuild(tower.gems);
  const isSelected = engine.selectedTowerId === tower.id;
  const bounce = Math.sin(engine.time * 3.5 + tower.col) * 1.3 - tower.recoil * 4;
  const scale = 1 + (tower.level - 1) * 0.055;

  ctx.save();
  ctx.translate(tower.x, tower.y);

  // Selection ring
  if (isSelected) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 12, 23, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft shadow
  ctx.fillStyle = 'rgba(40, 26, 15, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 13, 18 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pure elemental aura glow
  if (build.isPure && build.pureCount >= 2) {
    ctx.fillStyle = build.accentColor;
    ctx.globalAlpha = 0.22 + Math.sin(engine.time * 4) * 0.06;
    ctx.beginPath();
    ctx.arc(0, 0, 24 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(0, bounce);

  // Cute mushroom stem
  ctx.fillStyle = '#f8ecd6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-10, -2, 20, 16, [5, 5, 8, 8]);
  ctx.fill();
  ctx.stroke();

  // Cute eyes & rosy cheeks
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-4, 5, 1.8, 0, Math.PI * 2);
  ctx.arc(4, 5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 114, 182, 0.48)';
  ctx.beginPath();
  ctx.arc(-7, 7.5, 2.2, 0, Math.PI * 2);
  ctx.arc(7, 7.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Mushroom Cap (colored by combo / element)
  const capColor = tower.gems.length === 0 ? '#a97449' : build.accentColor;
  ctx.fillStyle = capColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(-20, -20, 0, -21);
  ctx.quadraticCurveTo(20, -20, 20, 0);
  ctx.quadraticCurveTo(0, 5, -20, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cap spots
  ctx.fillStyle = 'rgba(255, 252, 240, 0.72)';
  ctx.beginPath();
  ctx.arc(-9, -9, 3.2, 0, Math.PI * 2);
  ctx.arc(8, -10, 2.8, 0, Math.PI * 2);
  ctx.arc(0, -14, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Socketed gems displayed on cap brim
  if (tower.gems.length > 0) {
    const spacing = 10;
    const startX = -((tower.gems.length - 1) * spacing) / 2;
    tower.gems.forEach((g, idx) => {
      const gx = startX + idx * spacing;
      const gy = -2;
      ctx.fillStyle = GEM_META[g].hex;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 4.5);
      ctx.lineTo(gx + 3.8, gy);
      ctx.lineTo(gx, gy + 4.5);
      ctx.lineTo(gx - 3.8, gy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  ctx.restore();

  // Level badge pill
  ctx.fillStyle = '#3b281c';
  ctx.beginPath();
  ctx.roundRect(-14, 13, 28, 12, 5);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 9px "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Lv.${tower.level}`, 0, 22);

  // Floating Accessory charm badge
  if (tower.accessory) {
    const acc = ACCESSORIES[tower.accessory];
    const floatY = Math.sin(engine.time * 4 + tower.row) * 2.5;
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = acc.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(18, -16 + floatY, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(acc.icon, 18, -12 + floatY);
  }

  ctx.restore();
}

function drawCreep(ctx: CanvasRenderingContext2D, creep: Creep, time: number): void {
  const bob = Math.abs(Math.sin(creep.bobPhase)) * 3.5;
  const r = creep.radius;
  const baseColor = creep.hitFlash > 0.2 ? '#ffffff' : ELEMENT_COLORS[creep.element];

  ctx.save();
  ctx.translate(creep.x, creep.y);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.72, r * 0.85, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // Slow aura
  if (creep.slowTimer > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.65, r + 4, r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(0, -bob);

  // Cute round storybook critter body
  ctx.fillStyle = baseColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = creep.isBoss ? 2.8 : 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Element ears/tufts
  if (creep.element === 'fire') {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(-5, -r + 2);
    ctx.lineTo(0, -r - 8);
    ctx.lineTo(5, -r + 2);
    ctx.fill();
  } else if (creep.element === 'earth') {
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.ellipse(0, -r - 2, 6, 3.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (creep.element === 'thunder') {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-r + 1, -r * 0.6, 4, 0, Math.PI * 2);
    ctx.arc(r - 1, -r * 0.6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Boss crown
  if (creep.isBoss) {
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-10, -r + 2);
    ctx.lineTo(-12, -r - 10);
    ctx.lineTo(-4, -r - 4);
    ctx.lineTo(0, -r - 12);
    ctx.lineTo(4, -r - 4);
    ctx.lineTo(12, -r - 10);
    ctx.lineTo(10, -r + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Eyes
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-r * 0.32, -1, creep.isBoss ? 2.6 : 2, 0, Math.PI * 2);
  ctx.arc(r * 0.32, -1, creep.isBoss ? 2.6 : 2, 0, Math.PI * 2);
  ctx.fill();

  // Poison tint ring
  if (creep.poisonTimer > 0) {
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Stun stars or Confuse indicator
  if (creep.stunTimer > 0) {
    const a = time * 8;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 9, -r - 6, 3, 0, Math.PI * 2);
    ctx.arc(Math.cos(a + Math.PI) * 9, -r - 6, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (creep.confuseTimer > 0) {
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 13px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, -r - 6);
  }

  // Health bar
  const barW = creep.isBoss ? 40 : 28;
  const barH = 5;
  const hpRatio = Math.max(0, creep.hp / creep.maxHp);
  ctx.fillStyle = '#2c1e16';
  ctx.fillRect(-barW / 2 - 1, -r - 11, barW + 2, barH + 2);
  ctx.fillStyle = hpRatio > 0.5 ? '#4ade80' : hpRatio > 0.25 ? '#facc15' : '#ef4444';
  ctx.fillRect(-barW / 2, -r - 10, barW * hpRatio, barH);

  ctx.restore();
}
