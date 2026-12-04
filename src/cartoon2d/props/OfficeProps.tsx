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
  mugColor?: string;
  screenMode?: 'code' | 'terminal';
  phaseOffset?: number;
}

/**
 * Reusable front-facing IT workstation (desk, dual monitors with deterministic
 * screen activity, keyboard/mouse, mug, PC tower, and ergonomic chair).
 * Local origin (0, 0) is centered horizontally at the floor contact baseline.
 */
export const FrontWorkstationSVG: React.FC<FrontWorkstationProps> = ({
  x = 0,
  y = 0,
  scale = 1,
  frame = 0,
  fps = 30,
  chairColor = OFFICE_PALETTE.chairFabric,
  mugColor = '#e86a24',
  screenMode = 'code',
  phaseOffset = 0,
}) => {
  const t = frame / fps + phaseOffset;
  const cursorVisible = Math.floor(t * 2) % 2 === 0;
  const glowOpacity = 0.14 + 0.05 * Math.sin(t * 2.4);
  const towerLedOn = Math.floor(t * 3.5) % 3 !== 0;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Floor contact shadow */}
      <ellipse cx={0} cy={4} rx={155} ry={14} fill="rgba(30, 22, 18, 0.16)" />

      {/* Ergonomic Chair (behind desk, facing viewer) */}
      <g transform="translate(0, -10)">
        {/* Chair base & casters */}
        <line x1={-42} y1={4} x2={42} y2={4} stroke={OFFICE_INK} strokeWidth={5} strokeLinecap="round" />
        <circle cx={-42} cy={6} r={6} fill="#232830" stroke={OFFICE_INK} strokeWidth={2.5} />
        <circle cx={0} cy={8} r={6} fill="#232830" stroke={OFFICE_INK} strokeWidth={2.5} />
        <circle cx={42} cy={6} r={6} fill="#232830" stroke={OFFICE_INK} strokeWidth={2.5} />
        {/* Gas lift cylinder */}
        <rect x={-7} y={-44} width={14} height={48} fill="#36414d" stroke={OFFICE_INK} strokeWidth={3} />
        {/* Backrest */}
        <rect
          x={-44}
          y={-188}
          width={88}
          height={110}
          rx={22}
          fill={chairColor}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.medium}
        />
        <rect
          x={-30}
          y={-172}
          width={60}
          height={76}
          rx={14}
          fill="rgba(0,0,0,0.14)"
        />
        {/* Headrest */}
        <rect
          x={-28}
          y={-214}
          width={56}
          height={24}
          rx={10}
          fill={chairColor}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.medium}
        />
        {/* Seat cushion */}
        <rect
          x={-48}
          y={-64}
          width={96}
          height={24}
          rx={10}
          fill={chairColor}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.medium}
        />
        {/* Armrests */}
        <rect x={-56} y={-106} width={12} height={42} rx={5} fill="#232830" stroke={OFFICE_INK} strokeWidth={3} />
        <rect x={44} y={-106} width={12} height={42} rx={5} fill="#232830" stroke={OFFICE_INK} strokeWidth={3} />
      </g>

      {/* Desk Metal Frame & Legs */}
      <rect
        x={-136}
        y={-114}
        width={14}
        height={114}
        rx={4}
        fill={OFFICE_PALETTE.deskFrame}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.medium}
      />
      <rect
        x={122}
        y={-114}
        width={14}
        height={114}
        rx={4}
        fill={OFFICE_PALETTE.deskFrame}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.medium}
      />
      {/* Modesty / Cable Bar */}
      <rect
        x={-122}
        y={-96}
        width={244}
        height={12}
        fill="#29323c"
        stroke={OFFICE_INK}
        strokeWidth={3}
      />

      {/* PC Tower under desk (right side) */}
      <g transform="translate(88, -88)">
        <rect
          x={-26}
          y={0}
          width={52}
          height={86}
          rx={6}
          fill={OFFICE_PALETTE.monitorCase}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.medium}
        />
        <rect x={-18} y={10} width={36} height={10} rx={2} fill="#36414d" />
        <rect x={-18} y={26} width={36} height={10} rx={2} fill="#36414d" />
        <circle cx={12} cy={70} r={4} fill={towerLedOn ? '#4ef59b' : '#254d38'} />
        <circle cx={0} cy={70} r={3.5} fill="#6be5ff" opacity={0.8} />
      </g>

      {/* Wooden Desktop */}
      <rect
        x={-148}
        y={-130}
        width={296}
        height={20}
        rx={6}
        fill={OFFICE_PALETTE.deskWood}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.medium}
      />
      <line
        x1={-140}
        y1={-116}
        x2={140}
        y2={-116}
        stroke={OFFICE_PALETTE.deskWoodDark}
        strokeWidth={4}
      />

      {/* Dual Monitors */}
      {[-56, 56].map((mx, idx) => (
        <g key={`mon-${idx}`} transform={`translate(${mx}, -130)`}>
          {/* Stand */}
          <rect
            x={-8}
            y={-22}
            width={16}
            height={22}
            fill="#36414d"
            stroke={OFFICE_INK}
            strokeWidth={3}
          />
          <rect
            x={-24}
            y={-6}
            width={48}
            height={6}
            rx={3}
            fill="#232830"
            stroke={OFFICE_INK}
            strokeWidth={2.5}
          />
          {/* Monitor Bezel */}
          <rect
            x={-50}
            y={-88}
            width={100}
            height={68}
            rx={7}
            fill={OFFICE_PALETTE.monitorCase}
            stroke={OFFICE_INK}
            strokeWidth={OFFICE_STROKE.medium}
          />
          {/* Screen */}
          <rect
            x={-44}
            y={-82}
            width={88}
            height={54}
            rx={3}
            fill={OFFICE_PALETTE.monitorScreen}
          />
          {/* Subtle Screen Glow */}
          <rect
            x={-44}
            y={-82}
            width={88}
            height={54}
            rx={3}
            fill={OFFICE_PALETTE.monitorGlow}
            opacity={glowOpacity}
          />
          {/* Code / Terminal lines */}
          {screenMode === 'code' || idx === 0 ? (
            <g opacity={0.9}>
              <rect x={-36} y={-74} width={42} height={4} rx={2} fill="#6be5ff" />
              <rect x={-30} y={-64} width={58} height={4} rx={2} fill="#f4b942" />
              <rect x={-30} y={-54} width={34} height={4} rx={2} fill="#8be9a8" />
              <rect x={-36} y={-44} width={50} height={4} rx={2} fill="#ff8c42" />
              {cursorVisible && idx === 0 && (
                <rect x={18} y={-44} width={6} height={6} fill="#ffffff" />
              )}
            </g>
          ) : (
            <g opacity={0.9}>
              <rect x={-36} y={-74} width={68} height={5} rx={2} fill="#8be9a8" />
              <rect x={-36} y={-62} width={52} height={4} rx={2} fill="#d8e2dc" />
              <rect x={-36} y={-52} width={60} height={4} rx={2} fill="#6be5ff" />
              {cursorVisible && <rect x={-36} y={-42} width={7} height={7} fill="#8be9a8" />}
            </g>
          )}
        </g>
      ))}

      {/* Desk Mat + Keyboard + Mouse */}
      <rect x={-64} y={-133} width={116} height={5} rx={2} fill="#2c3531" />
      <rect
        x={-52}
        y={-136}
        width={68}
        height={6}
        rx={2}
        fill="#dce2e8"
        stroke={OFFICE_INK}
        strokeWidth={2}
      />
      <rect
        x={26}
        y={-136}
        width={18}
        height={6}
        rx={3}
        fill="#dce2e8"
        stroke={OFFICE_INK}
        strokeWidth={2}
      />

      {/* Coffee Mug */}
      <g transform="translate(-112, -130)">
        <path
          d="M 10 -18 Q 18 -18 18 -10 Q 18 -4 10 -4"
          fill="none"
          stroke={OFFICE_INK}
          strokeWidth={3}
        />
        <rect
          x={-10}
          y={-22}
          width={20}
          height={22}
          rx={4}
          fill={mugColor}
          stroke={OFFICE_INK}
          strokeWidth={3}
        />
      </g>
    </g>
  );
};

