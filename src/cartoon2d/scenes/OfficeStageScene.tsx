import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {OFFICE_STAGE_ANCHORS} from '../props/officeLayout';
import {OfficeBackground} from '../props/OfficeProps';
import {CharacterClipActor, CHARACTER_CLIPS, ReusableClipName} from '../rig/CharacterClipActor';

export type OfficePreviewCharacter = 'troglodita' | 'informatico' | 'both';

export interface OfficeStageSceneProps {
  /** Which illustrated CharacterClipActor(s) to preview on the stage */
  character?: OfficePreviewCharacter;
  /** Animate characters walking along the foreground corridor */
  previewWalk?: boolean;
  /** Overlay walkBaselineY, walkXRange, and named stop anchors for choreography */
  showGuides?: boolean;
}

/**
 * Reusable 1920x1080 @ 30fps IT Office Stage for Troglodita (troglodita_nobg)
 * and Informático using CharacterClipActor.
 */
export const OfficeStageScene: React.FC<OfficeStageSceneProps> = ({
  character = 'both',
  previewWalk = true,
  showGuides = false,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const {walkBaselineY, walkXRange, stops} = OFFICE_STAGE_ANCHORS;
  const charScale = 0.88;
  const maxFrame = Math.max(1, durationInFrames - 1);

  const trogX = previewWalk
    ? interpolate(frame, [0, maxFrame], [walkXRange[0], walkXRange[1]], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : stops.deskFront1.standX;

  const infoX = previewWalk
    ? interpolate(frame, [0, maxFrame], [walkXRange[1], walkXRange[0]], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : stops.deskSide.standX;

  const trogClip: ReusableClipName = previewWalk ? 'walk_right' : 'front_idle';
  const infoClip: ReusableClipName = previewWalk ? 'walk_left' : 'front_idle';

  const getActorPosition = (x: number, clip: ReusableClipName) => {
    const spec = CHARACTER_CLIPS[clip];
    const footOffset = clip === 'front_idle' ? 675 : 725;
    return {
      left: x - (spec.width / 2) * charScale,
      top: walkBaselineY - footOffset * charScale,
    };
  };

  const showTrog = character === 'troglodita' || character === 'both';
  const showInfo = character === 'informatico' || character === 'both';

  const trogPos = getActorPosition(trogX, trogClip);
  const infoPos = getActorPosition(infoX, infoClip);

  return (
    <AbsoluteFill style={{backgroundColor: '#1a120e', overflow: 'hidden'}}>
      {/* Layer 1: Office Background + Desks, Rack & Vending Machine */}
      <OfficeBackground frame={frame} fps={fps} layer="background" />

      {/* Layer 2: Character Corridor (Troglodita & Informático) */}
      {showTrog && (
        <>
          <div
            style={{
              position: 'absolute',
              left: trogX - 105 * charScale,
              top: walkBaselineY - 14,
              width: 210 * charScale,
              height: 30 * charScale,
              borderRadius: '50%',
              background: 'rgba(26, 18, 14, 0.22)',
            }}
          />
          <div style={{position: 'absolute', left: trogPos.left, top: trogPos.top}}>
            <CharacterClipActor character="troglodita" clip={trogClip} scale={charScale} />
          </div>
        </>
      )}

      {showInfo && (
        <>
          <div
            style={{
              position: 'absolute',
              left: infoX - 100 * charScale,
              top: walkBaselineY - 12,
              width: 200 * charScale,
              height: 28 * charScale,
              borderRadius: '50%',
              background: 'rgba(26, 18, 14, 0.20)',
            }}
          />
          <div style={{position: 'absolute', left: infoPos.left, top: infoPos.top + 4}}>
            <CharacterClipActor character="informatico" clip={infoClip} scale={charScale * 0.98} />
          </div>
        </>
      )}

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
            fill="#1a120e"
            fontFamily="monospace"
            fontWeight={700}
            fontSize={20}
          >
            walkBaselineY={walkBaselineY} | walkXRange=[{walkXRange[0]}, {walkXRange[1]}]
          </text>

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
                fill="rgba(26, 18, 14, 0.84)"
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
