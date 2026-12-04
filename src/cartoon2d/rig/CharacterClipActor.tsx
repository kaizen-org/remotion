import React from 'react';
import {BlenderSequenceActor} from './BlenderSequenceActor';

export type ReusableClipName =
  | 'walk_right'
  | 'walk_left'
  | 'front_idle'
  | 'front_talk'
  | 'walk_and_talk_right';

interface ClipSpec {
  action: string;
  frameCount: number;
  frameStep: number;
  loop: boolean;
  width: number;
  height: number;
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
  },
  walk_left: {
    action: 'walk_left',
    frameCount: 24,
    frameStep: 1,
    loop: true,
    width: 820,
    height: 760,
  },
  front_idle: {
    action: 'front_idle',
    frameCount: 48,
    frameStep: 1,
    loop: true,
    width: 920,
    height: 700,
  },
  front_talk: {
    action: 'front_talk',
    frameCount: 166,
    frameStep: 2,
    loop: false,
    width: 920,
    height: 700,
  },
  walk_and_talk_right: {
    action: 'walk_and_talk_side',
    frameCount: 590,
    frameStep: 2,
    loop: false,
    width: 820,
    height: 760,
  },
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
