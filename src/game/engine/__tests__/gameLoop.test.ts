import {describe, expect, it} from 'vitest';
import {FIXED_DT, consumeFixedSteps} from '../gameLoop';

describe('consumeFixedSteps', () => {
  it('advances with a fixed 1/60 second accumulator', () => {
    const result = consumeFixedSteps(FIXED_DT * 2.5, FIXED_DT * 0.25);

    expect(result.steps).toBe(2);
    expect(result.accumulator).toBeCloseTo(FIXED_DT * 0.75);
    expect(result.alpha).toBeCloseTo(0.75);
  });

  it('clamps long frame deltas to prevent tunneling', () => {
    const result = consumeFixedSteps(10, 0);

    expect(result.frameDelta).toBe(0.1);
    expect(result.steps).toBe(6);
    expect(result.accumulator).toBeGreaterThanOrEqual(0);
  });
});
