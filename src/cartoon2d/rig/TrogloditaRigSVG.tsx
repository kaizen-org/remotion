import React from 'react';
import {CharacterProps, Expression, MouthShape} from '../types';

const INK = '#1e1612';
const HAIR = '#4a2e1d';
const HAIR_DARK = '#341e12';
const SKIN = '#e09b72';
const SKIN_SHADE = '#c97e56';
const JACKET = '#6d7845';
const JACKET_DARK = '#545e34';
const JACKET_TRIM = '#e86a24';
const SHIRT = '#f4ead5';
const MAMMOTH = '#9e4b1c';
const PANTS = '#43586b';
const PANTS_DARK = '#304151';
const SHOE_WHITE = '#f7f4ee';
const SHOE_ORANGE = '#e86a24';
const SHOE_NAVY = '#25394d';

const renderMouth = (shape: MouthShape, expression: Expression) => {
  switch (shape) {
    case 'A': // M / B / P (pressed lips)
      return (
        <path
          d="M -16 4 Q 0 6 16 4"
          fill="none"
          stroke={INK}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      );
    case 'B': // slightly open teeth
      return (
        <g>
          <path
            d="M -17 1 Q 0 4 17 1 Q 15 11 0 11 Q -15 11 -17 1 Z"
            fill="#ffffff"
            stroke={INK}
            strokeWidth={3}
          />
        </g>
      );
    case 'C': // open smile / E
      return (
        <g>
          <path
            d="M -19 0 Q 0 3 19 0 Q 17 16 0 16 Q -17 16 -19 0 Z"
            fill="#6b1d24"
            stroke={INK}
            strokeWidth={3}
          />
          <path d="M -15 1 Q 0 3 15 1 L 13 6 Q 0 7 -13 6 Z" fill="#ffffff" />
          <ellipse cx={0} cy={13} rx={9} ry={3.5} fill="#d95b66" />
        </g>
      );
    case 'D': // wide open A/AH
      return (
        <g>
          <path
            d="M -20 -1 Q 0 2 20 -1 Q 19 22 0 22 Q -19 22 -20 -1 Z"
            fill="#6b1d24"
            stroke={INK}
            strokeWidth={3}
          />
          <path d="M -16 0 Q 0 2 16 0 L 14 6 Q 0 7 -14 6 Z" fill="#ffffff" />
          <ellipse cx={0} cy={17} rx={11} ry={5} fill="#d95b66" />
        </g>
      );
    case 'E': // rounded O
      return (
        <g>
          <ellipse cx={0} cy={8} rx={10} ry={11} fill="#6b1d24" stroke={INK} strokeWidth={3} />
          <ellipse cx={0} cy={14} rx={6} ry={3.5} fill="#d95b66" />
        </g>
      );
    case 'F': // F / V
      return (
        <g>
          <path
            d="M -15 2 Q 0 4 15 2 L 13 9 Q 0 10 -13 9 Z"
            fill="#ffffff"
            stroke={INK}
            strokeWidth={2.8}
          />
          <path
            d="M -12 10 Q 0 13 12 10"
            fill="none"
            stroke={SKIN_SHADE}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </g>
      );
    case 'X':
    default:
      if (expression === 'bliss' || expression === 'excited') {
        return (
          <path
            d="M -18 1 Q 0 14 18 1 Q 15 12 0 12 Q -15 12 -18 1 Z"
            fill="#ffffff"
            stroke={INK}
            strokeWidth={3}
          />
        );
      }
      if (expression === 'surprised') {
        return <ellipse cx={0} cy={7} rx={7} ry={8} fill="#6b1d24" stroke={INK} strokeWidth={3} />;
      }
      return (
        <path
          d="M -16 2 Q 0 11 16 2"
          fill="none"
          stroke={INK}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      );
  }
};

/**
 * Modular 2D SVG character rig built around a clean T-Pose hierarchy.
 * All joints use rounded overlapping caps so limbs bend cleanly without gaps.
 */
