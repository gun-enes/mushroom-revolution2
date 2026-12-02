import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Coins,
  FastForward,
  Heart,
  Pause,
  Play,
  PlusCircle,
  Save,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ACCESSORIES } from '../game/accessories';
import { ELEMENT_COLORS, ELEMENT_LABELS } from '../game/elements';
import { BASE_TOWER_COST, GameEngine } from '../game/engine';
import { renderGame } from '../game/renderer';
import { getCreepSpriteKey } from '../game/sprites';
import { CANVAS_HEIGHT, CANVAS_WIDTH, STAGES, TILE_SIZE } from '../game/stages';
import { AccessoryDef, MedalType, RunSnapshot, StageDefinition } from '../game/types';
import { AccessoryModal } from './AccessoryModal';
import { StageResultModal } from './StageResultModal';
import { TowerInspector } from './TowerInspector';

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
  onNextStage: (nextStage: StageDefinition) => void;
}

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
  onNextStage,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [, setTick] = useState(0);
  const [milestoneModal, setMilestoneModal] = useState<{ choices: AccessoryDef[]; wave: number } | null>(null);
  const [endResult, setEndResult] = useState<{
    cleared: boolean;
    score: number;
    wave: number;
    kills: number;
    medal: MedalType;
  } | null>(null);
  const [saveToast, setSaveToast] = useState(false);

  useEffect(() => {
    const engine = new GameEngine(
      stage,
      {
        onHudChange: () => setTick((n) => n + 1),
        onSound: (ev) => soundEngine.play(ev),
        onRecipeDiscovered,
        onAccessoryMilestone: (choices, wave) => {
          setMilestoneModal({ choices, wave });
        },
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
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      engine.update(dt);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        renderGame(ctx, engine);
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        engine.placingTower = false;
        engine.selectedTowerId = null;
        setTick((n) => n + 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        engine.paused = !engine.paused;
        setTick((n) => n + 1);
      } else if (e.key.toLowerCase() === 'b') {
        engine.placingTower = !engine.placingTower;
        if (engine.placingTower) engine.selectedTowerId = null;
        setTick((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [stage.id, initialSnapshot]);

  const engine = engineRef.current;

  const getGridCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    return {
      col: Math.floor(x / TILE_SIZE),
      row: Math.floor(y / TILE_SIZE),
    };
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!engine) return;
    engine.hoverTile = getGridCoords(e);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!engine) return;
    const coords = getGridCoords(e);
    if (!coords) return;

    const existing = engine.getTowerAt(coords.col, coords.row);
    if (existing) {
      engine.selectedTowerId = existing.id;
      engine.placingTower = false;
      setTick((n) => n + 1);
      return;
    }

    if (engine.placingTower) {
      engine.placeTower(coords.col, coords.row);
      setTick((n) => n + 1);
    } else {
      engine.selectedTowerId = null;
      setTick((n) => n + 1);
    }
  };

  const handleManualSave = () => {
    if (!engine || engine.finished) return;
    onAutoSave(engine.exportSnapshot());
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 1800);
  };

  const selectedTower = engine?.getSelectedTower() || null;
  const selectedStats = engine && selectedTower ? engine.getTowerStats(selectedTower) : null;
  const nextWave = engine?.getNextWavePreview() || null;
  const nextStageDef = STAGES.find((s) => s.id === stage.id + 1);

  return (
    <div style={{ maxWidth: 1260, margin: '0 auto', padding: '12px 14px 24px' }}>
      {/* Top HUD Bar */}
      <div
        className="storybook-card"
        style={{
          padding: '10px 14px',
          marginBottom: 12,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            className="btn btn-sm"
            onClick={() => onExit(engine && !engine.finished ? engine.exportSnapshot() : null)}
          >
            <ArrowLeft size={15} /> Stages
          </button>
          <div>
            <strong className="font-display" style={{ fontSize: '1.15rem' }}>
              {stage.name}
            </strong>
            <div style={{ fontSize: '0.74rem', color: '#6d523e' }}>
              Wave {engine?.currentWave ?? 0} / {stage.totalWaves}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="pill-badge" style={{ background: '#fef08a' }}>
            <Coins size={15} color="#b45309" /> {engine?.gold ?? 0}g
          </span>
          <span className="pill-badge" style={{ background: '#fee2e2' }}>
            <Heart size={15} color="#dc2626" fill="#dc2626" /> {engine?.lives ?? 0}/{engine?.maxLives ?? 20}
          </span>
          <span className="pill-badge" style={{ background: '#e0f2fe' }}>
            <Trophy size={15} color="#0284c7" /> {(engine?.score ?? 0).toLocaleString()}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            className="btn btn-sm"
            onClick={() => {
              if (!engine) return;
              engine.paused = !engine.paused;
              setTick((n) => n + 1);
            }}
          >
            {engine?.paused ? <Play size={14} /> : <Pause size={14} />}
            {engine?.paused ? 'Resume' : 'Pause'}
          </button>
          <button
            className="btn btn-sm"
            onClick={() => {
              if (!engine) return;
              engine.speedMultiplier = engine.speedMultiplier === 1 ? 2 : engine.speedMultiplier === 2 ? 3 : 1;
              setTick((n) => n + 1);
            }}
          >
            <FastForward size={14} /> {engine?.speedMultiplier ?? 1}x
          </button>
          <button className="btn btn-sm" onClick={handleManualSave} title="Save run to SQLite">
            <Save size={14} /> {saveToast ? 'Saved!' : 'Save'}
          </button>
          <button className="btn btn-sm" onClick={onOpenCodex}>
            <BookOpen size={14} /> Codex
          </button>
          <button className="btn btn-sm" onClick={onToggleSound} title="Toggle Sound">
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
        </div>
      </div>

      {/* Main Playfield + Right Control Sidebar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 310px', gap: 14, alignItems: 'start' }}>
        {/* Canvas Container */}
        <div className="storybook-card" style={{ padding: 10, background: '#5c3b24' }}>
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onMouseMove={handleCanvasMove}
            onMouseLeave={() => {
              if (engine) engine.hoverTile = null;
            }}
            onClick={handleCanvasClick}
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              borderRadius: 12,
              cursor: engine?.placingTower ? 'crosshair' : 'pointer',
            }}
          />
        </div>

        {/* Right Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Wave Control Panel */}
          <div className="storybook-panel" style={{ padding: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong className="font-display" style={{ fontSize: '1.05rem' }}>
                {engine?.waveActive ? `Wave ${engine.currentWave} In Progress` : 'Next Wave'}
              </strong>
              <label style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={engine?.autoWave ?? false}
                  onChange={(e) => {
                    if (!engine) return;
                    engine.autoWave = e.target.checked;
                    setTick((n) => n + 1);
                  }}
                />
                Auto
              </label>
            </div>

            {nextWave && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'rgba(255,255,255,0.6)',
                  borderRadius: 9,
                  padding: '6px 9px',
                  marginBottom: 9,
                  fontSize: '0.8rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <img
                    src={`/sprites/${getCreepSpriteKey(nextWave.kind)}.png`}
                    alt={nextWave.label}
                    style={{ width: 32, height: 32, objectFit: 'contain' }}
                  />
                  <div>
                    <strong>{nextWave.label}</strong> {nextWave.isBoss && '👑'}
                    <div style={{ fontSize: '0.73rem', color: '#6d523e' }}>
                      {nextWave.count}x • {nextWave.hp} HP
                    </div>
                  </div>
                </div>
                <span
                  className="pill-badge"
                  style={{
                    fontSize: '0.72rem',
                    background: ELEMENT_COLORS[nextWave.element],
                    color: nextWave.element === 'thunder' || nextWave.element === 'wind' ? '#3b281c' : '#fff',
                  }}
                >
                  {ELEMENT_LABELS[nextWave.element]}
                </span>
              </div>
            )}

            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={!engine || engine.waveActive || engine.finished || engine.currentWave >= stage.totalWaves}
              onClick={() => {
                engine?.startNextWave();
                setTick((n) => n + 1);
              }}
            >
              <Play size={16} />
              {engine?.waveActive
                ? 'Defending...'
                : `Send Wave ${(engine?.currentWave ?? 0) + 1}`}
            </button>
          </div>

          {/* Build Gomphus Button */}
          <div className="storybook-panel" style={{ padding: 13 }}>
            <button
              className={`btn ${engine?.placingTower ? 'btn-warm' : 'btn-primary'}`}
              style={{ width: '100%' }}
              disabled={!engine || engine.gold < BASE_TOWER_COST}
              onClick={() => {
                if (!engine) return;
                engine.placingTower = !engine.placingTower;
                if (engine.placingTower) engine.selectedTowerId = null;
                setTick((n) => n + 1);
              }}
            >
              <PlusCircle size={17} />
              {engine?.placingTower ? 'Click Grass Tile (Esc to Cancel)' : `Plant Gomphus (${BASE_TOWER_COST}g)`}
            </button>

            {/* Accessory Tray preview */}
            {engine && engine.accessoryTray.length > 0 && (
              <div style={{ marginTop: 10 }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#6d523e', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Sparkles size={13} /> ACCESSORY TRAY ({engine.accessoryTray.length})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {engine.accessoryTray.map((accId, idx) => (
                    <span key={`${accId}_${idx}`} className="pill-badge" style={{ fontSize: '0.74rem' }} title={ACCESSORIES[accId].description}>
                      {ACCESSORIES[accId].icon} {ACCESSORIES[accId].name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Tower Inspector or Quick Tip */}
          {selectedTower && selectedStats && engine ? (
            <TowerInspector
              tower={selectedTower}
              stats={selectedStats}
              gold={engine.gold}
              accessoryTray={engine.accessoryTray}
              onUpgrade={() => engine.upgradeTower(selectedTower.id)}
              onSocketGem={(color) => engine.socketGem(selectedTower.id, color)}
              onEquipAccessory={(accId) => engine.equipAccessory(selectedTower.id, accId)}
              onSetTargeting={(mode) => engine.setTowerTargeting(selectedTower.id, mode)}
              onSell={() => engine.sellTower(selectedTower.id)}
            />
          ) : (
            <div className="storybook-panel" style={{ padding: 14, fontSize: '0.82rem', color: '#5c4330', lineHeight: 1.48 }}>
              <strong className="font-display" style={{ fontSize: '0.98rem', color: '#3b281c' }}>
                Keeper&apos;s Guide
              </strong>
              <ul style={{ margin: '7px 0 0', paddingLeft: 18 }}>
                <li>Plant a <strong>Gomphus</strong> (100g) and click it to upgrade &amp; socket gems.</li>
                <li><strong>Pure gems</strong> unlock Lv.6 and strong elemental multipliers.</li>
                <li><strong>Mixed gems</strong> unlock 20 classic combos (Slow, Poison, Stun, Machine Gun, Teleport, Sniper…).</li>
                <li>Every <strong>5th wave</strong> awards a rare Accessory charm!</li>
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Milestone Accessory Choice Modal */}
      {milestoneModal && engine && (
        <AccessoryModal
          waveCleared={milestoneModal.wave}
          choices={milestoneModal.choices}
          onPick={(choice) => {
            engine.addAccessoryToTray(choice.id);
            engine.paused = false;
            setMilestoneModal(null);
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
          hasNextStage={Boolean(nextStageDef)}
          onRetry={() => onNextStage(stage)}
          onNextStage={() => nextStageDef && onNextStage(nextStageDef)}
          onBackToStages={() => onExit(null)}
        />
      )}
    </div>
  );
};
