import React from 'react';

const INK = '#1e1612';

export interface ParkWalkwayBackgroundProps {
  frame: number;
  fps: number;
}

/**
 * Animated 1920x1080 cartoon park & street walkway background with drifting clouds,
 * distant skyline, corner café, park tree, and tech office facade.
 */
export const ParkWalkwayBackground: React.FC<ParkWalkwayBackgroundProps> = ({frame, fps}) => {
  const cloudDrift = ((frame / fps) * 18) % 1920;

  return (
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
    >
      <defs>
        <linearGradient id="dualSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#bce5ff" />
          <stop offset="100%" stopColor="#f8f2e4" />
        </linearGradient>
      </defs>
      <rect width={1920} height={1080} fill="url(#dualSky)" />
      <circle cx={1660} cy={150} r={68} fill="#ffd56b" stroke="#f4b942" strokeWidth={8} />

      {[0, 1920].map((offset) => (
        <g
          key={`cl-${offset}`}
          transform={`translate(${offset - cloudDrift}, 0)`}
          fill="#ffffff"
          opacity={0.88}
        >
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
