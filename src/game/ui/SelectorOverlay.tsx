import React from 'react';
import {createFrameUrl} from '../assets/clipLoader';
import {CHARACTER_CATALOG, CHARACTER_IDS} from '../catalog/characters';
import {STAGE_CATALOG, STAGE_IDS} from '../catalog/stages';
import {CharacterId, StageId} from '../types';

export interface SelectorOverlayProps {
  characterId: CharacterId;
  stageId: StageId;
  onCharacterChange: (id: CharacterId) => void;
  onStageChange: (id: StageId) => void;
  onStart: () => void;
}

export const SelectorOverlay: React.FC<SelectorOverlayProps> = ({
  characterId,
  stageId,
  onCharacterChange,
  onStageChange,
  onStart,
}) => {
  const selectedCharacter = CHARACTER_CATALOG[characterId];

  return (
    <div className="selector-backdrop">
      <section className="selector-panel" aria-labelledby="game-title">
        <p className="eyebrow">Remotion assets · Canvas runtime</p>
        <h1 id="game-title">Techno Cave</h1>
        <p className="selector-intro">
          Elige quién entra en escena y dónde empieza la jornada.
        </p>

        <div className="selector-grid">
          <fieldset>
            <legend>Personaje</legend>
            <div className="choice-grid characters">
              {CHARACTER_IDS.map((id) => {
                const character = CHARACTER_CATALOG[id];
                return (
                  <button
                    className={id === characterId ? 'choice-card active' : 'choice-card'}
                    key={id}
                    onClick={() => onCharacterChange(id)}
                    type="button"
                  >
                    <img
                      alt=""
                      src={createFrameUrl(
                        character.clips.front_idle.actionFolder,
                        0,
                        character.clips.front_idle.frameStep,
                      )}
                    />
                    <strong>{character.displayName}</strong>
                    <span>{character.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend>Escenario</legend>
            <div className="choice-grid stages">
              {STAGE_IDS.map((id) => {
                const stage = STAGE_CATALOG[id];
                return (
                  <button
                    className={id === stageId ? 'stage-card active' : 'stage-card'}
                    key={id}
                    onClick={() => onStageChange(id)}
                    type="button"
                  >
                    <span className={`stage-swatch ${id}`} />
                    <span>
                      <strong>{stage.displayName}</strong>
                      <small>{stage.subtitle}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="selector-footer">
          <span>
            {selectedCharacter.displayName} · {STAGE_CATALOG[stageId].displayName}
          </span>
          <button className="primary-button" onClick={onStart} type="button">
            Entrar al escenario
          </button>
        </div>
      </section>
    </div>
  );
};
