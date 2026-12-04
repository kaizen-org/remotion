import React from 'react';
import {Img, staticFile, useCurrentFrame} from 'remotion';

interface BlenderSequenceActorProps {
  /** Folder name inside public/blender_renders/<action>/ */
  action: string;
  /** Last frame number rendered in Blender (e.g. 24 or 590) */
  frameCount: number;
  /** Frame step used when rendering in Blender (1 = every frame, 2 = animated on twos) */
  frameStep?: number;
  /** Loop the sequence continuously */
  loop?: boolean;
  /** Start frame offset in the composition */
  startFrame?: number;
  facing?: 1 | -1;
  scale?: number;
  width?: number;
  height?: number;
}

/**
 * Renders a 2D transparent PNG sequence exported from Blender (`blender_pipeline/rig_2d_tpose.py`).
 * Supports both looping cycles (step=1, loop=true) and full audio-synced lip-sync performances
 * animated on twos (step=2, loop=false).
 */
export const BlenderSequenceActor: React.FC<BlenderSequenceActorProps> = ({
  action,
  frameCount,
  frameStep = 1,
  loop = true,
  startFrame = 0,
  facing = 1,
  scale = 1,
  width = 860,
  height = 680,
}) => {
  const frame = useCurrentFrame();
  const localFrame = Math.max(0, frame - startFrame);

  let index: number;
  if (loop) {
    const stepped = Math.floor((localFrame % frameCount) / frameStep) * frameStep;
    index = stepped + 1;
  } else {
    const maxStepped = Math.floor((frameCount - 1) / frameStep) * frameStep;
    const stepped = Math.min(maxStepped, Math.floor(localFrame / frameStep) * frameStep);
    index = stepped + 1;
  }

  const padded = String(index).padStart(4, '0');
  const src = staticFile(`blender_renders/${action}/frame_${padded}.png`);

  return (
    <div
      style={{
        width: width * scale,
        height: height * scale,
        transform: `scaleX(${facing})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Img
        src={src}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
        }}
      />
    </div>
  );
};
