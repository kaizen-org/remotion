export type RenderBackend = 'svg' | 'blender';

/**
 * Standard Preston Blair / Rhubarb Lip Sync mouth shapes:
 * X = closed/rest, A = closed M/B/P, B = slightly open E/K/S,
 * C = open E/AE, D = wide open AA/AH, E = rounded O, F = lower lip F/V
 */
export type MouthShape = 'X' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type Expression = 'happy' | 'excited' | 'thinking' | 'bliss' | 'surprised';

export interface CharacterPose {
  /** Vertical hip offset in SVG units (positive = down) */
  hipY: number;
  /** Torso lean angle in degrees (positive = lean right) */
  torsoAngle: number;
  /** Head tilt angle in degrees (additive to torso) */
  headAngle: number;
  /** Squash & stretch scale for torso/body */
  scaleX: number;
  scaleY: number;

  /**
   * Arm angles in degrees relative to T-POSE (0° = straight out horizontally):
   * Left arm (character's left = viewer's right, extends +X):
   *   positive angle rotates clockwise (downward toward body).
   * Right arm (character's right = viewer's left, extends -X):
   *   negative angle rotates counter-clockwise (downward toward body).
   */
  rightUpperArm: number;
  rightForearm: number;
  leftUpperArm: number;
  leftForearm: number;

  /**
   * Leg angles in degrees (0° = straight down):
   * Positive = swing clockwise (back/left), Negative = swing counter-clockwise (forward/right)
   */
  rightThigh: number;
  rightShin: number;
  leftThigh: number;
  leftShin: number;

  /** Gaze offset in SVG units */
  eyeLookX?: number;
  eyeLookY?: number;
}

export interface RhubarbCue {
  start: number; // seconds
  end: number;   // seconds
  value: MouthShape;
}

export interface RhubarbLipSyncData {
  mouthCues: RhubarbCue[];
}

export interface CharacterProps {
  /** Choose between pure SVG rig or Blender-rendered 2D PNG sequence */
  backend?: RenderBackend;
  /** When backend='blender', folder name inside public/blender_renders/<action>/ */
  blenderAction?: string;
  /** Total frames available in the Blender sequence */
  blenderFrameCount?: number;
  /** Frame step used when rendering in Blender (e.g. 2 = animated on twos) */
  blenderFrameStep?: number;
  /** Whether the Blender sequence loops (true for walk cycles, false for full lip-sync clips) */
  blenderLoop?: boolean;
  /** Current pose for SVG backend */
  pose: CharacterPose;
  expression?: Expression;
  mouthShape?: MouthShape;
  isBlinking?: boolean;
  /** Flip character horizontally (1 = facing right/front, -1 = facing left) */
  facing?: 1 | -1;
  /** Optional SVG elements rendered directly inside the right or left hand group */
  rightHandProp?: React.ReactNode;
  leftHandProp?: React.ReactNode;
  /** Scale multiplier for the character */
  scale?: number;
}
