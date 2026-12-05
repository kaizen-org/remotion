import React from 'react';
import {BlenderSequenceActor} from './BlenderSequenceActor';

export type ReusableClipName =
  | 'walk_right'
  | 'walk_left'
  | 'front_idle'
  | 'front_talk'
  | 'walk_and_talk_right'
  | 'turn_right_to_front'
  | 'turn_left_to_front'
  | 'turn_front_to_right'
  | 'turn_front_to_left';

interface ClipSpec {
  action: string;
  frameCount: number;
  frameStep: number;
  loop: boolean;
  width: number;
  height: number;
  /** Distance (px at scale=1) from top of actor box to the lowest foot sole */
  footY: number;
}

/**
 * Central registry of reusable Blender 2D character clips.
 * Any Remotion scene or <Sequence> can drop in `<CharacterClipActor clip="..." />`
 * without worrying about folder names, frame counts, or step sizes.
 */
export const CHARACTER_CLIPS: Record<ReusableClipName, ClipSpec> = {
  walk_right: {
    action: 'walk_side',
    frameCount: 24,
    frameStep: 1,
    loop: true,
    width: 820,
    height: 760,
    footY: 671,
  },
  walk_left: {
    action: 'walk_left',
    frameCount: 24,
    frameStep: 1,
    loop: true,
    width: 820,
    height: 760,
    footY: 671,
  },
  front_idle: {
    action: 'front_idle',
    frameCount: 48,
    frameStep: 1,
    loop: true,
    width: 920,
    height: 700,
    footY: 693,
  },
  front_talk: {
    action: 'front_talk',
    frameCount: 166,
    frameStep: 2,
    loop: false,
    width: 920,
    height: 700,
    footY: 693,
  },
  walk_and_talk_right: {
    action: 'walk_and_talk_side',
    frameCount: 590,
    frameStep: 2,
    loop: false,
    width: 820,
    height: 760,
    footY: 671,
  },
  turn_right_to_front: {
    action: 'turn_right_to_front',
    frameCount: 6,
    frameStep: 1,
    loop: false,
    width: 820,
    height: 760,
    footY: 671,
  },
  turn_left_to_front: {
    action: 'turn_left_to_front',
    frameCount: 6,
    frameStep: 1,
    loop: false,
    width: 820,
    height: 760,
    footY: 671,
  },
  turn_front_to_right: {
    action: 'turn_front_to_right',
    frameCount: 6,
    frameStep: 1,
    loop: false,
    width: 820,
    height: 760,
    footY: 671,
  },
  turn_front_to_left: {
    action: 'turn_front_to_left',
    frameCount: 6,
    frameStep: 1,
    loop: false,
    width: 820,
    height: 760,
    footY: 671,
  },
};

const CHARACTER_CLIP_FOOT_Y_OVERRIDES: Record<string, Partial<Record<ReusableClipName, number>>> = {
  informatico: {
    walk_right: 678,
    walk_left: 678,
    turn_right_to_front: 678,
    turn_left_to_front: 678,
    turn_front_to_right: 678,
    turn_front_to_left: 678,
  },
};

/**
 * Returns the distance in pixels (at scale=1) from the top of the CharacterClipActor
 * container to the character's planted foot sole, so scenes can align feet directly
 * onto a ground shadow baseline without floating.
 */
export const getClipFootOffset = (
  clip: ReusableClipName,
  character: string = 'troglodita',
): number => {
  return CHARACTER_CLIP_FOOT_Y_OVERRIDES[character]?.[clip] ?? CHARACTER_CLIPS[clip].footY;
};

export interface CharacterClipActorProps {
  /** Character prefix (default 'troglodita', e.g. 'informatico') */
  character?: string;
  clip: ReusableClipName;
  scale?: number;
  startFrame?: number;
}

export const CharacterClipActor: React.FC<CharacterClipActorProps> = ({
  character = 'troglodita',
  clip,
  scale = 1,
  startFrame = 0,
}) => {
  const spec = CHARACTER_CLIPS[clip];
  const actionFolder = character === 'troglodita' ? spec.action : `${character}_${spec.action}`;
  return (
    <BlenderSequenceActor
      action={actionFolder}
      frameCount={spec.frameCount}
      frameStep={spec.frameStep}
      loop={spec.loop}
      startFrame={startFrame}
      scale={scale}
      width={spec.width}
      height={spec.height}
    />
  );
};
