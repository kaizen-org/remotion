import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';


function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function createSkinnedPlane(threeLib: typeof THREE, texture: THREE.Texture, skeleton: THREE.Skeleton, weightFn: (px: number, py: number) => number[], zIndex: number) {
  const geo = new THREE.PlaneGeometry(896, 1200, 56, 76);
  const pos = geo.attributes.position;
  const skinIndices = [];
  const skinWeights = [];

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wy = pos.getY(i);
    const px = wx + 448;
    const py = 600 - wy;
    const [i0, w0, i1, w1, i2, w2] = weightFn(px, py);
    skinIndices.push(i0, i1, i2, 0);
    skinWeights.push(w0, w1, w2, 0);
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.position.z = zIndex;
  mesh.add(skeleton.bones[0]);
  mesh.bind(skeleton);
  return mesh;
}

function buildTrogloditaRig(threeLib: typeof THREE, textures: Record<string, THREE.Texture>) {
  // Bone indices:
  // 0: root, 1: pelvis, 2: spine, 3: head,
  // 4: shoulderL, 5: elbowL,
  // 6: shoulderR, 7: elbowR,
  // 8: hipL, 9: kneeL, 10: ankleL,
  // 11: hipR, 12: kneeR, 13: ankleR
  const root = new THREE.Bone();
  const pelvis = new THREE.Bone(); pelvis.position.set(2, -75, 0); root.add(pelvis);
  const spine = new THREE.Bone(); spine.position.set(0, 120, 0); pelvis.add(spine);
  const head = new THREE.Bone(); head.position.set(5, 280, 0); spine.add(head);

  const shoulderL = new THREE.Bone(); shoulderL.position.set(-165, 220, 0); spine.add(shoulderL);
  const elbowL = new THREE.Bone(); elbowL.position.set(-70, -140, 0); shoulderL.add(elbowL);

  const shoulderR = new THREE.Bone(); shoulderR.position.set(155, 220, 0); spine.add(shoulderR);
  const elbowR = new THREE.Bone(); elbowR.position.set(65, -160, 0); shoulderR.add(elbowR);

  const hipL = new THREE.Bone(); hipL.position.set(-75, -5, 0); pelvis.add(hipL);
  const kneeL = new THREE.Bone(); kneeL.position.set(-7, -165, 0); hipL.add(kneeL);
  const ankleL = new THREE.Bone(); ankleL.position.set(-3, -155, 0); kneeL.add(ankleL);

  const hipR = new THREE.Bone(); hipR.position.set(85, -5, 0); pelvis.add(hipR);
  const kneeR = new THREE.Bone(); kneeR.position.set(30, -165, 0); hipR.add(kneeR);
  const ankleR = new THREE.Bone(); ankleR.position.set(15, -155, 0); kneeR.add(ankleR);

  const bones = [
    root, pelvis, spine, head,
    shoulderL, elbowL,
    shoulderR, elbowR,
    hipL, kneeL, ankleL,
    hipR, kneeR, ankleR
  ];
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  const legLeftMesh = createSkinnedPlane(THREE, textures.leg_left, skeleton, (px: number, py: number) => {
    const tKnee = smoothstep(775, 915, py);
    const tAnkle = smoothstep(935, 1035, py);
    const wHip = 1 - tKnee;
    const wKnee = tKnee * (1 - tAnkle);
    const wAnkle = tKnee * tAnkle;
    return [8, wHip, 9, wKnee, 10, wAnkle];
  }, 1);

  const legRightMesh = createSkinnedPlane(THREE, textures.leg_right, skeleton, (px: number, py: number) => {
    const tKnee = smoothstep(775, 915, py);
    const tAnkle = smoothstep(935, 1035, py);
    const wHip = 1 - tKnee;
    const wKnee = tKnee * (1 - tAnkle);
    const wAnkle = tKnee * tAnkle;
    return [11, wHip, 12, wKnee, 13, wAnkle];
  }, 2);

  const torsoMesh = createSkinnedPlane(THREE, textures.torso, skeleton, (px: number, py: number) => {
    const tSpine = 1 - smoothstep(500, 640, py);
    return [1, 1 - tSpine, 2, tSpine, 0, 0];
  }, 3);

  const armLeftMesh = createSkinnedPlane(THREE, textures.arm_left, skeleton, (px: number, py: number) => {
    const isCupOrHand = px >= 335 && py >= 365;
    const s = ((px - 325) * -110 + (py - 310) * 165) / (110 * 110 + 165 * 165);
    const tShoulder = isCupOrHand ? 1 : smoothstep(0.0, 0.45, s);
    const tElbow = isCupOrHand ? 1 : smoothstep(395, 465, py) * smoothstep(205, 295, px);
    return [2, 1 - tShoulder, 4, tShoulder * (1 - tElbow), 5, tShoulder * tElbow];
  }, 4);

  const armRightMesh = createSkinnedPlane(THREE, textures.arm_right, skeleton, (px: number, py: number) => {
    const s = ((px - 585) * 85 + (py - 310) * 175) / (85 * 85 + 175 * 175);
    const tShoulder = smoothstep(0.0, 0.45, s);
    const tElbow = smoothstep(440, 560, py);
    return [2, 1 - tShoulder, 6, tShoulder * (1 - tElbow), 7, tShoulder * tElbow];
  }, 5);

  const headMesh = createSkinnedPlane(THREE, textures.head, skeleton, () => [3, 1, 0, 0, 0, 0], 6);
  const mouthMesh = createSkinnedPlane(THREE, textures.mouth_open, skeleton, () => [3, 1, 0, 0, 0, 0], 7);
  mouthMesh.visible = false;

  const group = new THREE.Group();
  group.add(legLeftMesh, legRightMesh, torsoMesh, armLeftMesh, armRightMesh, headMesh, mouthMesh);
  return { group, bones, mouthMesh };
}

