import {getMouthShapeFromRhubarb} from '../animation/lipsync';
import {MouthShape} from '../types';
import {GlbFaceOptions, GlbFaceState} from './types';

export const DEFAULT_BLINK_PERIOD_SEC = 3.2;
export const DEFAULT_BLINK_DURATION_SEC = 0.14;

export function getMouthNodeName(shape: MouthShape): string {
  return `mouth_${shape}`;
}

export function getBlinkNodeName(): string {
  return 'blink';
}

/**
 * Deterministic evaluator for mouth viseme (Rhubarb) and blink state.
 * Works identically in frame-based Remotion rendering and fixed-timestep game loop.
 */
export function evaluateFaceState(
  frame: number,
  fps: number,
  options: GlbFaceOptions = {},
): GlbFaceState {
  const safeFps = Math.max(1, fps);
  const timeSec = Math.max(0, frame / safeFps);

  const mouthShape: MouthShape = options.forceMouthShape
    ? options.forceMouthShape
    : options.lipsyncData
      ? getMouthShapeFromRhubarb(
          options.lipsyncData,
          frame,
          safeFps,
          options.lipsyncStartOffsetSec ?? 0,
        )
      : 'X';

  let isBlinking: boolean;
  if (typeof options.forceBlink === 'boolean') {
    isBlinking = options.forceBlink;
  } else {
    const period = Math.max(0.5, options.blinkPeriodSec ?? DEFAULT_BLINK_PERIOD_SEC);
    const duration = Math.min(period * 0.5, Math.max(0.02, options.blinkDurationSec ?? DEFAULT_BLINK_DURATION_SEC));
    const phase = timeSec % period;
    isBlinking = phase >= period - duration;
  }

  return {
    mouthShape,
    isBlinking,
  };
}
