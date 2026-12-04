import {describe, expect, it} from 'vitest';
import {stepPhysics} from '../physics';
import {CharacterConfig, PlayerState, StageManifest} from '../../types';

const character: CharacterConfig = {
  id: 'troglodita',
  displayName: 'Test',
  subtitle: 'Test',
  scale: 1,
  colliderWidth: 40,
  colliderHeight: 20,
  physics: {
    maxSpeedX: 200,
    maxSpeedY: 100,
    acceleration: 400,
    friction: 800,
  },
  clips: {} as CharacterConfig['clips'],
};

const stage: StageManifest = {
  id: 'office',
  displayName: 'Test',
  subtitle: 'Test',
  width: 500,
  height: 300,
  walkableArea: {x: 0, y: 100, width: 500, height: 200},
  spawnPoint: {x: 250, y: 200},
  colliders: [],
};

const player = (overrides: Partial<PlayerState> = {}): PlayerState => ({
  position: {x: 250, y: 200},
  velocity: {x: 0, y: 0},
  facing: 'right',
  animation: 'front_idle',
  walkCycleTime: 0,
  ...overrides,
});

describe('stepPhysics', () => {
  it('accelerates from input and normalizes diagonal movement', () => {
    const cardinal = stepPhysics(player(), {x: 1, y: 0}, stage, character, 0.25);
    const diagonal = stepPhysics(player(), {x: 1, y: 1}, stage, character, 0.25);

    expect(cardinal.state.velocity.x).toBe(100);
    expect(diagonal.state.velocity.x).toBeCloseTo(70.7107, 3);
    expect(diagonal.state.velocity.y).toBeCloseTo(70.7107, 3);
  });

  it('slows velocity with friction after input is released', () => {
    const result = stepPhysics(
      player({velocity: {x: 100, y: 40}}),
      {x: 0, y: 0},
      stage,
      character,
      0.1,
    );

    expect(result.state.velocity).toEqual({x: 20, y: 0});
  });

  it('clamps the complete player collider to the walkable area', () => {
    const result = stepPhysics(
      player({position: {x: 30, y: 120}, velocity: {x: -100, y: -100}}),
      {x: -1, y: -1},
      stage,
      character,
      0.25,
    );

    expect(result.state.position).toEqual({x: 20, y: 120});
    expect(result.state.velocity).toEqual({x: 0, y: 0});
    expect(result.collisions.map((event) => event.targetId).sort()).toEqual([
      'walkable-x',
      'walkable-y',
    ]);
  });

  it('blocks frontal collisions and emits a collision event', () => {
    const withObstacle = {
      ...stage,
      colliders: [
        {
          id: 'desk',
          label: 'Desk',
          x: 280,
          y: 160,
          width: 80,
          height: 60,
          zBaselineY: 190,
        },
      ],
    };
    const result = stepPhysics(
      player({position: {x: 250, y: 200}, velocity: {x: 100, y: 0}}),
      {x: 1, y: 0},
      withObstacle,
      character,
      0.1,
    );

    expect(result.state.position.x).toBe(260);
    expect(result.state.velocity.x).toBe(0);
    expect(result.collisions).toContainEqual({
      axis: 'x',
      targetId: 'desk',
      targetLabel: 'Desk',
    });
  });

  it('slides along a collider on the free axis when hitting a corner', () => {
    const withObstacle: StageManifest = {
      ...stage,
      colliders: [
        {
          id: 'counter',
          label: 'Counter',
          x: 280,
          y: 160,
          width: 80,
          height: 60,
          zBaselineY: 190,
        },
      ],
    };
    const result = stepPhysics(
      player({position: {x: 258, y: 200}}),
      {x: 1, y: 1},
      withObstacle,
      character,
      0.1,
    );

    expect(result.state.position.x).toBe(260);
    expect(result.state.position.y).toBeGreaterThan(200);
    expect(result.state.velocity.x).toBe(0);
    expect(result.state.velocity.y).toBeGreaterThan(0);
    expect(result.collisions).toEqual([
      {axis: 'x', targetId: 'counter', targetLabel: 'Counter'},
    ]);
  });
});
