import React from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  CharacterClipActor,
  getClipFootOffset,
  ReusableClipName,
} from '../rig/CharacterClipActor';

const INK = '#1e1612';

/**
 * Static sunny cartoon street stage (1920x1080) so walking right, stopping front-facing,
 * talking to camera, and walking back left read clearly against a grounded environment.
 */
const StreetStageBackground: React.FC<{frame: number; fps: number}> = ({frame, fps}) => {
  const cloudDrift = ((frame / fps) * 16) % 1920;

  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="stageSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#bfe6ff" />
          <stop offset="100%" stopColor="#f7f1e1" />
        </linearGradient>
      </defs>
      <rect width={1920} height={1080} fill="url(#stageSky)" />
      <circle cx={1660} cy={160} r={70} fill="#ffd56b" stroke="#f4b942" strokeWidth={8} />

      {/* Drifting Clouds */}
      {[0, 1920].map((offset) => (
        <g key={`c-${offset}`} transform={`translate(${offset - cloudDrift}, 0)`} fill="#ffffff" opacity={0.88}>
          <g transform="translate(260, 140)">
            <circle cx={0} cy={0} r={34} />
            <circle cx={40} cy={-12} r={44} />
            <circle cx={84} cy={0} r={32} />
            <rect x={0} y={0} width={84} height={34} />
          </g>
          <g transform="translate(1060, 115)">
            <circle cx={0} cy={0} r={28} />
            <circle cx={36} cy={-10} r={38} />
            <circle cx={74} cy={2} r={26} />
            <rect x={0} y={0} width={74} height={28} />
          </g>
        </g>
      ))}

      {/* Distant skyline */}
      <g fill="#d7cfc1">
        <rect x={80} y={420} width={180} height={370} rx={8} />
        <rect x={310} y={350} width={220} height={440} rx={8} />
        <rect x={600} y={450} width={170} height={340} rx={8} />
        <rect x={850} y={370} width={230} height={420} rx={8} />
        <rect x={1180} y={430} width={200} height={360} rx={8} />
        <rect x={1480} y={340} width={230} height={450} rx={8} />
      </g>

      {/* Cozy Café Storefront (Left) */}
      <g transform="translate(120, 470)">
        <rect width={340} height={320} rx={10} fill="#f2dfc4" stroke={INK} strokeWidth={6} />
        <rect x={-12} y={0} width={364} height={58} rx={10} fill="#c94c38" stroke={INK} strokeWidth={6} />
        <rect x={36} y={96} width={140} height={110} rx={8} fill="#bfe8ff" stroke={INK} strokeWidth={5} />
        <rect x={210} y={110} width={90} height={210} rx={6} fill="#8a5a36" stroke={INK} strokeWidth={5} />
      </g>

      {/* Park Tree */}
      <g transform="translate(640, 520)">
        <rect x={-16} y={110} width={32} height={160} rx={8} fill="#7a4e2d" stroke={INK} strokeWidth={5} />
        <circle cx={0} cy={70} r={78} fill="#5e9c54" stroke={INK} strokeWidth={6} />
        <circle cx={-48} cy={104} r={54} fill="#4d8744" stroke={INK} strokeWidth={5} />
        <circle cx={48} cy={104} r={54} fill="#6eb363" stroke={INK} strokeWidth={5} />
      </g>

      {/* Office Building (Right) */}
      <g transform="translate(1320, 410)">
        <rect width={400} height={380} rx={12} fill="#e5e9ee" stroke={INK} strokeWidth={6} />
        <rect x={40} y={46} width={86} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
        <rect x={156} y={46} width={86} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
        <rect x={272} y={46} width={86} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
        <rect x={40} y={150} width={86} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
        <rect x={156} y={150} width={86} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
        <rect x={272} y={150} width={86} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
        <rect x={150} y={260} width={100} height={120} rx={6} fill="#43586b" stroke={INK} strokeWidth={5} />
      </g>

      {/* Sidewalk */}
      <rect y={785} width={1920} height={295} fill="#d6c5ae" />
      <rect y={785} width={1920} height={22} fill="#b8a48b" stroke={INK} strokeWidth={5} />
      {Array.from({length: 9}).map((_, i) => (
        <line
          key={`t-${i}`}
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
 * 15-second (450 frames @ 30fps, 1920x1080) reusable character showcase:
 *   0..99    (3.3s): Walks RIGHT onto the scene (`walk_right`)
 *   99..105  (0.2s): Turns from right profile to front (`turn_right_to_front`)
 *   105..180 (2.5s): Stands FRONT SILENT (`front_idle`)
 *   180..345 (5.5s): Talks FRONT to camera with voz.wav lip-sync (`front_talk`)
 *   345..351 (0.2s): Turns from front to left profile (`turn_front_to_left`)
 *   351..450 (3.3s): Walks away toward the left (`walk_left`)
 */
export const CharacterShowcaseScene: React.FC<{character?: string}> = ({
  character = 'troglodita',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const groundY = 923;

  // Horizontal motion synced cleanly to walk_right (0..99), turns, and walk_left (351..450)
  let charX = 520;
  let activeClip: ReusableClipName = 'front_idle';
  let clipStartFrame = 0;
  let stageLabel = '';

  if (frame < 99) {
    activeClip = 'walk_right';
    clipStartFrame = 0;
    charX = interpolate(frame, [0, 99], [-180, 520], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    stageLabel = '1. Caminando hacia la derecha (walk_right)';
  } else if (frame < 105) {
    activeClip = 'turn_right_to_front';
    clipStartFrame = 99;
    charX = 520;
    stageLabel = '2. Girando a frente 3/4 (turn_right_to_front)';
  } else if (frame < 180) {
    activeClip = 'front_idle';
    clipStartFrame = 105;
    charX = 470;
    stageLabel = '3. De frente callado (front_idle)';
  } else if (frame < 345) {
    activeClip = 'front_talk';
    clipStartFrame = 180;
    charX = 470;
    stageLabel = '4. De frente hablando con lip-sync (front_talk)';
  } else if (frame < 351) {
    activeClip = 'turn_front_to_left';
    clipStartFrame = 345;
    charX = 520;
    stageLabel = '5. Girando a izquierda 3/4 (turn_front_to_left)';
  } else {
    activeClip = 'walk_left';
    clipStartFrame = 351;
    charX = interpolate(frame, [351, 450], [520, -240], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    stageLabel = '6. Caminando hacia la izquierda (walk_left)';
  }

  const charTop = groundY - getClipFootOffset(activeClip, character);

  // Floating explainer card during front_talk (frames 185..340)
  const cardScale =
    frame >= 185 && frame <= 345
      ? spring({frame: frame - 185, fps, config: {damping: 12, stiffness: 170}}) *
        interpolate(frame, [335, 345], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      : 0;

  return (
    <AbsoluteFill style={{backgroundColor: '#bfe6ff', overflow: 'hidden'}}>
      {/* Voiceover plays ONLY during the front_talk beat (frames 180..345 = first 5.5s of voz.wav) */}
      <Sequence from={180} durationInFrames={165}>
        <Audio src={staticFile('audio/voz.wav')} endAt={165} />
      </Sequence>

      <StreetStageBackground frame={frame} fps={fps} />

      {/* Reusable Character Clip Actor */}
      <div
        style={{
          position: 'absolute',
          left: charX,
          top: charTop,
        }}
      >
        <CharacterClipActor character={character} clip={activeClip} startFrame={clipStartFrame} scale={1.0} />
      </div>

      {/* Explainer Card during front_talk */}
      {cardScale > 0.01 && (
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 200,
            width: 650,
            transform: `scale(${cardScale})`,
            transformOrigin: 'left center',
            background: '#ffffff',
            border: `7px solid ${INK}`,
            borderRadius: 32,
            padding: '32px 40px',
            boxShadow: '14px 14px 0px rgba(30, 22, 18, 0.22)',
            fontFamily: 'sans-serif',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              background: '#e86a24',
              color: '#ffffff',
              fontWeight: 900,
              fontSize: 26,
              padding: '8px 20px',
              borderRadius: 999,
              border: `4px solid ${INK}`,
              marginBottom: 16,
            }}
          >
            🏠 INICIO
          </div>
          <div style={{fontSize: 46, fontWeight: 900, color: INK, marginBottom: 16}}>
            Accesos Directos
          </div>
          <div style={{fontSize: 30, fontWeight: 700, color: '#3c322b', lineHeight: 1.45}}>
            • Módulos disponibles
            <br />• Adaptado a tu perfil
          </div>
        </div>
      )}

      {/* Subtitle during front_talk */}
      {frame >= 180 && frame < 340 && (
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            bottom: 42,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              background: 'rgba(30, 22, 18, 0.88)',
              color: '#fff9eb',
              border: '4px solid #f4b942',
              borderRadius: 22,
              padding: '16px 32px',
              fontFamily: 'sans-serif',
              fontSize: 34,
              fontWeight: 800,
              textAlign: 'center',
            }}
          >
            La sección Inicio reúne los accesos directos a los módulos disponibles según tu perfil.
          </div>
        </div>
      )}

      {/* Subtle Action Pill (top-left) showing which reusable clip is active */}
      <div
        style={{
          position: 'absolute',
          left: 36,
          top: 30,
          background: 'rgba(30, 22, 18, 0.85)',
          color: '#fff9eb',
          border: '3px solid #f4b942',
          borderRadius: 16,
          padding: '10px 22px',
          fontFamily: 'monospace',
          fontSize: 22,
          fontWeight: 700,
        }}
      >
        {stageLabel}
      </div>
    </AbsoluteFill>
  );
};
