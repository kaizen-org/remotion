import {
  AnimationState,
  CharacterConfig,
  FacingDirection,
  PlayerState,
  TurnClipName,
} from '../types';

const MOVEMENT_EPSILON = 2;
const WALK_SPEED_MIN_FACTOR = 0.35;
const ANIMATION_FPS = 30;
const DEFAULT_TURN_DURATION = 0.2;

const isTurnAnimation = (animation: AnimationState): animation is TurnClipName =>
  animation === 'turn_right_to_front' ||
  animation === 'turn_left_to_front' ||
  animation === 'turn_front_to_right' ||
  animation === 'turn_front_to_left';

const getTurnDuration = (
  animation: TurnClipName,
  character: CharacterConfig,
): number => {
  const clip = character.clips?.[animation];
  if (!clip || clip.frameCount <= 0) {
    return DEFAULT_TURN_DURATION;
  }

  return clip.frameCount / ANIMATION_FPS;
};

const reverseTurnFor = (
  animation: TurnClipName,
): {next: TurnClipName; facing: FacingDirection} => {
  switch (animation) {
    case 'turn_front_to_right':
      return {next: 'turn_right_to_front', facing: 'right'};
    case 'turn_right_to_front':
      return {next: 'turn_front_to_right', facing: 'right'};
    case 'turn_front_to_left':
      return {next: 'turn_left_to_front', facing: 'left'};
    case 'turn_left_to_front':
      return {next: 'turn_front_to_left', facing: 'left'};
  }
};

const completionTargetFor = (
  animation: TurnClipName,
): {next: 'front_idle' | 'walk_left' | 'walk_right'; facing: FacingDirection} => {
  switch (animation) {
    case 'turn_front_to_right':
      return {next: 'walk_right', facing: 'right'};
    case 'turn_front_to_left':
      return {next: 'walk_left', facing: 'left'};
    case 'turn_right_to_front':
      return {next: 'front_idle', facing: 'right'};
    case 'turn_left_to_front':
      return {next: 'front_idle', facing: 'left'};
  }
};

export const stepAnimation = (
  state: PlayerState,
  character: CharacterConfig,
  dt: number,
): PlayerState => {
  const horizontalSpeed = Math.abs(state.velocity.x);
  const speed = Math.hypot(state.velocity.x, state.velocity.y);
  const normalizedSpeed = Math.min(
    1,
    speed /
      Math.hypot(character.physics.maxSpeedX, character.physics.maxSpeedY),
  );
  const isMoving = speed > MOVEMENT_EPSILON;
  const targetFacing: FacingDirection =
    horizontalSpeed > MOVEMENT_EPSILON
      ? state.velocity.x < 0
        ? 'left'
        : 'right'
      : state.facing;
  const targetSteady: 'front_idle' | 'walk_left' | 'walk_right' = !isMoving
    ? 'front_idle'
    : targetFacing === 'left'
      ? 'walk_left'
      : 'walk_right';

  if (isTurnAnimation(state.animation)) {
    const duration = state.turnDuration ?? getTurnDuration(state.animation, character);
    const currentElapsed = state.turnElapsed ?? 0;
    const expectedSteady = completionTargetFor(state.animation).next;

    const shouldReverse =
      (state.animation === 'turn_front_to_right' && targetSteady !== 'walk_right') ||
      (state.animation === 'turn_front_to_left' && targetSteady !== 'walk_left') ||
      (state.animation === 'turn_right_to_front' && targetSteady === 'walk_right') ||
      (state.animation === 'turn_left_to_front' && targetSteady === 'walk_left');

    if (shouldReverse) {
      const reversed = reverseTurnFor(state.animation);
      const mappedElapsed = Math.max(0, duration - currentElapsed) + dt;
      const reversedDuration = getTurnDuration(reversed.next, character);
      if (mappedElapsed >= reversedDuration) {
        const completed = completionTargetFor(reversed.next);
        return {
          ...state,
          facing: completed.facing,
          animation: completed.next,
          walkCycleTime: 0,
          turnElapsed: 0,
          turnDuration: reversedDuration,
        };
      }
      return {
        ...state,
        facing: reversed.facing,
        animation: reversed.next,
        walkCycleTime: mappedElapsed,
        turnElapsed: mappedElapsed,
        turnDuration: reversedDuration,
      };
    }

    const nextElapsed = currentElapsed + dt;
    if (nextElapsed >= duration) {
      const completed = completionTargetFor(state.animation);
      if (completed.next === 'front_idle' && targetSteady !== 'front_idle') {
        const nextTurn: TurnClipName =
          targetSteady === 'walk_left' ? 'turn_front_to_left' : 'turn_front_to_right';
        const nextDuration = getTurnDuration(nextTurn, character);
        const overflow = Math.min(nextDuration, nextElapsed - duration);
        return {
          ...state,
          facing: targetFacing,
          animation: nextTurn,
          walkCycleTime: overflow,
          turnElapsed: overflow,
          turnDuration: nextDuration,
        };
      }

      return {
        ...state,
        facing: completed.facing,
        animation: expectedSteady,
        walkCycleTime: 0,
        turnElapsed: 0,
        turnDuration: duration,
      };
    }

    return {
      ...state,
      walkCycleTime: nextElapsed,
      turnElapsed: nextElapsed,
      turnDuration: duration,
    };
  }

  if (state.animation === 'front_idle' && targetSteady !== 'front_idle') {
    const turnClip: TurnClipName =
      targetSteady === 'walk_left' ? 'turn_front_to_left' : 'turn_front_to_right';
    const turnDuration = getTurnDuration(turnClip, character);
    return {
      ...state,
      facing: targetFacing,
      animation: turnClip,
      walkCycleTime: Math.min(turnDuration, dt),
      turnElapsed: Math.min(turnDuration, dt),
      turnDuration,
    };
  }

  if (
    (state.animation === 'walk_right' || state.animation === 'walk_left') &&
    targetSteady !== state.animation
  ) {
    const turnClip: TurnClipName =
      state.animation === 'walk_right' ? 'turn_right_to_front' : 'turn_left_to_front';
    const turnDuration = getTurnDuration(turnClip, character);
    return {
      ...state,
      facing: state.animation === 'walk_right' ? 'right' : 'left',
      animation: turnClip,
      walkCycleTime: Math.min(turnDuration, dt),
      turnElapsed: Math.min(turnDuration, dt),
      turnDuration,
    };
  }

  const speedFactor =
    targetSteady === 'front_idle'
      ? 1
      : WALK_SPEED_MIN_FACTOR + (1 - WALK_SPEED_MIN_FACTOR) * normalizedSpeed;

  return {
    ...state,
    facing: targetFacing,
    animation: targetSteady,
    walkCycleTime: state.walkCycleTime + dt * speedFactor,
    turnElapsed: 0,
  };
};

export const animationFrameIndex = (
  state: PlayerState,
  character: CharacterConfig,
  fps = ANIMATION_FPS,
): number => {
  const clip = character.clips?.[state.animation];
  if (!clip || clip.frameCount <= 0) {
    return 0;
  }

  if (clip.loop === false) {
    const elapsed = isTurnAnimation(state.animation)
      ? state.turnElapsed ?? state.walkCycleTime
      : state.walkCycleTime;
    const rawFrame = Math.floor(elapsed * fps);
    return Math.min(clip.frameCount - 1, Math.max(0, rawFrame));
  }

  return Math.floor(state.walkCycleTime * fps) % clip.frameCount;
};
