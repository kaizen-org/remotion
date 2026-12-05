import {
  CharacterConfig,
  FacingDirection,
  PlayerState,
} from '../types';

const MOVEMENT_EPSILON = 2;
const WALK_SPEED_MIN_FACTOR = 0.35;
const ANIMATION_FPS = 30;

export const stepAnimation = (
  state: PlayerState,
  character: CharacterConfig,
  dt: number,
): PlayerState => {
  const horizontalSpeed = Math.abs(state.velocity.x);
  const normalizedSpeed = Math.min(
    1,
    Math.hypot(state.velocity.x, state.velocity.y) /
      Math.hypot(character.physics.maxSpeedX, character.physics.maxSpeedY),
  );
  const speed = Math.hypot(state.velocity.x, state.velocity.y);
  let facing: FacingDirection = state.facing;

  if (horizontalSpeed > MOVEMENT_EPSILON) {
    facing = state.velocity.x < 0 ? 'left' : 'right';
  }

  const animation =
    speed <= MOVEMENT_EPSILON
      ? 'front_idle'
      : facing === 'left'
        ? 'walk_left'
        : 'walk_right';
  const speedFactor =
    animation === 'front_idle'
      ? 1
      : WALK_SPEED_MIN_FACTOR + (1 - WALK_SPEED_MIN_FACTOR) * normalizedSpeed;

  return {
    ...state,
    facing,
    animation,
    walkCycleTime: state.walkCycleTime + dt * speedFactor,
  };
};

export const animationFrameIndex = (
  state: PlayerState,
  character: CharacterConfig,
  fps = ANIMATION_FPS,
): number => {
  const clip = character.clips[state.animation];
  return Math.floor(state.walkCycleTime * fps) % clip.frameCount;
};
