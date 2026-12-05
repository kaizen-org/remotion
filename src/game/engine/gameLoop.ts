export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DELTA = 0.1;

export interface FixedStepResult {
  accumulator: number;
  alpha: number;
  frameDelta: number;
  steps: number;
}

export const consumeFixedSteps = (
  rawFrameDelta: number,
  accumulatedTime: number,
  fixedDt = FIXED_DT,
  maxFrameDelta = MAX_FRAME_DELTA,
): FixedStepResult => {
  const frameDelta = clamp(rawFrameDelta, 0, maxFrameDelta);
  let accumulator = Math.max(0, accumulatedTime) + frameDelta;
  let steps = 0;

  while (accumulator + Number.EPSILON >= fixedDt) {
    accumulator -= fixedDt;
    steps += 1;
  }

  return {
    accumulator,
    alpha: accumulator / fixedDt,
    frameDelta,
    steps,
  };
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));
