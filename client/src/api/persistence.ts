import { MedalType, PersistentState, RunSnapshot } from '../game/types';

const LOCAL_KEY = 'mushroom_rev_2_state_v1';

const DEFAULT_STATE: PersistentState = {
  profile: {
    id: 'default',
    playerName: 'Mushroom Keeper',
    unlockedStage: 1,
    totalKills: 0,
    totalScore: 0,
    soundEnabled: true,
  },
  stageRecords: [],
  discoveredRecipes: [],
  activeRun: null,
};

function readLocal(): PersistentState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    return { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function writeLocal(state: PersistentState): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchState(): Promise<{ state: PersistentState; sqliteConnected: boolean }> {
  try {
    const res = await fetch('/api/state');
    if (!res.ok) throw new Error('API unavailable');
    const data = (await res.json()) as PersistentState;
    writeLocal(data);
    return { state: data, sqliteConnected: true };
  } catch {
    return { state: readLocal(), sqliteConnected: false };
  }
}

export async function updateProfile(patch: {
  playerName?: string;
  soundEnabled?: boolean;
}): Promise<PersistentState> {
  try {
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!res.ok) throw new Error('API unavailable');
    const data = (await res.json()) as PersistentState;
    writeLocal(data);
    return data;
  } catch {
    const local = readLocal();
    if (patch.playerName !== undefined) local.profile.playerName = patch.playerName;
    if (patch.soundEnabled !== undefined) local.profile.soundEnabled = patch.soundEnabled;
    writeLocal(local);
    return local;
  }
}

export async function recordRecipeDiscovery(recipeId: string): Promise<PersistentState> {
  try {
    const res = await fetch('/api/recipes/discover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipeId }),
    });
    if (!res.ok) throw new Error('API unavailable');
    const data = (await res.json()) as { state: PersistentState };
    writeLocal(data.state);
    return data.state;
  } catch {
    const local = readLocal();
    if (!local.discoveredRecipes.includes(recipeId)) {
      local.discoveredRecipes.push(recipeId);
      writeLocal(local);
    }
    return local;
  }
}

export async function saveStageResult(payload: {
  stageId: number;
  score: number;
  wave: number;
  kills: number;
  cleared: boolean;
  medal: MedalType;
}): Promise<PersistentState> {
  try {
    const res = await fetch(`/api/stages/${payload.stageId}/result`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('API unavailable');
    const data = (await res.json()) as PersistentState;
    writeLocal(data);
    return data;
  } catch {
    const local = readLocal();
    const existing = local.stageRecords.find((r) => r.stageId === payload.stageId);
    const rank: Record<MedalType, number> = { none: 0, bronze: 1, silver: 2, gold: 3 };
    if (existing) {
      existing.bestScore = Math.max(existing.bestScore, payload.score);
      existing.bestWave = Math.max(existing.bestWave, payload.wave);
      existing.cleared = existing.cleared || payload.cleared;
      if (rank[payload.medal] > rank[existing.medal]) existing.medal = payload.medal;
    } else {
      local.stageRecords.push({
        stageId: payload.stageId,
        bestScore: payload.score,
        bestWave: payload.wave,
        medal: payload.medal,
        cleared: payload.cleared,
      });
    }
    if (payload.cleared) {
      local.profile.unlockedStage = Math.max(local.profile.unlockedStage, payload.stageId + 1);
    }
    local.profile.totalKills += payload.kills;
    local.profile.totalScore += payload.score;
    local.activeRun = null;
    writeLocal(local);
    return local;
  }
}

export async function saveActiveRun(snapshot: RunSnapshot): Promise<void> {
  const local = readLocal();
  local.activeRun = {
    stageId: snapshot.stageId,
    wave: snapshot.wave,
    updatedAt: new Date().toISOString(),
    state: snapshot,
  };
  writeLocal(local);

  try {
    await fetch('/api/run', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stageId: snapshot.stageId,
        wave: snapshot.wave,
        state: snapshot,
      }),
    });
  } catch {
    // Fallback already saved to localStorage
  }
}

export async function clearActiveRun(): Promise<void> {
  const local = readLocal();
  local.activeRun = null;
  writeLocal(local);
  try {
    await fetch('/api/run', { method: 'DELETE' });
  } catch {
    // Ignore
  }
}
