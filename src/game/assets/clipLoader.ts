import {CHARACTER_CATALOG} from '../catalog/characters';
import {CharacterId, CharacterClipMeta, GameClipName} from '../types';

export type DecodedFrame = ImageBitmap | HTMLImageElement;

export interface LoadedCharacterClip {
  meta: CharacterClipMeta;
  frames: readonly DecodedFrame[];
}

export interface LoadedCharacterAssets {
  characterId: CharacterId;
  clips: Record<GameClipName, LoadedCharacterClip>;
}

export interface ClipLoaderOptions {
  fetcher?: (url: string) => Promise<Response>;
  bitmapFactory?: (blob: Blob) => Promise<ImageBitmap>;
  imageFallbackDecoder?: (url: string) => Promise<HTMLImageElement>;
  onProgress?: (progress: number) => void;
}

const cache = new Map<CharacterId, Promise<LoadedCharacterAssets>>();
const GAME_CLIPS: readonly GameClipName[] = [
  'front_idle',
  'walk_left',
  'walk_right',
  'turn_right_to_front',
  'turn_left_to_front',
  'turn_front_to_right',
  'turn_front_to_left',
];
const publicBasePath =
  typeof document === 'undefined' ? '/' : new URL('.', document.baseURI).pathname;

export const createFrameUrl = (
  actionFolder: string,
  frameIndex: number,
  frameStep: number,
): string =>
  `${publicBasePath}blender_renders/${actionFolder}/frame_${String(frameIndex * frameStep + 1).padStart(4, '0')}.png`;

const decodeWithImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to decode image: ${url}`));
    image.src = url;
  });

const defaultBitmapFactory = async (blob: Blob): Promise<ImageBitmap> => {
  if (typeof createImageBitmap !== 'function') {
    throw new Error('createImageBitmap is unavailable');
  }

  return createImageBitmap(blob);
};

const decodeFrame = async (
  url: string,
  fetcher: (url: string) => Promise<Response>,
  bitmapFactory: (blob: Blob) => Promise<ImageBitmap>,
  imageFallbackDecoder: (url: string) => Promise<HTMLImageElement>,
): Promise<DecodedFrame> => {
  const response = await fetcher(url);
  if (!response.ok) {
    throw new Error(`Failed to load ${url}: ${response.status}`);
  }

  const blob = await response.blob();
  try {
    return await bitmapFactory(blob);
  } catch {
    return imageFallbackDecoder(url);
  }
};

const loadCharacter = async (
  characterId: CharacterId,
  options: ClipLoaderOptions,
): Promise<LoadedCharacterAssets> => {
  const config = CHARACTER_CATALOG[characterId];
  const fetcher = options.fetcher ?? ((url: string) => fetch(url));
  const bitmapFactory = options.bitmapFactory ?? defaultBitmapFactory;
  const imageFallbackDecoder =
    options.imageFallbackDecoder ?? decodeWithImage;
  const totalFrames = GAME_CLIPS.reduce(
    (total, clip) => total + config.clips[clip].frameCount,
    0,
  );
  let loadedFrames = 0;

  const loadClip = async (clip: GameClipName): Promise<LoadedCharacterClip> => {
    const meta = config.clips[clip];
    const frames = await Promise.all(
      Array.from({length: meta.frameCount}, async (_, frameIndex) => {
        const url = createFrameUrl(meta.actionFolder, frameIndex, meta.frameStep);
        const frame = await decodeFrame(
          url,
          fetcher,
          bitmapFactory,
          imageFallbackDecoder,
        );
        loadedFrames += 1;
        options.onProgress?.(loadedFrames / totalFrames);
        return frame;
      }),
    );

    return {meta, frames};
  };

  const clips = await Promise.all(GAME_CLIPS.map(loadClip));
  return {
    characterId,
    clips: Object.fromEntries(
      GAME_CLIPS.map((clip, index) => [clip, clips[index]]),
    ) as Record<GameClipName, LoadedCharacterClip>,
  };
};

export const loadCharacterAssets = (
  characterId: CharacterId,
  options: ClipLoaderOptions = {},
): Promise<LoadedCharacterAssets> => {
  const cached = cache.get(characterId);
  if (cached) {
    return cached;
  }

  const loading = loadCharacter(characterId, options);
  cache.set(characterId, loading);
  loading.catch(() => {
    if (cache.get(characterId) === loading) {
      cache.delete(characterId);
    }
  });
  return loading;
};

export const clearClipCache = (): void => {
  cache.clear();
};
