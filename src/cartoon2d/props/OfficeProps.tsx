import React from 'react';
import {
  OFFICE_INK,
  OFFICE_PALETTE,
  OFFICE_STAGE_ANCHORS,
  OFFICE_STROKE,
} from './officeLayout';

export interface OfficePropBaseProps {
  x?: number;
  y?: number;
  scale?: number;
  frame?: number;
  fps?: number;
}

export interface FrontWorkstationProps extends OfficePropBaseProps {
  chairColor?: string;
  chairShade?: string;
  mugColor?: string;
  screenMode?: 'code' | 'terminal';
  phaseOffset?: number;
}

/**
 * Reusable front-facing IT workstation in graphic-novel cel-shaded 2D style.
 * Scaled to match illustrated CharacterClipActor characters (troglodita & informatico).
 * Local origin (0, 0) is centered horizontally at the floor contact baseline.
 */
export const FrontWorkstationSVG: React.FC<FrontWorkstationProps> = ({
  x = 0,
  y = 0,
  scale = 1,
  frame = 0,
  fps = 30,
  chairColor = OFFICE_PALETTE.chairFabric,
  chairShade = OFFICE_PALETTE.chairShade,
  mugColor = '#d96b38',
  screenMode = 'code',
  phaseOffset = 0,
}) => {
  const t = frame / fps + phaseOffset;
  const cursorVisible = Math.floor(t * 2) % 2 === 0;
  const glowOpacity = 0.14 + 0.05 * Math.sin(t * 2.4);
  const towerLedOn = Math.floor(t * 3.5) % 3 !== 0;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Soft ambient floor shadow */}
      <ellipse cx={0} cy={4} rx={172} ry={16} fill="rgba(26, 18, 14, 0.22)" />

      {/* Ergonomic Chair (behind desk, facing viewer) */}
      <g transform="translate(0, -10)">
        {/* Five-star caster base */}
        <path
          d="M -52 6 L -12 -6 L 12 -6 L 52 6"
          fill="none"
          stroke={OFFICE_INK}
          strokeWidth={6}
          strokeLinecap="round"
        />
        <path
          d="M -52 6 L -12 -6 L 12 -6 L 52 6"
          fill="none"
          stroke="#455261"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        {[-52, 0, 52].map((cx, i) => (
          <circle
            key={`cast-${i}`}
            cx={cx}
            cy={i === 1 ? 10 : 8}
            r={6.5}
            fill="#1e242b"
            stroke={OFFICE_INK}
            strokeWidth={2.5}
          />
        ))}
        {/* Pneumatic lift */}
        <rect
          x={-8}
          y={-64}
          width={16}
          height={60}
          fill="#2d3640"
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.medium}
        />
        <rect x={-4} y={-60} width={4} height={52} fill="#516173" />

        {/* Backrest with cel-shading & inner lumbar contour */}
        <rect
          x={-52}
          y={-258}
          width={104}
          height={152}
          rx={26}
          fill={chairColor}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.heavy}
        />
        {/* Right-side cel shadow on backrest */}
        <path
          d="M 18 -256 L 26 -256 Q 50 -256 50 -232 L 50 -132 Q 50 -108 26 -108 L 16 -108 Q 28 -182 18 -256 Z"
          fill={chairShade}
        />
        {/* Mesh panel inner contour */}
        <rect
          x={-36}
          y={-240}
          width={72}
          height={116}
          rx={16}
          fill="rgba(26, 18, 14, 0.16)"
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.fine}
        />
        {/* Headrest */}
        <rect
          x={-34}
          y={-292}
          width={68}
          height={30}
          rx={12}
          fill={chairColor}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.heavy}
        />
        <line x1={-20} y1={-284} x2={16} y2={-284} stroke="rgba(255,255,255,0.22)" strokeWidth={3} strokeLinecap="round" />

        {/* Seat cushion */}
        <rect
          x={-58}
          y={-94}
          width={116}
          height={28}
          rx={11}
          fill={chairColor}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.heavy}
        />
        <path d="M -44 -88 L 34 -88" stroke="rgba(255,255,255,0.18)" strokeWidth={3} strokeLinecap="round" />

        {/* Armrests */}
        <rect x={-68} y={-144} width={14} height={54} rx={5} fill="#232a32" stroke={OFFICE_INK} strokeWidth={OFFICE_STROKE.medium} />
        <rect x={54} y={-144} width={14} height={54} rx={5} fill="#232a32" stroke={OFFICE_INK} strokeWidth={OFFICE_STROKE.medium} />
      </g>

      {/* Desk Steel Legs (Left & Right) */}
      {[-152, 136].map((lx, i) => (
        <g key={`leg-${i}`}>
          <rect
            x={lx}
            y={-152}
            width={16}
            height={152}
            rx={3}
            fill={OFFICE_PALETTE.deskFrame}
            stroke={OFFICE_INK}
            strokeWidth={OFFICE_STROKE.medium}
          />
          <rect x={lx + 3} y={-148} width={4} height={144} fill={OFFICE_PALETTE.deskFrameHighlight} />
        </g>
      ))}

      {/* Under-desk Cable Tray */}
      <rect
        x={-136}
        y={-136}
        width={272}
        height={14}
        fill="#222931"
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.fine}
      />

      {/* PC Tower under desk (right side) */}
      <g transform="translate(100, -118)">
        <rect
          x={-30}
          y={0}
          width={60}
          height={116}
          rx={6}
          fill={OFFICE_PALETTE.monitorCase}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.heavy}
        />
        {/* Side bevel */}
        <rect x={16} y={3} width={11} height={110} rx={3} fill="#14181e" />
        {/* Mesh front bays */}
        <rect x={-20} y={12} width={34} height={14} rx={2} fill="#2f3945" stroke={OFFICE_INK} strokeWidth={1.5} />
        <rect x={-20} y={32} width={34} height={14} rx={2} fill="#2f3945" stroke={OFFICE_INK} strokeWidth={1.5} />
        <rect x={-20} y={54} width={34} height={34} rx={3} fill="#181e26" stroke={OFFICE_INK} strokeWidth={1.5} />
        {/* Power & HDD LEDs */}
        <circle cx={6} cy={98} r={4} fill={towerLedOn ? '#4ef59b' : '#214734'} />
        <circle cx={-8} cy={98} r={3.5} fill="#5ce1ff" opacity={0.85} />
      </g>

      {/* Thick Wood Desktop with Bevel & Shadow */}
      <rect
        x={-166}
        y={-174}
        width={332}
        height={24}
        rx={6}
        fill={OFFICE_PALETTE.deskWood}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.heavy}
      />
      {/* Top highlight strip */}
      <line
        x1={-158}
        y1={-169}
        x2={158}
        y2={-169}
        stroke={OFFICE_PALETTE.deskWoodHighlight}
        strokeWidth={4}
        strokeLinecap="round"
      />
      {/* Bottom cel-shadow strip */}
      <rect
        x={-162}
        y={-158}
        width={324}
        height={6}
        rx={2}
        fill={OFFICE_PALETTE.deskWoodShade}
      />
      {/* Subtle wood grain lines */}
      <line x1={-120} y1={-163} x2={-40} y2={-163} stroke={OFFICE_PALETTE.deskWoodShade} strokeWidth={1.5} opacity={0.5} />
      <line x1={40} y1={-162} x2={130} y2={-162} stroke={OFFICE_PALETTE.deskWoodShade} strokeWidth={1.5} opacity={0.5} />

      {/* Dual Monitors */}
      {[-66, 66].map((mx, idx) => (
        <g key={`mon-${idx}`} transform={`translate(${mx}, -174)`}>
          {/* Articulated Stand */}
          <rect
            x={-9}
            y={-30}
            width={18}
            height={30}
            fill="#2d3640"
            stroke={OFFICE_INK}
            strokeWidth={OFFICE_STROKE.medium}
          />
          <rect
            x={-28}
            y={-7}
            width={56}
            height={7}
            rx={3}
            fill="#1f252c"
            stroke={OFFICE_INK}
            strokeWidth={2.5}
          />
          {/* Monitor Bezel */}
          <rect
            x={-60}
            y={-114}
            width={120}
            height={84}
            rx={8}
            fill={OFFICE_PALETTE.monitorCase}
            stroke={OFFICE_INK}
            strokeWidth={OFFICE_STROKE.heavy}
          />
          {/* Inner Bezel Highlight */}
          <rect
            x={-55}
            y={-109}
            width={110}
            height={74}
            rx={5}
            fill="none"
            stroke={OFFICE_PALETTE.monitorBezel}
            strokeWidth={2}
          />
          {/* Screen */}
          <rect
            x={-52}
            y={-106}
            width={104}
            height={66}
            rx={3}
            fill={OFFICE_PALETTE.monitorScreen}
          />
          <rect
            x={-52}
            y={-106}
            width={104}
            height={66}
            rx={3}
            fill={OFFICE_PALETTE.monitorGlow}
            opacity={glowOpacity}
          />
          {/* Diagonal screen glass sheen */}
          <polygon points="-50,-104 -18,-104 -50,-56" fill="#ffffff" opacity={0.07} />

          {/* Code / Terminal content */}
          {screenMode === 'code' || idx === 0 ? (
            <g opacity={0.92}>
              <rect x={-42} y={-96} width={50} height={4.5} rx={2} fill="#5ce1ff" />
              <rect x={-34} y={-84} width={68} height={4.5} rx={2} fill="#f4b942" />
              <rect x={-34} y={-72} width={40} height={4.5} rx={2} fill="#8be9a8" />
              <rect x={-42} y={-60} width={58} height={4.5} rx={2} fill="#ff8c42" />
              <rect x={-34} y={-48} width={32} height={4.5} rx={2} fill="#c792ea" />
              {cursorVisible && idx === 0 && (
                <rect x={4} y={-48} width={7} height={7} fill="#ffffff" />
              )}
            </g>
          ) : (
            <g opacity={0.92}>
              <rect x={-42} y={-96} width={78} height={5} rx={2} fill="#8be9a8" />
              <rect x={-42} y={-82} width={58} height={4.5} rx={2} fill="#d8e2dc" />
              <rect x={-42} y={-70} width={70} height={4.5} rx={2} fill="#5ce1ff" />
              <rect x={-42} y={-58} width={44} height={4.5} rx={2} fill="#f4b942" />
              {cursorVisible && <rect x={-42} y={-46} width={8} height={7} fill="#8be9a8" />}
            </g>
          )}
        </g>
      ))}

      {/* Desk Mat, Mechanical Keyboard & Mouse */}
      <rect x={-76} y={-178} width={136} height={5} rx={2} fill="#252d35" />
      <rect
        x={-62}
        y={-182}
        width={78}
        height={7}
        rx={2}
        fill="#cfd8e0"
        stroke={OFFICE_INK}
        strokeWidth={2}
      />
      <rect
        x={28}
        y={-182}
        width={20}
        height={7}
        rx={3}
        fill="#cfd8e0"
        stroke={OFFICE_INK}
        strokeWidth={2}
      />

      {/* Ceramic Coffee Mug */}
      <g transform="translate(-132, -174)">
        <path
          d="M 11 -21 Q 20 -21 20 -12 Q 20 -5 11 -5"
          fill="none"
          stroke={OFFICE_INK}
          strokeWidth={3.2}
        />
        <rect
          x={-11}
          y={-26}
          width={22}
          height={26}
          rx={4}
          fill={mugColor}
          stroke={OFFICE_INK}
          strokeWidth={3.2}
        />
        <line x1={-6} y1={-22} x2={-6} y2={-4} stroke="rgba(255,255,255,0.28)" strokeWidth={3} strokeLinecap="round" />
      </g>
    </g>
  );
};

