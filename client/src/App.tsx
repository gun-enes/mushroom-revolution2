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
import { StageSelect } from './components/StageSelect';
import { TitleScreen } from './components/TitleScreen';
import { getStageById } from './game/stages';
import { PersistentState, RunSnapshot, StageDefinition } from './game/types';

type Screen = 'title' | 'stages' | 'game';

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
  const [activeStage, setActiveStage] = useState<StageDefinition>(getStageById(1));
  const [resumeSnapshot, setResumeSnapshot] = useState<RunSnapshot | undefined>(undefined);
  const [runNonce, setRunNonce] = useState(0);
  const [codexOpen, setCodexOpen] = useState(false);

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

  const handleStartFreshStage = (stage: StageDefinition) => {
    clearActiveRun();
    setActiveStage(stage);
    setResumeSnapshot(undefined);
    setRunNonce((n) => n + 1);
    setScreen('game');
  };

  const handleResumeRun = () => {
    if (!persistent.activeRun) return;
    setActiveStage(getStageById(persistent.activeRun.stageId));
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
          onPlayStages={() => setScreen('stages')}
          onResumeRun={handleResumeRun}
          onOpenCodex={() => setCodexOpen(true)}
          onToggleSound={handleToggleSound}
        />
      )}

      {screen === 'stages' && (
        <StageSelect
          persistent={persistent}
          onBack={() => setScreen('title')}
          onSelectStage={handleStartFreshStage}
          onOpenCodex={() => setCodexOpen(true)}
        />
      )}

      {screen === 'game' && (
        <GameScreen
          key={`${activeStage.id}_${runNonce}`}
          stage={activeStage}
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
              stageId: activeStage.id,
              ...res,
            }).then(setPersistent);
          }}
          onExit={(snapshot) => {
            if (snapshot) {
              saveActiveRun(snapshot).then(() => {
                fetchState().then(({ state }) => setPersistent(state));
              });
            }
            setScreen('stages');
          }}
          onNextStage={handleStartFreshStage}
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
