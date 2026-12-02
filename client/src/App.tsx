import React, { useEffect, useState } from 'react';
import {
  clearActiveRun,
  fetchState,
  recordRecipeDiscovery,
  saveActiveRun,
  saveStageResult,
  updateProfile,
} from './api/persistence';
import { soundEngine } from './audio/soundEngine';
import { GameScreen } from './components/GameScreen';
import { GemCodexModal } from './components/GemCodexModal';
import { TitleScreen } from './components/TitleScreen';
import { getStageById } from './game/stages';
import { PersistentState, RunSnapshot } from './game/types';

type Screen = 'title' | 'game';

const INITIAL_PERSISTENT: PersistentState = {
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

export function App() {
  const [screen, setScreen] = useState<Screen>('title');
  const [persistent, setPersistent] = useState<PersistentState>(INITIAL_PERSISTENT);
  const [sqliteConnected, setSqliteConnected] = useState(false);
  const [resumeSnapshot, setResumeSnapshot] = useState<RunSnapshot | undefined>(undefined);
  const [runNonce, setRunNonce] = useState(0);
  const [codexOpen, setCodexOpen] = useState(false);

  const world1 = getStageById(1);

  useEffect(() => {
    fetchState().then(({ state, sqliteConnected: ok }) => {
      setPersistent(state);
      setSqliteConnected(ok);
      soundEngine.enabled = state.profile.soundEnabled;
    });
  }, []);

  const handleToggleSound = async () => {
    const next = !persistent.profile.soundEnabled;
    soundEngine.enabled = next;
    const updated = await updateProfile({ soundEnabled: next });
    setPersistent(updated);
  };

  const handleStartFresh = () => {
    clearActiveRun();
    setResumeSnapshot(undefined);
    setRunNonce((n) => n + 1);
    setScreen('game');
  };

  const handleResumeRun = () => {
    if (!persistent.activeRun) return;
    setResumeSnapshot(persistent.activeRun.state);
    setRunNonce((n) => n + 1);
    setScreen('game');
  };

  return (
    <>
      {screen === 'title' && (
        <TitleScreen
          persistent={persistent}
          sqliteConnected={sqliteConnected}
          onStartWorld1={handleStartFresh}
          onResumeRun={handleResumeRun}
          onOpenCodex={() => setCodexOpen(true)}
          onToggleSound={handleToggleSound}
        />
      )}

      {screen === 'game' && (
        <GameScreen
          key={`world1_${runNonce}`}
          stage={world1}
          initialSnapshot={resumeSnapshot}
          soundEnabled={persistent.profile.soundEnabled}
          onToggleSound={handleToggleSound}
          onOpenCodex={() => setCodexOpen(true)}
          onRecipeDiscovered={(recipeId) => {
            recordRecipeDiscovery(recipeId).then(setPersistent);
          }}
          onAutoSave={(snapshot) => {
            saveActiveRun(snapshot).then(() => {
              setPersistent((prev) => ({
                ...prev,
                activeRun: {
                  stageId: snapshot.stageId,
                  wave: snapshot.wave,
                  updatedAt: new Date().toISOString(),
                  state: snapshot,
                },
              }));
            });
          }}
          onStageEnd={(res) => {
            saveStageResult({
              stageId: world1.id,
              ...res,
            }).then(setPersistent);
          }}
          onExit={(snapshot) => {
            if (snapshot) {
              saveActiveRun(snapshot).then(() => {
                fetchState().then(({ state }) => setPersistent(state));
              });
            }
            setScreen('title');
          }}
          onRestart={handleStartFresh}
        />
      )}

      {codexOpen && (
        <GemCodexModal
          discoveredRecipes={persistent.discoveredRecipes}
          onClose={() => setCodexOpen(false)}
        />
      )}
    </>
  );
}

export default App;
