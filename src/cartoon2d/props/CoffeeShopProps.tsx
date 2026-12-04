import React from 'react';

const INK = '#1e1612';

/**
 * Iced coffee cup prop ("YOOZO BREW") — can sit on the counter OR attach
 * directly inside the character's right hand slot during interaction!
 */
export const IcedCoffeeCupSVG: React.FC<{
  scale?: number;
  rotation?: number;
  strawBend?: number;
}> = ({scale = 1, rotation = 0, strawBend = 0}) => (
  <g transform={`rotate(${rotation}) scale(${scale})`}>
    {/* Green Straw */}
    <path
      d={`M 4 -42 L ${10 + strawBend} -84`}
      stroke="#2e8b57"
      strokeWidth={9}
      strokeLinecap="round"
    />
    <path
      d={`M 4 -42 L ${10 + strawBend} -84`}
      stroke={INK}
      strokeWidth={2.5}
      strokeLinecap="round"
      fill="none"
    />
    {/* Cup Body */}
    <path
      d="M -28 -36 L 28 -36 L 21 44 Q 0 50 -21 44 Z"
      fill="#7a4626"
      stroke={INK}
      strokeWidth={3.5}
      strokeLinejoin="round"
    />
    {/* Cream / Ice layer at top */}
    <path
      d="M -26 -34 L 26 -34 L 24 -12 Q 8 -6 -8 -12 Q -18 -8 -25 -14 Z"
      fill="#f5e9d3"
      stroke={INK}
      strokeWidth={2}
    />
    {/* Ice cubes */}
    <rect x={-16} y={-28} width={12} height={11} rx={3} fill="#ffffff" opacity={0.8} transform="rotate(-10 -10 -22)" />
    <rect x={4} y={-26} width={12} height={11} rx={3} fill="#ffffff" opacity={0.8} transform="rotate(14 10 -20)" />
    {/* Green YOOZO BREW sticker */}
    <circle cx={0} cy={12} r={15} fill="#2e8b57" stroke={INK} strokeWidth={2.5} />
    <circle cx={0} cy={12} r={8} fill="#f4ead5" />
    {/* Lid */}
    <rect x={-32} y={-44} width={64} height={10} rx={5} fill="#ffffff" stroke={INK} strokeWidth={3.5} />
  </g>
);

/**
 * Smartphone prop — attaches to character's left hand, glows & vibrates on notification!
 */
