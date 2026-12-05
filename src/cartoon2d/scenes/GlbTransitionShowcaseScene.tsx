import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import vozLipsync from '../animation/voz_lipsync.json';
import {GlbClipSegment} from '../glb/types';
import {OFFICE_STAGE_ANCHORS} from '../props/officeLayout';
import {OfficeBackground} from '../props/OfficeProps';
import {GlbCharacterActor} from '../rig/GlbCharacterActor';
import {RhubarbLipSyncData} from '../types';

export interface GlbTransitionShowcaseProps {
  character?: 'troglodita' | 'informatico';
}

const SEGMENTS: readonly GlbClipSegment[] = [
  {action: 'walk_right', startFrame: 0, endFrame: 60, crossFadeSec: 0.25},
  {action: 'front_idle', startFrame: 60, endFrame: 90, crossFadeSec: 0.25},
  {action: 'front_talk', startFrame: 90, endFrame: 210, crossFadeSec: 0.2},
  {action: 'walk_left', startFrame: 210, endFrame: 270, crossFadeSec: 0.25},
];

/**
 * 1920x1080 @ 30fps showcase demonstrating unified 2D GLB character transitions:
 * walk_right -> smooth cross-fade to front_idle -> front_talk with Rhubarb lip-sync -> walk_left.
 */
export const GlbTransitionShowcaseScene: React.FC<GlbTransitionShowcaseProps> = ({
  character = 'troglodita',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {walkBaselineY} = OFFICE_STAGE_ANCHORS;

  const x = useMemo(() => {
    if (frame < 60) {
      return interpolate(frame, [0, 60], [320, 960], {
        easing: Easing.out(Easing.cubic),
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
    }
    if (frame < 210) {
      return 960;
    }
    return interpolate(frame, [210, 270], [960, 260], {
      easing: Easing.in(Easing.cubic),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  }, [frame]);

  return (
    <AbsoluteFill style={{backgroundColor: '#1a120e', overflow: 'hidden'}}>
      <OfficeBackground frame={frame} fps={fps} layer="background" />

      <GlbCharacterActor
        character={character}
        segments={SEGMENTS}
        x={x}
        groundY={walkBaselineY}
        scale={0.88}
        lipsyncData={vozLipsync as RhubarbLipSyncData}
        lipsyncStartOffsetSec={90 / fps}
        defaultCrossFadeSec={0.22}
      />

      <OfficeBackground frame={frame} fps={fps} layer="foreground" />
    </AbsoluteFill>
  );
};
