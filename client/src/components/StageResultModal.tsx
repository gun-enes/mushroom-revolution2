import React from 'react';
import { ArrowRight, RotateCcw, Trophy } from 'lucide-react';
import { MedalType, StageDefinition } from '../game/types';

interface StageResultModalProps {
  stage: StageDefinition;
  cleared: boolean;
  score: number;
  wave: number;
  kills: number;
  medal: MedalType;
  hasNextStage: boolean;
  onRetry: () => void;
  onNextStage: () => void;
  onBackToStages: () => void;
}

export const StageResultModal: React.FC<StageResultModalProps> = ({
  stage,
  cleared,
  score,
  wave,
  kills,
  medal,
  hasNextStage,
  onRetry,
  onNextStage,
  onBackToStages,
}) => {
  return (
    <div className="modal-backdrop">
      <div className="storybook-card" style={{ maxWidth: 460, width: '100%', padding: 28, textAlign: 'center' }}>
        <div style={{ fontSize: 54, marginBottom: 8 }}>{cleared ? '🏆' : '🌧️'}</div>
        <h2 style={{ fontSize: '2rem', color: cleared ? '#2f7a29' : '#b91c1c' }}>
          {cleared ? 'Farm Defended!' : 'The Farm Fell'}
        </h2>
        <p style={{ color: '#6d523e', margin: '6px 0 18px' }}>
          {stage.name} — Reached Wave {wave}/{stage.totalWaves}
        </p>

        <div className="storybook-panel" style={{ padding: 14, marginBottom: 20, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#6d523e', fontWeight: 700 }}>SCORE</div>
            <div className="font-display" style={{ fontSize: '1.25rem' }}>{score.toLocaleString()}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#6d523e', fontWeight: 700 }}>KILLS</div>
            <div className="font-display" style={{ fontSize: '1.25rem' }}>{kills}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#6d523e', fontWeight: 700 }}>MEDAL</div>
            <div className="font-display" style={{ fontSize: '1.15rem', textTransform: 'capitalize', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <Trophy size={15} color="#d97706" /> {medal}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn" onClick={onRetry}>
            <RotateCcw size={16} /> Play Again
          </button>
          {cleared && hasNextStage && (
            <button className="btn btn-primary" onClick={onNextStage}>
              Next Stage <ArrowRight size={16} />
            </button>
          )}
          <button className="btn btn-warm" onClick={onBackToStages}>
            Stage Map
          </button>
        </div>
      </div>
    </div>
  );
};
