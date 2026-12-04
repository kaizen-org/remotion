import {spring} from 'remotion';
import {CharacterPose} from '../types';

/**
 * Neutral T-Pose (reference calibration pose).
 * Arms stretched horizontally (0°), legs straight down (0°).
 */
export const T_POSE: CharacterPose = {
  hipY: 0,
  torsoAngle: 0,
  headAngle: 0,
  scaleX: 1,
  scaleY: 1,
  rightUpperArm: 0,
  rightForearm: 0,
  leftUpperArm: 0,
  leftForearm: 0,
  rightThigh: 0,
  rightShin: 0,
  leftThigh: 0,
  leftShin: 0,
  eyeLookX: 0,
  eyeLookY: 0,
};

/** Library of expressive cartoon poses */
export const POSES: Record<string, CharacterPose> = {
  tPose: T_POSE,

  idle: {
    hipY: 0,
    torsoAngle: 1,
    headAngle: -2,
    scaleX: 1,
    scaleY: 1,
    rightUpperArm: -68,
    rightForearm: -18,
    leftUpperArm: 68,
    leftForearm: 18,
    rightThigh: 3,
    rightShin: 0,
    leftThigh: -3,
    leftShin: 0,
    eyeLookX: 2,
    eyeLookY: 0,
  },

  spotCoffee: {
    hipY: -4,
    torsoAngle: 6,
    headAngle: 8,
    scaleX: 0.97,
    scaleY: 1.04,
    rightUpperArm: -42,
    rightForearm: -38,
    leftUpperArm: 52,
    leftForearm: 42,
    rightThigh: 4,
    rightShin: 0,
    leftThigh: -6,
    leftShin: 4,
    eyeLookX: 6,
    eyeLookY: 4,
  },

  reachForCup: {
    hipY: 6,
    torsoAngle: 12,
    headAngle: 4,
    scaleX: 1.03,
    scaleY: 0.96,
    // Right arm reaches across toward counter (facing right)
    rightUpperArm: -18,
    rightForearm: -12,
    leftUpperArm: 74,
    leftForearm: 22,
    rightThigh: 8,
    rightShin: 6,
    leftThigh: -10,
    leftShin: 10,
    eyeLookX: 6,
    eyeLookY: 5,
  },

  holdCupHappy: {
    hipY: -2,
    torsoAngle: -2,
    headAngle: 3,
    scaleX: 1,
    scaleY: 1.02,
    rightUpperArm: -52,
    rightForearm: -62,
    leftUpperArm: 64,
    leftForearm: 26,
    rightThigh: 3,
    rightShin: 0,
    leftThigh: -4,
    leftShin: 0,
    eyeLookX: 3,
    eyeLookY: 1,
  },

  sipCoffee: {
    hipY: -4,
    torsoAngle: -5,
    headAngle: -8,
    scaleX: 0.98,
    scaleY: 1.03,
    rightUpperArm: -28,
    rightForearm: -98,
    leftUpperArm: 68,
    leftForearm: 22,
    rightThigh: 2,
    rightShin: 0,
    leftThigh: -3,
    leftShin: 0,
    eyeLookX: 0,
    eyeLookY: -2,
  },

  checkPhone: {
    hipY: 3,
    torsoAngle: -6,
    headAngle: 12,
    scaleX: 1.02,
    scaleY: 0.98,
    rightUpperArm: -56,
    rightForearm: -54,
    leftUpperArm: 36,
    leftForearm: 72,
    rightThigh: 3,
    rightShin: 0,
    leftThigh: -5,
    leftShin: 4,
    eyeLookX: -5,
    eyeLookY: 6,
  },

  waveCamera: {
    hipY: -5,
    torsoAngle: -3,
    headAngle: 4,
    scaleX: 0.98,
    scaleY: 1.03,
    rightUpperArm: -55,
    rightForearm: -58,
    leftUpperArm: -32,
    leftForearm: -62,
    rightThigh: 4,
    rightShin: 0,
    leftThigh: -5,
    leftShin: 0,
    eyeLookX: 0,
    eyeLookY: 0,
  },
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Smoothly blends two poses with optional overlapping action:
 * Head & forearms lag slightly behind torso/hips for natural cartoon follow-through.
 */
export function blendPoses(
  from: CharacterPose,
  to: CharacterPose,
  tBody: number,
  tFollowThrough: number = tBody,
): CharacterPose {
  return {
    hipY: lerp(from.hipY, to.hipY, tBody),
    torsoAngle: lerp(from.torsoAngle, to.torsoAngle, tBody),
    headAngle: lerp(from.headAngle, to.headAngle, tFollowThrough),
    scaleX: lerp(from.scaleX, to.scaleX, tBody),
    scaleY: lerp(from.scaleY, to.scaleY, tBody),
    rightUpperArm: lerp(from.rightUpperArm, to.rightUpperArm, tBody),
    rightForearm: lerp(from.rightForearm, to.rightForearm, tFollowThrough),
    leftUpperArm: lerp(from.leftUpperArm, to.leftUpperArm, tBody),
    leftForearm: lerp(from.leftForearm, to.leftForearm, tFollowThrough),
    rightThigh: lerp(from.rightThigh, to.rightThigh, tBody),
    rightShin: lerp(from.rightShin, to.rightShin, tFollowThrough),
    leftThigh: lerp(from.leftThigh, to.leftThigh, tBody),
    leftShin: lerp(from.leftShin, to.leftShin, tFollowThrough),
    eyeLookX: lerp(from.eyeLookX ?? 0, to.eyeLookX ?? 0, tFollowThrough),
    eyeLookY: lerp(from.eyeLookY ?? 0, to.eyeLookY ?? 0, tFollowThrough),
  };
}

/**
 * Spring-driven transition between two poses with automatic follow-through lag.
 */
export function springPoseTransition(
  from: CharacterPose,
  to: CharacterPose,
  frame: number,
  startFrame: number,
  fps: number,
  config = {damping: 12, stiffness: 120, mass: 0.9},
): CharacterPose {
  const tBody = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config,
  });
  const tFollow = spring({
    frame: Math.max(0, frame - startFrame - 3), // 3-frame overlapping follow-through
    fps,
    config: {...config, damping: Math.max(8, config.damping - 2)},
  });
  return blendPoses(from, to, tBody, tFollow);
}

