import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DB_PATH = process.env.DB_PATH || path.resolve(process.cwd(), '../data/mushroom_revolution.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    player_name TEXT NOT NULL DEFAULT 'Mushroom Keeper',
    unlocked_stage INTEGER NOT NULL DEFAULT 1,
    total_kills INTEGER NOT NULL DEFAULT 0,
    total_score INTEGER NOT NULL DEFAULT 0,
    sound_enabled INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS stage_records (
    profile_id TEXT NOT NULL,
    stage_id INTEGER NOT NULL,
    best_score INTEGER NOT NULL DEFAULT 0,
    best_wave INTEGER NOT NULL DEFAULT 0,
    medal TEXT NOT NULL DEFAULT 'none',
    cleared INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (profile_id, stage_id),
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS discovered_recipes (
    profile_id TEXT NOT NULL,
    recipe_id TEXT NOT NULL,
    discovered_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (profile_id, recipe_id),
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS active_runs (
    profile_id TEXT PRIMARY KEY,
    stage_id INTEGER NOT NULL,
    wave INTEGER NOT NULL,
    state_json TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
  );
`);

export function ensureProfile(profileId = 'default') {
  const existing = db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId);
  if (!existing) {
    db.prepare('INSERT INTO profiles (id) VALUES (?)').run(profileId);
    return db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId);
  }
  return existing;
}

export function getFullState(profileId = 'default') {
  const profile = ensureProfile(profileId);
  const stageRecords = db
    .prepare('SELECT stage_id, best_score, best_wave, medal, cleared, updated_at FROM stage_records WHERE profile_id = ? ORDER BY stage_id ASC')
    .all(profileId);
  const discoveredRecipes = db
    .prepare('SELECT recipe_id FROM discovered_recipes WHERE profile_id = ? ORDER BY discovered_at ASC')
    .all(profileId)
    .map((r) => r.recipe_id);
  const activeRunRow = db
    .prepare('SELECT stage_id, wave, state_json, updated_at FROM active_runs WHERE profile_id = ?')
    .get(profileId);

  let activeRun = null;
  if (activeRunRow) {
    try {
      activeRun = {
        stageId: activeRunRow.stage_id,
        wave: activeRunRow.wave,
        updatedAt: activeRunRow.updated_at,
        state: JSON.parse(activeRunRow.state_json),
      };
    } catch {
      activeRun = null;
    }
  }

  return {
    profile: {
      id: profile.id,
      playerName: profile.player_name,
      unlockedStage: profile.unlocked_stage,
      totalKills: profile.total_kills,
      totalScore: profile.total_score,
      soundEnabled: Boolean(profile.sound_enabled),
    },
    stageRecords: stageRecords.map((r) => ({
      stageId: r.stage_id,
      bestScore: r.best_score,
      bestWave: r.best_wave,
      medal: r.medal,
      cleared: Boolean(r.cleared),
      updatedAt: r.updated_at,
    })),
    discoveredRecipes,
    activeRun,
  };
}
