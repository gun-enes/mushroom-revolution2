import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Pause, Play, RotateCcw, Save, Volume2, VolumeX, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ACCESSORIES } from '../game/accessories';
import { ELEMENT_LABELS, GEM_META, GEM_ORDER } from '../game/elements';
import { BASE_TOWER_COST, GameEngine } from '../game/engine';
import { resolveTowerBuild } from '../game/recipes';
import { renderGame, renderMinimap, resetTerrainCache } from '../game/renderer';
import { getGemSpriteKey, getSpriteUrl, getTowerSpriteKey } from '../game/sprites';
import { VIEWPORT_HEIGHT, VIEWPORT_WIDTH } from '../game/stages';
import { AccessoryDef, GemColor, MedalType, RunSnapshot, StageDefinition, TargetingMode } from '../game/types';
import { AccessoryModal } from './AccessoryModal';
import { StageResultModal } from './StageResultModal';

interface GameScreenProps {
  stage: StageDefinition;
  initialSnapshot?: RunSnapshot;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenCodex: () => void;
  onRecipeDiscovered: (recipeId: string) => void;
  onAutoSave: (snapshot: RunSnapshot) => void;
  onStageEnd: (result: { cleared: boolean; score: number; wave: number; kills: number; medal: MedalType }) => void;
  onExit: (snapshot: RunSnapshot | null) => void;
  onRestart: () => void;
}

const TARGET_MODES: TargetingMode[] = ['first', 'strongest', 'weakest', 'closest'];

