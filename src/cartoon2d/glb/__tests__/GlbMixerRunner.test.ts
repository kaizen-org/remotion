import {describe, expect, it} from 'vitest';
import {
  applyEvaluatedPoseToMixer,
  applyFaceStateToScene,
  FaceSceneObject,
  MixerActionLike,
  MixerLike,
} from '../GlbMixerRunner';
import {evaluateClipTimeline} from '../transitionState';
import {GlbActionName, GlbClipSegment} from '../types';

function createFakeAction(duration = 1): MixerActionLike & {weight: number; time: number; enabled: boolean; playing: boolean} {
  return {
    weight: 0,
    time: 0,
    enabled: false,
    playing: false,
    getClip: () => ({duration}),
    play() {
      this.playing = true;
      return this;
    },
    setEffectiveWeight(w: number) {
      this.weight = w;
      return this;
    },
    setEffectiveTimeScale() {
      return this;
    },
  };
}

describe('GlbMixerRunner', () => {
  it('applies identical deterministic weights and times on out-of-order seeks', () => {
    const actions: Record<GlbActionName, ReturnType<typeof createFakeAction>> = {
      front_idle: createFakeAction(1.6),
      front_talk: createFakeAction(2.0),
      walk_right: createFakeAction(0.8),
      walk_left: createFakeAction(0.8),
    };
    let updateCalls = 0;
    const mixer: MixerLike = {
      update(dt: number) {
        if (dt === 0) updateCalls += 1;
      },
    };

    const segments: GlbClipSegment[] = [
      {action: 'walk_right', startFrame: 0, endFrame: 60, crossFadeSec: 0.2},
      {action: 'front_idle', startFrame: 60, endFrame: 120, crossFadeSec: 0.2},
    ];

    const poseA = evaluateClipTimeline(63, 30, segments);
    applyEvaluatedPoseToMixer(mixer, actions, poseA);
    const snapshotA = {
      walkRightWeight: actions.walk_right.weight,
      walkRightTime: actions.walk_right.time,
      frontIdleWeight: actions.front_idle.weight,
      frontIdleTime: actions.front_idle.time,
    };

    // Jump to frame 100 then seek back to frame 63
    const poseLater = evaluateClipTimeline(100, 30, segments);
    applyEvaluatedPoseToMixer(mixer, actions, poseLater);
    const poseB = evaluateClipTimeline(63, 30, segments);
    applyEvaluatedPoseToMixer(mixer, actions, poseB);

    const snapshotB = {
      walkRightWeight: actions.walk_right.weight,
      walkRightTime: actions.walk_right.time,
      frontIdleWeight: actions.front_idle.weight,
      frontIdleTime: actions.front_idle.time,
    };

    expect(snapshotB).toEqual(snapshotA);
    expect(snapshotA.walkRightWeight).toBeCloseTo(0.5, 5);
    expect(snapshotA.frontIdleWeight).toBeCloseTo(0.5, 5);
    expect(updateCalls).toBe(3);
  });

  it('toggles visibility on mouth_* and blink nodes in scene', () => {
    const nodes: Record<string, FaceSceneObject> = {
      mouth_X: {name: 'mouth_X', visible: true},
      mouth_A: {name: 'mouth_A', visible: true},
      mouth_B: {name: 'mouth_B', visible: true},
      mouth_C: {name: 'mouth_C', visible: true},
      mouth_D: {name: 'mouth_D', visible: true},
      mouth_E: {name: 'mouth_E', visible: true},
      mouth_F: {name: 'mouth_F', visible: true},
      blink: {name: 'blink', visible: false},
    };

    applyFaceStateToScene((name) => nodes[name], {mouthShape: 'D', isBlinking: true});

    expect(nodes.mouth_D.visible).toBe(true);
    expect(nodes.mouth_A.visible).toBe(false);
    expect(nodes.mouth_X.visible).toBe(false);
    expect(nodes.blink.visible).toBe(true);
  });
});