export const TrogloditaRigSVG: React.FC<CharacterProps> = ({
  pose,
  expression = 'happy',
  mouthShape = 'X',
  isBlinking = false,
  facing = 1,
  rightHandProp,
  leftHandProp,
  scale = 1,
}) => {
  const lookX = pose.eyeLookX ?? 0;
  const lookY = pose.eyeLookY ?? 0;

  const browLift =
    expression === 'excited' || expression === 'surprised'
      ? -7
      : expression === 'thinking'
        ? -3
        : 0;
  const browTilt = expression === 'thinking' ? 7 : expression === 'excited' ? -4 : 0;

  return (
    <svg
      width={600 * scale}
      height={660 * scale}
      viewBox="0 0 600 660"
      style={{overflow: 'visible'}}
    >
      {/* Ground contact shadow (stays grounded while character bounces) */}
      <ellipse
        cx={300}
        cy={624}
        rx={98 * (1 - Math.abs(pose.hipY) * 0.004)}
        ry={16}
        fill="rgba(30, 22, 18, 0.18)"
      />

      {/* Root group with facing flip & hip bounce */}
      <g
        transform={`translate(300, ${385 + pose.hipY}) scale(${facing * pose.scaleX}, ${pose.scaleY})`}
      >
        {/* ==================== BACK / LEGS ==================== */}
        {/* Right Leg (viewer's left) */}
        <g transform={`translate(-36, 28) rotate(${pose.rightThigh})`}>
          {/* Thigh */}
          <rect
            x={-28}
            y={-12}
            width={56}
            height={102}
            rx={24}
            fill={PANTS}
            stroke={INK}
            strokeWidth={4}
          />
          {/* Cargo pocket */}
          <rect
            x={-33}
            y={26}
            width={18}
            height={44}
            rx={6}
            fill={PANTS_DARK}
            stroke={INK}
            strokeWidth={3.5}
          />
          {/* Knee -> Shin */}
          <g transform={`translate(0, 82) rotate(${pose.rightShin})`}>
            <rect
              x={-24}
              y={-14}
              width={48}
              height={92}
              rx={20}
              fill={PANTS}
              stroke={INK}
              strokeWidth={4}
            />
            {/* Cuff */}
            <rect
              x={-21}
              y={66}
              width={42}
              height={16}
              rx={6}
              fill={PANTS_DARK}
              stroke={INK}
              strokeWidth={3.5}
            />
            {/* Sock */}
            <rect
              x={-15}
              y={80}
              width={30}
              height={22}
              fill={SHIRT}
              stroke={INK}
              strokeWidth={3.5}
            />
            {/* Chunky Sneaker */}
            <g transform="translate(0, 100)">
              <path
                d="M -26 4 Q -30 -10 -10 -14 L 18 -14 Q 36 -8 40 12 Q 40 24 22 25 L -22 25 Q -32 22 -26 4 Z"
                fill={SHOE_WHITE}
                stroke={INK}
                strokeWidth={4}
              />
              <path
                d="M -24 14 Q 0 20 38 12 L 36 22 Q 0 28 -26 22 Z"
                fill={SHOE_NAVY}
                stroke={INK}
                strokeWidth={3.5}
              />
              <path
                d="M -12 -12 L 10 -12 L 18 4 L -16 4 Z"
                fill={SHOE_ORANGE}
                stroke={INK}
                strokeWidth={3}
              />
              <line x1={-4} y1={-6} x2={8} y2={-6} stroke="#fff" strokeWidth={3} strokeLinecap="round" />
              <line x1={-6} y1={0} x2={10} y2={0} stroke="#fff" strokeWidth={3} strokeLinecap="round" />
            </g>
          </g>
        </g>

        {/* Left Leg (viewer's right) */}
        <g transform={`translate(36, 28) rotate(${pose.leftThigh})`}>
          <rect
            x={-28}
            y={-12}
            width={56}
            height={102}
            rx={24}
            fill={PANTS}
            stroke={INK}
            strokeWidth={4}
          />
          <rect
            x={15}
            y={26}
            width={18}
            height={44}
            rx={6}
            fill={PANTS_DARK}
            stroke={INK}
            strokeWidth={3.5}
          />
          <g transform={`translate(0, 82) rotate(${pose.leftShin})`}>
            <rect
              x={-24}
              y={-14}
              width={48}
              height={92}
              rx={20}
              fill={PANTS}
              stroke={INK}
              strokeWidth={4}
            />
            <rect
              x={-21}
              y={66}
              width={42}
              height={16}
              rx={6}
              fill={PANTS_DARK}
              stroke={INK}
              strokeWidth={3.5}
            />
            <rect
              x={-15}
              y={80}
              width={30}
              height={22}
              fill={SHIRT}
              stroke={INK}
              strokeWidth={3.5}
            />
            <g transform="translate(0, 100)">
              <path
                d="M -26 4 Q -30 -10 -10 -14 L 18 -14 Q 36 -8 40 12 Q 40 24 22 25 L -22 25 Q -32 22 -26 4 Z"
                fill={SHOE_WHITE}
                stroke={INK}
                strokeWidth={4}
              />
              <path
                d="M -24 14 Q 0 20 38 12 L 36 22 Q 0 28 -26 22 Z"
                fill={SHOE_NAVY}
                stroke={INK}
                strokeWidth={3.5}
              />
              <path
                d="M -12 -12 L 10 -12 L 18 4 L -16 4 Z"
                fill={SHOE_ORANGE}
                stroke={INK}
                strokeWidth={3}
              />
              <line x1={-4} y1={-6} x2={8} y2={-6} stroke="#fff" strokeWidth={3} strokeLinecap="round" />
              <line x1={-6} y1={0} x2={10} y2={0} stroke="#fff" strokeWidth={3} strokeLinecap="round" />
            </g>
          </g>
        </g>

        {/* Pelvis / Waistband */}
        <path
          d="M -68 6 L 68 6 L 64 46 Q 0 56 -64 46 Z"
          fill={PANTS}
          stroke={INK}
          strokeWidth={4}
        />

        {/* ==================== UPPER BODY (TORSO PIVOT) ==================== */}
        <g transform={`rotate(${pose.torsoAngle})`}>
          {/* ---- LEFT ARM (viewer's right, extends +X in T-Pose) ---- */}
          <g transform={`translate(76, -138) rotate(${pose.leftUpperArm})`}>
            {/* Shoulder + Upper Sleeve */}
            <rect
              x={-22}
              y={-28}
              width={108}
              height={56}
              rx={26}
              fill={JACKET}
              stroke={INK}
              strokeWidth={4}
            />
            {/* Bomber Sleeve Pocket with Orange Zip */}
            <rect
              x={22}
              y={-22}
              width={36}
              height={22}
              rx={5}
              fill={JACKET_DARK}
              stroke={INK}
              strokeWidth={3}
            />
            <line x1={26} y1={-12} x2={54} y2={-12} stroke={JACKET_TRIM} strokeWidth={4} strokeLinecap="round" />
            {/* Ribbed Sleeve Cuff */}
            <rect
              x={72}
              y={-26}
              width={18}
              height={52}
              rx={6}
              fill={JACKET_DARK}
              stroke={INK}
              strokeWidth={3.5}
            />

            {/* Elbow -> Forearm -> Hand */}
            <g transform={`translate(84, 0) rotate(${pose.leftForearm})`}>
              {/* Hairy Forearm */}
              <rect
                x={-14}
                y={-20}
                width={86}
                height={40}
                rx={18}
                fill={SKIN}
                stroke={INK}
                strokeWidth={4}
              />
              {/* Forearm hair strokes */}
              <path d="M 8 -14 L 14 -6 M 20 -15 L 25 -7 M 32 -14 L 36 -7 M 14 8 L 19 14 M 28 8 L 32 14" stroke={HAIR_DARK} strokeWidth={2} strokeLinecap="round" />
              {/* Black Smartwatch */}
              <rect x={44} y={-23} width={16} height={46} rx={5} fill="#2a2d34" stroke={INK} strokeWidth={3} />
              <rect x={47} y={-14} width={10} height={28} rx={3} fill="#14181f" stroke="#5b6878" strokeWidth={1.5} />
              {/* Cartoon Hand */}
              <g transform="translate(78, 0)">
                <path
                  d="M -10 -16 Q 10 -20 26 -10 Q 32 -4 26 2 Q 30 8 22 14 Q 10 22 -10 16 Z"
                  fill={SKIN}
                  stroke={INK}
                  strokeWidth={4}
                />
                {/* Thumb */}
                <path
                  d="M -2 12 Q 8 24 18 20 Q 22 15 12 10"
                  fill={SKIN}
                  stroke={INK}
                  strokeWidth={3.5}
                />
                {/* Attachable Left Hand Prop Slot */}
                {leftHandProp && <g transform="translate(10, 0)">{leftHandProp}</g>}
              </g>
            </g>
          </g>

          {/* ---- TORSO (Cream T-Shirt + Open Olive Bomber Jacket) ---- */}
          <g>
            {/* Cream T-Shirt Base */}
            <path
              d="M -72 -162 Q 0 -178 72 -162 L 68 14 Q 0 22 -68 14 Z"
              fill={SHIRT}
              stroke={INK}
              strokeWidth={4}
            />
            {/* Cute Mammoth Print on T-Shirt */}
            <g transform="translate(0, -82) scale(0.95)">
              <ellipse cx={6} cy={4} rx={24} ry={17} fill={MAMMOTH} stroke={INK} strokeWidth={2.5} />
              <circle cx={-14} cy={-4} r={13} fill={MAMMOTH} stroke={INK} strokeWidth={2.5} />
              <rect x={-10} y={14} width={9} height={18} rx={3} fill={MAMMOTH} stroke={INK} strokeWidth={2.2} />
              <rect x={14} y={14} width={9} height={18} rx={3} fill={MAMMOTH} stroke={INK} strokeWidth={2.2} />
              {/* Trunk */}
              <path d="M -25 -2 Q -36 12 -26 22" fill="none" stroke={MAMMOTH} strokeWidth={7} strokeLinecap="round" />
              <path d="M -25 -2 Q -36 12 -26 22" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
              {/* Tusk */}
              <path d="M -20 4 Q -36 8 -34 -8" fill="none" stroke="#fff9eb" strokeWidth={4.5} strokeLinecap="round" />
              <circle cx={-18} cy={-7} r={2} fill={INK} />
            </g>

            {/* Left Jacket Panel (viewer's left) */}
            <path
              d="M -38 -166 L -84 -152 Q -96 -70 -84 10 L -38 14 Z"
              fill={JACKET}
              stroke={INK}
              strokeWidth={4}
            />
            {/* Orange zipper trim left */}
            <line x1={-38} y1={-164} x2={-38} y2={12} stroke={JACKET_TRIM} strokeWidth={6} />
            {/* Pocket left */}
            <path d="M -76 -48 L -58 -24" stroke={JACKET_TRIM} strokeWidth={7} strokeLinecap="round" />
            <path d="M -76 -48 L -58 -24" stroke={INK} strokeWidth={2} strokeLinecap="round" />

            {/* Right Jacket Panel (viewer's right) */}
            <path
              d="M 38 -166 L 84 -152 Q 96 -70 84 10 L 38 14 Z"
              fill={JACKET}
              stroke={INK}
              strokeWidth={4}
            />
            {/* Orange zipper trim right */}
            <line x1={38} y1={-164} x2={38} y2={12} stroke={JACKET_TRIM} strokeWidth={6} />
            {/* Pocket right */}
            <path d="M 76 -48 L 58 -24" stroke={JACKET_TRIM} strokeWidth={7} strokeLinecap="round" />
            <path d="M 76 -48 L 58 -24" stroke={INK} strokeWidth={2} strokeLinecap="round" />

            {/* Jacket Bottom Ribbing */}
            <rect x={-84} y={2} width={48} height={15} rx={5} fill={JACKET_DARK} stroke={INK} strokeWidth={3.5} />
            <rect x={36} y={2} width={48} height={15} rx={5} fill={JACKET_DARK} stroke={INK} strokeWidth={3.5} />

            {/* Bomber Collar */}
            <path
              d="M -42 -166 Q 0 -142 42 -166 L 34 -182 Q 0 -164 -34 -182 Z"
              fill={JACKET_DARK}
              stroke={INK}
              strokeWidth={3.5}
            />
          </g>

          {/* ---- HEAD & NECK (HEAD PIVOT) ---- */}
          <g transform={`translate(0, -172) rotate(${pose.headAngle})`}>
            {/* Neck */}
            <rect x={-26} y={-24} width={52} height={36} rx={14} fill={SKIN_SHADE} stroke={INK} strokeWidth={4} />

            {/* Shaggy Back Hair */}
            <path
              d="M -56 -56 L -74 -44 L -62 -32 L -76 -16 L -54 -14 L -60 4 L 60 4 L 54 -14 L 76 -16 L 62 -32 L 74 -44 L 56 -56 L 66 -80 L 42 -84 L 44 -106 L 16 -96 L 2 -114 L -14 -96 L -40 -106 L -38 -84 L -64 -78 Z"
              fill={HAIR}
              stroke={INK}
              strokeWidth={4}
              strokeLinejoin="round"
            />

            {/* Ears + White Wireless Earbuds (AirPods) */}
            <circle cx={-50} cy={-44} r={13} fill={SKIN} stroke={INK} strokeWidth={3.5} />
            <rect x={-55} y={-44} width={7} height={19} rx={3.5} fill="#ffffff" stroke={INK} strokeWidth={2.5} />
            <circle cx={50} cy={-44} r={13} fill={SKIN} stroke={INK} strokeWidth={3.5} />
            <rect x={48} y={-44} width={7} height={19} rx={3.5} fill="#ffffff" stroke={INK} strokeWidth={2.5} />

            {/* Face Base */}
            <rect
              x={-48}
              y={-88}
              width={96}
              height={96}
              rx={42}
              fill={SKIN}
              stroke={INK}
              strokeWidth={4}
            />

            {/* Full Shaggy Caveman Beard */}
            <path
              d="M -50 -40 Q -52 14 0 22 Q 52 14 50 -40 Q 34 -24 18 -34 Q 0 -42 -18 -34 Q -34 -24 -50 -40 Z"
              fill={HAIR}
              stroke={INK}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            {/* Chin skin patch inside beard for expressive mouth */}
            <ellipse cx={0} cy={-16} rx={24} ry={16} fill={SKIN} />

            {/* Mustache */}
            <path
              d="M -30 -26 Q -14 -38 0 -30 Q 14 -38 30 -26 Q 16 -18 0 -22 Q -16 -18 -30 -26 Z"
              fill={HAIR_DARK}
              stroke={INK}
              strokeWidth={3}
            />

            {/* Dynamic Lip-Sync Mouth */}
            <g transform="translate(0, -22)">{renderMouth(mouthShape, expression)}</g>

            {/* Cartoon Bulbous Nose */}
            <path
              d="M -12 -46 Q 0 -34 12 -46 Q 16 -36 0 -34 Q -16 -36 -12 -46 Z"
              fill={SKIN_SHADE}
              stroke={INK}
              strokeWidth={3}
            />
            <ellipse cx={0} cy={-45} rx={11} ry={8} fill={SKIN} stroke={INK} strokeWidth={3} />

            {/* Eyes */}
            <g transform="translate(0, -58)">
              {isBlinking || expression === 'bliss' ? (
                <>
                  <path
                    d={expression === 'bliss' ? 'M -28 2 Q -18 -8 -8 2' : 'M -28 0 Q -18 5 -8 0'}
                    fill="none"
                    stroke={INK}
                    strokeWidth={4}
                    strokeLinecap="round"
                  />
                  <path
                    d={expression === 'bliss' ? 'M 8 2 Q 18 -8 28 2' : 'M 8 0 Q 18 5 28 0'}
                    fill="none"
                    stroke={INK}
                    strokeWidth={4}
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <>
                  {/* Left Eye */}
                  <ellipse cx={-18} cy={0} rx={11} ry={12} fill="#ffffff" stroke={INK} strokeWidth={3.2} />
                  <circle cx={-18 + lookX * 0.6} cy={lookY * 0.5} r={5} fill={INK} />
                  <circle cx={-16 + lookX * 0.6} cy={-2 + lookY * 0.5} r={2} fill="#ffffff" />
                  {/* Right Eye */}
                  <ellipse cx={18} cy={0} rx={11} ry={12} fill="#ffffff" stroke={INK} strokeWidth={3.2} />
                  <circle cx={18 + lookX * 0.6} cy={lookY * 0.5} r={5} fill={INK} />
                  <circle cx={20 + lookX * 0.6} cy={-2 + lookY * 0.5} r={2} fill="#ffffff" />
                </>
              )}
            </g>

            {/* Thick Caveman Eyebrows */}
            <g transform={`translate(0, ${-74 + browLift})`}>
              <path
                d="M -36 2 Q -18 -8 -3 0"
                fill="none"
                stroke={INK}
                strokeWidth={9}
                strokeLinecap="round"
                transform={`rotate(${browTilt}, -18, 0)`}
              />
              <path
                d="M 3 0 Q 18 -8 36 2"
                fill="none"
                stroke={INK}
                strokeWidth={9}
                strokeLinecap="round"
                transform={`rotate(${-browTilt}, 18, 0)`}
              />
            </g>

            {/* Front Hair Bangs */}
            <path
              d="M -48 -78 Q -24 -102 4 -90 Q 28 -102 48 -78 Q 22 -86 0 -80 Q -22 -86 -48 -78 Z"
              fill={HAIR}
              stroke={INK}
              strokeWidth={3.5}
            />
          </g>

          {/* ---- RIGHT ARM (viewer's left, extends -X in T-Pose, rendered in front for reaching across) ---- */}
          <g transform={`translate(-76, -138) rotate(${pose.rightUpperArm})`}>
            {/* Shoulder + Upper Sleeve */}
            <rect
              x={-86}
              y={-28}
              width={108}
              height={56}
              rx={26}
              fill={JACKET}
              stroke={INK}
              strokeWidth={4}
            />
            {/* Ribbed Sleeve Cuff */}
            <rect
              x={-90}
              y={-26}
              width={18}
              height={52}
              rx={6}
              fill={JACKET_DARK}
              stroke={INK}
              strokeWidth={3.5}
            />

            {/* Elbow -> Forearm -> Hand */}
            <g transform={`translate(-84, 0) rotate(${pose.rightForearm})`}>
              {/* Hairy Forearm */}
              <rect
                x={-72}
                y={-20}
                width={86}
                height={40}
                rx={18}
                fill={SKIN}
                stroke={INK}
                strokeWidth={4}
              />
              <path d="M -10 -14 L -16 -6 M -24 -15 L -29 -7 M -38 -14 L -42 -7 M -18 8 L -23 14 M -34 8 L -38 14" stroke={HAIR_DARK} strokeWidth={2} strokeLinecap="round" />
              {/* Cartoon Hand */}
              <g transform="translate(-78, 0)">
                {/* Attachable Right Hand Prop Slot (behind fingers, gripped by thumb) */}
                {rightHandProp && <g transform="translate(-10, 0)">{rightHandProp}</g>}
                <path
                  d="M 10 -16 Q -10 -20 -26 -10 Q -32 -4 -26 2 Q -30 8 -22 14 Q -10 22 10 16 Z"
                  fill={SKIN}
                  stroke={INK}
                  strokeWidth={4}
                />
                <path
                  d="M 2 12 Q -8 24 -18 20 Q -22 15 -12 10"
                  fill={SKIN}
                  stroke={INK}
                  strokeWidth={3.5}
                />
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
};
