import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  CharacterClipActor,
  getClipFootOffset,
  ReusableClipName,
} from '../rig/CharacterClipActor';

const INK = '#1e1612';

const ParkWalkwayBackground: React.FC<{frame: number; fps: number}> = ({frame, fps}) => {
  const cloudDrift = ((frame / fps) * 18) % 1920;

  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="dualSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#bce5ff" />
          <stop offset="100%" stopColor="#f8f2e4" />
        </linearGradient>
      </defs>
      <rect width={1920} height={1080} fill="url(#dualSky)" />
      <circle cx={1660} cy={150} r={68} fill="#ffd56b" stroke="#f4b942" strokeWidth={8} />

      {[0, 1920].map((offset) => (
        <g key={`cl-${offset}`} transform={`translate(${offset - cloudDrift}, 0)`} fill="#ffffff" opacity={0.88}>
          <g transform="translate(220, 145)">
            <circle cx={0} cy={0} r={34} />
            <circle cx={42} cy={-12} r={44} />
            <circle cx={86} cy={0} r={32} />
            <rect x={0} y={0} width={86} height={34} />
          </g>
          <g transform="translate(1080, 110)">
            <circle cx={0} cy={0} r={28} />
            <circle cx={38} cy={-10} r={38} />
            <circle cx={76} cy={2} r={26} />
            <rect x={0} y={0} width={76} height={28} />
          </g>
        </g>
      ))}

      {/* Soft distant skyline */}
      <g fill="#d7cfc1">
        <rect x={60} y={430} width={180} height={360} rx={8} />
        <rect x={290} y={350} width={210} height={440} rx={8} />
        <rect x={570} y={460} width={170} height={330} rx={8} />
        <rect x={820} y={380} width={230} height={410} rx={8} />
        <rect x={1140} y={440} width={200} height={350} rx={8} />
        <rect x={1440} y={340} width={240} height={450} rx={8} />
      </g>

      {/* Left Café + Right Tech Office */}
      <g transform="translate(90, 470)">
        <rect width={330} height={320} rx={10} fill="#f2dfc4" stroke={INK} strokeWidth={6} />
        <rect x={-12} y={0} width={354} height={58} rx={10} fill="#c94c38" stroke={INK} strokeWidth={6} />
        <rect x={36} y={96} width={130} height={110} rx={8} fill="#bfe8ff" stroke={INK} strokeWidth={5} />
        <rect x={200} y={110} width={88} height={210} rx={6} fill="#8a5a36" stroke={INK} strokeWidth={5} />
      </g>

      <g transform="translate(960, 525)">
        <rect x={-16} y={110} width={32} height={160} rx={8} fill="#7a4e2d" stroke={INK} strokeWidth={5} />
        <circle cx={0} cy={70} r={78} fill="#5e9c54" stroke={INK} strokeWidth={6} />
        <circle cx={-48} cy={104} r={54} fill="#4d8744" stroke={INK} strokeWidth={5} />
        <circle cx={48} cy={104} r={54} fill="#6eb363" stroke={INK} strokeWidth={5} />
      </g>

      <g transform="translate(1430, 410)">
        <rect width={390} height={380} rx={12} fill="#e5e9ee" stroke={INK} strokeWidth={6} />
        <rect x={38} y={46} width={84} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
        <rect x={152} y={46} width={84} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
        <rect x={266} y={46} width={84} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
        <rect x={38} y={150} width={84} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
        <rect x={152} y={150} width={84} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
        <rect x={266} y={150} width={84} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
        <rect x={148} y={260} width={96} height={120} rx={6} fill="#43586b" stroke={INK} strokeWidth={5} />
      </g>

      {/* Sidewalk */}
      <rect y={785} width={1920} height={295} fill="#d6c5ae" />
      <rect y={785} width={1920} height={22} fill="#b8a48b" stroke={INK} strokeWidth={5} />
      {Array.from({length: 9}).map((_, i) => (
        <line
          key={`sw-${i}`}
          x1={i * 250}
          y1={808}
          x2={i * 250 - 70}
          y2={1080}
          stroke="#b8a48b"
          strokeWidth={5}
        />
      ))}
    </svg>
  );
};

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
