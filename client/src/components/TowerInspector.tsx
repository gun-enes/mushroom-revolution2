import React, { useState } from 'react';
import { ArrowUpCircle, Crosshair, Sparkles, Trash2 } from 'lucide-react';
import { ACCESSORIES } from '../game/accessories';
import { ELEMENT_LABELS, GEM_META, GEM_ORDER } from '../game/elements';
import { ComputedTowerStats } from '../game/engine';
import { resolveTowerBuild } from '../game/recipes';
import { getTowerSpriteKey } from '../game/sprites';
import { AccessoryId, GemColor, TargetingMode, Tower } from '../game/types';

interface TowerInspectorProps {
  tower: Tower;
  stats: ComputedTowerStats;
  gold: number;
  accessoryTray: AccessoryId[];
  onUpgrade: () => void;
  onSocketGem: (color: GemColor) => void;
  onEquipAccessory: (accId: AccessoryId) => void;
  onSetTargeting: (mode: TargetingMode) => void;
  onSell: () => void;
}

const TARGET_MODES: Array<{ id: TargetingMode; label: string }> = [
  { id: 'first', label: 'First' },
  { id: 'strongest', label: 'Strong' },
  { id: 'weakest', label: 'Weak' },
  { id: 'closest', label: 'Close' },
];