export interface SideWorkstationProps extends OfficePropBaseProps {
  /** Which direction the worker faces when seated ('left' or 'right') */
  facing?: 'left' | 'right';
}

/**
 * Profile/side-view IT workstation (desk, side-profile monitor, keyboard, mug,
 * cable detail, PC tower, and side-view ergonomic chair).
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
  const screenPulse = 0.45 + 0.25 * Math.sin(t * 3.1);

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale * flipX}, ${scale})`}>
      {/* Floor contact shadow */}
      <ellipse cx={0} cy={4} rx={145} ry={13} fill="rgba(30, 22, 18, 0.16)" />

      {/* Hanging Cable Detail */}
      <path
        d="M -62 -120 Q -48 -65 -68 -24"
        fill="none"
        stroke={OFFICE_INK}
        strokeWidth={3.5}
        strokeLinecap="round"
      />

      {/* Desk Legs (Profile) */}
      <rect
        x={-98}
        y={-114}
        width={16}
        height={114}
        rx={4}
        fill={OFFICE_PALETTE.deskFrame}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.medium}
      />
      <rect
        x={10}
        y={-114}
        width={16}
        height={114}
        rx={4}
        fill={OFFICE_PALETTE.deskFrame}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.medium}
      />

      {/* PC Tower on floor under desk */}
      <rect
        x={-74}
        y={-88}
        width={48}
        height={86}
        rx={6}
        fill={OFFICE_PALETTE.monitorCase}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.medium}
      />
      <circle cx={-50} cy={-18} r={4} fill="#6be5ff" />

      {/* Profile Desktop */}
      <rect
        x={-112}
        y={-130}
        width={150}
        height={20}
        rx={6}
        fill={OFFICE_PALETTE.deskWood}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.medium}
      />

      {/* Side-Profile Monitor */}
      <g transform="translate(-72, -130)">
        {/* Stand */}
        <path
          d="M -18 0 L 14 0 L 8 -10 L -10 -10 L -14 -52 L -24 -52 Z"
          fill="#36414d"
          stroke={OFFICE_INK}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        {/* Monitor Back & Side Bezel */}
        <path
          d="M -22 -96 L -4 -98 L 6 -92 L 6 -28 L -4 -22 L -22 -24 Z"
          fill={OFFICE_PALETTE.monitorCase}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.medium}
          strokeLinejoin="round"
        />
        {/* Glowing screen strip visible from side */}
        <rect
          x={2}
          y={-88}
          width={5}
          height={56}
          rx={2}
          fill={OFFICE_PALETTE.monitorGlow}
          opacity={screenPulse}
        />
      </g>

      {/* Keyboard in profile */}
      <polygon
        points="-24,-130 16,-130 14,-137 -18,-134"
        fill="#dce2e8"
        stroke={OFFICE_INK}
        strokeWidth={2.5}
      />

      {/* Coffee Mug */}
      <g transform="translate(-38, -130)">
        <rect
          x={-8}
          y={-22}
          width={18}
          height={22}
          rx={4}
          fill="#f4b942"
          stroke={OFFICE_INK}
          strokeWidth={3}
        />
        <path
          d="M 10 -18 Q 16 -18 16 -11 Q 16 -5 10 -5"
          fill="none"
          stroke={OFFICE_INK}
          strokeWidth={2.5}
        />
      </g>

      {/* Side-View Ergonomic Chair */}
      <g transform="translate(76, 0)">
        {/* Five-star base */}
        <line x1={-36} y1={-4} x2={36} y2={-4} stroke={OFFICE_INK} strokeWidth={5} strokeLinecap="round" />
        <circle cx={-34} cy={-2} r={6} fill="#232830" stroke={OFFICE_INK} strokeWidth={2.5} />
        <circle cx={34} cy={-2} r={6} fill="#232830" stroke={OFFICE_INK} strokeWidth={2.5} />
        <rect x={-7} y={-58} width={14} height={54} fill="#36414d" stroke={OFFICE_INK} strokeWidth={3} />
        {/* Seat */}
        <rect
          x={-38}
          y={-76}
          width={76}
          height={20}
          rx={9}
          fill={OFFICE_PALETTE.chairFabric}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.medium}
        />
        {/* Curved Backrest */}
        <path
          d="M 24 -72 Q 42 -136 30 -200 L 14 -200 Q 24 -136 8 -72 Z"
          fill={OFFICE_PALETTE.chairFabric}
          stroke={OFFICE_INK}
          strokeWidth={OFFICE_STROKE.medium}
          strokeLinejoin="round"
        />
        {/* Side Armrest */}
        <path
          d="M -14 -76 L -14 -110 L 16 -110"
          fill="none"
          stroke={OFFICE_INK}
          strokeWidth={8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M -14 -110 L 16 -110"
          fill="none"
          stroke="#4a5562"
          strokeWidth={4}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
};

