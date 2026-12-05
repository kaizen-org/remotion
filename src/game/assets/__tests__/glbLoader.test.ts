import {beforeEach, describe, expect, it} from 'vitest';
import type {GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clearGlbCache, createGlbUrl, loadGlbCharacter} from '../glbLoader';

describe('glbLoader', () => {
  beforeEach(() => {
    clearGlbCache();
  });

  it('builds canonical GLB asset URL from character catalog', () => {
    expect(createGlbUrl('troglodita')).toBe('/models/troglodita_2d.glb');
    expect(createGlbUrl('informatico')).toBe('/models/informatico_2d.glb');
  });

  it('caches loaded GLB assets per character and reports progress', async () => {
    let calls = 0;
    const progressValues: number[] = [];
    const fakeGltf = {scene: {}, animations: []} as unknown as GLTF;

    const loaderFn = async (url: string, onProgress?: (p: number) => void): Promise<GLTF> => {
      calls += 1;
      expect(url).toBe('/models/troglodita_2d.glb');
      onProgress?.(0.5);
      onProgress?.(1);
      return fakeGltf;
    };

    const first = await loadGlbCharacter('troglodita', {
      loaderFn,
      onProgress: (p) => progressValues.push(p),
    });
    const second = await loadGlbCharacter('troglodita', {loaderFn});

    expect(calls).toBe(1);
    expect(first.characterId).toBe('troglodita');
    expect(first.gltf).toBe(fakeGltf);
    expect(second).toBe(first);
    expect(progressValues).toEqual([0.5, 1]);
  });
});
