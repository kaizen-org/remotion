import * as THREE from 'three';

const DEG = Math.PI / 180;

function sampleCurve(p: number, keys: Array<[number, number]>): number {
  const phase = ((p % 1) + 1) % 1;
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (phase >= t0 && phase <= t1) {
      const u = (phase - t0) / (t1 - t0);
      // Smooth hermite interpolation
      const s = u * u * (3 - 2 * u);
      return v0 + (v1 - v0) * s;
    }
  }
  return keys[0][1];
}

function buildQuatTrack(
  boneName: string,
  times: number[],
  eulerFn: (tNorm: number) => [number, number, number]
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  const euler = new THREE.Euler(0, 0, 0, 'XYZ');
  const quat = new THREE.Quaternion();
  const dur = times[times.length - 1] || 1;
  for (const t of times) {
    const [rx, ry, rz] = eulerFn(t / dur);
    euler.set(rx * DEG, ry * DEG, rz * DEG, 'XYZ');
    quat.setFromEuler(euler);
    values.push(quat.x, quat.y, quat.z, quat.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
}

function buildPosTrack(
  boneName: string,
  times: number[],
  posFn: (tNorm: number) => [number, number, number]
): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  const dur = times[times.length - 1] || 1;
  for (const t of times) {
    const [x, y, z] = posFn(t / dur);
    values.push(x, y, z);
  }
  return new THREE.VectorKeyframeTrack(`${boneName}.position`, times, values);
}

function makeTimes(steps: number, duration: number): number[] {
  const arr: number[] = [];
  for (let i = 0; i <= steps; i++) {
    arr.push((i / steps) * duration);
  }
  return arr;
}

export function createIdleClip(): THREE.AnimationClip {
  const duration = 2.4;
  const times = makeTimes(24, duration);
  const tracks: THREE.KeyframeTrack[] = [
    buildPosTrack('Hips', times, (u) => {
      const b = Math.sin(u * Math.PI * 2);
      return [0, 0.91 + b * 0.008, 0];
    }),
    buildQuatTrack('Hips', times, (u) => [0, 4 + Math.sin(u * Math.PI * 2) * 1.2, 0]),
    buildQuatTrack('Spine', times, (u) => [2 + Math.sin(u * Math.PI * 2) * 0.8, -2, 0]),
    buildQuatTrack('Chest', times, (u) => [1.5 + Math.sin(u * Math.PI * 2) * 1.2, -2, 0]),
    buildQuatTrack('Head', times, (u) => [-2 - Math.sin(u * Math.PI * 2) * 0.8, 0, 0]),

    // Athletic stance: left foot slightly forward, right slightly back
    buildQuatTrack('LeftUpLeg', times, () => [-7, 0, 2]),
    buildQuatTrack('LeftLeg', times, () => [13, 0, 0]),
    buildQuatTrack('LeftFoot', times, () => [-6, 0, -2]),
    buildQuatTrack('LeftToeBase', times, () => [0, 0, 0]),

    buildQuatTrack('RightUpLeg', times, () => [8, 0, -2]),
    buildQuatTrack('RightLeg', times, () => [11, 0, 0]),
    buildQuatTrack('RightFoot', times, () => [-14, 0, 2]),
    buildQuatTrack('RightToeBase', times, () => [0, 0, 0]),

    // Relaxed arms
    buildQuatTrack('LeftArm', times, (u) => [3 + Math.sin(u * Math.PI * 2) * 1.2, 0, 8]),
    buildQuatTrack('LeftForeArm', times, () => [-22, 0, 0]),
    buildQuatTrack('RightArm', times, (u) => [-10 + Math.sin(u * Math.PI * 2) * 1.0, 0, -8]),
    buildQuatTrack('RightForeArm', times, () => [-46, 0, 0]),
  ];
  return new THREE.AnimationClip('Idle', duration, tracks);
}

export function createWalkClip(): THREE.AnimationClip {
  const duration = 1.0;
  const times = makeTimes(28, duration);

  // Biomechanical walk curves (phase 0 = heel strike)
  const hipPitchKeys: Array<[number, number]> = [
    [0.0, -27],
    [0.12, -17],
    [0.25, 0],
    [0.42, 18],
    [0.54, 15],
    [0.72, -15],
    [0.88, -29],
    [1.0, -27],
  ];
  const kneeKeys: Array<[number, number]> = [
    [0.0, 6],
    [0.12, 16],
    [0.25, 6],
    [0.42, 9],
    [0.54, 34],
    [0.72, 56],
    [0.88, 12],
    [1.0, 6],
  ];
  const ankleKeys: Array<[number, number]> = [
    [0.0, -11],
    [0.12, 3],
    [0.25, 0],
    [0.42, 15],
    [0.54, 21],
    [0.72, -5],
    [0.88, -10],
    [1.0, -11],
  ];
  const toeKeys: Array<[number, number]> = [
    [0.0, 0],
    [0.32, 0],
    [0.45, -24],
    [0.56, -12],
    [0.68, 0],
    [1.0, 0],
  ];

  const tracks: THREE.KeyframeTrack[] = [
    buildPosTrack('Hips', times, (u) => {
      const bob = -Math.cos(u * Math.PI * 4) * 0.022;
      const sway = Math.sin(u * Math.PI * 2) * 0.022;
      return [sway, 0.905 + bob, 0];
    }),
    buildQuatTrack('Hips', times, (u) => [
      0,
      Math.cos(u * Math.PI * 2) * 5.0,
      Math.sin(u * Math.PI * 2) * 2.6,
    ]),
    buildQuatTrack('Spine', times, (u) => [
      3.5,
      -Math.cos(u * Math.PI * 2) * 3.0,
      -Math.sin(u * Math.PI * 2) * 1.4,
    ]),
    buildQuatTrack('Chest', times, (u) => [
      2.5,
      -Math.cos(u * Math.PI * 2) * 2.5,
      0,
    ]),
    buildQuatTrack('Head', times, (u) => [
      -5.0 + Math.cos(u * Math.PI * 4) * 0.8,
      Math.cos(u * Math.PI * 2) * 1.2,
      0,
    ]),

    // Left Leg (phase u)
    buildQuatTrack('LeftUpLeg', times, (u) => [sampleCurve(u, hipPitchKeys), 0, 2]),
    buildQuatTrack('LeftLeg', times, (u) => [sampleCurve(u, kneeKeys), 0, 0]),
    buildQuatTrack('LeftFoot', times, (u) => [sampleCurve(u, ankleKeys), 0, -2]),
    buildQuatTrack('LeftToeBase', times, (u) => [sampleCurve(u, toeKeys), 0, 0]),

    // Right Leg (phase u + 0.5)
    buildQuatTrack('RightUpLeg', times, (u) => [sampleCurve(u + 0.5, hipPitchKeys), 0, -2]),
    buildQuatTrack('RightLeg', times, (u) => [sampleCurve(u + 0.5, kneeKeys), 0, 0]),
    buildQuatTrack('RightFoot', times, (u) => [sampleCurve(u + 0.5, ankleKeys), 0, 2]),
    buildQuatTrack('RightToeBase', times, (u) => [sampleCurve(u + 0.5, toeKeys), 0, 0]),

    // Left Arm (counter-swing to Left Leg -> in phase with Right Leg)
    buildQuatTrack('LeftArm', times, (u) => [
      Math.cos(u * Math.PI * 2) * 20,
      0,
      7,
    ]),
    buildQuatTrack('LeftForeArm', times, (u) => [
      -22 - Math.max(0, -Math.cos(u * Math.PI * 2)) * 12,
      0,
      0,
    ]),

    // Right Arm (holding coffee cup: counter-swing, slightly steadier elbow)
    buildQuatTrack('RightArm', times, (u) => [
      -10 - Math.cos(u * Math.PI * 2) * 14,
      0,
      -7,
    ]),
    buildQuatTrack('RightForeArm', times, (u) => [
      -42 - Math.max(0, Math.cos(u * Math.PI * 2)) * 8,
      0,
      0,
    ]),
  ];

  return new THREE.AnimationClip('Walk', duration, tracks);
}

export function createRunClip(): THREE.AnimationClip {
  const duration = 0.64;
  const times = makeTimes(28, duration);

  const hipPitchKeys: Array<[number, number]> = [
    [0.0, -40],
    [0.14, -22],
    [0.26, 4],
    [0.42, 28],
    [0.56, 18],
    [0.74, -22],
    [0.9, -42],
    [1.0, -40],
  ];
  const kneeKeys: Array<[number, number]> = [
    [0.0, 12],
    [0.14, 28],
    [0.26, 18],
    [0.42, 14],
    [0.56, 56],
    [0.74, 82],
    [0.9, 24],
    [1.0, 12],
  ];
  const ankleKeys: Array<[number, number]> = [
    [0.0, -14],
    [0.14, 4],
    [0.42, 24],
    [0.56, 26],
    [0.74, -8],
    [1.0, -14],
  ];
  const toeKeys: Array<[number, number]> = [
    [0.0, 0],
    [0.32, 0],
    [0.45, -28],
    [0.6, 0],
    [1.0, 0],
  ];

  const tracks: THREE.KeyframeTrack[] = [
    buildPosTrack('Hips', times, (u) => {
      const bob = -Math.cos(u * Math.PI * 4) * 0.048;
      const sway = Math.sin(u * Math.PI * 2) * 0.025;
      return [sway, 0.89 + bob, 0];
    }),
    buildQuatTrack('Hips', times, (u) => [
      4,
      Math.cos(u * Math.PI * 2) * 7.5,
      Math.sin(u * Math.PI * 2) * 3.2,
    ]),
    buildQuatTrack('Spine', times, (u) => [
      7,
      -Math.cos(u * Math.PI * 2) * 5.0,
      0,
    ]),
    buildQuatTrack('Chest', times, (u) => [
      5,
      -Math.cos(u * Math.PI * 2) * 4.0,
      0,
    ]),
    buildQuatTrack('Head', times, () => [-12, 0, 0]),

    buildQuatTrack('LeftUpLeg', times, (u) => [sampleCurve(u, hipPitchKeys), 0, 2]),
    buildQuatTrack('LeftLeg', times, (u) => [sampleCurve(u, kneeKeys), 0, 0]),
    buildQuatTrack('LeftFoot', times, (u) => [sampleCurve(u, ankleKeys), 0, -2]),
    buildQuatTrack('LeftToeBase', times, (u) => [sampleCurve(u, toeKeys), 0, 0]),

    buildQuatTrack('RightUpLeg', times, (u) => [sampleCurve(u + 0.5, hipPitchKeys), 0, -2]),
    buildQuatTrack('RightLeg', times, (u) => [sampleCurve(u + 0.5, kneeKeys), 0, 0]),
    buildQuatTrack('RightFoot', times, (u) => [sampleCurve(u + 0.5, ankleKeys), 0, 2]),
    buildQuatTrack('RightToeBase', times, (u) => [sampleCurve(u + 0.5, toeKeys), 0, 0]),

    buildQuatTrack('LeftArm', times, (u) => [Math.cos(u * Math.PI * 2) * 38, 0, 9]),
    buildQuatTrack('LeftForeArm', times, () => [-72, 0, 0]),

    buildQuatTrack('RightArm', times, (u) => [-12 - Math.cos(u * Math.PI * 2) * 30, 0, -9]),
    buildQuatTrack('RightForeArm', times, () => [-76, 0, 0]),
  ];

  return new THREE.AnimationClip('Run', duration, tracks);
}
