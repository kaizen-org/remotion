import React from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {getWalkPose, isCharacterBlinking} from '../animation/kinematics';
import {getMouthShapeFromRhubarb} from '../animation/lipsync';
import vozLipSyncRaw from '../animation/voz_lipsync.json';
import {IcedCoffeeCupSVG} from '../props/CoffeeShopProps';
import {HybridCharacter} from '../rig/HybridCharacter';
import {Expression, RenderBackend, RhubarbLipSyncData} from '../types';

const INK = '#1e1612';

interface LipSyncFile extends RhubarbLipSyncData {
  durationSec: number;
  fps: number;
  totalFrames: number;
  frameEnergy: number[];
}

const vozData = vozLipSyncRaw as LipSyncFile;

interface TopicCard {
  startSec: number;
  endSec: number;
  badge: string;
  title: string;
  items: string[];
  accent: string;
}

const TOPIC_CARDS: TopicCard[] = [
  {
    startSec: 0.2,
    endSec: 5.1,
    badge: '🏠 INICIO',
    title: 'Accesos Directos',
    items: ['Módulos disponibles', 'Adaptado a tu perfil'],
    accent: '#e86a24',
  },
  {
    startSec: 5.3,
    endSec: 14.0,
    badge: '💼 PERFIL NEGOCIO',
    title: 'Estado de Cartera',
    items: ['Aviso estado del período', 'Resumen de cartera y bolsa', 'Litigios pendientes'],
    accent: '#2e8b57',
  },
  {
    startSec: 14.2,
    endSec: 19.4,
    badge: '⚙️ PERFIL ADMIN',
    title: 'Administración y Gestión',
    items: ['Tarjetas de administración', 'Control y gestión directa'],
    accent: '#3b6ea5',
  },
];

const SUBTITLES: Array<{startSec: number; endSec: number; text: string}> = [
  {
    startSec: 0.0,
    endSec: 5.1,
    text: 'La sección Inicio reúne los accesos directos a los módulos disponibles según tu perfil.',
  },
  {
    startSec: 5.2,
    endSec: 10.6,
    text: 'En los perfiles de negocio, muestra también el aviso del estado del período y el panel Estado de Cartera...',
  },
  {
    startSec: 10.6,
    endSec: 14.1,
    text: '...con un resumen de tu cartera, bolsa o litigios pendientes.',
  },
  {
    startSec: 14.2,
    endSec: 19.44,
    text: 'En el perfil admin, presenta directamente las tarjetas de administración y gestión.',
  },
];

/**
 * Layered 2D cartoon parallax background (clouds, skyline, trees, storefronts, sidewalk)
 * scrolling cleanly to match the character's walking speed.
 */
