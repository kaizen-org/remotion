import {GLTFLoader, type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {CHARACTER_CATALOG} from '../catalog/characters';
import {CharacterId} from '../types';

export interface LoadedGlbAsset {
  characterId: CharacterId;
  gltf: GLTF;
}

export interface GlbLoaderOptions {
  loaderFn?: (url: string, onProgress?: (progress: number) => void) => Promise<GLTF>;
  onProgress?: (progress: number) => void;
}

const cache = new Map<CharacterId, Promise<LoadedGlbAsset>>();
const publicBasePath =
  typeof document === 'undefined' ? '/' : new URL('.', document.baseURI).pathname;

export const createGlbUrl = (characterId: CharacterId): string => {
  const path = CHARACTER_CATALOG[characterId].glbModelPath ?? `models/${characterId}_2d.glb`;
  return `${publicBasePath}${path.replace(/^\/+/, '')}`;
};

const defaultLoadGlb = (
  url: string,
  onProgress?: (progress: number) => void,
): Promise<GLTF> =>
  new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        onProgress?.(1);
        resolve(gltf);
      },
      (event) => {
        if (event.lengthComputable && event.total > 0) {
          onProgress?.(Math.min(0.99, event.loaded / event.total));
        }
      },
      (err) => {
        reject(err instanceof Error ? err : new Error(`Failed to load GLB: ${url}`));
      },
    );
  });

export const loadGlbCharacter = (
  characterId: CharacterId,
  options: GlbLoaderOptions = {},
): Promise<LoadedGlbAsset> => {
  const cached = cache.get(characterId);
  if (cached) {
    options.onProgress?.(1);
    return cached;
  }

  const url = createGlbUrl(characterId);
  const load = options.loaderFn ?? defaultLoadGlb;

  const promise = load(url, options.onProgress)
    .then((gltf) => ({characterId, gltf}))
    .catch((error) => {
      cache.delete(characterId);
      throw error;
    });

  cache.set(characterId, promise);
  return promise;
};

export const clearGlbCache = (): void => {
  cache.clear();
};
