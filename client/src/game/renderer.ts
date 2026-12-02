import { ACCESSORIES } from './accessories';
import { ELEMENT_COLORS, GEM_META } from './elements';
import { GameEngine } from './engine';
import { resolveTowerBuild } from './recipes';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GRID_COLS, GRID_ROWS, TILE_SIZE } from './stages';
import { Creep, GemColor, StageDecoration, Tower } from './types';

const INK = '#26170e';

export function renderGame(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const { stage } = engine;

  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 1. Lush organic meadow ground (Flash-style soft grass with natural patches)
  drawTerrain(ctx, engine);

  // 2. Beveled winding dirt path with pebbles
  drawPath(ctx, engine);

  // 3. Placement grid & selected tower range (only shown when interacting)
  drawPlacementAndSelection(ctx, engine);

  // 4. Start wooden signpost & Mother Mushroom settlement
  drawStartAndFarm(ctx, engine);

  // 5. Ticking spore bombs on the path
  drawBombs(ctx, engine);

  // 6. Depth-sorted Decorations, Towers, and Creeps for authentic 2.5D overlap
  type DrawItem = { y: number; draw: () => void };
  const drawList: DrawItem[] = [];

  for (const dec of stage.decorations) {
    drawList.push({
      y: dec.kind === 'pond' || dec.kind === 'flower' ? -1000 : dec.y + 10,
      draw: () => drawDecoration(ctx, dec, engine.time),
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

  // Soft organic sun-dappled meadow patches (deterministic per stage)
  for (let i = 0; i < 18; i++) {
    const px = ((i * 197 + stage.id * 83) % (CANVAS_WIDTH - 80)) + 40;
    const py = ((i * 131 + stage.id * 59) % (CANVAS_HEIGHT - 80)) + 40;
    const rx = 42 + ((i * 23) % 36);
    const ry = 24 + ((i * 17) % 22);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 220, 0.13)' : 'rgba(52, 96, 36, 0.08)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, ((i * 37) % 10) * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hand-drawn grass tufts & tiny clovers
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

  // 1. Dark ink outer contour (classic Flash vector outline)
  ctx.strokeStyle = '#5c4124';
  ctx.lineWidth = TILE_SIZE * 0.9;
  tracePath();
  ctx.stroke();

  // 2. Beveled embankment rim
  ctx.strokeStyle = stage.palette.pathBorder;
  ctx.lineWidth = TILE_SIZE * 0.82;
  tracePath();
  ctx.stroke();

  // 3. Main warm dirt road
  ctx.strokeStyle = stage.palette.pathFill;
  ctx.lineWidth = TILE_SIZE * 0.68;
  tracePath();
  ctx.stroke();

  // 4. Inner lighter worn center track
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.38)';
  ctx.lineWidth = TILE_SIZE * 0.32;
  tracePath();
  ctx.stroke();

  // 5. Scattered smooth pebbles along the road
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
  // Subtle buildable grid only while placing a Gomphus
  if (engine.placingTower) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 240, 0.28)';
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
    ctx.strokeStyle = 'rgba(255, 244, 160, 0.9)';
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
    }
    ctx.restore();
  }
}

