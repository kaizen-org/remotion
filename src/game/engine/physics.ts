import {
  AABB,
  CharacterConfig,
  CollisionEvent,
  InputVector,
  PlayerState,
  StageCollider,
  StageManifest,
  Vec2,
} from '../types';

export interface PhysicsStepResult {
  state: PlayerState;
  collisions: CollisionEvent[];
}

const playerAABB = (position: Vec2, character: CharacterConfig): AABB => ({
  x: position.x - character.colliderWidth / 2,
  y: position.y - character.colliderHeight,
  width: character.colliderWidth,
  height: character.colliderHeight,
});

const overlaps = (a: AABB, b: AABB): boolean =>
  a.x < b.x + b.width &&
  a.x + a.width > b.x &&
  a.y < b.y + b.height &&
  a.y + a.height > b.y;

const approachZero = (value: number, amount: number): number => {
  if (Math.abs(value) <= amount) {
    return 0;
  }

  return value - Math.sign(value) * amount;
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const normalizeInput = (input: InputVector): InputVector => {
  const magnitude = Math.hypot(input.x, input.y);
  if (magnitude <= 1) {
    return input;
  }

  return {x: input.x / magnitude, y: input.y / magnitude};
};

const collisionFor = (
  axis: 'x' | 'y',
  collider: Pick<StageCollider, 'id' | 'label'>,
): CollisionEvent => ({
  axis,
  targetId: collider.id,
  targetLabel: collider.label,
});

export const stepPhysics = (
  state: PlayerState,
  rawInput: InputVector,
  stage: StageManifest,
  character: CharacterConfig,
  dt: number,
): PhysicsStepResult => {
  const input = normalizeInput(rawInput);
  const hasInput = input.x !== 0 || input.y !== 0;
  const velocity = hasInput
    ? {
        x: state.velocity.x + input.x * character.physics.acceleration * dt,
        y: state.velocity.y + input.y * character.physics.acceleration * dt,
      }
    : {
        x: approachZero(state.velocity.x, character.physics.friction * dt),
        y: approachZero(state.velocity.y, character.physics.friction * dt),
      };

  velocity.x = clamp(
    velocity.x,
    -character.physics.maxSpeedX,
    character.physics.maxSpeedX,
  );
  velocity.y = clamp(
    velocity.y,
    -character.physics.maxSpeedY,
    character.physics.maxSpeedY,
  );

  const collisions: CollisionEvent[] = [];
  const position = {...state.position};
  const bounds = stage.walkableArea;
  const halfWidth = character.colliderWidth / 2;
  const minX = bounds.x + halfWidth;
  const maxX = bounds.x + bounds.width - halfWidth;
  const minY = bounds.y + character.colliderHeight;
  const maxY = bounds.y + bounds.height;

  position.x += velocity.x * dt;
  const xLimit = clamp(position.x, minX, maxX);
  if (xLimit !== position.x) {
    position.x = xLimit;
    velocity.x = 0;
    collisions.push(
      collisionFor('x', {id: 'walkable-x', label: 'Walkable area horizontal limit'}),
    );
  } else {
    for (const collider of stage.colliders) {
      if (!overlaps(playerAABB(position, character), collider)) {
        continue;
      }

      position.x =
        velocity.x > 0
          ? collider.x - halfWidth
          : collider.x + collider.width + halfWidth;
      velocity.x = 0;
      collisions.push(collisionFor('x', collider));
      break;
    }
  }

  position.y += velocity.y * dt;
  const yLimit = clamp(position.y, minY, maxY);
  if (yLimit !== position.y) {
    position.y = yLimit;
    velocity.y = 0;
    collisions.push(
      collisionFor('y', {id: 'walkable-y', label: 'Walkable area vertical limit'}),
    );
  } else {
    for (const collider of stage.colliders) {
      if (!overlaps(playerAABB(position, character), collider)) {
        continue;
      }

      position.y =
        velocity.y > 0
          ? collider.y
          : collider.y + collider.height + character.colliderHeight;
      velocity.y = 0;
      collisions.push(collisionFor('y', collider));
      break;
    }
  }

  return {
    state: {
      ...state,
      position,
      velocity,
    },
    collisions,
  };
};
