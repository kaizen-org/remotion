import {describe, expect, it} from 'vitest';
import {
  createTransitionState,
  evaluateClipTimeline,
  evaluateTransitionWeights,
  setTransitionTarget,
  stepTransitionState,
} from '../transitionState';
import {GlbClipSegment} from '../types';

describe('transitionState', () => {
  it('starts with full weight on the initial action', () => {
    const state = createTransitionState('front_idle', 0.2);
    const evaluated = evaluateTransitionWeights(state);

    expect(evaluated.activeAction).toBe('front_idle');
    expect(evaluated.previousAction).toBeNull();
    expect(evaluated.transitionProgress).toBe(1);
    expect(evaluated.weights).toEqual({
      front_idle: 1,
      front_talk: 0,
      walk_right: 0,
      walk_left: 0,
    });
  });

  it('cross-fades smoothly from walk_right to front_idle', () => {
    let state = createTransitionState('walk_right', 0.2);
    state = stepTransitionState(state, 0.5, 1);

    state = setTransitionTarget(state, 'front_idle', 0.2);
    expect(state.currentAction).toBe('front_idle');
    expect(state.previousAction).toBe('walk_right');
    expect(state.transitionProgress).toBe(0);

    // Halfway through 0.2s cross-fade
    state = stepTransitionState(state, 0.1, 1);
    const mid = evaluateTransitionWeights(state);
    expect(mid.transitionProgress).toBeCloseTo(0.5, 5);
    expect(mid.weights.front_idle).toBeCloseTo(0.5, 5);
    expect(mid.weights.walk_right).toBeCloseTo(0.5, 5);
    expect(mid.weights.walk_left).toBe(0);
    expect(mid.weights.front_talk).toBe(0);

    // Complete cross-fade
    state = stepTransitionState(state, 0.1, 1);
    const done = evaluateTransitionWeights(state);
    expect(done.transitionProgress).toBe(1);
    expect(done.previousAction).toBeNull();
    expect(done.weights.front_idle).toBe(1);
    expect(done.weights.walk_right).toBe(0);
  });

  it('supports walk_left -> front_idle -> front_talk and mid-transition interruption', () => {
    let state = createTransitionState('walk_left', 0.25);
    state = setTransitionTarget(state, 'front_idle', 0.25);
    state = stepTransitionState(state, 0.1, 1); // 40% into walk_left -> front_idle

    // Interrupt mid-transition to front_talk
    state = setTransitionTarget(state, 'front_talk', 0.25);
    expect(state.currentAction).toBe('front_talk');
    expect(state.previousAction).toBe('front_idle');
    expect(state.transitionProgress).toBe(0);

    state = stepTransitionState(state, 0.25, 1);
    const done = evaluateTransitionWeights(state);
    expect(done.weights.front_talk).toBe(1);
    expect(done.weights.front_idle).toBe(0);
    expect(done.weights.walk_left).toBe(0);
  });

  it('modulates action time by speedMultiplier to prevent foot sliding', () => {
    let state = createTransitionState('walk_right', 0.2);
    state = stepTransitionState(state, 0.5, 0.5);
    expect(state.actionTimes.walk_right).toBeCloseTo(0.25, 5);
  });

  it('evaluates deterministic clip timeline regardless of seek order', () => {
    const fps = 30;
    const segments: GlbClipSegment[] = [
      {action: 'walk_right', startFrame: 0, endFrame: 60, crossFadeSec: 0.2},
      {action: 'front_idle', startFrame: 60, endFrame: 90, crossFadeSec: 0.2},
      {action: 'front_talk', startFrame: 90, endFrame: 180, crossFadeSec: 0.15},
    ];

    // Before transition at frame 30 -> pure walk_right at t = 1.0s
    const at30 = evaluateClipTimeline(30, fps, segments);
    expect(at30.weights.walk_right).toBe(1);
    expect(at30.times.walk_right).toBeCloseTo(1.0, 5);

    // At frame 63 (0.1s into front_idle with 0.2s cross-fade) -> 50% walk_right, 50% front_idle
    const at63 = evaluateClipTimeline(63, fps, segments);
    expect(at63.weights.front_idle).toBeCloseTo(0.5, 5);
    expect(at63.weights.walk_right).toBeCloseTo(0.5, 5);
    expect(at63.times.front_idle).toBeCloseTo(0.1, 5);

    // Seeking backwards from 120 to 63 produces identical result
    const at120 = evaluateClipTimeline(120, fps, segments);
    expect(at120.weights.front_talk).toBe(1);
    const at63Again = evaluateClipTimeline(63, fps, segments);
    expect(at63Again).toEqual(at63);
  });
});
