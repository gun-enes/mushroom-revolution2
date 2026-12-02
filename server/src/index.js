import express from 'express';
import { db, ensureProfile, getFullState } from './db.js';

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(express.json({ limit: '2mb' }));

const MEDAL_RANK = { none: 0, bronze: 1, silver: 2, gold: 3 };

app.get('/api/health', (_req, res) => {
  try {
    db.prepare('SELECT 1 AS ok').get();
    res.json({ status: 'ok', sqlite: true });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.get('/api/state', (req, res) => {
  const profileId = String(req.query.profileId || 'default');
  res.json(getFullState(profileId));
});

app.put('/api/profile', (req, res) => {
  const profileId = String(req.body?.profileId || 'default');
  ensureProfile(profileId);
  const { playerName, soundEnabled } = req.body || {};

  if (typeof playerName === 'string' && playerName.trim().length > 0) {
    db.prepare("UPDATE profiles SET player_name = ?, updated_at = datetime('now') WHERE id = ?")
      .run(playerName.trim().slice(0, 32), profileId);
  }
  if (typeof soundEnabled === 'boolean') {
    db.prepare("UPDATE profiles SET sound_enabled = ?, updated_at = datetime('now') WHERE id = ?")
      .run(soundEnabled ? 1 : 0, profileId);
  }

  res.json(getFullState(profileId));
});

app.post('/api/recipes/discover', (req, res) => {
  const profileId = String(req.body?.profileId || 'default');
  const recipeIds = Array.isArray(req.body?.recipeIds)
    ? req.body.recipeIds
    : req.body?.recipeId
      ? [req.body.recipeId]
      : [];

  ensureProfile(profileId);
  const stmt = db.prepare('INSERT OR IGNORE INTO discovered_recipes (profile_id, recipe_id) VALUES (?, ?)');
  for (const id of recipeIds) {
    if (typeof id === 'string' && id.length > 0 && id.length <= 64) {
      stmt.run(profileId, id);
    }
  }
  res.json({ ok: true, state: getFullState(profileId) });
});

app.post('/api/stages/:stageId/result', (req, res) => {
  const profileId = String(req.body?.profileId || 'default');
  const stageId = Number(req.params.stageId);
  const score = Math.max(0, Math.floor(Number(req.body?.score || 0)));
  const wave = Math.max(0, Math.floor(Number(req.body?.wave || 0)));
  const kills = Math.max(0, Math.floor(Number(req.body?.kills || 0)));
  const cleared = Boolean(req.body?.cleared);
  const medal = ['none', 'bronze', 'silver', 'gold'].includes(req.body?.medal) ? req.body.medal : 'none';

  if (!Number.isInteger(stageId) || stageId < 1 || stageId > 20) {
    return res.status(400).json({ error: 'Invalid stageId' });
  }

  const profile = ensureProfile(profileId);
  const existing = db
    .prepare('SELECT * FROM stage_records WHERE profile_id = ? AND stage_id = ?')
    .get(profileId, stageId);

  const nextBestScore = existing ? Math.max(existing.best_score, score) : score;
  const nextBestWave = existing ? Math.max(existing.best_wave, wave) : wave;
  const nextCleared = existing ? (existing.cleared || cleared ? 1 : 0) : (cleared ? 1 : 0);
  const nextMedal =
    existing && MEDAL_RANK[existing.medal] > MEDAL_RANK[medal] ? existing.medal : medal;

  db.prepare(`
    INSERT INTO stage_records (profile_id, stage_id, best_score, best_wave, medal, cleared, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(profile_id, stage_id) DO UPDATE SET
      best_score = excluded.best_score,
      best_wave = excluded.best_wave,
      medal = excluded.medal,
      cleared = excluded.cleared,
      updated_at = datetime('now')
  `).run(profileId, stageId, nextBestScore, nextBestWave, nextMedal, nextCleared);

  const nextUnlocked = cleared ? Math.max(profile.unlocked_stage, stageId + 1) : profile.unlocked_stage;
  db.prepare(`
    UPDATE profiles
    SET unlocked_stage = ?,
        total_kills = total_kills + ?,
        total_score = total_score + ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(nextUnlocked, kills, score, profileId);

  // Clear active run when stage finishes
  db.prepare('DELETE FROM active_runs WHERE profile_id = ?').run(profileId);

  res.json(getFullState(profileId));
});

app.put('/api/run', (req, res) => {
  const profileId = String(req.body?.profileId || 'default');
  const stageId = Number(req.body?.stageId);
  const wave = Number(req.body?.wave || 1);
  const state = req.body?.state;

  if (!Number.isInteger(stageId) || !state || typeof state !== 'object') {
    return res.status(400).json({ error: 'Invalid run snapshot' });
  }

  ensureProfile(profileId);
  db.prepare(`
    INSERT INTO active_runs (profile_id, stage_id, wave, state_json, updated_at)
    VALUES (?, ?, ?, ?, datetime('now'))
    ON CONFLICT(profile_id) DO UPDATE SET
      stage_id = excluded.stage_id,
      wave = excluded.wave,
      state_json = excluded.state_json,
      updated_at = datetime('now')
  `).run(profileId, stageId, wave, JSON.stringify(state));

  res.json({ ok: true });
});

app.delete('/api/run', (req, res) => {
  const profileId = String(req.query.profileId || 'default');
  db.prepare('DELETE FROM active_runs WHERE profile_id = ?').run(profileId);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Mushroom Revolution API listening on :${PORT}`);
});