/**
 * Cartoon Soda Vending Machine with illuminated glass showcase, rows of cans,
 * LED selection keypad, and push-flap dispenser tray.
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
  const ledPulse = 0.55 + 0.45 * Math.sin(t * 4);
  const canColors = [
    ['#e84855', '#ff9f1c', '#2ec4b6', '#3a86ff'],
    ['#8ac926', '#ffca3a', '#ff595e', '#1982c4'],
    ['#ff9f1c', '#e84855', '#6a4c93', '#2ec4b6'],
  ];

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Floor shadow */}
      <ellipse cx={0} cy={4} rx={125} ry={14} fill="rgba(30, 22, 18, 0.18)" />

      {/* Feet */}
      <rect x={-96} y={-14} width={22} height={14} rx={3} fill="#232830" stroke={OFFICE_INK} strokeWidth={3} />
      <rect x={74} y={-14} width={22} height={14} rx={3} fill="#232830" stroke={OFFICE_INK} strokeWidth={3} />

      {/* Main Cabinet */}
      <rect
        x={-110}
        y={-445}
        width={220}
        height={434}
        rx={16}
        fill={OFFICE_PALETTE.vendingBody}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.heavy}
      />
      {/* Side shading */}
      <rect
        x={82}
        y={-440}
        width={24}
        height={424}
        rx={8}
        fill={OFFICE_PALETTE.vendingBodyDark}
      />

      {/* Top Illuminated Header */}
      <rect
        x={-94}
        y={-426}
        width={188}
        height={46}
        rx={8}
        fill={OFFICE_PALETTE.vendingTrim}
        stroke={OFFICE_INK}
        strokeWidth={4}
      />
      <text
        x={0}
        y={-395}
        textAnchor="middle"
        fill={OFFICE_PALETTE.vendingBodyDark}
        fontFamily="sans-serif"
        fontWeight={900}
        fontSize={24}
        letterSpacing={2}
      >
        FIZZ-CODE
      </text>

      {/* Glass Showcase Window */}
      <rect
        x={-92}
        y={-364}
        width={126}
        height={232}
        rx={8}
        fill="#1e2d3b"
        stroke={OFFICE_INK}
        strokeWidth={4}
      />
      {/* Glass interior glow */}
      <rect
        x={-88}
        y={-360}
        width={118}
        height={224}
        rx={5}
        fill={OFFICE_PALETTE.vendingGlass}
        opacity={0.16 + 0.04 * Math.sin(t * 2)}
      />

      {/* 3 Shelves of Soda Cans */}
      {canColors.map((row, rIdx) => {
        const shelfY = -302 + rIdx * 72;
        return (
          <g key={`shelf-${rIdx}`}>
            <rect x={-86} y={shelfY} width={114} height={7} fill="#9aa8b6" stroke={OFFICE_INK} strokeWidth={2} />
            {row.map((color, cIdx) => (
              <g key={`can-${rIdx}-${cIdx}`} transform={`translate(${-74 + cIdx * 27}, ${shelfY - 34})`}>
                <rect
                  x={0}
                  y={0}
                  width={18}
                  height={33}
                  rx={4}
                  fill={color}
                  stroke={OFFICE_INK}
                  strokeWidth={2.5}
                />
                <rect x={2} y={2} width={14} height={4} rx={1} fill="#e8edf2" />
                <rect x={4} y={12} width={10} height={8} rx={2} fill="rgba(255,255,255,0.45)" />
              </g>
            ))}
          </g>
        );
      })}

      {/* Diagonal Glass Reflection */}
      <polygon
        points="-82,-356 -48,-356 -82,-220"
        fill="#ffffff"
        opacity={0.22}
      />

      {/* Right Control Panel */}
      <rect
        x={44}
        y={-364}
        width={48}
        height={176}
        rx={6}
        fill="#232830"
        stroke={OFFICE_INK}
        strokeWidth={3.5}
      />
      {/* Digital LED Display */}
      <rect x={51} y={-352} width={34} height={22} rx={3} fill="#0e1a14" />
      <text
        x={68}
        y={-336}
        textAnchor="middle"
        fill="#4ef59b"
        fontFamily="monospace"
        fontWeight={700}
        fontSize={13}
        opacity={ledPulse}
      >
        1.50
      </text>
      {/* Selection Buttons */}
      {[0, 1, 2, 3].map((bIdx) => (
        <rect
          key={`btn-${bIdx}`}
          x={53}
          y={-316 + bIdx * 24}
          width={30}
          height={14}
          rx={3}
          fill={bIdx === 1 ? '#6be5ff' : '#dce2e8'}
          stroke={OFFICE_INK}
          strokeWidth={2}
        />
      ))}
      {/* Coin Slot */}
      <rect x={63} y={-212} width={10} height={18} rx={2} fill="#8b96a3" stroke={OFFICE_INK} strokeWidth={2} />

      {/* Push-Flap Dispenser Tray */}
      <rect
        x={-84}
        y={-110}
        width={168}
        height={66}
        rx={8}
        fill="#232830"
        stroke={OFFICE_INK}
        strokeWidth={4}
      />
      <rect x={-72} y={-98} width={144} height={42} rx={5} fill="#14181d" />
      <text
        x={0}
        y={-72}
        textAnchor="middle"
        fill="#9aa8b6"
        fontFamily="sans-serif"
        fontWeight={800}
        fontSize={16}
        letterSpacing={2}
      >
        PUSH
      </text>
    </g>
  );
};