export const GameScreen: React.FC<GameScreenProps> = ({
  stage,
  initialSnapshot,
  soundEnabled,
  onToggleSound,
  onOpenCodex,
  onRecipeDiscovered,
  onAutoSave,
  onStageEnd,
  onExit,
  onRestart,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const keysHeld = useRef<Set<string>>(new Set());
  const dragPanRef = useRef<{ active: boolean; lastX: number; lastY: number; moved: boolean }>({
    active: false,
    lastX: 0,
    lastY: 0,
    moved: false,
  });
  const minimapDragRef = useRef(false);

  const [, setTick] = useState(0);
  const [rightTab, setRightTab] = useState<'element' | 'accessories'>('element');
  const [menuOpen, setMenuOpen] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [milestoneModal, setMilestoneModal] = useState<{ choices: AccessoryDef[]; wave: number } | null>(null);
  const [endResult, setEndResult] = useState<{
    cleared: boolean;
    score: number;
    wave: number;
    kills: number;
    medal: MedalType;
  } | null>(null);

  useEffect(() => {
    resetTerrainCache(stage);
    const engine = new GameEngine(
      stage,
      {
        onHudChange: () => setTick((n) => n + 1),
        onSound: (ev) => soundEngine.play(ev),
        onRecipeDiscovered,
        onAccessoryMilestone: (choices, wave) => setMilestoneModal({ choices, wave }),
        onStageEnd: (res) => {
          setEndResult(res);
          onStageEnd(res);
        },
        onAutoSave,
      },
      initialSnapshot
    );
    engineRef.current = engine;
    setMilestoneModal(null);
    setEndResult(null);
    setTick((n) => n + 1);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Smooth WASD / Arrow-key map scrolling (classic MR1 feature!)
      const panSpeed = 360 * dt;
      if (keysHeld.current.has('w') || keysHeld.current.has('arrowup')) engine.panCamera(0, -panSpeed);
      if (keysHeld.current.has('s') || keysHeld.current.has('arrowdown')) engine.panCamera(0, panSpeed);
      if (keysHeld.current.has('a') || keysHeld.current.has('arrowleft')) engine.panCamera(-panSpeed, 0);
      if (keysHeld.current.has('d') || keysHeld.current.has('arrowright')) engine.panCamera(panSpeed, 0);

      engine.update(dt);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) renderGame(ctx, engine);

      const mCanvas = minimapRef.current;
      const mCtx = mCanvas?.getContext('2d');
      if (mCtx) renderMinimap(mCtx, engine);

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysHeld.current.add(k);
      if (k === 'escape') {
        engine.placingTower = false;
        engine.pendingGemColor = null;
        engine.pendingAccessoryId = null;
        engine.selectedTowerId = null;
        setTick((n) => n + 1);
      } else if (k === ' ') {
        e.preventDefault();
        engine.paused = !engine.paused;
        setTick((n) => n + 1);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeld.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [stage.id, initialSnapshot]);

  const engine = engineRef.current;

  const toWorldCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !engine) return null;
    const rect = canvas.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * VIEWPORT_WIDTH;
    const vy = ((e.clientY - rect.top) / rect.height) * VIEWPORT_HEIGHT;
    return { x: vx + engine.cameraX, y: vy + engine.cameraY };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!engine) return;
    if (!engine.placingTower && !engine.pendingGemColor && !engine.pendingAccessoryId) {
      dragPanRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, moved: false };
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!engine) return;
    engine.hoverWorld = toWorldCoords(e);

    if (dragPanRef.current.active) {
      const dx = e.clientX - dragPanRef.current.lastX;
      const dy = e.clientY - dragPanRef.current.lastY;
      if (Math.hypot(dx, dy) > 3) dragPanRef.current.moved = true;
      if (dragPanRef.current.moved) {
        engine.panCamera(-dx, -dy);
        dragPanRef.current.lastX = e.clientX;
        dragPanRef.current.lastY = e.clientY;
      }
    }
  };

  const handleCanvasMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const wasDrag = dragPanRef.current.moved;
    dragPanRef.current.active = false;
    dragPanRef.current.moved = false;
    if (wasDrag || !engine) return;

    const pt = toWorldCoords(e);
    if (!pt) return;

    const existing = engine.getTowerAt(pt.x, pt.y);

    // If holding a gem from inventory, socket directly into clicked tower!
    if (engine.pendingGemColor) {
      if (existing) {
        engine.selectedTowerId = existing.id;
        engine.socketGem(existing.id, engine.pendingGemColor, false);
      } else {
        engine.pendingGemColor = null;
      }
      setTick((n) => n + 1);
      return;
    }

    // If holding an accessory, equip directly onto clicked tower!
    if (engine.pendingAccessoryId) {
      if (existing) {
        engine.selectedTowerId = existing.id;
        engine.equipAccessory(existing.id, engine.pendingAccessoryId);
      } else {
        engine.pendingAccessoryId = null;
      }
      setTick((n) => n + 1);
      return;
    }

    if (existing) {
      engine.selectedTowerId = existing.id;
      engine.placingTower = false;
      setTick((n) => n + 1);
      return;
    }

    if (engine.placingTower) {
      engine.placeTower(pt.x, pt.y);
      setTick((n) => n + 1);
    } else {
      engine.selectedTowerId = null;
      setTick((n) => n + 1);
    }
  };

  const handleMinimapPointer = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const mCanvas = minimapRef.current;
    if (!mCanvas || !engine) return;
    const rect = mCanvas.getBoundingClientRect();
    const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    engine.centerCameraOn(rx * engine.stage.worldWidth, ry * engine.stage.worldHeight);
  };

  const handleManualSave = () => {
    if (!engine || engine.finished) return;
    onAutoSave(engine.exportSnapshot());
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 1800);
  };

  const selectedTower = engine?.getSelectedTower() || null;
  const selectedStats = engine && selectedTower ? engine.getTowerStats(selectedTower) : null;
  const selectedBuild = selectedTower ? resolveTowerBuild(selectedTower.gems) : null;

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '12px 10px',
      }}
    >
      {/* Classic 800x644 Flash Game Window */}
      <div
        style={{
          width: 806,
          maxWidth: '100%',
          border: '3px solid #23170e',
          borderRadius: 10,
          overflow: 'hidden',
          boxShadow: '0 14px 40px rgba(0,0,0,0.65)',
          background: '#efe9d4',
        }}
      >
        {/* Top 800x520 Playfield Viewport */}
        <div style={{ position: 'relative', width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT, maxWidth: '100%' }}>
          <canvas
            ref={canvasRef}
            width={VIEWPORT_WIDTH}
            height={VIEWPORT_HEIGHT}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onMouseLeave={() => {
              dragPanRef.current.active = false;
              if (engine) engine.hoverWorld = null;
            }}
            style={{
              width: '100%',
              height: '100%',
              display: 'block',
              cursor:
                engine?.placingTower || engine?.pendingGemColor || engine?.pendingAccessoryId
                  ? 'crosshair'
                  : 'grab',
            }}
          />

          {/* Top-Left Classic HUD Text: WAVE / SCORE / ENEMIES REMAINING */}
          <div
            style={{
              position: 'absolute',
              top: 8,
              left: 12,
              pointerEvents: 'none',
              lineHeight: 1.2,
            }}
          >
            <div style={{ display: 'flex', gap: 22, fontSize: '1.12rem' }}>
              <span className="hud-text-red">
                WAVE {engine?.currentWave ?? 0} / {stage.totalWaves}
              </span>
              <span className="hud-text-red">SCORE {engine?.score ?? 0}</span>
            </div>
            <div className="hud-text-red" style={{ fontSize: '0.96rem', marginTop: 2, paddingLeft: 16 }}>
              {engine?.getEnemiesRemaining() ?? 0} ENEMIES REMAINING
            </div>
          </div>

          {/* Pending Mode Banner (if placing gem / accessory) */}
          {(engine?.placingTower || engine?.pendingGemColor || engine?.pendingAccessoryId) && (
            <div
              style={{
                position: 'absolute',
                top: 8,
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'rgba(59, 40, 28, 0.85)',
                color: '#fef3c7',
                padding: '4px 12px',
                borderRadius: 999,
                fontSize: '0.78rem',
                fontWeight: 700,
                pointerEvents: 'none',
              }}
            >
              {engine.placingTower
                ? 'Click open sand to plant Gomphus ($100) • Esc to cancel'
                : engine.pendingGemColor
                  ? `Click a Gomphus to socket ${GEM_META[engine.pendingGemColor].gemName} • Esc to cancel`
                  : 'Click a Gomphus to equip Accessory • Esc to cancel'}
            </div>
          )}

          {/* Selected Gomphus Floating Inspector Popover (Top-Right of Playfield) */}
          {selectedTower && selectedStats && selectedBuild && engine && (
            <div
              className="storybook-panel"
              style={{
                position: 'absolute',
                top: 10,
                right: 10,
                width: 228,
                padding: '9px 10px',
                boxShadow: '0 5px 16px rgba(0,0,0,0.35)',
                zIndex: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <img
                    src={getSpriteUrl(getTowerSpriteKey(selectedBuild.element))}
                    alt={selectedBuild.name}
                    style={{ width: 28, height: 34, objectFit: 'contain' }}
                  />
                  <div>
                    <div className="font-display" style={{ fontSize: '0.92rem', lineHeight: 1.1 }}>
                      {selectedBuild.name}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#6d523e' }}>
                      LV.{selectedTower.level}/{selectedStats.maxLevel} • {ELEMENT_LABELS[selectedBuild.element]}
                    </div>
                  </div>
                </div>
                <button
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
                  onClick={() => {
                    engine.selectedTowerId = null;
                    setTick((n) => n + 1);
                  }}
                >
                  <X size={15} />
                </button>
              </div>

              <div style={{ fontSize: '0.72rem', color: '#5b412e', marginBottom: 6, lineHeight: 1.3 }}>
                {selectedBuild.description}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.73rem',
                  fontWeight: 800,
                  background: 'rgba(255,255,255,0.6)',
                  borderRadius: 6,
                  padding: '3px 7px',
                  marginBottom: 6,
                }}
              >
                <span>DMG {selectedStats.minDamage}-{selectedStats.maxDamage}</span>
                <span>RNG {selectedStats.range}</span>
                <span>{selectedStats.fireRate.toFixed(1)}/s</span>
              </div>

              {/* 3 Gem Sockets */}
              <div style={{ display: 'flex', gap: 5, marginBottom: 6 }}>
                {[0, 1, 2].map((slot) => {
                  const gem = selectedTower.gems[slot];
                  const open = slot < selectedStats.maxSlots;
                  return (
                    <div
                      key={slot}
                      style={{
                        flex: 1,
                        height: 26,
                        borderRadius: 6,
                        border: `1.5px ${open ? 'solid' : 'dashed'} #6d4c32`,
                        background: open ? '#fffaf0' : 'rgba(0,0,0,0.07)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.67rem',
                        color: '#7c5d41',
                      }}
                    >
                      {gem ? (
                        <img
                          src={getSpriteUrl(getGemSpriteKey(gem))}
                          alt={gem}
                          style={{ width: 16, height: 20, objectFit: 'contain' }}
                        />
                      ) : open ? (
                        'Slot'
                      ) : (
                        `LV.${slot + 1}`
                      )}
                    </div>
                  );
                })}
              </div>

              {selectedTower.accessory && (
                <div style={{ fontSize: '0.72rem', marginBottom: 6, fontWeight: 700, color: '#6b3f16' }}>
                  Charm: {ACCESSORIES[selectedTower.accessory].icon} {ACCESSORIES[selectedTower.accessory].name}
                </div>
              )}

              {/* Quick targeting cycle + Upgrade + Sell */}
              <div style={{ display: 'flex', gap: 5, marginBottom: 5 }}>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1, padding: '4px 6px', fontSize: '0.75rem' }}
                  disabled={selectedStats.upgradeCost === null || engine.gold < selectedStats.upgradeCost}
                  onClick={() => engine.upgradeTower(selectedTower.id)}
                >
                  {selectedStats.upgradeCost !== null ? `LEVEL UP ($${selectedStats.upgradeCost})` : 'MAX LV'}
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  style={{ padding: '4px 7px', fontSize: '0.74rem' }}
                  onClick={() => engine.sellTower(selectedTower.id)}
                >
                  +$ {selectedStats.sellValue}
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.7rem' }}>
                <span>Target:</span>
                <button
                  className="btn btn-sm"
                  style={{ padding: '2px 7px', fontSize: '0.7rem', textTransform: 'capitalize' }}
                  onClick={() => {
                    const idx = TARGET_MODES.indexOf(selectedTower.targeting);
                    engine.setTowerTargeting(selectedTower.id, TARGET_MODES[(idx + 1) % TARGET_MODES.length]);
                  }}
                >
                  {selectedTower.targeting}
                </button>
              </div>
            </div>
          )}

          {/* Bottom-Left Floating SPEED X 1 / X 2 Toggle (Exact Screenshot Position!) */}
          <button
            onClick={() => {
              if (!engine) return;
              engine.speedMultiplier = engine.speedMultiplier === 1 ? 2 : 1;
              setTick((n) => n + 1);
            }}
            className="hud-text-gold"
            style={{
              position: 'absolute',
              bottom: 6,
              left: 12,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '1.22rem',
              padding: '2px 4px',
            }}
            title="Toggle Game Speed (1x / 2x)"
          >
            SPEED X {engine?.speedMultiplier ?? 1}
          </button>

          {/* Bottom-Right Floating NEXT WAVE XX SEC. Button (Exact Screenshot Position!) */}
          {engine && engine.currentWave < stage.totalWaves && (
            <button
              onClick={() => {
                engine.startNextWave();
                setTick((n) => n + 1);
              }}
              className="hud-text-gold"
              style={{
                position: 'absolute',
                bottom: 6,
                right: 14,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1.18rem',
                padding: '2px 4px',
              }}
              title="Click to launch next wave immediately"
            >
              NEXT WAVE {Math.max(0, Math.ceil(engine.nextWaveCountdown))} SEC.
            </button>
          )}
        </div>

        {/* Bottom 800x124 Iconic Wooden Vine HUD Bar (Matched 1:1 to Original Screenshot!) */}
        <div className="wood-hud-bar">
          <div className="wood-hud-vines" />
          <div className="wood-hud-grass" />

          {/* Section 1: Live Minimap */}
          <div
            style={{
              width: 124,
              padding: '19px 8px 14px 10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <canvas
              ref={minimapRef}
              width={106}
              height={76}
              onMouseDown={(e) => {
                minimapDragRef.current = true;
                handleMinimapPointer(e);
              }}
              onMouseMove={(e) => {
                if (minimapDragRef.current) handleMinimapPointer(e);
              }}
              onMouseUp={() => {
                minimapDragRef.current = false;
              }}
              onMouseLeave={() => {
                minimapDragRef.current = false;
              }}
              style={{
                width: 106,
                height: 76,
                border: '2px solid #784824',
                borderRadius: 3,
                cursor: 'pointer',
                display: 'block',
                boxShadow: 'inset 0 0 4px rgba(0,0,0,0.25)',
              }}
              title="Click or drag to scroll the island map (or use WASD / Arrow keys)"
            />
          </div>

          <div className="wood-pillar" />

          {/* Section 2: Gomphus ($100) + 5 Elemental Gems Shop ($200 each) */}
          <div
            style={{
              width: 282,
              padding: '15px 10px 12px 10px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            {/* Top row: Gomphus $100 button + subtle pan hint */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <button
                className="hud-shop-btn"
                disabled={!engine || engine.gold < BASE_TOWER_COST}
                onClick={() => {
                  if (!engine) return;
                  engine.placingTower = !engine.placingTower;
                  engine.pendingGemColor = null;
                  engine.pendingAccessoryId = null;
                  if (engine.placingTower) engine.selectedTowerId = null;
                  setTick((n) => n + 1);
                }}
                style={{
                  flexDirection: 'row',
                  gap: 5,
                  padding: '2px 7px',
                  background: engine?.placingTower ? 'rgba(255, 235, 130, 0.5)' : 'transparent',
                }}
                title="Plant a Gomphus Mushroom ($100)"
              >
                <img
                  src={getSpriteUrl('tower_neutral')}
                  alt="Gomphus"
                  style={{ width: 28, height: 34, objectFit: 'contain' }}
                />
                <span className="hud-text-blue" style={{ fontSize: '0.92rem' }}>
                  $100
                </span>
              </button>

              <button
                className="hud-shop-btn"
                onClick={onOpenCodex}
                style={{ fontSize: '0.73rem', color: '#4c2c13', fontWeight: 800, padding: '3px 7px' }}
                title="Open Gem Recipe Book"
              >
                <BookOpen size={14} /> RECIPES
              </button>
            </div>

            {/* Bottom row: Five $200 Gems (buy into ELEMENT bag) */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 4 }}>
              {GEM_ORDER.map((color: GemColor) => {
                const meta = GEM_META[color];
                return (
                  <button
                    key={color}
                    className="hud-shop-btn"
                    disabled={!engine || engine.gold < meta.cost}
                    onClick={() => {
                      if (!engine) return;
                      engine.buyGem(color);
                      setRightTab('element');
                      setTick((n) => n + 1);
                    }}
                    title={`Buy ${meta.gemName} (${meta.elementName}) for $${meta.cost}`}
                  >
                    <img
                      src={getSpriteUrl(getGemSpriteKey(color))}
                      alt={meta.gemName}
                      style={{ width: 24, height: 28, objectFit: 'contain' }}
                    />
                    <span className="hud-text-blue" style={{ fontSize: '0.72rem', marginTop: -2 }}>
                      ${meta.cost}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="wood-pillar" />

          {/* Section 3: Gold, Lives (50), and MENU */}
          <div
            style={{
              width: 112,
              padding: '17px 6px 12px 6px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="hud-text-gold" style={{ fontSize: '1.22rem', lineHeight: 1 }}>
                $
              </span>
              <span className="hud-text-blue" style={{ fontSize: '1.08rem', lineHeight: 1 }}>
                {engine?.gold ?? 0}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ color: '#e11d48', fontSize: '1.15rem', lineHeight: 1, textShadow: '0 1px 2px #4c0519' }}>
                ♥
              </span>
              <span className="hud-text-blue" style={{ fontSize: '1.08rem', lineHeight: 1 }}>
                {engine?.lives ?? 50}
              </span>
            </div>

            <button
              onClick={() => {
                if (engine) engine.paused = true;
                setMenuOpen(true);
                setTick((n) => n + 1);
              }}
              className="hud-text-gold"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1.08rem',
                padding: 0,
              }}
            >
              MENU
            </button>
          </div>

          <div className="wood-pillar" />

          {/* Section 4: ELEMENT | ACCESSORIES Inventory Tabs */}
          <div
            style={{
              flex: 1,
              padding: '15px 10px 12px 10px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            {/* Tab headers */}
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => setRightTab('element')}
                className="hud-text-blue"
                style={{
                  background: rightTab === 'element' ? 'transparent' : 'rgba(130, 82, 42, 0.35)',
                  border: 'none',
                  borderRadius: '6px 6px 0 0',
                  padding: '2px 7px',
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                ELEMENT
              </button>
              <button
                onClick={() => setRightTab('accessories')}
                className="hud-text-blue"
                style={{
                  background: rightTab === 'accessories' ? 'transparent' : 'rgba(130, 82, 42, 0.35)',
                  border: 'none',
                  borderRadius: '6px 6px 0 0',
                  padding: '2px 7px',
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                ACCESSORIES{engine && engine.accessoryTray.length > 0 ? ` (${engine.accessoryTray.length})` : ''}
              </button>
            </div>

            {/* Tab body */}
            {rightTab === 'element' ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 3 }}>
                {GEM_ORDER.map((color) => {
                  const count = engine?.gemInventory[color] ?? 0;
                  const isActive = engine?.pendingGemColor === color;
                  return (
                    <button
                      key={color}
                      className="hud-shop-btn"
                      disabled={count <= 0}
                      onClick={() => {
                        if (!engine || count <= 0) return;
                        if (selectedTower) {
                          const ok = engine.socketGem(selectedTower.id, color, false);
                          if (!ok) {
                            engine.pendingGemColor = isActive ? null : color;
                          }
                        } else {
                          engine.pendingGemColor = isActive ? null : color;
                          engine.placingTower = false;
                        }
                        setTick((n) => n + 1);
                      }}
                      style={{
                        background: isActive ? 'rgba(255, 240, 120, 0.55)' : 'transparent',
                        padding: '3px 4px',
                      }}
                      title={
                        count > 0
                          ? `Click to socket ${GEM_META[color].gemName} into a Gomphus`
                          : `Buy ${GEM_META[color].gemName} ($200) on the left first`
                      }
                    >
                      <img
                        src={getSpriteUrl(getGemSpriteKey(color))}
                        alt={color}
                        style={{
                          width: 28,
                          height: 34,
                          objectFit: 'contain',
                          opacity: count > 0 ? 1 : 0.55,
                        }}
                      />
                      <span
                        className="hud-text-blue"
                        style={{
                          position: 'absolute',
                          bottom: 0,
                          right: 1,
                          fontSize: '0.84rem',
                        }}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  overflowX: 'auto',
                  minHeight: 44,
                }}
              >
                {engine && engine.accessoryTray.length > 0 ? (
                  engine.accessoryTray.map((accId, idx) => {
                    const acc = ACCESSORIES[accId];
                    const isActive = engine.pendingAccessoryId === accId;
                    return (
                      <button
                        key={`${accId}_${idx}`}
                        className="hud-shop-btn"
                        onClick={() => {
                          if (selectedTower && selectedTower.accessory === null) {
                            engine.equipAccessory(selectedTower.id, accId);
                          } else {
                            engine.pendingAccessoryId = isActive ? null : accId;
                            engine.placingTower = false;
                            engine.pendingGemColor = null;
                          }
                          setTick((n) => n + 1);
                        }}
                        style={{
                          background: isActive ? 'rgba(255,240,120,0.6)' : 'rgba(255,250,235,0.45)',
                          border: `2px solid ${acc.color}`,
                          padding: '3px 6px',
                          fontSize: '1.15rem',
                        }}
                        title={`${acc.name}: ${acc.description}`}
                      >
                        {acc.icon}
                      </button>
                    );
                  })
                ) : (
                  <span style={{ fontSize: '0.76rem', color: '#5c3b1e', fontWeight: 700 }}>
                    Clear every 5th wave to earn accessories.
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subtle controls hint beneath the classic Flash frame */}
      <div style={{ marginTop: 8, fontSize: '0.78rem', color: '#cfc4af', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <span>Scroll map: WASD / Arrow Keys / Drag / Minimap</span>
        <span>•</span>
        <span>Space: Pause</span>
        <span>•</span>
        <span>Click $200 Gem → Click in ELEMENT to socket</span>
      </div>

      {/* Pause / MENU Modal */}
      {menuOpen && engine && (
        <div className="modal-backdrop" onClick={() => { engine.paused = false; setMenuOpen(false); }}>
          <div
            className="storybook-card"
            style={{ width: 340, padding: 22, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontSize: '1.6rem', marginBottom: 4 }}>Game Menu</h2>
            <button
              className="btn btn-primary"
              onClick={() => {
                engine.paused = false;
                setMenuOpen(false);
                setTick((n) => n + 1);
              }}
            >
              <Play size={16} /> Resume Game
            </button>
            <button className="btn" onClick={handleManualSave}>
              <Save size={16} /> {saveToast ? 'Saved to SQLite!' : 'Save Progress (SQLite)'}
            </button>
            <button className="btn" onClick={() => { setMenuOpen(false); onOpenCodex(); }}>
              <BookOpen size={16} /> Gem Recipe Codex
            </button>
            <button className="btn" onClick={onToggleSound}>
              {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              {soundEnabled ? 'Sound: On' : 'Sound: Off'}
            </button>
            <button className="btn btn-warm" onClick={() => { setMenuOpen(false); onRestart(); }}>
              <RotateCcw size={16} /> Restart World 1
            </button>
            <button
              className="btn btn-danger"
              onClick={() => {
                setMenuOpen(false);
                onExit(engine.finished ? null : engine.exportSnapshot());
              }}
            >
              <Pause size={16} /> Save &amp; Exit to Title
            </button>
          </div>
        </div>
      )}

      {/* Milestone Accessory Choice Modal */}
      {milestoneModal && engine && (
        <AccessoryModal
          waveCleared={milestoneModal.wave}
          choices={milestoneModal.choices}
          onPick={(choice) => {
            engine.addAccessoryToTray(choice.id);
            engine.paused = false;
            setMilestoneModal(null);
            setRightTab('accessories');
            onAutoSave(engine.exportSnapshot());
            setTick((n) => n + 1);
          }}
        />
      )}

      {/* Victory / Defeat Modal */}
      {endResult && (
        <StageResultModal
          stage={stage}
          cleared={endResult.cleared}
          score={endResult.score}
          wave={endResult.wave}
          kills={endResult.kills}
          medal={endResult.medal}
          hasNextStage={false}
          onRetry={onRestart}
          onNextStage={onRestart}
          onBackToStages={() => onExit(null)}
        />
      )}
    </div>
  );
};
