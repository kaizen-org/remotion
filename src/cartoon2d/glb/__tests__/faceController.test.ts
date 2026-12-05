import {describe, expect, it} from 'vitest';
import {evaluateFaceState, getBlinkNodeName, getMouthNodeName} from '../faceController';
import {RhubarbLipSyncData} from '../../types';

const SAMPLE_LIPSYNC: RhubarbLipSyncData = {
  mouthCues: [
    {start: 0.0, end: 0.15, value: 'A'},
    {start: 0.15, end: 0.4, value: 'D'},
    {start: 0.4, end: 0.6, value: 'E'},
  ],
};

describe('faceController', () => {
  it('returns X mouth shape when no lipsync data is provided', () => {
    const face = evaluateFaceState(15, 30);
    expect(face.mouthShape).toBe('X');
    expect(face.isBlinking).toBe(false);
  });

  it('evaluates Rhubarb mouth shape by frame and fps with offset', () => {
    expect(evaluateFaceState(3, 30, {lipsyncData: SAMPLE_LIPSYNC}).mouthShape).toBe('A'); // 0.1s
    expect(evaluateFaceState(6, 30, {lipsyncData: SAMPLE_LIPSYNC}).mouthShape).toBe('D'); // 0.2s
    expect(evaluateFaceState(15, 30, {lipsyncData: SAMPLE_LIPSYNC}).mouthShape).toBe('E'); // 0.5s
    expect(evaluateFaceState(30, 30, {lipsyncData: SAMPLE_LIPSYNC}).mouthShape).toBe('X'); // past end

    // With startOffsetSec = 1.0, frame 36 (1.2s) -> 0.2s into lipsync -> 'D'
    expect(
      evaluateFaceState(36, 30, {lipsyncData: SAMPLE_LIPSYNC, lipsyncStartOffsetSec: 1.0}).mouthShape,
    ).toBe('D');
  });

  it('triggers deterministic blink around ~3.2s cycle', () => {
    const fps = 30;
    // At t=0.0s -> not blinking
    expect(evaluateFaceState(0, fps).isBlinking).toBe(false);
    // At t=3.1s (inside default blink window near end of 3.2s cycle) -> blinking
    expect(evaluateFaceState(Math.round(3.1 * fps), fps).isBlinking).toBe(true);
    // At t=3.3s (after 3.2s cycle) -> open again
    expect(evaluateFaceState(Math.round(3.3 * fps), fps).isBlinking).toBe(false);
  });

  it('respects forceMouthShape and forceBlink overrides', () => {
    const face = evaluateFaceState(0, 30, {
      lipsyncData: SAMPLE_LIPSYNC,
      forceMouthShape: 'F',
      forceBlink: true,
    });
    expect(face.mouthShape).toBe('F');
    expect(face.isBlinking).toBe(true);
  });

  it('maps mouth shapes and blink to canonical GLB node names', () => {
    expect(getMouthNodeName('A')).toBe('mouth_A');
    expect(getMouthNodeName('X')).toBe('mouth_X');
    expect(getBlinkNodeName()).toBe('blink');
  });
});
