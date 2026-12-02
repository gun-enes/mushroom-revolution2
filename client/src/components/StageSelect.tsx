import React from 'react';
import { ArrowLeft, BookOpen, Lock, Play, Trophy } from 'lucide-react';
import { STAGES } from '../game/stages';
import { MedalType, PersistentState, StageDefinition } from '../game/types';

interface StageSelectProps {
  persistent: PersistentState;
  onBack: () => void;
  onSelectStage: (stage: StageDefinition) => void;
  onOpenCodex: () => void;
}

const MEDAL_STYLE: Record<MedalType, { label: string; bg: string; color: string }> = {
  none: { label: 'No Medal', bg: '#f3f4f6', color: '#6b7280' },
  bronze: { label: 'Bronze', bg: '#fed7aa', color: '#9a3412' },
  silver: { label: 'Silver', bg: '#e2e8f0', color: '#334155' },
  gold: { label: 'Gold', bg: '#fef08a', color: '#854d0e' },
};

export const StageSelect: React.FC<StageSelectProps> = ({
  persistent,
  onBack,
  onSelectStage,
  onOpenCodex,
}) => {
  return (
    <div style={{ maxWidth: 980, margin: '0 auto', padding: '24px 18px 40px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <button className="btn" onClick={onBack}>
          <ArrowLeft size={17} /> Title
        </button>
        <h1 style={{ fontSize: '2rem' }}>Select a Farm Stage</h1>
        <button className="btn" onClick={onOpenCodex}>
          <BookOpen size={17} /> Gem Codex
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 18 }}>
        {STAGES.map((stage) => {
          const unlocked = stage.id <= persistent.profile.unlockedStage;
          const record = persistent.stageRecords.find((r) => r.stageId === stage.id);
          const medal = record?.medal || 'none';
          const medalMeta = MEDAL_STYLE[medal];

          return (
            <div
              key={stage.id}
              className="storybook-card"
              style={{
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: unlocked ? 1 : 0.72,
              }}
            >
              <div>
                <div
                  style={{
                    height: 82,
                    borderRadius: 12,
                    border: '2px solid #3b281c',
                    marginBottom: 12,
                    background: `linear-gradient(135deg, ${stage.palette.grassA} 0%, ${stage.palette.grassB} 60%, ${stage.palette.pathFill} 100%)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0 14px',
                  }}
                >
                  <div>
                    <div className="pill-badge" style={{ fontSize: '0.75rem' }}>
                      World {stage.id} • {stage.difficulty}
                    </div>
                    <h3 style={{ fontSize: '1.18rem', marginTop: 6 }}>{stage.name.replace(/^World \d+ — /, '')}</h3>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    {unlocked ? (
                      <img
                        src="/sprites/env_cottage.png"
                        alt="Farm"
                        style={{ width: 46, height: 46, objectFit: 'contain' }}
                      />
                    ) : (
                      <Lock size={26} />
                    )}
                  </div>
                </div>

                <p style={{ fontSize: '0.9rem', color: '#6d523e', margin: '0 0 12px', minHeight: 40 }}>
                  {stage.subtitle}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                  <span className="pill-badge">{stage.totalWaves} Waves</span>
                  <span className="pill-badge">{stage.startingGold}g Start</span>
                  <span
                    className="pill-badge"
                    style={{ background: medalMeta.bg, color: medalMeta.color }}
                  >
                    <Trophy size={12} /> {medalMeta.label}
                  </span>
                </div>

                {record && (
                  <div style={{ fontSize: '0.82rem', color: '#6d523e', marginBottom: 12 }}>
                    Best Score: <strong>{record.bestScore.toLocaleString()}</strong> • Best Wave:{' '}
                    <strong>{record.bestWave}/{stage.totalWaves}</strong>
                  </div>
                )}
              </div>

              <button
                className={`btn ${unlocked ? 'btn-primary' : ''}`}
                disabled={!unlocked}
                onClick={() => onSelectStage(stage)}
              >
                {unlocked ? (
                  <>
                    <Play size={16} /> Start Stage
                  </>
                ) : (
                  <>
                    <Lock size={15} /> Clear Stage {stage.id - 1} to Unlock
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