function drawDecoration(ctx: CanvasRenderingContext2D, dec: StageDecoration, time: number): void {
  ctx.save();
  ctx.translate(dec.x, dec.y);
  ctx.scale(dec.scale, dec.scale);

  if (dec.kind === 'tree') {
    // Classic Flash-vector cel-shaded Mushroom Revolution tree:
    // Flared tapered trunk + layered multi-puff glossy canopy with cel-shaded bottom shadow
    const sway = Math.sin(time * 1.3 + dec.x * 0.03) * 1.4;

    // Ground shadow
    ctx.fillStyle = 'rgba(30, 44, 18, 0.24)';
    ctx.beginPath();
    ctx.ellipse(2, 18, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flared wooden trunk with highlight strip
    ctx.fillStyle = '#8b5a32';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.quadraticCurveTo(-7, 9, -12, 17);
    ctx.quadraticCurveTo(0, 20, 12, 17);
    ctx.quadraticCurveTo(7, 9, 6, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#a87244';
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.quadraticCurveTo(-5, 8, -7, 15);
    ctx.lineTo(-2, 15);
    ctx.quadraticCurveTo(-1, 8, -1, -2);
    ctx.closePath();
    ctx.fill();

    // Layered scalloped canopy puffs
    ctx.save();
    ctx.translate(sway, 0);

    // Lower darker canopy base
    ctx.fillStyle = '#2f6e27';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-13, -3, 14, 0, Math.PI * 2);
    ctx.arc(13, -3, 14, 0, Math.PI * 2);
    ctx.arc(0, -14, 18, 0, Math.PI * 2);
    ctx.arc(0, 1, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Main bright foliage puffs (no inner outline, clean cel-shaded silhouette)
    ctx.fillStyle = dec.tint;
    ctx.beginPath();
    ctx.arc(-12, -5, 13, 0, Math.PI * 2);
    ctx.arc(12, -5, 13, 0, Math.PI * 2);
    ctx.arc(0, -16, 17, 0, Math.PI * 2);
    ctx.arc(0, -3, 13, 0, Math.PI * 2);
    ctx.fill();

    // Top-left glossy sun-dappled highlight arcs
    ctx.fillStyle = 'rgba(218, 252, 148, 0.48)';
    ctx.beginPath();
    ctx.ellipse(-6, -21, 9, 5.5, -0.35, 0, Math.PI * 2);
    ctx.ellipse(-16, -9, 5.5, 3.5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(8, -12, 5, 3.2, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Crisp outer rim stroke for the top puff
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(0, -16, 17, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    ctx.restore();
  } else if (dec.kind === 'pond') {
    ctx.fillStyle = '#528fa3';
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

    // Lily pad
    ctx.fillStyle = '#4da33b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(9, 2, 6, 0.3, Math.PI * 2 - 0.3);
    ctx.lineTo(9, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-9, -4, 7, 0.3, 2.1);
    ctx.stroke();
  } else if (dec.kind === 'rock') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = dec.tint;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-18, 9);
    ctx.lineTo(-13, -10);
    ctx.lineTo(5, -14);
    ctx.lineTo(18, 3);
    ctx.lineTo(13, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(-11, -8);
    ctx.lineTo(4, -12);
    ctx.lineTo(7, -2);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
  } else if (dec.kind === 'stump') {
    ctx.fillStyle = dec.tint;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 7, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0be8d';
    ctx.beginPath();
    ctx.ellipse(0, -1, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (dec.kind === 'bush') {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = dec.tint;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-10, 2, 11, 0, Math.PI * 2);
    ctx.arc(10, 2, 11, 0, Math.PI * 2);
    ctx.arc(0, -5, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(220, 255, 160, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-4, -9, 6, 3.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Wildflower cluster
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

  // Classic wooden arrow signpost at entry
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

  // Giant Mother Mushroom Settlement at the farm goal
  ctx.save();
  ctx.translate(end.x, end.y);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 17, 25, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cozy cottage stalk
  ctx.fillStyle = '#fff3d6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-14, -3, 28, 20, 7);
  ctx.fill();
  ctx.stroke();

  // Underside gill rim
  ctx.fillStyle = '#e8cfa0';
  ctx.beginPath();
  ctx.ellipse(0, -3, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bright red spotted mushroom dome roof
  ctx.fillStyle = '#e04338';
  ctx.beginPath();
  ctx.moveTo(-23, -3);
  ctx.quadraticCurveTo(-22, -26, 0, -28);
  ctx.quadraticCurveTo(22, -26, 23, -3);
  ctx.quadraticCurveTo(0, 2, -23, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cel highlight & spots
  ctx.fillStyle = '#fff9ec';
  ctx.beginPath();
  ctx.ellipse(-9, -15, 4.5, 3.5, -0.3, 0, Math.PI * 2);
  ctx.ellipse(8, -16, 4, 3, 0.3, 0, Math.PI * 2);
  ctx.ellipse(0, -21, 3.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arched wooden door
  ctx.fillStyle = '#8b5a2b';
  ctx.beginPath();
  ctx.roundRect(-5, 5, 10, 12, [5, 5, 0, 0]);
  ctx.fill();
  ctx.stroke();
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

    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(-3, -3, 3, 0, Math.PI * 2);
    ctx.fill();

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
    // Blue Pearl — glossy round pearl
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (color === 'white') {
    // White Diamond — tall 4-point diamond
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.25);
    ctx.lineTo(r * 0.95, 0);
    ctx.lineTo(0, r * 1.25);
    ctx.lineTo(-r * 0.95, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (color === 'green') {
    // Green Emerald — chamfered rectangle cut
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, -r);
    ctx.lineTo(r * 0.65, -r);
    ctx.lineTo(r, -r * 0.55);
    ctx.lineTo(r, r * 0.55);
    ctx.lineTo(r * 0.65, r);
    ctx.lineTo(-r * 0.65, r);
    ctx.lineTo(-r, r * 0.55);
    ctx.lineTo(-r, -r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Red Ruby / Yellow Topaz — classic 6-sided faceted gem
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

  // Specular gem glint
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(-r * 0.28, -r * 0.3, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTower(ctx: CanvasRenderingContext2D, engine: GameEngine, tower: Tower): void {
  const build = resolveTowerBuild(tower.gems);
  const isSelected = engine.selectedTowerId === tower.id;
  const bounce = Math.sin(engine.time * 3.6 + tower.col * 0.9) * 1.4 - tower.recoil * 4.5;
  const scale = 0.96 + (tower.level - 1) * 0.065;

  ctx.save();
  ctx.translate(tower.x, tower.y);

  // Selection ring
  if (isSelected) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 13, 24, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(35, 25, 14, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 19 * scale, 7.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pure elemental glowing halo
  if (build.isPure && build.pureCount >= 2) {
    ctx.fillStyle = build.accentColor;
    ctx.globalAlpha = 0.24 + Math.sin(engine.time * 4.5) * 0.07;
    ctx.beginPath();
    ctx.arc(0, -2, 25 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(0, bounce);

  // 1. Plump pear-shaped Gomphus stem with cel shading
  ctx.fillStyle = '#fbf0d9';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(-9, -3);
  ctx.quadraticCurveTo(-13, 12, -8, 15);
  ctx.quadraticCurveTo(0, 17, 8, 15);
  ctx.quadraticCurveTo(13, 12, 9, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right-side stem cel shadow
  ctx.fillStyle = 'rgba(180, 140, 96, 0.26)';
  ctx.beginPath();
  ctx.moveTo(4, -2);
  ctx.quadraticCurveTo(10, 10, 6, 14);
  ctx.quadraticCurveTo(11, 11, 8, -2);
  ctx.closePath();
  ctx.fill();

  // Expressive anime/Flash eyes with white shine dots + rosy cheeks
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(-4.2, 6, 2.1, 2.7, 0, 0, Math.PI * 2);
  ctx.ellipse(4.2, 6, 2.1, 2.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-4.8, 5, 0.9, 0, Math.PI * 2);
  ctx.arc(3.6, 5, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 114, 182, 0.52)';
  ctx.beginPath();
  ctx.ellipse(-7.5, 8.8, 2.6, 1.5, 0, 0, Math.PI * 2);
  ctx.ellipse(7.5, 8.8, 2.6, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Classic pleated gill underside visible beneath cap
  ctx.fillStyle = '#e9d3ad';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.ellipse(0, -1, 18.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gill lines
  ctx.strokeStyle = 'rgba(120, 82, 46, 0.45)';
  ctx.lineWidth = 1;
  for (let gx = -12; gx <= 12; gx += 6) {
    ctx.beginPath();
    ctx.moveTo(gx, -4);
    ctx.lineTo(gx * 0.7, 3);
    ctx.stroke();
  }

  // 3. Classic domed cel-shaded Gomphus Cap
  const capColor = tower.gems.length === 0 ? '#b37a4c' : build.accentColor;
  ctx.fillStyle = capColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-21, -2);
  ctx.bezierCurveTo(-22, -23, 22, -23, 21, -2);
  ctx.quadraticCurveTo(0, 3, -21, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lower-right cel-shade crescent on cap
  ctx.fillStyle = 'rgba(38, 23, 14, 0.16)';
  ctx.beginPath();
  ctx.moveTo(4, -19);
  ctx.quadraticCurveTo(19, -15, 20, -2);
  ctx.quadraticCurveTo(10, 1, -3, 0);
  ctx.quadraticCurveTo(12, -4, 4, -19);
  ctx.closePath();
  ctx.fill();

  // Glossy Flash highlight oval on upper-left of cap
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-9, -12, 6.5, 3.6, -0.45, 0, Math.PI * 2);
  ctx.fill();

  // Cap spots
  ctx.fillStyle = 'rgba(255, 250, 235, 0.78)';
  ctx.beginPath();
  ctx.ellipse(8, -11, 3.4, 2.5, 0.35, 0, Math.PI * 2);
  ctx.ellipse(0, -15, 2.6, 2.0, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Element-specific silhouette ornaments on the cap
  if (build.element === 'fire') {
    // Flame crest on top
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-5, -18);
    ctx.quadraticCurveTo(0, -30, 5, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (build.element === 'earth') {
    // Dual sprouting leaves on top
    ctx.fillStyle = '#86efac';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-5, -21, 6, 3, -0.45, 0, Math.PI * 2);
    ctx.ellipse(5, -21, 6, 3, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (build.element === 'thunder') {
    // Golden electric crown spikes
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, -17);
    ctx.lineTo(-5, -25);
    ctx.lineTo(0, -19);
    ctx.lineTo(5, -25);
    ctx.lineTo(8, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (build.element === 'water') {
    // Glossy water droplet finial
    ctx.fillStyle = '#93c5fd';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.quadraticCurveTo(6, -19, 0, -17);
    ctx.quadraticCurveTo(-6, -19, 0, -27);
    ctx.fill();
    ctx.stroke();
  } else if (build.element === 'wind') {
    // Tiny wind wing tufts on sides
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-20, -9, 5, 2.8, -0.4, 0, Math.PI * 2);
    ctx.ellipse(20, -9, 5, 2.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 5. Socketed Gems with distinct jewel shapes
  if (tower.gems.length > 0) {
    const spacing = 11;
    const startX = -((tower.gems.length - 1) * spacing) / 2;
    tower.gems.forEach((g, idx) => {
      drawGemJewel(ctx, g, startX + idx * spacing, -2, 4.4);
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
    ctx.arc(19, -17 + floatY, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(acc.icon, 19, -13 + floatY);
  }

  ctx.restore();
}

function drawCreep(ctx: CanvasRenderingContext2D, creep: Creep, time: number): void {
  const bob = Math.abs(Math.sin(creep.bobPhase)) * 3.8;
  const r = creep.radius;
  const flash = creep.hitFlash > 0.2;

  ctx.save();
  ctx.translate(creep.x, creep.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.78, r * 0.88, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Slow frost ring
  if (creep.slowTimer > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.7, r + 4, r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(0, -bob);
  ctx.strokeStyle = INK;
  ctx.lineWidth = creep.isBoss ? 2.6 : 2;

  switch (creep.kind) {
    case 'egg': {
      // Classic speckled Egg critter with tiny feet
      ctx.fillStyle = flash ? '#ffffff' : '#f8f0dc';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.86, r * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d6b98c';
      ctx.beginPath();
      ctx.arc(-4, -5, 2.6, 0, Math.PI * 2);
      ctx.arc(5, 3, 2.2, 0, Math.PI * 2);
      ctx.fill();
      drawCuteEyes(ctx, 3.6, -1, 1.8);
      break;
    }

    case 'green_ball': {
      // Classic glossy Green Ball with leaf sprout
      ctx.fillStyle = flash ? '#ffffff' : '#65c452';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.ellipse(-4, -5, 4, 2.5, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.ellipse(3, -r - 2, 5.5, 3, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteEyes(ctx, 4.2, 0, 2);
      break;
    }

    case 'snowball': {
      // Fluffy icy Snowball
      ctx.fillStyle = flash ? '#ffffff' : '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.arc(2, 3, r * 0.65, 0.2, Math.PI * 0.9);
      ctx.fill();
      drawCuteEyes(ctx, 4, -1, 1.9);
      break;
    }

    case 'crab': {
      // Classic snapping Crab with claws & legs
      const snap = Math.sin(time * 12 + creep.bobPhase) * 3;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      // Legs
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 8, 4);
        ctx.lineTo(side * 15, 9);
        ctx.moveTo(side * 9, 0);
        ctx.lineTo(side * 16, 3);
        ctx.stroke();
      }
      // Pincers
      ctx.fillStyle = flash ? '#ffffff' : '#ef5343';
      ctx.beginPath();
      ctx.arc(-12, -8 + snap * 0.4, 5, 0.4, Math.PI * 1.9);
      ctx.arc(12, -8 - snap * 0.4, 5, 0.4, Math.PI * 1.9);
      ctx.fill();
      ctx.stroke();
      // Wide crab shell
      ctx.beginPath();
      ctx.ellipse(0, 1, r * 1.05, r * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteEyes(ctx, 4.5, -2, 2);
      break;
    }

    case 'octopus': {
      // Plump Octopus with wiggling tentacles
      ctx.fillStyle = flash ? '#ffffff' : '#5887d6';
      for (let t = -2; t <= 2; t++) {
        const wag = Math.sin(time * 9 + t * 1.3) * 2.5;
        ctx.beginPath();
        ctx.ellipse(t * 4.5 + wag * 0.4, r * 0.65, 3.2, 5.5, wag * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, -1, r * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteEyes(ctx, 4.4, -1, 2.2);
      break;
    }

    case 'red_fire':
    case 'blue_fire': {
      // Flickering Red Fire / Blue Fire teardrop sprites
      const flicker = Math.sin(time * 16 + creep.bobPhase) * 2.2;
      const outer = creep.kind === 'red_fire' ? '#ef4444' : '#38bdf8';
      const inner = creep.kind === 'red_fire' ? '#fde047' : '#e0f2fe';
      ctx.fillStyle = flash ? '#ffffff' : outer;
      ctx.beginPath();
      ctx.moveTo(0, -r - 7 + flicker);
      ctx.bezierCurveTo(r * 1.2, -2, r * 1.1, r, 0, r);
      ctx.bezierCurveTo(-r * 1.1, r, -r * 1.2, -2, 0, -r - 7 + flicker);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.ellipse(0, 3, r * 0.5, r * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCuteEyes(ctx, 3.8, 1, 1.9);
      break;
    }

    case 'butterfly': {
      // Flapping Butterfree-style Butterfly
      const flap = Math.sin(time * 18 + creep.bobPhase) * 0.38;
      ctx.fillStyle = flash ? '#ffffff' : '#f4d35e';
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.rotate(flap);
        ctx.beginPath();
        ctx.ellipse(9, -4, 9, 6.5, -0.3, 0, Math.PI * 2);
        ctx.ellipse(7, 5, 6.5, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#5b3e96';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.8, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteEyes(ctx, 2.2, -3, 1.4);
      break;
    }

    case 'yellow_bird': {
      // Spiky electric Yellow Bird (Zapdos-inspired)
      const wing = Math.sin(time * 16 + creep.bobPhase) * 4;
      ctx.fillStyle = flash ? '#ffffff' : '#facc15';
      // Jagged wings
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(-18, -7 + wing);
      ctx.lineTo(-13, 3 + wing * 0.5);
      ctx.lineTo(-17, 7);
      ctx.lineTo(-3, 5);
      ctx.moveTo(4, 0);
      ctx.lineTo(18, -7 + wing);
      ctx.lineTo(13, 3 + wing * 0.5);
      ctx.lineTo(17, 7);
      ctx.lineTo(3, 5);
      ctx.fill();
      ctx.stroke();
      // Round spiky head/body
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Beak
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-3, 2);
      ctx.lineTo(3, 2);
      ctx.lineTo(0, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawCuteEyes(ctx, 3.6, -2, 1.7);
      break;
    }

    case 'rock_golem': {
      // Faceted Geodude-style Rock Golem with hovering rocky fists
      const fistBob = Math.sin(time * 8 + creep.bobPhase) * 2.5;
      ctx.fillStyle = flash ? '#ffffff' : '#8d867a';
      // Hovering fists
      ctx.beginPath();
      ctx.arc(-r - 4, 2 + fistBob, 5.5, 0, Math.PI * 2);
      ctx.arc(r + 4, 2 - fistBob, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Faceted torso
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.55);
      ctx.lineTo(0, -r * 1.05);
      ctx.lineTo(r * 0.85, -r * 0.55);
      ctx.lineTo(r * 0.95, r * 0.55);
      ctx.lineTo(0, r * 0.95);
      ctx.lineTo(-r * 0.95, r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawCuteEyes(ctx, 4.4, -1, 2);
      break;
    }

    case 'electric_rod': {
      // Charged floating Electric Rod
      ctx.fillStyle = flash ? '#ffffff' : '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(-6, -r, 12, r * 2, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, -r, 5, 0, Math.PI * 2);
      ctx.arc(0, r, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteEyes(ctx, 2.8, 0, 1.5);
      break;
    }

    case 'mud_slime': {
      // Oozing Mud Slime
      ctx.fillStyle = flash ? '#ffffff' : '#7c5c43';
      ctx.beginPath();
      ctx.moveTo(-r * 1.1, r * 0.7);
      ctx.quadraticCurveTo(-r * 1.15, -r * 0.95, 0, -r * 0.95);
      ctx.quadraticCurveTo(r * 1.15, -r * 0.95, r * 1.1, r * 0.7);
      ctx.quadraticCurveTo(0, r * 1.05, -r * 1.1, r * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawCuteEyes(ctx, 4.6, -1, 2.2);
      break;
    }

    case 'purple_boss':
    default: {
      // Towering classic Purple Boss with horns, crown & elemental ring
      ctx.strokeStyle = ELEMENT_COLORS[creep.element];
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillStyle = flash ? '#ffffff' : '#6b2fa0';
      // Horns
      ctx.beginPath();
      ctx.moveTo(-12, -r * 0.6);
      ctx.lineTo(-19, -r - 8);
      ctx.lineTo(-5, -r * 0.85);
      ctx.moveTo(12, -r * 0.6);
      ctx.lineTo(19, -r - 8);
      ctx.lineTo(5, -r * 0.85);
      ctx.fill();
      ctx.stroke();

      // Boss body
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Golden crown
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(-9, -r + 3);
      ctx.lineTo(-10, -r - 7);
      ctx.lineTo(-3, -r - 2);
      ctx.lineTo(0, -r - 9);
      ctx.lineTo(3, -r - 2);
      ctx.lineTo(10, -r - 7);
      ctx.lineTo(9, -r + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing yellow boss eyes
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(-6, -2, 3.6, 3, -0.2, 0, Math.PI * 2);
      ctx.ellipse(6, -2, 3.6, 3, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  // Poison ring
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
    ctx.arc(Math.cos(a) * 9, -r - 7, 3, 0, Math.PI * 2);
    ctx.arc(Math.cos(a + Math.PI) * 9, -r - 7, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (creep.confuseTimer > 0) {
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 14px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, -r - 7);
  }

  // Health bar
  const barW = creep.isBoss ? 44 : 28;
  const barH = 5;
  const hpRatio = Math.max(0, creep.hp / creep.maxHp);
  ctx.fillStyle = INK;
  ctx.fillRect(-barW / 2 - 1, -r - 13, barW + 2, barH + 2);
  ctx.fillStyle = hpRatio > 0.5 ? '#4ade80' : hpRatio > 0.25 ? '#facc15' : '#ef4444';
  ctx.fillRect(-barW / 2, -r - 12, barW * hpRatio, barH);

  ctx.restore();
}

function drawCuteEyes(ctx: CanvasRenderingContext2D, spread: number, y: number, r: number): void {
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-spread, y, r, 0, Math.PI * 2);
  ctx.arc(spread, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-spread - r * 0.28, y - r * 0.3, r * 0.38, 0, Math.PI * 2);
  ctx.arc(spread - r * 0.28, y - r * 0.3, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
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