export const TowerInspector: React.FC<TowerInspectorProps> = ({
  tower,
  stats,
  gold,
  accessoryTray,
  onUpgrade,
  onSocketGem,
  onEquipAccessory,
  onSetTargeting,
  onSell,
}) => {
  const [hoverGem, setHoverGem] = useState<GemColor | null>(null);
  const build = resolveTowerBuild(tower.gems);
  const hasOpenSlot = tower.gems.length < stats.maxSlots;
  const previewBuild =
    hoverGem && hasOpenSlot ? resolveTowerBuild([...tower.gems, hoverGem]) : null;

  return (
    <div className="storybook-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 11 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <img
            src={`/sprites/${getTowerSpriteKey(build.element)}.png`}
            alt={build.name}
            style={{ width: 40, height: 40, objectFit: 'contain' }}
          />
          <div>
            <h3 style={{ fontSize: '1.12rem', lineHeight: 1.2 }}>{build.name}</h3>
            <div style={{ fontSize: '0.78rem', color: '#6d523e', marginTop: 2 }}>
              Lv.{tower.level}/{stats.maxLevel} • {ELEMENT_LABELS[build.element]} •{' '}
              {build.isPure ? 'Pure' : 'Hybrid'}
            </div>
          </div>
        </div>
        <span className="pill-badge" style={{ fontSize: '0.72rem' }}>
          {tower.kills} kills
        </span>
      </div>

      <p style={{ margin: 0, fontSize: '0.8rem', color: '#5c4330', lineHeight: 1.35 }}>{build.description}</p>

      {/* Stats Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 6,
          background: 'rgba(255,255,255,0.55)',
          border: '1.5px solid rgba(59,40,28,0.25)',
          borderRadius: 10,
          padding: '7px 8px',
          textAlign: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: '0.68rem', color: '#6d523e', fontWeight: 700 }}>DMG</div>
          <div style={{ fontWeight: 800, fontSize: '0.86rem' }}>
            {stats.minDamage}-{stats.maxDamage}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.68rem', color: '#6d523e', fontWeight: 700 }}>RANGE</div>
          <div style={{ fontWeight: 800, fontSize: '0.86rem' }}>{stats.range}</div>
        </div>
        <div>
          <div style={{ fontSize: '0.68rem', color: '#6d523e', fontWeight: 700 }}>RATE</div>
          <div style={{ fontWeight: 800, fontSize: '0.86rem' }}>{stats.fireRate.toFixed(2)}/s</div>
        </div>
      </div>

      {/* Gem Sockets */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 800 }}>
            GEM SOCKETS ({tower.gems.length}/{stats.maxSlots})
          </span>
          {stats.maxSlots < 3 && (
            <span style={{ fontSize: '0.72rem', color: '#8b5e34' }}>Upgrade to unlock more</span>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          {[0, 1, 2].map((slotIdx) => {
            const gem = tower.gems[slotIdx];
            const unlocked = slotIdx < stats.maxSlots;
            return (
              <div
                key={slotIdx}
                style={{
                  flex: 1,
                  height: 32,
                  borderRadius: 9,
                  border: `2px ${unlocked ? 'solid' : 'dashed'} #3b281c`,
                  background: gem ? GEM_META[gem].lightHex : unlocked ? '#fffaf0' : 'rgba(59,40,28,0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  fontSize: '0.74rem',
                  fontWeight: 700,
                }}
              >
                {gem ? (
                  <>
                    <span className="gem-dot" style={{ background: GEM_META[gem].hex, width: 11, height: 11 }} />
                    {GEM_META[gem].elementName}
                  </>
                ) : unlocked ? (
                  <span style={{ color: '#8b6f56' }}>Empty</span>
                ) : (
                  <span style={{ color: '#9c836c' }}>Lv.{slotIdx + 1}</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Socket a Gem Buttons */}
        {hasOpenSlot && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 5 }}>
              {GEM_ORDER.map((color) => {
                const meta = GEM_META[color];
                const affordable = gold >= meta.cost;
                return (
                  <button
                    key={color}
                    className="btn btn-sm"
                    disabled={!affordable}
                    onMouseEnter={() => setHoverGem(color)}
                    onMouseLeave={() => setHoverGem(null)}
                    onClick={() => {
                      setHoverGem(null);
                      onSocketGem(color);
                    }}
                    style={{
                      padding: '6px 4px',
                      flexDirection: 'column',
                      gap: 3,
                      background: '#fffaf0',
                    }}
                    title={`Socket ${meta.gemName} (${meta.elementName}) - ${meta.cost}g`}
                  >
                    <span className="gem-dot" style={{ background: meta.hex }} />
                    <span style={{ fontSize: '0.68rem' }}>{meta.cost}g</span>
                  </button>
                );
              })}
            </div>
            {previewBuild && (
              <div
                style={{
                  marginTop: 6,
                  padding: '5px 8px',
                  borderRadius: 8,
                  background: '#fef3c7',
                  border: '1.5px solid #d97706',
                  fontSize: '0.75rem',
                  lineHeight: 1.3,
                }}
              >
                <strong>Result: {previewBuild.name}</strong> — {previewBuild.description}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Accessory Slot */}
      <div>
        <div style={{ fontSize: '0.78rem', fontWeight: 800, marginBottom: 5, display: 'flex', alignItems: 'center', gap: 5 }}>
          <Sparkles size={13} /> ACCESSORY
        </div>
        {tower.accessory ? (
          <div
            style={{
              padding: '7px 10px',
              borderRadius: 10,
              border: `2px solid ${ACCESSORIES[tower.accessory].color}`,
              background: '#fffaf0',
              fontSize: '0.8rem',
            }}
          >
            <strong>
              {ACCESSORIES[tower.accessory].icon} {ACCESSORIES[tower.accessory].name}
            </strong>
            <div style={{ fontSize: '0.74rem', color: '#5c4330' }}>
              {ACCESSORIES[tower.accessory].shortEffect}
            </div>
          </div>
        ) : accessoryTray.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {accessoryTray.map((accId, idx) => {
              const acc = ACCESSORIES[accId];
              return (
                <button
                  key={`${accId}_${idx}`}
                  className="btn btn-sm"
                  style={{ fontSize: '0.75rem', padding: '5px 8px' }}
                  onClick={() => onEquipAccessory(accId)}
                  title={acc.description}
                >
                  {acc.icon} Equip {acc.name}
                </button>
              );
            })}
          </div>
        ) : (
          <div style={{ fontSize: '0.76rem', color: '#7d624c' }}>
            Clear every 5th wave to earn accessories.
          </div>
        )}
      </div>

      {/* Targeting */}
      <div>
        <div style={{ fontSize: '0.75rem', fontWeight: 800, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
          <Crosshair size={13} /> TARGETING
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
          {TARGET_MODES.map((m) => (
            <button
              key={m.id}
              className={`btn btn-sm ${tower.targeting === m.id ? 'btn-warm' : ''}`}
              style={{ padding: '4px 4px', fontSize: '0.73rem' }}
              onClick={() => onSetTargeting(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Upgrade & Sell Actions */}
      <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
        <button
          className="btn btn-primary btn-sm"
          style={{ flex: 1 }}
          disabled={stats.upgradeCost === null || gold < stats.upgradeCost}
          onClick={onUpgrade}
        >
          <ArrowUpCircle size={15} />
          {stats.upgradeCost !== null ? `Upgrade (${stats.upgradeCost}g)` : 'Max Level'}
        </button>
        <button className="btn btn-danger btn-sm" onClick={onSell} title="Sell Gomphus">
          <Trash2 size={15} /> +{stats.sellValue}g
        </button>
      </div>
    </div>
  );
};