const ScrollingStreetBackground: React.FC<{frame: number; fps: number}> = ({frame, fps}) => {
  const t = frame / fps;
  const cloudX = (t * 22) % 1920;
  const cityX = (t * 55) % 1920;
  const midX = (t * 145) % 1920;
  const groundX = (t * 260) % 240;

  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
      {/* Sky */}
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#bfe6ff" />
          <stop offset="100%" stopColor="#f7f1e1" />
        </linearGradient>
      </defs>
      <rect width={1920} height={1080} fill="url(#skyGrad)" />

      {/* Warm Sun */}
      <circle cx={1620} cy={170} r={74} fill="#ffd56b" stroke="#f4b942" strokeWidth={8} />

      {/* Layer 1: Drifting Cartoon Clouds */}
      {[0, 1920].map((offset) => (
        <g key={`cloud-${offset}`} transform={`translate(${offset - cloudX}, 0)`}>
          <g transform="translate(260, 145)" fill="#ffffff" opacity={0.9}>
            <circle cx={0} cy={0} r={36} />
            <circle cx={42} cy={-12} r={46} />
            <circle cx={88} cy={0} r={34} />
            <rect x={0} y={0} width={88} height={36} />
          </g>
          <g transform="translate(980, 110)" fill="#ffffff" opacity={0.85}>
            <circle cx={0} cy={0} r={30} />
            <circle cx={38} cy={-10} r={40} />
            <circle cx={78} cy={2} r={28} />
            <rect x={0} y={0} width={78} height={30} />
          </g>
          <g transform="translate(1520, 210)" fill="#ffffff" opacity={0.8}>
            <circle cx={0} cy={0} r={26} />
            <circle cx={32} cy={-8} r={34} />
            <circle cx={66} cy={0} r={26} />
            <rect x={0} y={0} width={66} height={26} />
          </g>
        </g>
      ))}

      {/* Layer 2: Distant Soft City Silhouette */}
      {[0, 1920].map((offset) => (
        <g key={`city-${offset}`} transform={`translate(${offset - cityX}, 0)`} fill="#d7cfc1">
          <rect x={80} y={420} width={160} height={360} rx={8} />
          <rect x={280} y={340} width={200} height={440} rx={8} />
          <rect x={540} y={460} width={150} height={320} rx={8} />
          <rect x={760} y={380} width={220} height={400} rx={8} />
          <rect x={1050} y={430} width={180} height={350} rx={8} />
          <rect x={1310} y={330} width={210} height={450} rx={8} />
          <rect x={1590} y={410} width={190} height={370} rx={8} />
        </g>
      ))}

      {/* Layer 3: Midground Cartoon Buildings & Trees */}
      {[0, 1920].map((offset) => (
        <g key={`mid-${offset}`} transform={`translate(${offset - midX}, 0)`}>
          {/* Cozy Café Storefront */}
          <g transform="translate(140, 470)">
            <rect width={320} height={320} rx={10} fill="#f2dfc4" stroke={INK} strokeWidth={6} />
            <rect x={-12} y={0} width={344} height={58} rx={10} fill="#c94c38" stroke={INK} strokeWidth={6} />
            <rect x={36} y={96} width={130} height={110} rx={8} fill="#bfe8ff" stroke={INK} strokeWidth={5} />
            <rect x={200} y={110} width={86} height={210} rx={6} fill="#8a5a36" stroke={INK} strokeWidth={5} />
          </g>

          {/* Stylized Park Tree 1 */}
          <g transform="translate(650, 520)">
            <rect x={-16} y={110} width={32} height={160} rx={8} fill="#7a4e2d" stroke={INK} strokeWidth={5} />
            <circle cx={0} cy={70} r={78} fill="#5e9c54" stroke={INK} strokeWidth={6} />
            <circle cx={-48} cy={104} r={54} fill="#4d8744" stroke={INK} strokeWidth={5} />
            <circle cx={48} cy={104} r={54} fill="#6eb363" stroke={INK} strokeWidth={5} />
          </g>

          {/* Modern Office Building */}
          <g transform="translate(940, 410)">
            <rect width={360} height={380} rx={12} fill="#e5e9ee" stroke={INK} strokeWidth={6} />
            <rect x={34} y={46} width={80} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
            <rect x={140} y={46} width={80} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
            <rect x={246} y={46} width={80} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
            <rect x={34} y={150} width={80} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
            <rect x={140} y={150} width={80} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
            <rect x={246} y={150} width={80} height={74} rx={6} fill="#a8d5f2" stroke={INK} strokeWidth={4} />
            <rect x={135} y={260} width={90} height={120} rx={6} fill="#43586b" stroke={INK} strokeWidth={5} />
          </g>

          {/* Stylized Park Tree 2 */}
          <g transform="translate(1540, 530)">
            <rect x={-16} y={100} width={32} height={160} rx={8} fill="#7a4e2d" stroke={INK} strokeWidth={5} />
            <circle cx={0} cy={62} r={74} fill="#6eb363" stroke={INK} strokeWidth={6} />
            <circle cx={-44} cy={96} r={48} fill="#5e9c54" stroke={INK} strokeWidth={5} />
            <circle cx={46} cy={96} r={50} fill="#4d8744" stroke={INK} strokeWidth={5} />
          </g>
        </g>
      ))}

      {/* Layer 4: Sidewalk & Curb (synced to walking stride) */}
      <rect y={785} width={1920} height={295} fill="#d6c5ae" />
      <rect y={785} width={1920} height={22} fill="#b8a48b" stroke={INK} strokeWidth={5} />
      {Array.from({length: 10}).map((_, i) => {
        const x = i * 240 - groundX;
        return (
          <line
            key={`tile-${i}`}
            x1={x}
            y1={808}
            x2={x - 70}
            y2={1080}
            stroke="#b8a48b"
            strokeWidth={5}
          />
        );
      })}
    </svg>
  );
};

export interface WalkAndTalkSceneProps {
  backend?: RenderBackend;
}