function clamp(v: number, min: number, max: number): number { return Math.max(min, Math.min(max, v)); }
function interp(f: number, inR: number[], outR: number[]): number {
  for (let i = 0; i < inR.length - 1; i++) {
    if (f <= inR[i + 1] || i === inR.length - 2) {
      const t = clamp((f - inR[i]) / (inR[i + 1] - inR[i]), 0, 1);
      return outR[i] + t * (outR[i + 1] - outR[i]);
    }
  }
  return outR[0];
}

interface TrogloditaRig { group: THREE.Group; bones: THREE.Bone[]; mouthMesh: THREE.SkinnedMesh; shadowMesh?: THREE.Mesh }
function applyPose(rig: TrogloditaRig, frame: number, fps: number, mode: string) {
  const { bones, mouthMesh, shadowMesh } = rig;
  const deg = Math.PI / 180;
  const t = frame / fps;
  const talkSpeed = 4.5;

  // Reset bones
  bones[0].position.set(0, 0, 0);
  bones[0].scale.set(1, 1, 1);
  bones.forEach((b: THREE.Bone) => { b.rotation.set(0, 0, 0); });

  let shS = 1, shOp = 0.25;

  if (mode === 'walk') {
    const wp = t * 1.6 * Math.PI * 2;
    const legLH = Math.sin(wp) * 16;
    const legRH = Math.sin(wp + Math.PI) * 16;
    const legLK = Math.max(0, -Math.cos(wp)) * 28;
    const legRK = -Math.max(0, -Math.cos(wp + Math.PI)) * 28;

    bones[0].position.y = Math.abs(Math.sin(wp)) * 12;
    bones[8].rotation.z = -legLH * deg;
    bones[9].rotation.z = -legLK * deg;
    bones[10].rotation.z = (legLH + legLK) * 0.4 * deg;

    bones[11].rotation.z = -legRH * deg;
    bones[12].rotation.z = -legRK * deg;
    bones[13].rotation.z = (legRH + legRK) * 0.4 * deg;

    bones[4].rotation.z = -Math.sin(wp + Math.PI) * 7 * deg;
    bones[5].rotation.z = Math.max(0, Math.sin(wp + Math.PI)) * 12 * deg;
    bones[6].rotation.z = -Math.sin(wp) * 14 * deg;
    bones[7].rotation.z = Math.max(0, Math.sin(wp)) * 22 * deg;
    bones[3].rotation.z = -Math.sin(t * talkSpeed * 1.3) * 2.2 * deg;
    shS = 1 - Math.abs(Math.sin(wp)) * 0.08;
  } else {
    // Saludar (0..74) + Agacharse con rodillas (68..84) + Salto (80..114) + Aterrizaje (114..136)
    const raiseS = interp(frame, [0, 14, 60, 74], [0, 68, 68, 0]);
    const raiseE = interp(frame, [0, 14, 60, 74], [0, 42, 42, 0]);
    const waveE = (frame >= 14 && frame <= 62) ? Math.sin(((frame - 14) / fps) * Math.PI * 4.5) * 22 : 0;

    const crouch = interp(frame, [68, 78, 84], [0, 1, 0]);
    const jp = interp(frame, [80, 114], [0, 1]);
    const jArc = (frame >= 80 && frame <= 114) ? 4 * jp * (1 - jp) : 0;
    const lp = clamp((frame - 114) / 22, 0, 1);
    const landSq = (frame >= 114 && frame <= 136) ? Math.sin(lp * Math.PI * 2) * (1 - lp) * 0.08 : 0;
    const landKn = (frame >= 114 && frame <= 136) ? Math.sin(lp * Math.PI) * (1 - lp) * 0.75 : 0;

    const bodyY = -crouch * 36 + jArc * 135 - landKn * 18;
    const stretch = jArc * 0.06;
    const sy = 1 - crouch * 0.04 + stretch - landSq * 0.5;
    const sx = 1 + crouch * 0.04 - stretch * 0.4 + landSq * 0.4;

    bones[0].position.y = bodyY;
    bones[0].scale.set(sx, sy, 1);

    const jArmR = interp(frame, [74, 86, 110, 126], [0, 82, 82, 0]);
    const jArmL = interp(frame, [74, 86, 110, 126], [0, -28, -28, 0]);

    // En Three.js +Z es antihorario (sube brazo derecho)
    bones[6].rotation.z = (raiseS + jArmR + crouch * 10) * deg;
    bones[7].rotation.z = (raiseE + waveE + jArc * 22) * deg;
    bones[4].rotation.z = (jArmL - crouch * 12) * deg;
    bones[5].rotation.z = (crouch * 18 + jArc * 20 - landKn * 14) * deg;

    // Rodillas y tobillos: muslo abre, rodilla flexiona, tobillo compensa para apoyar el pie
    const hipL = crouch * 16 + jArc * 12 + landKn * 12;
    const kneeL = -crouch * 30 - jArc * 32 - landKn * 22;
    const ankleL = crouch * 14 + landKn * 10;
    bones[8].rotation.z = hipL * deg;
    bones[9].rotation.z = kneeL * deg;
    bones[10].rotation.z = ankleL * deg;

    const hipR = -crouch * 16 - jArc * 12 - landKn * 12;
    const kneeR = crouch * 30 + jArc * 32 + landKn * 22;
    const ankleR = -crouch * 14 - landKn * 10;
    bones[11].rotation.z = hipR * deg;
    bones[12].rotation.z = kneeR * deg;
    bones[13].rotation.z = ankleR * deg;

    const tilt = interp(frame, [0, 14, 60, 72], [0, 6, 6, 0]);
    bones[3].rotation.z = (tilt + (frame < 70 ? Math.sin(t * talkSpeed * 1.3) * 2.2 : 0) + jArc * 5) * deg;

    shS = 1 + crouch * 0.06 - jArc * 0.45;
    shOp = 0.25 * (1 - jArc * 0.65);
  }

  const talkActive = (mode === 'walk' || frame < 72);
  const talkWave = talkActive ? Math.sin(t * talkSpeed * Math.PI * 2) : -1;
  mouthMesh.visible = talkActive && talkWave > 0;

  if (shadowMesh) {
    shadowMesh.scale.set(shS, shS * 0.14, 1);
    (shadowMesh.material as THREE.MeshBasicMaterial).opacity = shOp;
  }
}


