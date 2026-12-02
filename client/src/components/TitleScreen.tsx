import React from 'react';
import { BookOpen, Database, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { PersistentState } from '../game/types';
import { getSpriteUrl } from '../game/sprites';

interface TitleScreenProps {
  persistent: PersistentState;
  sqliteConnected: boolean;
  onStartWorld1: () => void;
  onResumeRun: () => void;
  onOpenCodex: () => void;
  onToggleSound: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  persistent,
  sqliteConnected,
  onStartWorld1,
  onResumeRun,
  onOpenCodex,
  onToggleSound,
}) => {
  const world1Record = persistent.stageRecords.find((r) => r.stageId === 1);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="storybook-card"
        style={{
          maxWidth: 660,
          width: '100%',
          padding: '32px 28px',
          textAlign: 'center',
          background: 'linear-gradient(180deg, #f3ebd6 0%, #e7d9b8 100%)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <span className="pill-badge" style={{ background: sqliteConnected ? '#dcfce7' : '#fef3c7' }}>
            <Database size={14} />
            {sqliteConnected ? 'SQLite Save Connected' : 'Local Save Mode'}
          </span>
          <button className="btn btn-sm" onClick={onToggleSound}>
            {persistent.profile.soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {persistent.profile.soundEnabled ? 'Sound On' : 'Muted'}
          </button>
        </div>

        {/* Classic Screenshot Scene Banner */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: 18,
            marginBottom: 12,
          }}
        >
          <img src={getSpriteUrl('prop_hut_brown')} alt="Mushroom House" style={{ width: 68, height: 74, objectFit: 'contain' }} />
          <img src={getSpriteUrl('tower_neutral')} alt="Gomphus" style={{ width: 72, height: 92, objectFit: 'contain' }} />
          <img src={getSpriteUrl('creep_blue_fire')} alt="Blue Fire" style={{ width: 64, height: 74, objectFit: 'contain' }} />
          <img src={getSpriteUrl('prop_palm')} alt="Palm Tree" style={{ width: 70, height: 78, objectFit: 'contain' }} />
        </div>

        <h1 className="hud-text-gold" style={{ fontSize: '2.7rem', marginBottom: 6 }}>
          MUSHROOM REVOLUTION
        </h1>
        <p style={{ color: '#5c4128', margin: '0 auto 22px', maxWidth: 480, fontSize: '0.98rem', lineHeight: 1.45 }}>
          Classic World 1 — Sandy Island • 45 Waves • 50 Lives • $100 Gomphus &amp; $200 Elemental Gems
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center', marginBottom: 22 }}>
          {persistent.activeRun && (
            <button className="btn btn-warm" style={{ fontSize: '1.05rem', padding: '11px 22px' }} onClick={onResumeRun}>
              <RotateCcw size={17} />
              Resume (Wave {persistent.activeRun.wave} / 45)
            </button>
          )}
          <button className="btn btn-primary" style={{ fontSize: '1.1rem', padding: '11px 28px' }} onClick={onStartWorld1}>
            <Play size={18} />
            Play World 1
          </button>
          <button className="btn" style={{ fontSize: '1.02rem', padding: '11px 18px' }} onClick={onOpenCodex}>
            <BookOpen size={17} />
            Gem Codex ({persistent.discoveredRecipes.length}/25)
          </button>
        </div>

        <div
          className="storybook-panel"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, padding: '12px 14px' }}
        >
          <div>
            <div style={{ fontSize: '0.74rem', color: '#6d523e', fontWeight: 700 }}>BEST SCORE</div>
            <div className="font-display" style={{ fontSize: '1.3rem' }}>
              {(world1Record?.bestScore ?? 0).toLocaleString()}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.74rem', color: '#6d523e', fontWeight: 700 }}>BEST WAVE</div>
            <div className="font-display" style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
              <Trophy size={15} color="#d97706" /> {world1Record?.bestWave ?? 0} / 45
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.74rem', color: '#6d523e', fontWeight: 700 }}>TOTAL KILLS</div>
            <div className="font-display" style={{ fontSize: '1.3rem' }}>
              {persistent.profile.totalKills.toLocaleString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
