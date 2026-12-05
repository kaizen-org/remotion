import {describe, expect, it} from 'vitest';
import {CHARACTER_CLIPS, getClipFootOffset} from '../../../cartoon2d/rig/CharacterClipActor';
import {OFFICE_STAGE_ANCHORS} from '../../../cartoon2d/props/officeLayout';
import {CHARACTER_CATALOG, CHARACTER_IDS} from '../characters';
import {STAGE_CATALOG, STAGE_IDS} from '../stages';
import {AABB, GameClipName, Vec2} from '../../types';

const pointInAABB = (p: Vec2, box: AABB): boolean =>
  p.x >= box.x &&
  p.x <= box.x + box.width &&
  p.y >= box.y &&
  p.y <= box.y + box.height;

describe('CHARACTER_CATALOG', () => {
  it('contains troglodita and informatico with valid metadata', () => {
    expect(CHARACTER_IDS).toEqual(['troglodita', 'informatico']);

    for (const id of CHARACTER_IDS) {
      const cfg = CHARACTER_CATALOG[id];
      expect(cfg.id).toBe(id);
      expect(cfg.scale).toBeGreaterThan(0);
      expect(cfg.colliderWidth).toBeGreaterThan(0);
      expect(cfg.colliderHeight).toBeGreaterThan(0);
      expect(cfg.physics.maxSpeedX).toBeGreaterThan(0);
      expect(cfg.physics.maxSpeedY).toBeGreaterThan(0);
      expect(cfg.physics.acceleration).toBeGreaterThan(0);
      expect(cfg.physics.friction).toBeGreaterThan(0);

      const clips: GameClipName[] = [
        'front_idle',
        'walk_left',
        'walk_right',
        'turn_right_to_front',
        'turn_left_to_front',
        'turn_front_to_right',
        'turn_front_to_left',
      ];
      for (const clip of clips) {
        const meta = cfg.clips[clip];
        const baseSpec = CHARACTER_CLIPS[clip];
        expect(meta.frameCount).toBe(baseSpec.frameCount);
        expect(meta.frameStep).toBe(baseSpec.frameStep);
        expect(meta.width).toBe(baseSpec.width);
        expect(meta.height).toBe(baseSpec.height);
        expect(meta.footY).toBe(getClipFootOffset(clip, id));
        expect(meta.actionFolder).toBe(
          id === 'troglodita' ? baseSpec.action : `${id}_${baseSpec.action}`,
        );
      }
    }
  });
});

describe('STAGE_CATALOG', () => {
  it('contains office, coffeeshop, and park with valid bounds and spawn points', () => {
    expect(STAGE_IDS).toEqual(['office', 'coffeeshop', 'park']);

    for (const id of STAGE_IDS) {
      const stage = STAGE_CATALOG[id];
      expect(stage.id).toBe(id);
      expect(stage.width).toBe(1920);
      expect(stage.height).toBe(1080);
      expect(stage.walkableArea.width).toBeGreaterThan(0);
      expect(stage.walkableArea.height).toBeGreaterThan(0);
      expect(stage.walkableArea.x).toBeGreaterThanOrEqual(0);
      expect(stage.walkableArea.y).toBeGreaterThanOrEqual(0);
      expect(stage.walkableArea.x + stage.walkableArea.width).toBeLessThanOrEqual(1920);
      expect(stage.walkableArea.y + stage.walkableArea.height).toBeLessThanOrEqual(1080);

      expect(pointInAABB(stage.spawnPoint, stage.walkableArea)).toBe(true);

      for (const collider of stage.colliders) {
        expect(collider.width).toBeGreaterThan(0);
        expect(collider.height).toBeGreaterThan(0);
        expect(pointInAABB(stage.spawnPoint, collider)).toBe(false);
      }
    }
  });

  it('derives office colliders from OFFICE_STAGE_ANCHORS stops', () => {
    const office = STAGE_CATALOG.office;
    const colliderIds = office.colliders.map((c) => c.id);
    expect(colliderIds).toContain('serverRack');
    expect(colliderIds).toContain('deskFront1');
    expect(colliderIds).toContain('deskFront2');
    expect(colliderIds).toContain('deskSide');
    expect(colliderIds).toContain('vendingMachine');

    for (const stopKey of ['serverRack', 'deskFront1', 'deskFront2', 'deskSide', 'vendingMachine'] as const) {
      const stop = OFFICE_STAGE_ANCHORS.stops[stopKey];
      const collider = office.colliders.find((c) => c.id === stopKey);
      expect(collider).toBeDefined();
      if (collider) {
        const centerX = collider.x + collider.width / 2;
        expect(Math.abs(centerX - stop.propX)).toBeLessThanOrEqual(25);
        expect(collider.zBaselineY).toBe(stop.propBaseY);
      }
    }
  });
});
