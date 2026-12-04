import {describe, expect, it} from 'vitest';
import {animationFrameIndex, stepAnimation} from '../animationController';
import {CharacterConfig, PlayerState} from '../../types';

const character = {
  physics: {maxSpeedX: 200, maxSpeedY: 100},
  clips: {
    front_idle: {frameCount: 48},
    walk_left: {frameCount: 24},
    walk_right: {frameCount: 24},
  },
} as CharacterConfig;

const state = (velocity: {x: number; y: number}): PlayerState => ({
  position: {x: 0, y: 0},
  velocity,
  facing: 'right',
  animation: 'front_idle',
  walkCycleTime: 0,
});

describe('stepAnimation', () => {
  it('transitions between idle and horizontal walking clips', () => {
    const right = stepAnimation(state({x: 100, y: 10}), character, 0.1);
    const left = stepAnimation(
      {...right, velocity: {x: -80, y: 0}},
      character,
      0.1,
    );
    const idle = stepAnimation({...left, velocity: {x: 0, y: 0}}, character, 0.1);

    expect(right.animation).toBe('walk_right');
    expect(left.animation).toBe('walk_left');
    expect(idle.animation).toBe('front_idle');
  });

  it('modulates walking frame time with actual movement speed', () => {
    const slow = stepAnimation(state({x: 50, y: 0}), character, 0.1);
    const fast = stepAnimation(state({x: 200, y: 0}), character, 0.1);

    expect(fast.walkCycleTime).toBeGreaterThan(slow.walkCycleTime);
    expect(animationFrameIndex(fast, character)).toBeLessThan(24);
  });
});
