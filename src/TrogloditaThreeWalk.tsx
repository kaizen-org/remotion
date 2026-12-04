import React, {useEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {GLTFLoader, type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';

const WALK_VELOCITY = 1.8;
const RUN_VELOCITY = 5.0;
const FLOOR_SIZE = 50;
const FLOOR_REPEAT = 16;
const FLOOR_DECALE = (FLOOR_SIZE / FLOOR_REPEAT) * 4; // 12.5

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function sampleMotionState(t: number, walkOnly: boolean) {
  if (walkOnly) {
    return {idleW: 0, walkW: 1, runW: 0, speed: WALK_VELOCITY};
  }
  const toWalk = smoothstep(0.7, 1.2, t);
  const toRun = smoothstep(4.2, 4.7, t);
  const backToWalk = smoothstep(6.0, 6.5, t);

  const idleW = 1 - toWalk;
  const runW = toRun * (1 - backToWalk);
  const walkW = Math.max(0, toWalk - runW);
  const speed = walkW * WALK_VELOCITY + runW * RUN_VELOCITY;
  return {idleW, walkW, runW, speed};
}

function integrateDistance(t: number, walkOnly: boolean): number {
  const steps = Math.max(1, Math.ceil(t * 60));
  const dt = t / steps;
  let dist = 0;
  for (let i = 0; i < steps; i++) {
    const s = sampleMotionState((i + 0.5) * dt, walkOnly);
    dist += s.speed * dt;
  }
  return dist;
}

const WalkSceneContent: React.FC<{walkOnly?: boolean; gltf: GLTF}> = ({walkOnly = false, gltf}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {scene, camera} = useThree();
  const t = frame / fps;

  const assets = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const loadTex = (file: string, srgb = true) => {
      const tex = loader.load(staticFile(`troglodita3d/${file}`));
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return tex;
    };

    const floorDiff = loadTex('checker_diffuse.png', true);
    floorDiff.wrapS = THREE.RepeatWrapping;
    floorDiff.wrapT = THREE.RepeatWrapping;
    floorDiff.repeat.set(FLOOR_REPEAT, FLOOR_REPEAT);

    const floorNorm = loadTex('checker_normal.png', false);
    floorNorm.wrapS = THREE.RepeatWrapping;
    floorNorm.wrapT = THREE.RepeatWrapping;
    floorNorm.repeat.set(FLOOR_REPEAT, FLOOR_REPEAT);

    const model = gltf.scene;
    model.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    const mixer = new THREE.AnimationMixer(model);
    const findClip = (name: string) =>
      gltf.animations.find((c) => c.name === name) ?? gltf.animations[0];

    const idleAction = mixer.clipAction(findClip('Idle'));
    const walkAction = mixer.clipAction(findClip('Walk'));
    const runAction = mixer.clipAction(findClip('Run'));

    idleAction.play();
    walkAction.play();
    runAction.play();

    return {model, mixer, idleAction, walkAction, runAction, floorDiff, floorNorm};
  }, [gltf]);

  useEffect(() => {
    scene.background = new THREE.Color(0x5e5d5d);
    scene.fog = new THREE.Fog(0x5e5d5d, 2, 22);
  }, [scene]);

  const {idleW, walkW, runW} = sampleMotionState(t, walkOnly);
  const posZ = integrateDistance(t, walkOnly);

  assets.idleAction.setEffectiveWeight(idleW);
  assets.walkAction.setEffectiveWeight(walkW);
  assets.runAction.setEffectiveWeight(runW);

  const walkDur = assets.walkAction.getClip().duration;
  const runDur = assets.runAction.getClip().duration;
  if (runW > 0.01 && walkW > 0.01) {
    assets.runAction.timeScale = walkDur / runDur;
  } else {
    assets.walkAction.timeScale = 1;
    assets.runAction.timeScale = 1;
  }

  assets.mixer.setTime(t);

  const floorZ = Math.floor(posZ / FLOOR_DECALE) * FLOOR_DECALE;
  camera.position.set(-2.15, 1.85, posZ + 3.75);
  camera.lookAt(0, 0.98, posZ);

  return (
    <>
      <hemisphereLight args={[0xfff5e4, 0x3b3b45, 1.45]} />

      <group position={[0, 0, posZ]}>
        <primitive object={assets.model} />
        <directionalLight
          position={[-2, 5, 3]}
          intensity={2.8}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={12}
          shadow-camera-left={-2.5}
          shadow-camera-right={2.5}
          shadow-camera-top={2.5}
          shadow-camera-bottom={-2.5}
        />
      </group>

      <group position={[1.1, 0.1, 2.2]}>
        <mesh>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshStandardMaterial color={0x000000} emissive={0xffffee} emissiveIntensity={3} />
        </mesh>
        <pointLight color={0xffee88} intensity={2.5} distance={14} decay={2} castShadow />
      </group>

      <mesh position={[0, 0, floorZ]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
        <meshStandardMaterial
          map={assets.floorDiff}
          normalMap={assets.floorNorm}
          normalScale={new THREE.Vector2(0.5, 0.5)}
          color={0x404040}
          roughness={0.85}
          depthWrite={false}
        />
      </mesh>
    </>
  );
};

export const TrogloditaThreeWalk: React.FC<{walkOnly?: boolean}> = ({walkOnly = false}) => {
  const {width, height} = useVideoConfig();
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [handle] = useState(() => delayRender('Loading troglodita_rigged.glb'));

  useEffect(() => {
    const loader = new GLTFLoader();
    loader.load(
      staticFile('troglodita3d/troglodita_rigged.glb'),
      (loaded) => {
        setGltf(loaded);
        continueRender(handle);
      },
      undefined,
      (err) => {
        console.error('Failed to load troglodita_rigged.glb', err);
        continueRender(handle);
      }
    );
  }, [handle]);

  if (!gltf) return null;

  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      camera={{fov: 45, near: 0.1, far: 100, position: [-2.15, 1.85, 3.75]}}
    >
      <WalkSceneContent walkOnly={walkOnly} gltf={gltf} />
    </ThreeCanvas>
  );
};