export const WalkAndTalkScene: React.FC<WalkAndTalkSceneProps> = ({backend = 'blender'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const timeSec = frame / fps;

  // 1. Frame-accurate Lip-Sync & Vocal Energy from voz.wav
  const mouthShape = getMouthShapeFromRhubarb(vozData, frame, fps, 0);
  const energy = vozData.frameEnergy[Math.min(frame, vozData.frameEnergy.length - 1)] ?? 0;
  const isSpeaking = mouthShape !== 'X';

  // 2. Natural Walk-and-Talk Pose:
  //    Base walk cycle + expressive right-hand explaining gestures driven by vocal energy
  //    + left hand casually holding iced coffee with gentle walking sway.
  const baseWalk = getWalkPose(frame, fps, 1.55);
  const gestureWave = Math.sin(timeSec * 5.2) * (10 + energy * 24);
  const emphasisNod = isSpeaking ? energy * 7.5 : 0;

  const walkAndTalkPose = {
    ...baseWalk,
    // Keep torso slightly more upright while presenting to YouTube camera
    torsoAngle: baseWalk.torsoAngle * 0.55 + (isSpeaking ? 2.5 : 0),
    headAngle: baseWalk.headAngle * 0.6 - emphasisNod * 0.65,
    // Right arm (viewer's right because facing=-1): gestures expressively while explaining!
    rightUpperArm: isSpeaking ? -42 - energy * 16 + Math.sin(timeSec * 3.1) * 8 : baseWalk.rightUpperArm,
    rightForearm: isSpeaking ? -48 + gestureWave : baseWalk.rightForearm,
    // Left arm: holds iced coffee steady while walking
    leftUpperArm: 54 + Math.sin(timeSec * Math.PI * 1.55) * 8,
    leftForearm: 58 - Math.sin(timeSec * Math.PI * 1.55) * 6,
    // Glance toward the floating explainer card when a new card appears, otherwise camera
    eyeLookX: isSpeaking ? 2 : 0,
    eyeLookY: -1,
  };

  const expression: Expression = energy > 0.62 ? 'excited' : 'happy';

  // Active topic card & subtitle
  const activeCard = TOPIC_CARDS.find((c) => timeSec >= c.startSec && timeSec <= c.endSec);
  const activeSubtitle = SUBTITLES.find((s) => timeSec >= s.startSec && timeSec <= s.endSec);

  let cardScale = 0;
  if (activeCard) {
    const enterFrame = Math.round(activeCard.startSec * fps);
    const exitFrame = Math.round(activeCard.endSec * fps);
    const popIn = spring({
      frame: Math.max(0, frame - enterFrame),
      fps,
      config: {damping: 12, stiffness: 170},
    });
    const fadeOut = interpolate(frame, [exitFrame - 8, exitFrame], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    cardScale = popIn * fadeOut;
  }

  return (
    <AbsoluteFill style={{backgroundColor: '#bfe6ff', overflow: 'hidden'}}>
      {/* Real Voiceover Audio */}
      <Audio src={staticFile('audio/voz.wav')} />

      {/* Scrolling Parallax 2D Cartoon Street */}
      <ScrollingStreetBackground frame={frame} fps={fps} />

      {/* Walking & Talking Troglodita */}
      <div
        style={{
          position: 'absolute',
          left: backend === 'blender' ? 110 : 250,
          top: backend === 'blender' ? 215 : 290,
        }}
      >
        <HybridCharacter
          backend={backend}
          blenderAction="walk_and_talk_side"
          blenderFrameCount={590}
          blenderFrameStep={2}
          blenderLoop={false}
          pose={walkAndTalkPose}
          expression={expression}
          mouthShape={mouthShape}
          isBlinking={isCharacterBlinking(frame, fps)}
          facing={backend === 'blender' ? 1 : -1}
          scale={backend === 'blender' ? 1.14 : 1.08}
          leftHandProp={<IcedCoffeeCupSVG scale={0.85} rotation={-18} />}
        />
      </div>

      {/* Interactive Floating Explainer Card synced to voz.wav */}
      {activeCard && cardScale > 0.01 && (
        <div
          style={{
            position: 'absolute',
            right: 120,
            top: 170,
            width: 740,
            transform: `scale(${cardScale})`,
            transformOrigin: 'left center',
            background: '#ffffff',
            border: `7px solid ${INK}`,
            borderRadius: 32,
            padding: '34px 42px',
            boxShadow: '14px 14px 0px rgba(30, 22, 18, 0.22)',
            fontFamily: 'sans-serif',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              background: activeCard.accent,
              color: '#ffffff',
              fontWeight: 900,
              fontSize: 26,
              padding: '8px 20px',
              borderRadius: 999,
              border: `4px solid ${INK}`,
              marginBottom: 18,
            }}
          >
            {activeCard.badge}
          </div>
          <div style={{fontSize: 48, fontWeight: 900, color: INK, marginBottom: 22}}>
            {activeCard.title}
          </div>
          <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
            {activeCard.items.map((item) => (
              <div
                key={item}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  fontSize: 32,
                  fontWeight: 700,
                  color: '#3c322b',
                }}
              >
                <span
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    background: activeCard.accent,
                    border: `3px solid ${INK}`,
                    flexShrink: 0,
                  }}
                />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clean YouTube Subtitles */}
      {activeSubtitle && (
        <div
          style={{
            position: 'absolute',
            left: 140,
            right: 140,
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
              lineHeight: 1.3,
              maxWidth: 1520,
              boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
            }}
          >
            {activeSubtitle.text}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
