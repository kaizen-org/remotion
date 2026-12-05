import {
  CHARACTER_CLIPS,
  getClipFootOffset,
  ReusableClipName,
} from '../../cartoon2d/rig/CharacterClipActor';
import {
  CharacterConfig,
  CharacterId,
  CharacterClipMeta,
  GameClipName,
} from '../types';

export const CHARACTER_IDS: readonly CharacterId[] = ['troglodita', 'informatico'];

const GAME_CLIPS: readonly GameClipName[] = ['front_idle', 'walk_left', 'walk_right'];

const createClipMeta = (
  clip: GameClipName,
  characterId: CharacterId,
): CharacterClipMeta => {
  const spec = CHARACTER_CLIPS[clip as ReusableClipName];

  return {
    clip,
    actionFolder:
      characterId === 'troglodita' ? spec.action : `${characterId}_${spec.action}`,
    frameCount: spec.frameCount,
    frameStep: spec.frameStep,
    loop: spec.loop,
    width: spec.width,
    height: spec.height,
    footY: getClipFootOffset(clip, characterId),
  };
};

const createCharacterClips = (
  characterId: CharacterId,
): Record<GameClipName, CharacterClipMeta> =>
  Object.fromEntries(
    GAME_CLIPS.map((clip) => [clip, createClipMeta(clip, characterId)]),
  ) as Record<GameClipName, CharacterClipMeta>;

export const CHARACTER_CATALOG: Record<CharacterId, CharacterConfig> = {
  troglodita: {
    id: 'troglodita',
    displayName: 'Troglodita',
    subtitle: 'Instinto prehistórico, teclado moderno',
    backend: 'glb',
    glbModelPath: 'models/troglodita_2d.glb',
    scale: 0.88,
    colliderWidth: 190,
    colliderHeight: 54,
    physics: {
      maxSpeedX: 390,
      maxSpeedY: 230,
      acceleration: 1650,
      friction: 1900,
    },
    clips: createCharacterClips('troglodita'),
  },
  informatico: {
    id: 'informatico',
    displayName: 'Informático',
    subtitle: 'Café, código y cero bugs conocidos',
    backend: 'glb',
    glbModelPath: 'models/informatico_2d.glb',
    scale: 0.86,
    colliderWidth: 175,
    colliderHeight: 52,
    physics: {
      maxSpeedX: 410,
      maxSpeedY: 240,
      acceleration: 1750,
      friction: 2000,
    },
    clips: createCharacterClips('informatico'),
  },
};