export const SmartphoneSVG: React.FC<{
  scale?: number;
  rotation?: number;
  isRinging?: boolean;
  ringPhase?: number;
}> = ({scale = 1, rotation = 0, isRinging = false, ringPhase = 0}) => {
  const shake = isRinging ? Math.sin(ringPhase * 28) * 6 : 0;
  return (
    <g transform={`rotate(${rotation + shake}) scale(${scale})`}>
      <rect
        x={-18}
        y={-32}
        width={36}
        height={64}
        rx={7}
        fill="#232830"
        stroke={INK}
        strokeWidth={3.5}
      />
      <rect
        x={-13}
        y={-25}
        width={26}
        height={50}
        rx={3}
        fill={isRinging ? '#7ee8fa' : '#4a6b7c'}
      />
      {isRinging && (
        <>
          <circle cx={0} cy={-4} r={7} fill="#ff6b35" />
          <path
            d="M -26 -16 Q -34 0 -26 16 M 26 -16 Q 34 0 26 16"
            fill="none"
            stroke="#ff6b35"
            strokeWidth={3.5}
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
};

/**
 * Animated cartoon café background (1920x1080) with counter, espresso machine,
 * rising steam, chalkboard menu, and sunlit window.
 */
export const CoffeeShopBackground: React.FC<{frame: number; fps: number}> = ({frame, fps}) => {
  const t = frame / fps;
  const steamOffset = (t * 28) % 40;

  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
      {/* Warm Café Wall */}
      <rect width={1920} height={1080} fill="#f7eedc" />
      {/* Subtle wall paneling stripes */}
      <rect y={640} width={1920} height={240} fill="#e8d6b8" />
      <line x1={0} y1={640} x2={1920} y2={640} stroke="#c8ae86" strokeWidth={8} />

      {/* Floor */}
      <rect y={870} width={1920} height={210} fill="#c49a6c" />
      <line x1={0} y1={870} x2={1920} y2={870} stroke={INK} strokeWidth={6} />

      {/* Sunlit Café Window (Left) */}
      <g transform="translate(120, 120)">
        <rect width={440} height={380} rx={18} fill="#bfe8ff" stroke={INK} strokeWidth={7} />
        {/* Sunbeams */}
        <polygon points="40,10 170,10 90,370 10,370" fill="#ffffff" opacity={0.35} />
        <polygon points="220,10 300,10 220,370 150,370" fill="#ffffff" opacity={0.28} />
        {/* Window mullions */}
        <line x1={220} y1={0} x2={220} y2={380} stroke={INK} strokeWidth={7} />
        <line x1={0} y1={190} x2={440} y2={190} stroke={INK} strokeWidth={7} />
        {/* Potted Plant on sill */}
        <path d="M 330 375 L 390 375 L 382 325 L 338 325 Z" fill="#d96b38" stroke={INK} strokeWidth={5} />
        <path d="M 360 325 Q 325 270 340 245 Q 365 275 360 325 Z" fill="#4f8a4b" stroke={INK} strokeWidth={4} />
        <path d="M 360 325 Q 395 265 385 235 Q 355 270 360 325 Z" fill="#63a85d" stroke={INK} strokeWidth={4} />
      </g>

      {/* Chalkboard Menu (Center-Right) */}
      <g transform="translate(740, 100)">
        <rect width={490} height={270} rx={16} fill="#2c3531" stroke="#8a5a36" strokeWidth={14} />
        <text
          x={245}
          y={74}
          textAnchor="middle"
          fill="#f4ead5"
          fontFamily="sans-serif"
          fontWeight={900}
          fontSize={44}
          letterSpacing={2}
        >
          YOOZO BREW
        </text>
        <line x1={65} y1={96} x2={425} y2={96} stroke="#e86a24" strokeWidth={4} strokeLinecap="round" />
        <text x={70} y={150} fill="#d8e2dc" fontFamily="sans-serif" fontWeight={700} fontSize={28}>
          ICED MAMMOTH LATTE ..... 4€
        </text>
        <text x={70} y={196} fill="#d8e2dc" fontFamily="sans-serif" fontWeight={700} fontSize={28}>
          CAVEMAN ESPRESSO ...... 2€
        </text>
        <text x={70} y={242} fill="#f4b942" fontFamily="sans-serif" fontWeight={700} fontSize={26}>
          ★ FRESH TODAY! ★
        </text>
      </g>

      {/* Wooden Café Counter (Right Side — Interaction Target!) */}
      <g transform="translate(1160, 560)">
        {/* Espresso Machine on Counter */}
        <g transform="translate(340, -185)">
          <rect x={0} y={20} width={220} height={170} rx={18} fill="#c94c38" stroke={INK} strokeWidth={6} />
          <rect x={22} y={40} width={176} height={54} rx={8} fill="#dce3e8" stroke={INK} strokeWidth={4} />
          <circle cx={60} cy={67} r={14} fill="#ffffff" stroke={INK} strokeWidth={3.5} />
          <line x1={60} y1={67} x2={68} y2={58} stroke="#c94c38" strokeWidth={3} strokeLinecap="round" />
          <rect x={30} y={110} width={160} height={68} rx={6} fill="#3c434a" stroke={INK} strokeWidth={4} />
          {/* Animated Steam Puffs */}
          <g opacity={0.65} transform={`translate(110, ${-10 - steamOffset})`}>
            <circle cx={-18} cy={0} r={14} fill="#ffffff" />
            <circle cx={6} cy={-16} r={18} fill="#ffffff" />
            <circle cx={24} cy={-2} r={12} fill="#ffffff" />
          </g>
        </g>

        {/* Counter Body */}
        <rect x={0} y={24} width={700} height={310} rx={12} fill="#8a5a36" stroke={INK} strokeWidth={7} />
        {/* Wood slats */}
        <line x1={140} y1={32} x2={140} y2={330} stroke="#6b4224" strokeWidth={5} />
        <line x1={280} y1={32} x2={280} y2={330} stroke="#6b4224" strokeWidth={5} />
        <line x1={420} y1={32} x2={420} y2={330} stroke="#6b4224" strokeWidth={5} />
        <line x1={560} y1={32} x2={560} y2={330} stroke="#6b4224" strokeWidth={5} />
        {/* Counter Top Slab */}
        <rect x={-26} y={0} width={752} height={36} rx={10} fill="#e8d6b8" stroke={INK} strokeWidth={7} />
      </g>
    </svg>
  );
};
