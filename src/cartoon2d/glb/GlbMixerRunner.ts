import * as THREE from 'three';
import {getBlinkNodeName, getMouthNodeName} from './faceController';
import {
  createTransitionState,
  evaluateTransitionWeights,
  setTransitionTarget,
  stepTransitionState,
} from './transitionState';
import {
  GLB_ACTION_NAMES,
  GLB_MOUTH_SHAPES,
  GlbActionName,
  GlbEvaluatedPose,
  GlbFaceState,
  GlbTransitionState,
} from './types';

export interface MixerActionLike {
  time: number;
  enabled: boolean;
  getClip(): {duration: number};
  play(): MixerActionLike;
  setEffectiveWeight(weight: number): MixerActionLike;
  setEffectiveTimeScale(timeScale: number): MixerActionLike;
}

export interface MixerLike {
  update(deltaSeconds: number): void;
}

export interface FaceSceneObject {
  name: string;
  visible: boolean;
}

/**
 * Applies a deterministic `GlbEvaluatedPose` onto a Three.js AnimationMixer (or fake)
 * and evaluates at `update(0)` so seeking to any frame produces an identical pose.
 */
export function applyEvaluatedPoseToMixer(
  mixer: MixerLike,
  actions: Partial<Record<GlbActionName, MixerActionLike>>,
  pose: GlbEvaluatedPose,
): void {
  for (const name of GLB_ACTION_NAMES) {
    const action = actions[name];
    if (!action) continue;

    const weight = pose.weights[name] ?? 0;
    const rawTime = pose.times[name] ?? 0;
    const duration = action.getClip().duration;
    const wrappedTime = duration > 0 ? ((rawTime % duration) + duration) % duration : 0;

    action.enabled = true;
    action.play();
    action.setEffectiveTimeScale(1);
    action.setEffectiveWeight(weight);
    action.time = wrappedTime;
  }

  mixer.update(0);
}

/**
 * Toggles visibility of `mouth_A`..`mouth_F`, `mouth_X`, and `blink` nodes in a Three.js scene.
 */
export function applyFaceStateToScene(
  getObjectByName: (name: string) => FaceSceneObject | undefined,
  face: GlbFaceState,
): void {
  for (const shape of GLB_MOUTH_SHAPES) {
    const node = getObjectByName(getMouthNodeName(shape));
    if (node) {
      node.visible = shape === face.mouthShape;
    }
  }

  const blinkNode = getObjectByName(getBlinkNodeName());
  if (blinkNode) {
    blinkNode.visible = face.isBlinking;
  }
}

/**
 * Stateful real-time / deterministic controller wrapping THREE.AnimationMixer for a loaded GLTF scene.
 */
export class GlbMixerController {
  readonly mixer: THREE.AnimationMixer;
  readonly actions: Partial<Record<GlbActionName, THREE.AnimationAction>> = {};
  private state: GlbTransitionState;
  private readonly root: THREE.Object3D;

  constructor(
    root: THREE.Object3D,
    clips: readonly THREE.AnimationClip[],
    initialAction: GlbActionName = 'front_idle',
    crossFadeSec = 0.2,
  ) {
    this.root = root;
    this.mixer = new THREE.AnimationMixer(root);
    this.state = createTransitionState(initialAction, crossFadeSec);

    for (const clip of clips) {
      if ((GLB_ACTION_NAMES as readonly string[]).includes(clip.name)) {
        const name = clip.name as GlbActionName;
        const action = this.mixer.clipAction(clip);
        action.loop = THREE.LoopRepeat;
        action.enabled = true;
        action.play();
        action.setEffectiveWeight(name === initialAction ? 1 : 0);
        this.actions[name] = action;
      }
    }

    this.mixer.update(0);
  }

  setTarget(targetAction: GlbActionName, crossFadeSec?: number): void {
    this.state = setTransitionTarget(this.state, targetAction, crossFadeSec);
  }

  step(dt: number, speedMultiplier = 1, face?: GlbFaceState): void {
    this.state = stepTransitionState(this.state, dt, speedMultiplier);
    const pose = evaluateTransitionWeights(this.state);
    applyEvaluatedPoseToMixer(this.mixer, this.actions, pose);
    if (face) {
      this.applyFace(face);
    }
  }

  applyEvaluatedPose(pose: GlbEvaluatedPose, face?: GlbFaceState): void {
    applyEvaluatedPoseToMixer(this.mixer, this.actions, pose);
    if (face) {
      this.applyFace(face);
    }
  }

  applyFace(face: GlbFaceState): void {
    applyFaceStateToScene((name) => this.root.getObjectByName(name), face);
  }

  dispose(): void {
    this.mixer.stopAllAction();
  }
}
