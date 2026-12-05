import {afterEach, describe, expect, it, vi} from 'vitest';
import {
  clearClipCache,
  createFrameUrl,
  loadCharacterAssets,
} from '../clipLoader';

afterEach(() => {
  clearClipCache();
});

describe('createFrameUrl', () => {
  it('pads frame numbers and applies the clip frame step', () => {
    expect(createFrameUrl('informatico_front_talk', 0, 2)).toBe(
      '/blender_renders/informatico_front_talk/frame_0001.png',
    );
    expect(createFrameUrl('informatico_front_talk', 4, 2)).toBe(
      '/blender_renders/informatico_front_talk/frame_0009.png',
    );
  });
});

describe('loadCharacterAssets', () => {
  it('loads the declared clip frames and reports monotonic progress', async () => {
    const fetcher = vi.fn(async () => new Response(new Blob(['frame'])));
    const bitmapFactory = vi.fn(async () => ({width: 10, height: 10}) as ImageBitmap);
    const progress: number[] = [];

    const assets = await loadCharacterAssets('troglodita', {
      fetcher,
      bitmapFactory,
      onProgress: (value) => progress.push(value),
    });

    expect(fetcher).toHaveBeenCalledWith(
      '/blender_renders/walk_side/frame_0001.png',
    );
    expect(fetcher).toHaveBeenCalledWith(
      '/blender_renders/front_idle/frame_0048.png',
    );
    expect(assets.clips.front_idle.frames).toHaveLength(48);
    expect(assets.clips.walk_left.frames).toHaveLength(24);
    expect(assets.clips.walk_right.frames).toHaveLength(24);
    expect(assets.clips.turn_right_to_front.frames).toHaveLength(6);
    expect(assets.clips.turn_left_to_front.frames).toHaveLength(6);
    expect(assets.clips.turn_front_to_right.frames).toHaveLength(6);
    expect(assets.clips.turn_front_to_left.frames).toHaveLength(6);
    expect(progress.at(-1)).toBe(1);
    expect(progress.every((value, index) => index === 0 || value >= progress[index - 1])).toBe(
      true,
    );
  });

  it('returns the cached decoded assets for subsequent loads', async () => {
    const fetcher = vi.fn(async () => new Response(new Blob(['frame'])));
    const bitmapFactory = vi.fn(async () => ({width: 10, height: 10}) as ImageBitmap);

    const first = await loadCharacterAssets('informatico', {fetcher, bitmapFactory});
    const second = await loadCharacterAssets('informatico', {fetcher, bitmapFactory});

    expect(second).toBe(first);
    expect(fetcher).toHaveBeenCalledTimes(120);
  });

  it('surfaces failed frame responses with the requested URL', async () => {
    const fetcher = vi.fn(async () => new Response(null, {status: 404}));

    await expect(
      loadCharacterAssets('troglodita', {
        fetcher,
        bitmapFactory: vi.fn(),
      }),
    ).rejects.toThrow(/frame_0001\.png.*404/);
  });
});
