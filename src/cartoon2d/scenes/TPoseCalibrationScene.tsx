import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {T_POSE} from '../animation/kinematics';
import {TrogloditaRigSVG} from '../rig/TrogloditaRigSVG';

/**
 * Side-by-side T-Pose calibration sheet:
 * Left: AI-generated raster T-pose reference (used as input for Blender 2D rigging).
 * Right: Articulated pure-SVG T-pose rig (used directly in Remotion).
 */
export const TPoseCalibrationScene: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#f7eedc',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-evenly',
        padding: 40,
        fontFamily: 'sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background: '#ffffff',
          border: '6px solid #1e1612',
          borderRadius: 24,
          padding: 28,
          width: 820,
          height: 860,
          justifyContent: 'space-between',
        }}
      >
        <div style={{fontSize: 30, fontWeight: 900, color: '#1e1612'}}>
          1. Referencia T-Pose (Entrada Blender 2D)
        </div>
        <Img
          src={staticFile('characters/troglodita_tpose.png')}
          style={{width: '100%', height: 700, objectFit: 'contain'}}
        />
        <div style={{fontSize: 20, color: '#6b4224', fontFamily: 'monospace'}}>
          public/characters/troglodita_tpose.png
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background: '#ffffff',
          border: '6px solid #1e1612',
          borderRadius: 24,
          padding: 28,
          width: 820,
          height: 860,
          justifyContent: 'space-between',
        }}
      >
        <div style={{fontSize: 30, fontWeight: 900, color: '#1e1612'}}>
          2. Rig Articulado SVG (Motor Principal Remotion)
        </div>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: 700}}>
          <TrogloditaRigSVG pose={T_POSE} expression="happy" mouthShape="X" scale={1.0} />
        </div>
        <div style={{fontSize: 20, color: '#6b4224', fontFamily: 'monospace'}}>
          src/cartoon2d/rig/TrogloditaRigSVG.tsx
        </div>
      </div>
    </AbsoluteFill>
  );
};
