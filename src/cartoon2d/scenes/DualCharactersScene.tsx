import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  CharacterClipActor,
  getClipFootOffset,
  ReusableClipName,
} from '../rig/CharacterClipActor';
import {ParkWalkwayBackground} from '../props/ParkProps';

/**
 * 12-second (360 frames @ 30fps, 1920x1080) Dual-Character Reusability Showcase:
 * BOTH `troglodita` and `informatico` use the EXACT SAME reusable Blender routines!
 *   0..90    (3.0s): Both enter walking toward center from opposite sides (walk_right / walk_left)
 *   90..165  (2.5s): Both stop side-by-side and turn FRONT to camera (front_idle)
 *   165..265 (3.3s): Both cross paths walking all the way to opposite sides!
 *   265..330 (2.2s): Both turn around and walk back toward center!
 *   330..360 (1.0s): Final front-facing pose side by side!
 */
export const DualCharactersScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const groundY = 923;
  const trogScale = 1.0;
  const infoScale = 0.98;

  // ---- Troglodita trajectory ----
  let trogClip: ReusableClipName = 'walk_right';
  let trogX = 200;

  // ---- Informático trajectory ----
  let infoClip: ReusableClipName = 'walk_left';
  let infoX = 1100;

  let beatTitle = '';

  if (frame < 90) {
    trogClip = 'walk_right';
    infoClip = 'walk_left';
    trogX = interpolate(frame, [0, 90], [-160, 260]);
    infoX = interpolate(frame, [0, 90], [1360, 920]);
    beatTitle = '1. Ambos entran caminando (walk_right + walk_left)';
  } else if (frame < 165) {
    trogClip = 'front_idle';
    infoClip = 'front_idle';
    trogX = 210;
    infoX = 870;
    beatTitle = '2. Ambos de frente a cámara (front_idle)';
  } else if (frame < 265) {
    trogClip = 'walk_right';
    infoClip = 'walk_left';
    trogX = interpolate(frame, [165, 265], [260, 1180]);
    infoX = interpolate(frame, [165, 265], [920, -40]);
    beatTitle = '3. Se cruzan caminando de lado a lado';
  } else if (frame < 325) {
    trogClip = 'walk_left';
    infoClip = 'walk_right';
    trogX = interpolate(frame, [265, 325], [1180, 920]);
    infoX = interpolate(frame, [265, 325], [-40, 260]);
    beatTitle = '4. Dan la vuelta y vuelven al centro';
  } else {
    trogClip = 'front_idle';
    infoClip = 'front_idle';
    trogX = 870;
    infoX = 210;
    beatTitle = '5. Pose final de frente (mismas rutinas 100% reutilizadas)';
  }

  const trogTop = groundY - getClipFootOffset(trogClip, 'troglodita') * trogScale;
  const infoTop = groundY - getClipFootOffset(infoClip, 'informatico') * infoScale;

  return (
    <AbsoluteFill style={{backgroundColor: '#bce5ff', overflow: 'hidden'}}>
      <ParkWalkwayBackground frame={frame} fps={fps} />

      {/* Character 1: Troglodita */}
      <div style={{position: 'absolute', left: trogX, top: trogTop}}>
        <CharacterClipActor character="troglodita" clip={trogClip} scale={trogScale} />
      </div>

      {/* Character 2: Informático (slightly foregrounded when crossing) */}
      <div style={{position: 'absolute', left: infoX, top: infoTop}}>
        <CharacterClipActor character="informatico" clip={infoClip} scale={infoScale} />
      </div>

      {/* Top-left Reusable Beat Pill */}
      <div
        style={{
          position: 'absolute',
          left: 36,
          top: 30,
          background: 'rgba(30, 22, 18, 0.86)',
          color: '#fff9eb',
          border: '3px solid #f4b942',
          borderRadius: 16,
          padding: '10px 22px',
          fontFamily: 'monospace',
          fontSize: 22,
          fontWeight: 700,
        }}
      >
        {beatTitle}
      </div>
    </AbsoluteFill>
  );
};
