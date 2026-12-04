import React from 'react';
import {CharacterProps} from '../types';
import {TrogloditaRigSVG} from './TrogloditaRigSVG';
import {BlenderSequenceActor} from './BlenderSequenceActor';

/**
 * Unified 2D Cartoon Character component.
 * - `backend="svg"`: Instant, 100% code-driven articulated SVG rig.
 * - `backend="blender"`: Swaps seamlessly to the exact illustrated Blender 2D rig
 *   with smooth puppet deformation, head-locked lip-sync, and blinking.
 */
export const HybridCharacter: React.FC<CharacterProps> = (props) => {
  const {
    backend = 'svg',
    blenderAction = 'walk',
    blenderFrameCount = 24,
    blenderFrameStep = 1,
    blenderLoop = true,
    facing = 1,
    scale = 1,
  } = props;

  if (backend === 'blender') {
    return (
      <BlenderSequenceActor
        action={blenderAction}
        frameCount={blenderFrameCount}
        frameStep={blenderFrameStep}
        loop={blenderLoop}
        facing={facing}
        scale={scale}
      />
    );
  }

  return <TrogloditaRigSVG {...props} />;
};
