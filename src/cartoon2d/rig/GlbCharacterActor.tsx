import React, {useEffect, useMemo, useState} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader, type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {evaluateFaceState} from '../glb/faceController';
import {GlbMixerController} from '../glb/GlbMixerRunner';
import {evaluateClipTimeline} from '../glb/transitionState';
import {GlbActionName, GlbClipSegment} from '../glb/types';
import {RhubarbLipSyncData} from '../types';

export interface GlbCharacterActorProps {
  character?: 'troglodita' | 'informatico';
  /** Single-clip mode (overridden if `segments` is provided) */
  clip?: GlbActionName;
  /** Declarative timeline segments for deterministic cross-fade transitions */
  segments?: readonly GlbClipSegment[];
  /** Horizontal center position (px) in the parent composition */
  x?: number;
  /** Baseline Y coordinate (px) where the character's feet rest */
  groundY?: number;
  /** Uniform scale multiplier */
  scale?: number;
  /** Optional Rhubarb lip-sync data for mouth_A..F */
  lipsyncData?: RhubarbLipSyncData | null;
  /** Offset (seconds) for lipsync start */
  lipsyncStartOffsetSec?: number;
  /** Default cross-fade duration in seconds */
  defaultCrossFadeSec?: number;
}

const BASE_BOX_W = 920;
const BASE_BOX_H = 760;
const BASE_ZOOM = 335;
const CAM_Y = 1.02;
const FOOT_WORLD_Y = 0.04;

interface GlbActorContentProps {
  gltf: GLTF;
  segments: readonly GlbClipSegment[];
  lipsyncData?: RhubarbLipSyncData | null;
  lipsyncStartOffsetSec?: number;
  defaultCrossFadeSec: number;
  zoom: number;
}

const GlbActorContent: React.FC<GlbActorContentProps> = ({
  gltf,
  segments,
  lipsyncData,
  lipsyncStartOffsetSec = 0,
  defaultCrossFadeSec,
  zoom,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {camera} = useThree();

  const {clonedScene, controller} = useMemo(() => {
    const cloned = SkeletonUtils.clone(gltf.scene);
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.frustumCulled = false;
      }
    });
    const ctrl = new GlbMixerController(cloned, gltf.animations, 'front_idle', defaultCrossFadeSec);
    return {clonedScene: cloned, controller: ctrl};
  }, [gltf, defaultCrossFadeSec]);

  useEffect(() => {
    return () => controller.dispose();
  }, [controller]);

  const pose = useMemo(
    () => evaluateClipTimeline(frame, fps, segments, defaultCrossFadeSec),
    [frame, fps, segments, defaultCrossFadeSec],
  );

  const face = useMemo(
    () => evaluateFaceState(frame, fps, {lipsyncData, lipsyncStartOffsetSec}),
    [frame, fps, lipsyncData, lipsyncStartOffsetSec],
  );

  controller.applyEvaluatedPose(pose, face);

  useFrame(() => {
    if ((camera as THREE.OrthographicCamera).isOrthographicCamera) {
      const ortho = camera as THREE.OrthographicCamera;
      if (ortho.zoom !== zoom) {
        ortho.zoom = zoom;
        ortho.updateProjectionMatrix();
      }
    }
    controller.applyEvaluatedPose(pose, face);
  });

  return <primitive object={clonedScene} position={[0, -CAM_Y, 0]} />;
};

export const GlbCharacterActor: React.FC<GlbCharacterActorProps> = ({
  character = 'troglodita',
  clip = 'front_idle',
  segments,
  x = 960,
  groundY = 960,
  scale = 1,
  lipsyncData = null,
  lipsyncStartOffsetSec = 0,
  defaultCrossFadeSec = 0.2,
}) => {
  const frame = useCurrentFrame();
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [handle] = useState(() => delayRender(`Load GLB character ${character}`));

  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();
    loader.load(
      staticFile(`models/${character}_2d.glb`),
      (loaded) => {
        if (!cancelled) {
          setGltf(loaded);
          continueRender(handle);
        }
      },
      undefined,
      (err) => {
        console.error(`Failed to load models/${character}_2d.glb`, err);
        if (!cancelled) {
          continueRender(handle);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [character, handle]);

  const effectiveSegments = useMemo<readonly GlbClipSegment[]>(() => {
    if (segments && segments.length > 0) return segments;
    return [{action: clip, startFrame: 0, endFrame: Math.max(frame + 1, 10000)}];
  }, [segments, clip, frame]);

  const boxW = Math.round(BASE_BOX_W * scale);
  const boxH = Math.round(BASE_BOX_H * scale);
  const zoom = BASE_ZOOM * scale;
  const footOffsetPx = boxH / 2 + (CAM_Y - FOOT_WORLD_Y) * zoom;

  if (!gltf) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: x - boxW / 2,
        top: groundY - footOffsetPx,
        width: boxW,
        height: boxH,
        pointerEvents: 'none',
      }}
    >
      <ThreeCanvas
        orthographic
        width={boxW}
        height={boxH}
        camera={{position: [0, 0, 5], zoom, near: 0.1, far: 20}}
        gl={{alpha: true, antialias: true}}
        style={{width: boxW, height: boxH, background: 'transparent'}}
      >
        <GlbActorContent
          gltf={gltf}
          segments={effectiveSegments}
          lipsyncData={lipsyncData}
          lipsyncStartOffsetSec={lipsyncStartOffsetSec}
          defaultCrossFadeSec={defaultCrossFadeSec}
          zoom={zoom}
        />
      </ThreeCanvas>
    </div>
  );
};
