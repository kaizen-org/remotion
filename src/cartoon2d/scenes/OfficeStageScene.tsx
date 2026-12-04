import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {addLivingIdle, getWalkPose, isCharacterBlinking, POSES} from '../animation/kinematics';
import {OFFICE_STAGE_ANCHORS} from '../props/officeLayout';
import {OfficeBackground} from '../props/OfficeProps';
import {HybridCharacter} from '../rig/HybridCharacter';
import {RenderBackend} from '../types';

export interface OfficeStageSceneProps {
  /** Show Troglodita walking along the foreground corridor for scale/layout preview */
  previewWalk?: boolean;
  /** Overlay walkBaselineY, walkXRange, and named stop anchors for choreography */
  showGuides?: boolean;
  /** Character render backend ('svg' | 'blender') */
  backend?: RenderBackend;
}

/**
 * Reusable 1920x1080 @ 30fps IT Office Stage for Troglodita.
 * Separates background/furniture, character corridor, foreground accents, and optional choreography guides.
 */
export const OfficeStageScene: React.FC<OfficeStageSceneProps> = ({
  previewWalk = true,
  showGuides = false,
  backend = 'svg',
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const {walkBaselineY, walkXRange, stops} = OFFICE_STAGE_ANCHORS;
  const charScale = 0.84;

  // Deterministic preview walk across the full corridor
  const charX = previewWalk
    ? interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [walkXRange[0], walkXRange[1]], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : stops.deskFront2.standX;

  const pose = previewWalk ? getWalkPose(frame, fps, 1.85) : addLivingIdle(POSES.idle, frame, fps);
  const facing: 1 | -1 = previewWalk ? -1 : 1;

  // Align character horizontal center (300 * scale) and ground shadow (624 * scale) to anchors
  const charLeft = charX - 300 * charScale;
  const charTop = walkBaselineY - 624 * charScale;

  return (
    <AbsoluteFill style={{backgroundColor: '#1e1612', overflow: 'hidden'}}>
      {/* Layer 1: Office Background + Desks, Rack & Vending Machine */}
      <OfficeBackground frame={frame} fps={fps} layer="background" />

      {/* Layer 2: Character Corridor */}
      <div
        style={{
          position: 'absolute',
          left: charLeft,
          top: charTop,
        }}
      >
        <HybridCharacter
          backend={backend}
          blenderAction={previewWalk ? 'walk' : 'idle'}
          blenderFrameCount={24}
          pose={pose}
          expression="happy"
          mouthShape="X"
          isBlinking={isCharacterBlinking(frame, fps)}
          facing={facing}
          scale={charScale}
        />
      </div>

      {/* Layer 3: Foreground Accents */}
      <OfficeBackground frame={frame} fps={fps} layer="foreground" />

      {/* Layer 4: Optional Choreography Guides */}
      {showGuides && (
        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
        >
          {/* Walkable Corridor Line */}
          <line
            x1={walkXRange[0]}
            y1={walkBaselineY}
            x2={walkXRange[1]}
            y2={walkBaselineY}
            stroke="#e86a24"
            strokeWidth={4}
            strokeDasharray="14 10"
          />
          <text
            x={walkXRange[0]}
            y={walkBaselineY - 16}
            fill="#1e1612"
            fontFamily="monospace"
            fontWeight={700}
            fontSize={20}
          >
            walkBaselineY={walkBaselineY} | walkXRange=[{walkXRange[0]}, {walkXRange[1]}]
          </text>

          {/* Named Stop Anchors */}
          {Object.values(stops).map((stop) => (
            <g key={stop.id}>
              <line
                x1={stop.propX}
                y1={stop.propBaseY}
                x2={stop.standX}
                y2={stop.standY}
                stroke="#2980b9"
                strokeWidth={2.5}
                strokeDasharray="6 6"
              />
              <circle cx={stop.propX} cy={stop.propBaseY} r={8} fill="#2980b9" stroke="#ffffff" strokeWidth={2} />
              <circle cx={stop.standX} cy={stop.standY} r={10} fill="#e86a24" stroke="#ffffff" strokeWidth={2.5} />
              <rect
                x={stop.standX - 88}
                y={stop.standY + 18}
                width={176}
                height={28}
                rx={6}
                fill="rgba(30, 22, 18, 0.82)"
              />
              <text
                x={stop.standX}
                y={stop.standY + 37}
                textAnchor="middle"
                fill="#ffffff"
                fontFamily="monospace"
                fontWeight={700}
                fontSize={14}
              >
                {stop.id} ({stop.standX})
              </text>
            </g>
          ))}
        </svg>
      )}
    </AbsoluteFill>
  );
};
