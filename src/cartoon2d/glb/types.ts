import {MouthShape, RhubarbLipSyncData} from '../types';

export type GlbActionName = 'front_idle' | 'front_talk' | 'walk_right' | 'walk_left';

export const GLB_ACTION_NAMES: readonly GlbActionName[] = [
  'front_idle',
  'front_talk',
  'walk_right',
  'walk_left',
] as const;

export const GLB_MOUTH_SHAPES: readonly MouthShape[] = ['X', 'A', 'B', 'C', 'D', 'E', 'F'] as const;

export interface GlbActionMetadata {
  /** Nominal clip duration in seconds */
  durationSec: number;
  /** Whether the action loops continuously */
  loop: boolean;
  /** Distance (px at scale=1) from top of viewport to planted foot sole */
  footY: number;
}

export interface GlbCharacterSpec {
  id: string;
  modelPath: string;
  defaultCrossFadeSec: number;
  actions: Record<GlbActionName, GlbActionMetadata>;
}

/**
 * A declarative clip segment for deterministic timeline evaluation (Remotion).
 */
export interface GlbClipSegment {
  action: GlbActionName;
  /** Start frame (inclusive) */
  startFrame: number;
  /** End frame (exclusive) */
  endFrame: number;
  /** Optional cross-fade duration in seconds when entering this segment */
  crossFadeSec?: number;
  /** Playback speed multiplier (e.g. scaled by movement velocity to prevent foot sliding) */
  speedMultiplier?: number;
}

/**
 * Pure state for real-time or deterministic transition blending.
 */
export interface GlbTransitionState {
  currentAction: GlbActionName;
  previousAction: GlbActionName | null;
  /** 1.0 when transition is complete; [0..1) while cross-fading from previousAction */
  transitionProgress: number;
  crossFadeSec: number;
  /** Accumulated local time (seconds) per action */
  actionTimes: Record<GlbActionName, number>;
}

export interface GlbEvaluatedPose {
  /** Normalized weights summing to 1.0 across active actions */
  weights: Record<GlbActionName, number>;
  /** Local playback time (seconds) for each action */
  times: Record<GlbActionName, number>;
  /** Active primary action */
  activeAction: GlbActionName;
  /** Previous action if currently cross-fading */
  previousAction: GlbActionName | null;
  /** Normalized blend progress [0..1] */
  transitionProgress: number;
}

export interface GlbFaceState {
  mouthShape: MouthShape;
  isBlinking: boolean;
}

export interface GlbFaceOptions {
  lipsyncData?: RhubarbLipSyncData | null;
  lipsyncStartOffsetSec?: number;
  /** Blink cycle period in seconds (default ~3.2s) */
  blinkPeriodSec?: number;
  /** Blink closed duration in seconds (default 0.14s) */
  blinkDurationSec?: number;
  /** Force blink on/off */
  forceBlink?: boolean;
  /** Force specific mouth shape */
  forceMouthShape?: MouthShape;
}
