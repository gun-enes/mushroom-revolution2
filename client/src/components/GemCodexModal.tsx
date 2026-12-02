import React, { useState } from 'react';
import { X } from 'lucide-react';
import { GEM_META, GEM_ORDER } from '../game/elements';
import { GEM_RECIPES } from '../game/recipes';

interface GemCodexModalProps {
  discoveredRecipes: string[];
  onClose: () => void;
}

export const GemCodexModal: React.FC<GemCodexModalProps> = ({ discoveredRecipes, onClose }) => {
  const [tab, setTab] = useState<'tier2' | 'tier3' | 'pure'>('tier2');
  const discovered = new Set(discoveredRecipes);

  const filtered = GEM_RECIPES.filter((r) => (tab === 'tier2' ? r.tier === 2 : r.tier === 3));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="storybook-card"
        style={{ maxWidth: 760, width: '100%', maxHeight: '88vh', display: 'flex', flexDirection: 'column', padding: 22 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h2 style={{ fontSize: '1.65rem' }}>Gem Recipe Codex</h2>
            <div style={{ fontSize: '0.88rem', color: '#6d523e' }}>
              Element Cycle: <strong>Fire &gt; Wind &gt; Earth &gt; Thunder &gt; Water &gt; Fire</strong>
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose}>
            <X size={16} /> Close
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button className={`btn btn-sm ${tab === 'tier2' ? 'btn-warm' : ''}`} onClick={() => setTab('tier2')}>
            2-Gem Combos (10)
          </button>
          <button className={`btn btn-sm ${tab === 'tier3' ? 'btn-warm' : ''}`} onClick={() => setTab('tier3')}>
            3-Gem Combos (10)
          </button>
          <button className={`btn btn-sm ${tab === 'pure' ? 'btn-warm' : ''}`} onClick={() => setTab('pure')}>
            Pure Towers (5)
          </button>
        </div>

        <div style={{ overflowY: 'auto', paddingRight: 4, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 10 }}>
          {tab === 'pure'
            ? GEM_ORDER.map((color) => {
                const meta = GEM_META[color];
                const isDisc = discovered.has(`pure_${color}`);
                return (
                  <div key={color} className="storybook-panel" style={{ padding: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <strong className="font-display" style={{ fontSize: '1.05rem' }}>
                        Pure {meta.elementName}
                      </strong>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <span className="gem-dot" style={{ background: meta.hex }} />
                        <span className="gem-dot" style={{ background: meta.hex }} />
                        <span className="gem-dot" style={{ background: meta.hex }} />
                      </div>
                    </div>
                    <div style={{ fontSize: '0.84rem', color: '#5c4330', marginBottom: 6 }}>
                      Stack 2 or 3 <strong>{meta.gemName}</strong> gems to unlock <strong>Level 6</strong> and boosted elemental advantage.
                    </div>
                    <span className="pill-badge" style={{ fontSize: '0.72rem', background: isDisc ? '#dcfce7' : '#f3f4f6' }}>
                      {isDisc ? 'Discovered' : 'Not yet forged'}
                    </span>
                  </div>
                );
              })
            : filtered.map((recipe) => {
                const isDisc = discovered.has(recipe.id);
                return (
                  <div key={recipe.id} className="storybook-panel" style={{ padding: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <strong className="font-display" style={{ fontSize: '1.05rem', color: '#3b281c' }}>
                        {recipe.name}
                      </strong>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {recipe.gems.map((g, i) => (
                          <span
                            key={`${g}_${i}`}
                            className="gem-dot"
                            style={{ background: GEM_META[g].hex }}
                            title={GEM_META[g].gemName}
                          />
                        ))}
                      </div>
                    </div>
                    <div style={{ fontSize: '0.83rem', color: '#5c4330', marginBottom: 8 }}>{recipe.description}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="pill-badge" style={{ fontSize: '0.72rem', textTransform: 'capitalize' }}>
                        {recipe.element} • {recipe.shortTag}
                      </span>
                      <span
                        className="pill-badge"
                        style={{
                          fontSize: '0.72rem',
                          background: isDisc ? '#dcfce7' : '#f3f4f6',
                        }}
                      >
                        {isDisc ? 'Discovered' : 'Unforged'}
                      </span>
                    </div>
                  </div>
                );
              })}
        </div>
      </div>
    </div>
  );
};
