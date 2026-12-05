export interface Vec2 {
  x: number;
  y: number;
}

export interface AABB {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type CharacterId = 'troglodita' | 'informatico';

export type CharacterBackend = 'glb' | 'png';

export type StageId = 'office' | 'coffeeshop' | 'park';

export type GameClipName = 'front_idle' | 'walk_left' | 'walk_right';

export type AnimationState = GameClipName;

export type FacingDirection = 'left' | 'right';

export interface CharacterClipMeta {
  clip: GameClipName;
  actionFolder: string;
  frameCount: number;
  frameStep: number;
  loop: boolean;
  width: number;
  height: number;
  /** Distance in px (at scale = 1) from top of sprite to lowest foot sole */
  footY: number;
}

export interface CharacterPhysicsParams {
  maxSpeedX: number;
  maxSpeedY: number;
  acceleration: number;
  friction: number;
}

export interface CharacterConfig {
  id: CharacterId;
  displayName: string;
  subtitle: string;
  backend?: CharacterBackend;
  glbModelPath?: string;
  scale: number;
  /** Foot-level AABB width in canonical 1920x1080 world units */
  colliderWidth: number;
  /** Foot-level AABB height (depth on floor) in canonical 1920x1080 world units */
  colliderHeight: number;
  physics: CharacterPhysicsParams;
  clips: Record<GameClipName, CharacterClipMeta>;
}

export interface StageCollider extends AABB {
  id: string;
  label: string;
  /** Floor contact Y baseline used for depth reference */
  zBaselineY: number;
}

export interface StageManifest {
  id: StageId;
  displayName: string;
  subtitle: string;
  width: number;
  height: number;
  walkableArea: AABB;
  spawnPoint: Vec2;
  colliders: readonly StageCollider[];
}

export interface PlayerState {
  /** Character foot contact position in canonical 1920x1080 coordinates */
  position: Vec2;
  velocity: Vec2;
  facing: FacingDirection;
  animation: AnimationState;
  /** Accumulated animation clock in seconds (modulated by speed when walking) */
  walkCycleTime: number;
}

export type CollisionAxis = 'x' | 'y';

export interface CollisionEvent {
  axis: CollisionAxis;
  targetId: string;
  targetLabel: string;
}

export interface InputVector {
  x: number;
  y: number;
}