interface TrogloditaThreeProps {
  mode?: 'waveAndJump' | 'walk';
  assetsBasePath?: string;
}

const TrogloditaScene: React.FC<TrogloditaThreeProps> = ({
  mode = 'waveAndJump',
  assetsBasePath = 'troglodita',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rigRef = useRef<any>(null);

  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const names = ['torso', 'head', 'mouth_open', 'arm_left', 'arm_right', 'leg_left', 'leg_right'];
    const map: Record<string, THREE.Texture> = {};
    for (const n of names) {
      const tex = loader.load(staticFile(`${assetsBasePath}/${n}.png`));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      map[n] = tex;
    }
    return map;
  }, [assetsBasePath]);

  const rig = useMemo(() => buildTrogloditaRig(THREE, textures), [textures]);

  useEffect(() => {
    rigRef.current = rig;
  }, [rig]);

  applyPose(rig, frame, fps, mode);

  return (
    <>
      <mesh position={[2, -532, 0]} scale={[1, 0.14, 1]}>
        <circleGeometry args={[280, 48]} />
        <meshBasicMaterial color="#3b2d23" transparent opacity={0.22} />
      </mesh>
      <primitive object={rig.group} />
    </>
  );
};

export const TrogloditaThree: React.FC<TrogloditaThreeProps> = (props) => {
  return (
    <ThreeCanvas
      width={896}
      height={1200}
      orthographic
      camera={{position: [0, 0, 20], left: -700, right: 700, top: 990, bottom: -885, near: 0.1, far: 100}}
    >
      <TrogloditaScene {...props} />
    </ThreeCanvas>
  );
};
