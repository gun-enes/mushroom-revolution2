import React from 'react';
import { BookOpen, Database, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { PersistentState } from '../game/types';
import { getStageById } from '../game/stages';

interface TitleScreenProps {
  persistent: PersistentState;
  sqliteConnected: boolean;
  onPlayStages: () => void;
  onResumeRun: () => void;
  onOpenCodex: () => void;
  onToggleSound: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  persistent,
  sqliteConnected,
  onPlayStages,
  onResumeRun,
  onOpenCodex,
  onToggleSound,
}) => {
  const activeStage = persistent.activeRun ? getStageById(persistent.activeRun.stageId) : null;
  const medalsWon = persistent.stageRecords.filter((r) => r.medal !== 'none').length;

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <div
        className="storybook-card"
        style={{
          maxWidth: 680,
          width: '100%',
          padding: '36px 32px',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
          }}
        >
          <span className="pill-badge" style={{ background: sqliteConnected ? '#dcfce7' : '#fef3c7' }}>
            <Database size={14} />
            {sqliteConnected ? 'SQLite Save Connected' : 'Local Save Mode'}
          </span>
          <button className="btn btn-sm" onClick={onToggleSound} title="Toggle Sound">
            {persistent.profile.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {persistent.profile.soundEnabled ? 'Sound On' : 'Muted'}
          </button>
        </div>

        {/* Illustrated Gomphus Crest */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: 14,
            margin: '0 auto 14px',
          }}
        >
          <img
            src="/sprites/tower_fire.png"
            alt="Fire Gomphus"
            style={{ width: 64, height: 64, objectFit: 'contain' }}
          />
          <div
            style={{
              width: 112,
              height: 112,
              borderRadius: '50%',
              background: 'radial-gradient(circle, #fff3c4 0%, #d8ebb0 100%)',
              border: '3px solid #3b281c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 0 rgba(59,40,28,0.2)',
            }}
          >
            <img
              src="/sprites/tower_neutral.png"
              alt="Gomphus"
              style={{ width: 84, height: 84, objectFit: 'contain' }}
            />
          </div>
          <img
            src="/sprites/tower_thunder.png"
            alt="Thunder Gomphus"
            style={{ width: 64, height: 64, objectFit: 'contain' }}
          />
        </div>

        <h1 style={{ fontSize: '2.65rem', color: '#3b281c', letterSpacing: '0.01em' }}>
          Mushroom Revolution
        </h1>
        <p
          style={{
            fontSize: '1.05rem',
            color: '#6d523e',
            margin: '8px auto 24px',
            maxWidth: 490,
            lineHeight: 1.5,
          }}
        >
          Defend the mushroom farm across <strong>10 classic worlds</strong> with{' '}
          <strong>Gomphus</strong> towers, all 5 elemental gems, 20 classic combinations, and rare
          milestone accessories.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center', marginBottom: 24 }}>
          {persistent.activeRun && activeStage && (
            <button className="btn btn-warm" style={{ fontSize: '1.08rem', padding: '12px 22px' }} onClick={onResumeRun}>
              <RotateCcw size={18} />
              Resume {activeStage.name} (Wave {persistent.activeRun.wave})
            </button>
          )}
          <button className="btn btn-primary" style={{ fontSize: '1.12rem', padding: '12px 26px' }} onClick={onPlayStages}>
            <Play size={19} />
            Play Campaign
          </button>
          <button className="btn" style={{ fontSize: '1.05rem', padding: '12px 20px' }} onClick={onOpenCodex}>
            <BookOpen size={18} />
            Gem Codex ({persistent.discoveredRecipes.length}/25)
          </button>
        </div>

        <div
          className="storybook-panel"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 12,
            padding: '14px 16px',
            textAlign: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '0.78rem', color: '#6d523e', fontWeight: 700 }}>WORLDS UNLOCKED</div>
            <div className="font-display" style={{ fontSize: '1.35rem' }}>
              {Math.min(10, persistent.profile.unlockedStage)} / 10
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#6d523e', fontWeight: 700 }}>MEDALS WON</div>
            <div className="font-display" style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
              <Trophy size={16} color="#d97706" /> {medalsWon}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#6d523e', fontWeight: 700 }}>TOTAL KILLS</div>
            <div className="font-display" style={{ fontSize: '1.35rem' }}>
              {persistent.profile.totalKills.toLocaleString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
