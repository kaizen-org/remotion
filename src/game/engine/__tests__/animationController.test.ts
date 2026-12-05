import {describe, expect, it} from 'vitest';
import {animationFrameIndex, stepAnimation} from '../animationController';
import {CharacterConfig, PlayerState} from '../../types';

const character = {
  physics: {maxSpeedX: 200, maxSpeedY: 100},
  clips: {
    front_idle: {frameCount: 48, loop: true},
    walk_left: {frameCount: 24, loop: true},
    walk_right: {frameCount: 24, loop: true},
    turn_right_to_front: {frameCount: 6, loop: false},
    turn_left_to_front: {frameCount: 6, loop: false},
    turn_front_to_right: {frameCount: 6, loop: false},
    turn_front_to_left: {frameCount: 6, loop: false},
  },
} as CharacterConfig;

const state = (
  velocity: {x: number; y: number},
  overrides: Partial<PlayerState> = {},
): PlayerState => ({
  position: {x: 0, y: 0},
  velocity,
  facing: 'right',
  animation: 'front_idle',
  walkCycleTime: 0,
  ...overrides,
});

const stepMany = (
  initial: PlayerState,
  steps: number,
  dt: number,
): PlayerState => {
  let current = initial;
  for (let i = 0; i < steps; i += 1) {
    current = stepAnimation(current, character, dt);
  }
  return current;
};

describe('stepAnimation', () => {
  it('transitions front_idle -> turn_front_to_right -> walk_right and back to front_idle', () => {
    const startTurn = stepAnimation(state({x: 100, y: 10}), character, 0.05);
    expect(startTurn.animation).toBe('turn_front_to_right');
    expect(startTurn.facing).toBe('right');

    const walkingRight = stepMany(startTurn, 4, 0.05);
    expect(walkingRight.animation).toBe('walk_right');

    const startStopTurn = stepAnimation(
      {...walkingRight, velocity: {x: 0, y: 0}},
      character,
      0.05,
    );
    expect(startStopTurn.animation).toBe('turn_right_to_front');

    const backToIdle = stepMany(startStopTurn, 4, 0.05);
    expect(backToIdle.animation).toBe('front_idle');
  });

  it('transitions front_idle -> turn_front_to_left -> walk_left and back to front_idle', () => {
    const startTurn = stepAnimation(state({x: -120, y: 0}), character, 0.05);
    expect(startTurn.animation).toBe('turn_front_to_left');
    expect(startTurn.facing).toBe('left');

    const walkingLeft = stepMany(startTurn, 4, 0.05);
    expect(walkingLeft.animation).toBe('walk_left');

    const startStopTurn = stepAnimation(
      {...walkingLeft, velocity: {x: 0, y: 0}},
      character,
      0.05,
    );
    expect(startStopTurn.animation).toBe('turn_left_to_front');

    const backToIdle = stepMany(startStopTurn, 4, 0.05);
    expect(backToIdle.animation).toBe('front_idle');
  });

  it('handles mid-turn direction reversal cleanly without snapping', () => {
    const turningRight = stepAnimation(state({x: 120, y: 0}), character, 0.1);
    expect(turningRight.animation).toBe('turn_front_to_right');

    const reversed = stepAnimation(
      {...turningRight, velocity: {x: -140, y: 0}},
      character,
      0.05,
    );
    expect(reversed.animation).toBe('turn_right_to_front');

    const settledLeft = stepMany(reversed, 10, 0.05);
    expect(settledLeft.animation).toBe('walk_left');
    expect(settledLeft.facing).toBe('left');
  });

  it('clamps frame index to the last frame for non-cyclic clips', () => {
    const nearEnd = state(
      {x: 100, y: 0},
      {
        animation: 'turn_front_to_right',
        walkCycleTime: 0.9,
        turnElapsed: 0.9,
        turnDuration: 0.2,
      },
    );

    expect(animationFrameIndex(nearEnd, character, 30)).toBe(5);
  });

  it('modulates walking frame time with actual movement speed', () => {
    const slow = stepAnimation(
      state({x: 50, y: 0}, {animation: 'walk_right'}),
      character,
      0.1,
    );
    const fast = stepAnimation(
      state({x: 200, y: 0}, {animation: 'walk_right'}),
      character,
      0.1,
    );

    expect(fast.walkCycleTime).toBeGreaterThan(slow.walkCycleTime);
    expect(animationFrameIndex(fast, character)).toBeLessThan(24);
  });
});
