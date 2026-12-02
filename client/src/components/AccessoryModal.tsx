import React from 'react';
import { Sparkles } from 'lucide-react';
import { AccessoryDef } from '../game/types';

interface AccessoryModalProps {
  waveCleared: number;
  choices: AccessoryDef[];
  onPick: (choice: AccessoryDef) => void;
}

export const AccessoryModal: React.FC<AccessoryModalProps> = ({ waveCleared, choices, onPick }) => {
  return (
    <div className="modal-backdrop">
      <div className="storybook-card" style={{ maxWidth: 680, width: '100%', padding: 24, textAlign: 'center' }}>
        <div className="pill-badge" style={{ background: '#fef08a', marginBottom: 10 }}>
          <Sparkles size={14} /> Wave {waveCleared} Milestone Reward!
        </div>
        <h2 style={{ fontSize: '1.8rem', marginBottom: 6 }}>Choose a Gomphus Accessory</h2>
        <p style={{ color: '#6d523e', margin: '0 0 18px', fontSize: '0.94rem' }}>
          Pick one charm to add to your tray. Each Gomphus can hold <strong>one permanent accessory</strong>.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 14 }}>
          {choices.map((acc) => (
            <button
              key={acc.id}
              className="storybook-panel"
              style={{
                padding: 16,
                textAlign: 'center',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
                transition: 'transform 0.1s ease',
              }}
              onClick={() => onPick(acc)}
            >
              <div
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: '50%',
                  background: '#fffaf0',
                  border: `3px solid ${acc.color}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 28,
                }}
              >
                {acc.icon}
              </div>
              <strong className="font-display" style={{ fontSize: '1.1rem', color: '#3b281c' }}>
                {acc.name}
              </strong>
              <span className="pill-badge" style={{ fontSize: '0.76rem', background: '#fef3c7' }}>
                {acc.shortEffect}
              </span>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#5c4330', lineHeight: 1.4 }}>
                {acc.description}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