/**
 * 19-inch Server Rack Cabinet with stacked server/switch units, ventilation,
 * and deterministic frame/fps-driven activity LEDs.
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
  const units = Array.from({length: 7});

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Floor shadow */}
      <ellipse cx={0} cy={4} rx={105} ry={12} fill="rgba(30, 22, 18, 0.18)" />

      {/* Outer Cabinet */}
      <rect
        x={-92}
        y={-440}
        width={184}
        height={440}
        rx={10}
        fill={OFFICE_PALETTE.rackBody}
        stroke={OFFICE_INK}
        strokeWidth={OFFICE_STROKE.heavy}
      />
      {/* Inner Bay */}
      <rect
        x={-76}
        y={-414}
        width={152}
        height={396}
        rx={4}
        fill={OFFICE_PALETTE.rackInner}
        stroke={OFFICE_INK}
        strokeWidth={3.5}
      />
      {/* Top Ventilation Strip */}
      <rect x={-64} y={-430} width={128} height={8} rx={3} fill="#43586b" />

      {/* Stacked Server & Switch Units */}
      {units.map((_, uIdx) => {
        const uy = -402 + uIdx * 54;
        const isSwitch = uIdx === 1 || uIdx === 4;

        return (
          <g key={`rack-u-${uIdx}`} transform={`translate(0, ${uy})`}>
            <rect
              x={-68}
              y={0}
              width={136}
              height={44}
              rx={4}
              fill={OFFICE_PALETTE.rackBay}
              stroke={OFFICE_INK}
              strokeWidth={3}
            />
            {/* Ventilation Grille / Drive Bays */}
            {isSwitch ? (
              <g>
                {Array.from({length: 6}).map((__, pIdx) => (
                  <rect
                    key={`port-${pIdx}`}
                    x={-56 + pIdx * 16}
                    y={14}
                    width={10}
                    height={14}
                    rx={1.5}
                    fill="#14181d"
                    stroke="#5a6878"
                    strokeWidth={1}
                  />
                ))}
              </g>
            ) : (
              <g>
                <rect x={-58} y={10} width={74} height={24} rx={2} fill="#1f262e" />
                {[0, 1, 2, 3].map((slot) => (
                  <line
                    key={`vent-${slot}`}
                    x1={-52 + slot * 18}
                    y1={14}
                    x2={-52 + slot * 18}
                    y2={30}
                    stroke="#43586b"
                    strokeWidth={2.5}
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
                    ? '#6be5ff'
                    : uIdx === 3
                      ? '#ff9f1c'
                      : '#4ef59b';
              return (
                <circle
                  key={`led-${ledIdx}`}
                  cx={32 + ledIdx * 12}
                  cy={22}
                  r={3.5}
                  fill={isOn ? ledColor : '#1d242b'}
                  opacity={isOn ? 1 : 0.6}
                />
              );
            })}
          </g>
        );
      })}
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
 * Full 1920x1080 cartoon IT office background stage with:
 * - Panoramic window & whiteboard
 * - 1 Server Rack (left)
 * - 2 Front-facing Workstations (left-center & center, reusing FrontWorkstationSVG)
 * - 1 Side-facing Workstation (right-center)
 * - 1 Soda Vending Machine (right)
 * - Wide, unobstructed foreground walkway for character movement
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
      {(layer === 'all' || layer === 'background') && (
        <g>
          {/* Back Wall */}
          <rect width={1920} height={floorTopY} fill={OFFICE_PALETTE.wallTop} />
          {/* Lower Wainscot Band */}
          <rect y={530} width={1920} height={floorTopY - 530} fill={OFFICE_PALETTE.wallLower} />
          <line x1={0} y1={530} x2={1920} y2={530} stroke="#c4cfd9" strokeWidth={5} />
          {/* Baseboard */}
          <rect
            y={floorTopY - 26}
            width={1920}
            height={26}
            fill={OFFICE_PALETTE.baseboard}
            stroke={OFFICE_INK}
            strokeWidth={4}
          />

          {/* Panoramic Office Window (Above Front Desks) */}
          <g transform="translate(360, 82)">
            <rect
              width={660}
              height={290}
              rx={14}
              fill="#bfe8ff"
              stroke={OFFICE_INK}
              strokeWidth={OFFICE_STROKE.heavy}
            />
            {/* Soft City Skyline Silhouette */}
            <g fill="#9ac9e8" opacity={0.75}>
              <rect x={30} y={130} width={86} height={156} />
              <rect x={134} y={92} width={104} height={194} />
              <rect x={260} y={145} width={78} height={141} />
              <rect x={358} y={78} width={118} height={208} />
              <rect x={498} y={118} width={120} height={168} />
            </g>
            {/* Sunbeams */}
            <polygon points="48,8 175,8 100,282 14,282" fill="#ffffff" opacity={0.28} />
            <polygon points="360,8 465,8 390,282 300,282" fill="#ffffff" opacity={0.22} />
            {/* Window Mullions */}
            <line x1={220} y1={0} x2={220} y2={290} stroke={OFFICE_INK} strokeWidth={6} />
            <line x1={440} y1={0} x2={440} y2={290} stroke={OFFICE_INK} strokeWidth={6} />
            <line x1={0} y1={195} x2={660} y2={195} stroke={OFFICE_INK} strokeWidth={6} />
          </g>

          {/* Tech Whiteboard (Above Side Desk) */}
          <g transform="translate(1135, 110)">
            <rect
              width={360}
              height={220}
              rx={10}
              fill="#ffffff"
              stroke="#6c7a89"
              strokeWidth={10}
            />
            <rect
              width={360}
              height={220}
              rx={10}
              fill="none"
              stroke={OFFICE_INK}
              strokeWidth={4}
            />
            {/* Simple Architecture Sketch */}
            <rect x={32} y={36} width={88} height={44} rx={6} fill="#e1f5fe" stroke="#2980b9" strokeWidth={3} />
            <rect x={156} y={36} width={88} height={44} rx={6} fill="#fff3e0" stroke="#e67e22" strokeWidth={3} />
            <line x1={120} y1={58} x2={156} y2={58} stroke={OFFICE_INK} strokeWidth={3} />
            <line x1={32} y1={115} x2={210} y2={115} stroke="#7f8c8d" strokeWidth={4} strokeLinecap="round" />
            <line x1={32} y1={140} x2={280} y2={140} stroke="#7f8c8d" strokeWidth={4} strokeLinecap="round" />
            <line x1={32} y1={165} x2={170} y2={165} stroke="#e86a24" strokeWidth={4} strokeLinecap="round" />
            {/* Marker Tray */}
            <rect x={80} y={214} width={200} height={12} rx={4} fill="#9aa8b6" stroke={OFFICE_INK} strokeWidth={3} />
          </g>

          {/* Continuous Office Floor */}
          <rect y={floorTopY} width={1920} height={1080 - floorTopY} fill={OFFICE_PALETTE.floorBase} />
          <line x1={0} y1={floorTopY} x2={1920} y2={floorTopY} stroke={OFFICE_INK} strokeWidth={6} />
          {/* Subtle Floor Planks / Perspective Lines */}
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
                stroke={OFFICE_PALETTE.floorPlank}
                strokeWidth={3.5}
              />
            );
          })}
          <line x1={0} y1={855} x2={1920} y2={855} stroke={OFFICE_PALETTE.floorPlank} strokeWidth={2.5} opacity={0.6} />
          <line x1={0} y1={965} x2={1920} y2={965} stroke={OFFICE_PALETTE.floorPlank} strokeWidth={2.5} opacity={0.6} />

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
            chairColor="#43586b"
            mugColor="#e86a24"
            screenMode="code"
            phaseOffset={0}
          />
          <FrontWorkstationSVG
            x={stops.deskFront2.propX}
            y={stops.deskFront2.propBaseY}
            frame={frame}
            fps={fps}
            chairColor="#545e34"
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
          <g transform="translate(52, 1020)">
            <ellipse cx={0} cy={6} rx={36} ry={9} fill="rgba(30, 22, 18, 0.16)" />
            <path
              d="M -26 -54 L 26 -54 L 20 0 L -20 0 Z"
              fill="#d96b38"
              stroke={OFFICE_INK}
              strokeWidth={4.5}
              strokeLinejoin="round"
            />
            <path
              d="M 0 -54 Q -36 -116 -18 -144 Q 6 -108 0 -54 Z"
              fill="#4f8a4b"
              stroke={OFFICE_INK}
              strokeWidth={4}
            />
            <path
              d="M 0 -54 Q 36 -122 22 -152 Q -8 -112 0 -54 Z"
              fill="#63a85d"
              stroke={OFFICE_INK}
              strokeWidth={4}
            />
          </g>
        </g>
      )}
    </svg>
  );
};