/**
 * Procedural 2D cartoon walk cycle with contact squash, passing-pose lift,
 * knee bend, and counter-swinging arms.
 */
export function getWalkPose(frame: number, fps: number, speed = 1.9): CharacterPose {
  const phase = (frame / fps) * Math.PI * 2 * speed;
  const sin = Math.sin(phase);
  const cos = Math.cos(phase);
  // Double-frequency bounce (lowest on contact, highest on passing pose)
  const bounce = -Math.abs(sin) * 14;
  const squash = Math.cos(phase * 2) * 0.035;

  return {
    hipY: bounce + 6,
    torsoAngle: 6 + sin * 3.5,
    headAngle: -3 - Math.sin(phase - 0.45) * 4, // lagged head bob
    scaleX: 1 + squash,
    scaleY: 1 - squash,
    rightUpperArm: -68 + sin * 26,
    rightForearm: -22 - Math.max(0, -sin) * 24,
    leftUpperArm: 68 + sin * 26,
    leftForearm: 22 + Math.max(0, sin) * 24,
    rightThigh: -sin * 26,
    rightShin: Math.max(0, -cos) * 32,
    leftThigh: sin * 26,
    leftShin: Math.max(0, cos) * 32,
    eyeLookX: 4,
    eyeLookY: 0,
  };
}

/**
 * Adds subtle living idle motion (breathing + micro head sway) on top of any pose.
 */
export function addLivingIdle(pose: CharacterPose, frame: number, fps: number): CharacterPose {
  const t = frame / fps;
  const breath = Math.sin(t * Math.PI * 1.1);
  return {
    ...pose,
    hipY: pose.hipY + breath * 1.5,
    scaleX: pose.scaleX + breath * 0.012,
    scaleY: pose.scaleY - breath * 0.012,
    headAngle: pose.headAngle + Math.sin(t * Math.PI * 0.7) * 1.4,
  };
}

/**
 * Deterministic cartoon blink (returns true for 4 frames every ~3.2 seconds).
 */
export function isCharacterBlinking(frame: number, fps: number): boolean {
  const cycle = Math.round(fps * 3.2);
  const f = frame % cycle;
  return f >= cycle - 4;
}