export interface SideWorkstationProps extends OfficePropBaseProps {
  /** Which direction the worker faces when seated ('left' or 'right') */
  facing?: 'left' | 'right';
}

/**
 * Profile/side-view IT workstation in graphic-novel cel-shaded 2D style.
 * Scaled to match CharacterClipActor characters.
 * Local origin (0, 0) is centered horizontally at the floor contact baseline.
 */
export const SideWorkstationSVG: React.FC<SideWorkstationProps> = ({
  x = 0,
  y = 0,
  scale = 1,
  frame = 0,
  fps = 30,
  facing = 'left',
}) => {
  const flipX = facing === 'right' ? -1 : 1;
  const t = frame / fps;
  const screenPulse = 0.5 + 0.25 * Math.sin(t * 3.1);

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale * flipX}, ${scale})`}>
      {/* Soft ambient floor shadow */}
      <ellipse cx={12} cy={4} rx={165} ry={15} fill="rgba(26, 18, 14, 0.22)" />

      {/* Hanging Cable Detail */}
      <path
        d="M -72 -158 Q -52 -88 -80 -28"
        fill="none"
        stroke={OFFICE_INK}
        strokeWidth={4}
        strokeLinecap="round"
      />

      {/* Profile Desk Legs */}
      {[-112, 16].map((lx, i) => (
        <g key={`sleg-${i}`}>
          <rect
            x={lx}
            y={-152}
            width={18}
            height={152}
            rx={3}
            fill={OFFICE_PALETTE.deskFrame}
            stroke={OFFICE_INK}
            strokeWidth={OFFICE_STROKE.medium}
          />
          <rect x={lx + 3} y={-148} width={5} height={144} fill={OFFICE_PALETTE.deskFrameHighlight} />
        </g>
      ))}

      {/* PC Tower on floor under desk */}
      <rect
        x={-84}
        y={-118}
        width={56}
        height={116}
        rx={6}
        fill={OFFICE_PALETTE.monitorCase}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.heavy}
      />
      <rect x={-42} y={-114} width={10} height={108} fill="#14181e" />
      <circle cx={-56} cy={-22} r={4} fill="#5ce1ff" />

      {/* Profile Wood Desktop */}
      <rect
        x={-130}
        y={-174}
        width={176}
        height={24}
        rx={6}
        fill={OFFICE_PALETTE.deskWood}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.heavy}
      />
      <line
        x1={-124}
        y1={-169}
        x2={40}
        y2={-169}
        stroke={OFFICE_PALETTE.deskWoodHighlight}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <rect x={-126} y={-158} width={168} height={6} rx={2} fill={OFFICE_PALETTE.deskWoodShade} />

      {/* Side-Profile Monitor */}
      <g transform="translate(-82, -174)">
        <path
          d="M -22 0 L 18 0 L 10 -12 L -12 -12 L -16 -66 L -28 -66 Z"
          fill={OFFICE_PALETTE.deskFrame}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.medium}
          strokeLinejoin="round"
        />
        <path
          d="M -26 -122 L -4 -124 L 8 -116 L 8 -34 L -4 -26 L -26 -28 Z"
          fill={OFFICE_PALETTE.monitorCase}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.heavy}
          strokeLinejoin="round"
        />
        {/* Back highlight */}
        <line x1={-20} y1={-116} x2={-20} y2={-34} stroke={OFFICE_PALETTE.monitorBezel} strokeWidth={3} />
        {/* Glowing screen strip visible from side */}
        <rect
          x={3}
          y={-110}
          width={6}
          height={72}
          rx={2}
          fill={OFFICE_PALETTE.monitorGlow}
          opacity={screenPulse}
        />
      </g>

      {/* Keyboard in profile */}
      <polygon
        points="-28,-174 22,-174 18,-182 -22,-179"
        fill="#cfd8e0"
        stroke={OFFICE_INK}
        strokeWidth={2.5}
      />

      {/* Ceramic Mug */}
      <g transform="translate(-44, -174)">
        <rect
          x={-10}
          y={-26}
          width={20}
          height={26}
          rx={4}
          fill="#f4b942"
          stroke={OFFICE_INK}
          strokeWidth={3}
        />
        <path
          d="M 10 -21 Q 18 -21 18 -13 Q 18 -6 10 -6"
          fill="none"
          stroke={OFFICE_INK}
          strokeWidth={2.8}
        />
      </g>

      {/* Side-View Ergonomic Chair */}
      <g transform="translate(94, 0)">
        <path
          d="M -42 -4 L 42 -4"
          stroke={OFFICE_INK}
          strokeWidth={6}
          strokeLinecap="round"
        />
        <circle cx={-38} cy={-2} r={6.5} fill="#1e242b" stroke={OFFICE_INK} strokeWidth={2.5} />
        <circle cx={38} cy={-2} r={6.5} fill="#1e242b" stroke={OFFICE_INK} strokeWidth={2.5} />
        <rect
          x={-8}
          y={-78}
          width={16}
          height={74}
          fill="#2d3640"
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.medium}
        />
        {/* Seat */}
        <rect
          x={-46}
          y={-102}
          width={92}
          height={24}
          rx={10}
          fill={OFFICE_PALETTE.chairFabric}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.heavy}
        />
        <line x1={-36} y1={-96} x2={26} y2={-96} stroke={OFFICE_PALETTE.chairHighlight} strokeWidth={3} strokeLinecap="round" />
        {/* Curved Lumbar Backrest */}
        <path
          d="M 30 -98 Q 52 -184 36 -266 L 16 -266 Q 28 -184 10 -98 Z"
          fill={OFFICE_PALETTE.chairFabric}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.heavy}
          strokeLinejoin="round"
        />
        {/* Side Armrest */}
        <path
          d="M -16 -102 L -16 -144 L 22 -144"
          fill="none"
          stroke={OFFICE_INK}
          strokeWidth={9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M -16 -144 L 22 -144"
          fill="none"
          stroke="#4d5b6b"
          strokeWidth={4}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
};

/**
 * Graphic-novel cel-shaded Soda Vending Machine ("FIZZ-CODE").
 * Tall (~560px) to match standing CharacterClipActor proportions.
 * Local origin (0, 0) is centered horizontally at the floor contact baseline.
 */
export const SodaVendingMachineSVG: React.FC<OfficePropBaseProps> = ({
  x = 0,
  y = 0,
  scale = 1,
  frame = 0,
  fps = 30,
}) => {
  const t = frame / fps;
  const ledPulse = 0.6 + 0.4 * Math.sin(t * 4);
  const canColors = [
    ['#e84855', '#ff9f1c', '#2ec4b6', '#3a86ff'],
    ['#8ac926', '#ffca3a', '#ff595e', '#1982c4'],
    ['#ff9f1c', '#e84855', '#6a4c93', '#2ec4b6'],
  ];

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <ellipse cx={0} cy={4} rx={136} ry={16} fill="rgba(26, 18, 14, 0.24)" />

      {/* Leveling Feet */}
      <rect x={-104} y={-16} width={24} height={16} rx={3} fill="#1f252c" stroke={OFFICE_INK} strokeWidth={3} />
      <rect x={80} y={-16} width={24} height={16} rx={3} fill="#1f252c" stroke={OFFICE_INK} strokeWidth={3} />

      {/* Main Cabinet */}
      <rect
        x={-122}
        y={-560}
        width={244}
        height={546}
        rx={16}
        fill={OFFICE_PALETTE.vendingBody}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.heavy}
      />
      {/* Left highlight bevel & Right cel shadow */}
      <rect x={-116} y={-550} width={10} height={526} rx={4} fill={OFFICE_PALETTE.vendingHighlight} opacity={0.7} />
      <rect x={92} y={-554} width={26} height={534} rx={8} fill={OFFICE_PALETTE.vendingShade} />

      {/* Top Illuminated Header */}
      <rect
        x={-104}
        y={-536}
        width={208}
        height={56}
        rx={8}
        fill={OFFICE_PALETTE.vendingTrim}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.medium}
      />
      <text
        x={0}
        y={-499}
        textAnchor="middle"
        fill={OFFICE_PALETTE.vendingShade}
        fontFamily="sans-serif"
        fontWeight={900}
        fontSize={28}
        letterSpacing={2.5}
      >
        FIZZ-CODE
      </text>

      {/* Glass Showcase Window */}
      <rect
        x={-102}
        y={-462}
        width={138}
        height={292}
        rx={8}
        fill="#16222d"
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.medium}
      />
      <rect
        x={-98}
        y={-458}
        width={130}
        height={284}
        rx={5}
        fill="#9bd9ff"
        opacity={0.14 + 0.04 * Math.sin(t * 2)}
      />

      {/* 3 Shelves of Shaded Soda Cans */}
      {canColors.map((row, rIdx) => {
        const shelfY = -384 + rIdx * 90;
        return (
          <g key={`shelf-${rIdx}`}>
            <rect x={-96} y={shelfY} width={126} height={8} fill="#8b99a8" stroke={OFFICE_INK} strokeWidth={2} />
            {row.map((color, cIdx) => (
              <g key={`can-${rIdx}-${cIdx}`} transform={`translate(${-84 + cIdx * 30}, ${shelfY - 44})`}>
                <rect
                  x={0}
                  y={0}
                  width={21}
                  height={43}
                  rx={4}
                  fill={color}
                  stroke={OFFICE_INK}
                  strokeWidth={2.2}
                />
                <rect x={2} y={2} width={17} height={5} rx={1.5} fill="#e8edf2" />
                <rect x={3} y={9} width={4} height={28} rx={1} fill="rgba(255,255,255,0.38)" />
                <rect x={14} y={9} width={5} height={28} rx={1} fill="rgba(0,0,0,0.22)" />
              </g>
            ))}
          </g>
        );
      })}

      {/* Diagonal Glass Specular */}
      <polygon points="-92,-452 -52,-452 -92,-275" fill="#ffffff" opacity={0.18} />

      {/* Right Control Panel */}
      <rect
        x={48}
        y={-462}
        width={54}
        height={224}
        rx={6}
        fill="#20262e"
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.medium}
      />
      {/* Digital LED Display */}
      <rect x={56} y={-448} width={38} height={26} rx={3} fill="#0c1711" />
      <text
        x={75}
        y={-430}
        textAnchor="middle"
        fill="#4ef59b"
        fontFamily="monospace"
        fontWeight={700}
        fontSize={14}
        opacity={ledPulse}
      >
        1.50
      </text>
      {/* Selection Buttons */}
      {[0, 1, 2, 3, 4].map((bIdx) => (
        <rect
          key={`btn-${bIdx}`}
          x={58}
          y={-408 + bIdx * 28}
          width={34}
          height={16}
          rx={3}
          fill={bIdx === 1 ? '#5ce1ff' : '#dce2e8'}
          stroke={OFFICE_INK}
          strokeWidth={2}
        />
      ))}
      <rect x={70} y={-264} width={10} height={20} rx={2} fill="#8b96a3" stroke={OFFICE_INK} strokeWidth={2} />

      {/* Push-Flap Dispenser Tray */}
      <rect
        x={-94}
        y={-136}
        width={188}
        height={84}
        rx={8}
        fill="#20262e"
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.medium}
      />
      <rect x={-80} y={-122} width={160} height={56} rx={5} fill="#12161b" />
      <text
        x={0}
        y={-88}
        textAnchor="middle"
        fill="#9aa8b6"
        fontFamily="sans-serif"
        fontWeight={800}
        fontSize={18}
        letterSpacing={2.5}
      >
        PUSH
      </text>
    </g>
  );
};

/**
 * Graphic-novel cel-shaded 19" Server Rack Cabinet (~555px tall)
 * with stacked server/switch blades and deterministic frame/fps LEDs.
 * Local origin (0, 0) is centered horizontally at the floor contact baseline.
 */
export const ServerRackSVG: React.FC<OfficePropBaseProps> = ({
  x = 0,
  y = 0,
  scale = 1,
  frame = 0,
  fps = 30,
}) => {
  const t = frame / fps;
  const units = Array.from({length: 8});

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <ellipse cx={0} cy={4} rx={116} ry={14} fill="rgba(26, 18, 14, 0.24)" />

      {/* Outer Cabinet */}
      <rect
        x={-100}
        y={-555}
        width={200}
        height={555}
        rx={10}
        fill={OFFICE_PALETTE.rackBody}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.heavy}
      />
      {/* Left highlight bevel & Right cel shadow */}
      <rect x={-95} y={-548} width={6} height={540} rx={2} fill="#3a4654" />
      <rect x={80} y={-548} width={16} height={540} rx={4} fill={OFFICE_PALETTE.rackShade} />

      {/* Inner Bay */}
      <rect
        x={-82}
        y={-522}
        width={164}
        height={502}
        rx={4}
        fill={OFFICE_PALETTE.rackShade}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.medium}
      />
      {/* Top Ventilation Strip */}
      <rect x={-68} y={-542} width={136} height={10} rx={3} fill="#3d4b5c" />

      {/* Stacked Server & Switch Blades */}
      {units.map((_, uIdx) => {
        const uy = -508 + uIdx * 60;
        const isSwitch = uIdx === 1 || uIdx === 5;

        return (
          <g key={`rack-u-${uIdx}`} transform={`translate(0, ${uy})`}>
            <rect
              x={-74}
              y={0}
              width={148}
              height={50}
              rx={4}
              fill={OFFICE_PALETTE.rackBay}
              stroke={OFFICE_INK}
              strokeWidth={2.5}
            />
            <line x1={-70} y1={4} x2={70} y2={4} stroke="#445263" strokeWidth={2} />

            {isSwitch ? (
              <g>
                {Array.from({length: 6}).map((__, pIdx) => (
                  <rect
                    key={`port-${pIdx}`}
                    x={-62 + pIdx * 17}
                    y={16}
                    width={11}
                    height={16}
                    rx={1.5}
                    fill="#12161b"
                    stroke="#5a6878"
                    strokeWidth={1.2}
                  />
                ))}
              </g>
            ) : (
              <g>
                <rect x={-64} y={11} width={82} height={28} rx={2} fill="#1b222a" />
                {[0, 1, 2, 3].map((slot) => (
                  <line
                    key={`vent-${slot}`}
                    x1={-56 + slot * 20}
                    y1={16}
                    x2={-56 + slot * 20}
                    y2={34}
                    stroke="#43586b"
                    strokeWidth={3}
                  />
                ))}
              </g>
            )}

            {/* Deterministic Activity LEDs */}
            {[0, 1, 2].map((ledIdx) => {
              const phase = t * (4.5 + uIdx * 1.3 + ledIdx * 2.1) + uIdx * 0.9;
              const isOn = Math.sin(phase) > -0.15;
              const ledColor =
                ledIdx === 0
                  ? '#4ef59b'
                  : ledIdx === 1
                    ? '#5ce1ff'
                    : uIdx === 3
                      ? '#ff9f1c'
                      : '#4ef59b';
              return (
                <circle
                  key={`led-${ledIdx}`}
                  cx={34 + ledIdx * 13}
                  cy={25}
                  r={3.8}
                  fill={isOn ? ledColor : '#1d242b'}
                  opacity={isOn ? 1 : 0.65}
                />
              );
            })}
          </g>
        );
      })}

      {/* Subtle glass door sheen */}
      <polygon points="-78,-518 -20,-518 -78,-260" fill="#ffffff" opacity={0.05} />
    </g>
  );
};

export interface OfficeBackgroundProps {
  frame: number;
  fps: number;
  /** Render full stage ('all'), only back wall/furniture ('background'), or foreground accents ('foreground') */
  layer?: 'all' | 'background' | 'foreground';
}

/**
 * Full 1920x1080 graphic-novel 2D IT office stage compatible with both
 * Troglodita (troglodita_nobg) and Informático (CharacterClipActor).
 */
export const OfficeBackground: React.FC<OfficeBackgroundProps> = ({
  frame,
  fps,
  layer = 'all',
}) => {
  const {stops, floorTopY} = OFFICE_STAGE_ANCHORS;

  return (
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
    >
      <defs>
        <linearGradient id="officeWallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={OFFICE_PALETTE.wallTop} />
          <stop offset="100%" stopColor={OFFICE_PALETTE.wallMid} />
        </linearGradient>
        <linearGradient id="officeFloorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={OFFICE_PALETTE.floorLight} />
          <stop offset="100%" stopColor={OFFICE_PALETTE.floorDark} />
        </linearGradient>
        <linearGradient id="officeSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9ed8ff" />
          <stop offset="100%" stopColor="#dff2ff" />
        </linearGradient>
      </defs>

      {(layer === 'all' || layer === 'background') && (
        <g>
          {/* Back Wall */}
          <rect width={1920} height={floorTopY} fill="url(#officeWallGrad)" />
          {/* Lower Architectural Wainscot */}
          <rect y={545} width={1920} height={floorTopY - 545} fill={OFFICE_PALETTE.wallLower} />
          <line x1={0} y1={545} x2={1920} y2={545} stroke="#b2beca" strokeWidth={4} />
          {/* Baseboard */}
          <rect
            y={floorTopY - 26}
            width={1920}
            height={26}
            fill={OFFICE_PALETTE.baseboard}
            stroke={OFFICE_INK}
            strokeWidth={3.5}
          />

          {/* Loft Industrial Window (Above Front Desks) */}
          <g transform="translate(345, 70)">
            <rect
              width={690}
              height={310}
              rx={10}
              fill="url(#officeSkyGrad)"
              stroke={OFFICE_INK}
              strokeWidth={OFFICE_STROKE.heavy}
            />
            {/* Layered City Skyline */}
            <g fill="#95bddb" opacity={0.85}>
              <rect x={28} y={145} width={92} height={161} />
              <rect x={140} y={98} width={110} height={208} />
              <rect x={274} y={160} width={82} height={146} />
              <rect x={380} y={84} width={124} height={222} />
              <rect x={526} y={128} width={128} height={178} />
            </g>
            {/* Sunbeams */}
            <polygon points="48,6 185,6 105,304 12,304" fill="#ffffff" opacity={0.26} />
            <polygon points="380,6 490,6 410,304 316,304" fill="#ffffff" opacity={0.2} />
            {/* Steel Mullions */}
            <line x1={230} y1={0} x2={230} y2={310} stroke={OFFICE_INK} strokeWidth={5} />
            <line x1={460} y1={0} x2={460} y2={310} stroke={OFFICE_INK} strokeWidth={5} />
            <line x1={0} y1={205} x2={690} y2={205} stroke={OFFICE_INK} strokeWidth={5} />
          </g>

          {/* Glass/Framed Whiteboard (Above Side Desk) */}
          <g transform="translate(1135, 95)">
            <rect
              width={380}
              height={235}
              rx={8}
              fill="#fbfcfd"
              stroke="#5b6773"
              strokeWidth={8}
            />
            <rect
              width={380}
              height={235}
              rx={8}
              fill="none"
              stroke={OFFICE_INK}
              strokeWidth={3.5}
            />
            {/* Architecture Diagram */}
            <rect x={36} y={38} width={92} height={46} rx={6} fill="#e3f3fc" stroke="#2980b9" strokeWidth={2.5} />
            <rect x={166} y={38} width={92} height={46} rx={6} fill="#fff2e0" stroke="#d96b38" strokeWidth={2.5} />
            <line x1={128} y1={61} x2={166} y2={61} stroke={OFFICE_INK} strokeWidth={2.5} />
            <line x1={36} y1={122} x2={224} y2={122} stroke="#7f8c8d" strokeWidth={3.5} strokeLinecap="round" />
            <line x1={36} y1={148} x2={300} y2={148} stroke="#7f8c8d" strokeWidth={3.5} strokeLinecap="round" />
            <line x1={36} y1={174} x2={182} y2={174} stroke="#d96b38" strokeWidth={3.5} strokeLinecap="round" />
            <rect x={85} y={228} width={210} height={11} rx={3} fill="#8b99a8" stroke={OFFICE_INK} strokeWidth={2.5} />
          </g>

          {/* Hardwood Plank Floor */}
          <rect y={floorTopY} width={1920} height={1080 - floorTopY} fill="url(#officeFloorGrad)" />
          {/* Ambient occlusion shadow along wall */}
          <rect y={floorTopY} width={1920} height={24} fill="rgba(26, 18, 14, 0.08)" />
          <line x1={0} y1={floorTopY} x2={1920} y2={floorTopY} stroke={OFFICE_INK} strokeWidth={4.5} />
          {Array.from({length: 9}).map((_, idx) => {
            const topX = idx * 240;
            const botX = topX + (topX - 960) * 0.28;
            return (
              <line
                key={`plank-${idx}`}
                x1={topX}
                y1={floorTopY}
                x2={botX}
                y2={1080}
                stroke={OFFICE_PALETTE.floorSeam}
                strokeWidth={2.5}
                opacity={0.7}
              />
            );
          })}
          <line x1={0} y1={900} x2={1920} y2={900} stroke={OFFICE_PALETTE.floorSeam} strokeWidth={2} opacity={0.45} />
          <line x1={0} y1={990} x2={1920} y2={990} stroke={OFFICE_PALETTE.floorSeam} strokeWidth={2} opacity={0.45} />

          {/* ---- Stage Furniture Row ---- */}
          <ServerRackSVG
            x={stops.serverRack.propX}
            y={stops.serverRack.propBaseY}
            frame={frame}
            fps={fps}
          />
          <FrontWorkstationSVG
            x={stops.deskFront1.propX}
            y={stops.deskFront1.propBaseY}
            frame={frame}
            fps={fps}
            chairColor="#394b5c"
            chairShade="#263340"
            mugColor="#d96b38"
            screenMode="code"
            phaseOffset={0}
          />
          <FrontWorkstationSVG
            x={stops.deskFront2.propX}
            y={stops.deskFront2.propBaseY}
            frame={frame}
            fps={fps}
            chairColor="#4c5c3e"
            chairShade="#344029"
            mugColor="#2ec4b6"
            screenMode="terminal"
            phaseOffset={1.4}
          />
          <SideWorkstationSVG
            x={stops.deskSide.propX}
            y={stops.deskSide.propBaseY}
            frame={frame}
            fps={fps}
            facing="left"
          />
          <SodaVendingMachineSVG
            x={stops.vendingMachine.propX}
            y={stops.vendingMachine.propBaseY}
            frame={frame}
            fps={fps}
          />
        </g>
      )}

      {(layer === 'all' || layer === 'foreground') && (
        <g>
          {/* Subtle Potted Office Plant at far-left corner (clear of walkway) */}
          <g transform="translate(54, 1024)">
            <ellipse cx={0} cy={6} rx={36} ry={9} fill="rgba(26, 18, 14, 0.2)" />
            <path
              d="M -26 -54 L 26 -54 L 20 0 L -20 0 Z"
              fill="#c95d30"
              stroke={OFFICE_INK}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            <path d="M 10 -54 L 24 -54 L 18 0 L 6 0 Z" fill="#9e4420" />
            <path
              d="M 0 -54 Q -36 -116 -18 -144 Q 6 -108 0 -54 Z"
              fill="#4a8246"
              stroke={OFFICE_INK}
              strokeWidth={3.2}
            />
            <path
              d="M 0 -54 Q 36 -122 22 -152 Q -8 -112 0 -54 Z"
              fill="#5d9c57"
              stroke={OFFICE_INK}
              strokeWidth={3.2}
            />
          </g>
        </g>
      )}
    </svg>
  );
};
