import React, {useCallback, useEffect, useState} from 'react';
import {LoadedCharacterAssets, loadCharacterAssets} from '../assets/clipLoader';
import {LoadedGlbAsset, loadGlbCharacter} from '../assets/glbLoader';
import {CHARACTER_CATALOG} from '../catalog/characters';
import {STAGE_CATALOG} from '../catalog/stages';
import {GameViewport} from '../renderer/GameViewport';
import {CharacterId, StageId} from '../types';
import {SelectorOverlay} from './SelectorOverlay';

type GameScreen = 'selecting' | 'loading' | 'playing';

export const GameApp: React.FC = () => {
  const [screen, setScreen] = useState<GameScreen>('selecting');
  const [characterId, setCharacterId] = useState<CharacterId>('troglodita');
  const [stageId, setStageId] = useState<StageId>('office');
  const [assets, setAssets] = useState<LoadedCharacterAssets | null>(null);
  const [glbAsset, setGlbAsset] = useState<LoadedGlbAsset | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showDebug, setShowDebug] = useState(false);

  const startGame = async (): Promise<void> => {
    setScreen('loading');
    setError(null);
    setProgress(0);
    const config = CHARACTER_CATALOG[characterId];
    try {
      if (config.backend === 'glb') {
        const loadedGlb = await loadGlbCharacter(characterId, {
          onProgress: setProgress,
        });
        setGlbAsset(loadedGlb);
        setAssets(null);
        setScreen('playing');
      } else {
        const loaded = await loadCharacterAssets(characterId, {
          onProgress: setProgress,
        });
        setAssets(loaded);
        setGlbAsset(null);
        setScreen('playing');
      }
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se pudieron precargar los recursos del personaje.',
      );
      setScreen('selecting');
    }
  };

  const openSelector = useCallback((): void => {
    setShowDebug(false);
    setScreen('selecting');
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.code !== 'F1' || screen !== 'playing') {
        return;
      }
      event.preventDefault();
      setShowDebug((visible) => !visible);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen]);

  const hasReadyAsset =
    (glbAsset?.characterId === characterId) || (assets?.characterId === characterId);

  return (
    <main className="game-shell">
      {screen === 'playing' && hasReadyAsset ? (
        <>
          <GameViewport
            assets={assets}
            glbAsset={glbAsset}
            characterId={characterId}
            onCollision={() => undefined}
            showDebug={showDebug}
            stageId={stageId}
          />
          <div className="game-hud">
            <div>
              <strong>{STAGE_CATALOG[stageId].displayName}</strong>
              <span>{CHARACTER_CATALOG[characterId].displayName}</span>
            </div>
            <p>Cursores/WASD: Mover · F1: Hitboxes</p>
            <button onClick={openSelector} type="button">
              Cambiar personaje/escenario
            </button>
          </div>
          <div className="game-badge" aria-hidden="true">
            <span className={showDebug ? 'status-dot active' : 'status-dot'} />
            {showDebug ? 'Depuración activa' : '60 Hz'}
          </div>
        </>
      ) : screen === 'loading' ? (
        <section className="loading-panel" aria-live="polite">
          <p className="eyebrow">Preparando la escena</p>
          <h1>{CHARACTER_CATALOG[characterId].displayName}</h1>
          <p>Decodificando sprites en memoria…</p>
          <progress max={1} value={progress} />
          <strong>{Math.round(progress * 100)}%</strong>
        </section>
      ) : (
        <>
          <SelectorOverlay
            characterId={characterId}
            onCharacterChange={(id) => {
              setCharacterId(id);
              setAssets(null);
              setGlbAsset(null);
            }}
            onStageChange={setStageId}
            onStart={startGame}
            stageId={stageId}
          />
          {error && (
            <div className="error-banner" role="alert">
              <strong>No se pudo iniciar:</strong> {error}
            </div>
          )}
        </>
      )}
    </main>
  );
};
