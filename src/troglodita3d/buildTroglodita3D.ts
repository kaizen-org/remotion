import * as THREE from 'three';

export interface Troglodita3DTextures {
  torsoFront?: THREE.Texture;
  faceFront?: THREE.Texture;
  coffeeLabel?: THREE.Texture;
}

export interface Troglodita3DRig {
  root: THREE.Group;
  hips: THREE.Bone;
  bones: Record<string, THREE.Bone>;
}

function setShadow(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function makeMat(color: number, roughness = 0.72, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness});
}

/**
 * Builds a stylized 3D rigged Troglodita matching the character design
 * (olive bomber jacket, mammoth t-shirt, cargo shorts, chunky sneakers,
 * beard/hair, AirPods, iced coffee cup, smartphone & Apple Watch).
 * Standing height ~1.78m, feet resting on y = 0, facing +Z.
 */
export function buildTroglodita3D(textures: Troglodita3DTextures = {}): Troglodita3DRig {
  const root = new THREE.Group();
  root.name = 'TrogloditaRoot';

  // Materials
  const skinMat = makeMat(0xda9d7a, 0.72, 0.02);
  const hairMat = makeMat(0x3a2316, 0.88, 0.02);
  const hairHighlightMat = makeMat(0x4e301f, 0.85, 0.02);
  const jacketMat = makeMat(0x6d7743, 0.76, 0.04);
  const jacketRibMat = makeMat(0x4e562f, 0.84, 0.02);
  const orangeMat = makeMat(0xd96b27, 0.55, 0.08);
  const shirtMat = textures.torsoFront
    ? new THREE.MeshStandardMaterial({map: textures.torsoFront, roughness: 0.82, metalness: 0.02})
    : makeMat(0xf2e9d6, 0.82, 0.02);
  const shirtPlainMat = makeMat(0xf2e9d6, 0.82, 0.02);
  const pantsMat = makeMat(0x3a526b, 0.78, 0.04);
  const pantsDarkMat = makeMat(0x2c3f53, 0.82, 0.04);
  const sockMat = makeMat(0xefe6d5, 0.85, 0.02);
  const shoeWhiteMat = makeMat(0xf2efe9, 0.48, 0.06);
  const shoeOrangeMat = makeMat(0xdc6a26, 0.5, 0.05);
  const shoeBlueMat = makeMat(0x2d5b7c, 0.52, 0.05);
  const shoeSoleMat = makeMat(0x1f2b38, 0.75, 0.05);
  const airpodMat = makeMat(0xf7f8fa, 0.25, 0.1);
  const watchBandMat = makeMat(0x22262b, 0.65, 0.1);
  const watchScreenMat = makeMat(0x11151a, 0.15, 0.75);
  const phoneBodyMat = makeMat(0x222930, 0.3, 0.6);
  const phoneScreenMat = new THREE.MeshStandardMaterial({
    color: 0x89d6d8,
    emissive: 0x1e4d52,
    emissiveIntensity: 0.35,
    roughness: 0.15,
    metalness: 0.2,
  });
  const lidMat = new THREE.MeshStandardMaterial({
    color: 0xeaf0f2,
    roughness: 0.22,
    metalness: 0.05,
    transparent: true,
    opacity: 0.88,
  });
  const strawMat = makeMat(0x2e7d47, 0.4, 0.05);
  const coffeeMat = textures.coffeeLabel
    ? new THREE.MeshStandardMaterial({map: textures.coffeeLabel, roughness: 0.32, metalness: 0.05})
    : makeMat(0x52311c, 0.35, 0.05);

  // Skeleton bones (Mixamo-compatible names)
  const bones: Record<string, THREE.Bone> = {};
  const makeBone = (name: string, x: number, y: number, z: number, parent?: THREE.Bone) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    if (parent) parent.add(b);
    bones[name] = b;
    return b;
  };

  const hips = makeBone('Hips', 0, 0.92, 0);
  const spine = makeBone('Spine', 0, 0.11, 0, hips);
  const chest = makeBone('Chest', 0, 0.21, 0, spine);
  const neck = makeBone('Neck', 0, 0.23, 0, chest);
  const head = makeBone('Head', 0, 0.09, 0, neck);

  const leftShoulder = makeBone('LeftShoulder', 0.14, 0.16, 0, chest);
  const leftArm = makeBone('LeftArm', 0.14, -0.02, 0, leftShoulder);
  const leftForeArm = makeBone('LeftForeArm', 0, -0.25, 0, leftArm);
  const leftHand = makeBone('LeftHand', 0, -0.23, 0, leftForeArm);

  const rightShoulder = makeBone('RightShoulder', -0.14, 0.16, 0, chest);
  const rightArm = makeBone('RightArm', -0.14, -0.02, 0, rightShoulder);
  const rightForeArm = makeBone('RightForeArm', 0, -0.25, 0, rightArm);
  const rightHand = makeBone('RightHand', 0, -0.23, 0, rightForeArm);

  const leftUpLeg = makeBone('LeftUpLeg', 0.125, -0.03, 0, hips);
  const leftLeg = makeBone('LeftLeg', 0, -0.41, 0, leftUpLeg);
  const leftFoot = makeBone('LeftFoot', 0, -0.39, 0, leftLeg);
  const leftToeBase = makeBone('LeftToeBase', 0, -0.06, 0.12, leftFoot);

  const rightUpLeg = makeBone('RightUpLeg', -0.125, -0.03, 0, hips);
  const rightLeg = makeBone('RightLeg', 0, -0.41, 0, rightUpLeg);
  const rightFoot = makeBone('RightFoot', 0, -0.39, 0, rightLeg);
  const rightToeBase = makeBone('RightToeBase', 0, -0.06, 0.12, rightFoot);

  root.add(hips);

  // --- PELVIS / HIPS ---
  const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.235, 0.18, 18), pantsMat);
  pelvisMesh.scale.set(1.12, 1, 0.84);
  pelvisMesh.position.set(0, -0.01, 0);
  hips.add(pelvisMesh);

  // Waistband + fly detail
  const waistBand = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.045, 18), pantsDarkMat);
  waistBand.scale.set(1.13, 1, 0.85);
  waistBand.position.set(0, 0.065, 0);
  hips.add(waistBand);

  // --- SPINE & CHEST (T-shirt + Open Bomber Jacket) ---
  const bellyShirt = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.215, 0.24, 18), shirtPlainMat);
  bellyShirt.scale.set(1.08, 1, 0.82);
  bellyShirt.position.set(0, 0.10, 0);
  spine.add(bellyShirt);

  // Mammoth chest panel (front)
  const chestFront = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.28), shirtMat);
  chestFront.position.set(0, 0.06, 0.206);
  chest.add(chestFront);

  // Upper torso core
  const chestCore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.26, 18), shirtPlainMat);
  chestCore.scale.set(1.14, 1, 0.84);
  chestCore.position.set(0, 0.08, 0);
  chest.add(chestCore);

  // Bomber jacket back + sides
  const jacketBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.255, 0.46, 20, 1, false, Math.PI * 0.22, Math.PI * 1.56),
    jacketMat
  );
  jacketBack.scale.set(1.16, 1, 0.88);
  jacketBack.position.set(0, 0.19, 0);
  spine.add(jacketBack);

  // Left & Right front bomber panels
  for (const side of [1, -1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.12), jacketMat);
    panel.position.set(side * 0.215, 0.19, 0.135);
    panel.rotation.y = side * -0.25;
    spine.add(panel);

    // Orange zipper trim along inner edge
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.44, 0.02), orangeMat);
    zip.position.set(side * 0.145, 0.19, 0.205);
    spine.add(zip);

    // Diagonal orange pocket welt
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.095, 0.018), orangeMat);
    pocket.position.set(side * 0.225, 0.09, 0.202);
    pocket.rotation.z = side * 0.45;
    spine.add(pocket);

    // Ribbed bottom hem
    const hem = new THREE.Mesh(new THREE.BoxGeometry(0.144, 0.055, 0.125), jacketRibMat);
    hem.position.set(side * 0.215, -0.02, 0.135);
    hem.rotation.y = side * -0.25;
    spine.add(hem);
  }

  // Jacket ribbed back hem & collar
  const backHem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.258, 0.258, 0.06, 20, 1, false, Math.PI * 0.2, Math.PI * 1.6),
    jacketRibMat
  );
  backHem.scale.set(1.16, 1, 0.88);
  backHem.position.set(0, -0.02, 0);
  spine.add(backHem);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.032, 10, 22, Math.PI * 1.45),
    jacketRibMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.rotation.z = -Math.PI * 0.225;
  collar.position.set(0, 0.21, -0.01);
  chest.add(collar);

  // --- NECK & HEAD ---
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.12, 14), skinMat);
  neckMesh.position.set(0, 0.04, 0);
  neck.add(neckMesh);

  // Head cranium
  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.175, 24, 20), skinMat);
  headSphere.scale.set(0.95, 1.08, 1.0);
  headSphere.position.set(0, 0.13, 0.01);
  head.add(headSphere);

  // Face texture decal curved on front
  if (textures.faceFront) {
    const faceMat = new THREE.MeshStandardMaterial({
      map: textures.faceFront,
      roughness: 0.72,
      metalness: 0.02,
    });
    const facePatch = new THREE.Mesh(
      new THREE.SphereGeometry(0.177, 22, 18, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.22, Math.PI * 0.56),
      faceMat
    );
    facePatch.scale.set(0.95, 1.08, 1.0);
    facePatch.rotation.y = Math.PI / 2; // center patch on +Z
    facePatch.position.set(0, 0.13, 0.014);
    head.add(facePatch);
  }

  // Broad troglodita 3D nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), skinMat);
  nose.scale.set(1.25, 0.9, 1.05);
  nose.position.set(0, 0.115, 0.185);
  head.add(nose);

  // Ears + AirPods
  for (const side of [1, -1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), skinMat);
    ear.scale.set(0.55, 1.1, 0.8);
    ear.position.set(side * 0.165, 0.125, 0.0);
    head.add(ear);

    // AirPod stem & bud
    const podHead = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), airpodMat);
    podHead.position.set(side * 0.172, 0.122, 0.015);
    head.add(podHead);
    const podStem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.038, 8), airpodMat);
    podStem.position.set(side * 0.174, 0.098, 0.02);
    podStem.rotation.x = 0.2;
    head.add(podStem);
  }

  // Full 3D Beard (jaw + chin + mustache)
  const beardLower = new THREE.Mesh(new THREE.SphereGeometry(0.168, 18, 14), hairMat);
  beardLower.scale.set(0.98, 0.95, 0.96);
  beardLower.position.set(0, 0.035, 0.032);
  head.add(beardLower);

  const beardChin = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.14, 14), hairMat);
  beardChin.rotation.x = Math.PI;
  beardChin.position.set(0, -0.025, 0.065);
  head.add(beardChin);

  // Shaggy 3D Hair Crown + Spikes
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.178, 20, 16), hairMat);
  hairCap.scale.set(1.02, 0.88, 1.02);
  hairCap.position.set(0, 0.235, -0.04);
  head.add(hairCap);

  const spikeConfigs: Array<[number, number, number, number, number, number]> = [
    [0, 0.35, 0.01, 0.065, 0.14, -0.2],
    [0.08, 0.33, -0.01, 0.06, 0.13, -0.35],
    [-0.08, 0.33, -0.01, 0.06, 0.13, 0.35],
    [0.15, 0.26, -0.03, 0.06, 0.12, -0.8],
    [-0.15, 0.26, -0.03, 0.06, 0.12, 0.8],
    [0.0, 0.24, -0.18, 0.09, 0.15, -1.2],
    [0.11, 0.19, -0.16, 0.07, 0.14, -1.0],
    [-0.11, 0.19, -0.16, 0.07, 0.14, 1.0],
  ];
  spikeConfigs.forEach(([x, y, z, r, h, rz], idx) => {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, 8),
      idx % 2 === 0 ? hairMat : hairHighlightMat
    );
    spike.position.set(x, y, z);
    spike.rotation.z = rz;
    spike.rotation.x = z < -0.1 ? -0.9 : 0.15;
    head.add(spike);
  });

  // --- ARMS ---
  function buildArm(side: 1 | -1, shoulderBone: THREE.Bone, upperBone: THREE.Bone, foreBone: THREE.Bone, handBone: THREE.Bone) {
    // Shoulder cap
    const shCap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), jacketMat);
    shCap.position.set(side * 0.10, 0.0, 0);
    shoulderBone.add(shCap);

    // Upper sleeve
    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.25, 14), jacketMat);
    upperSleeve.position.set(0, -0.125, 0);
    upperBone.add(upperSleeve);

    // Sleeve pocket on LeftArm (+X)
    if (side === 1) {
      const armPocket = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.09, 0.065), jacketMat);
      armPocket.position.set(0.072, -0.11, 0);
      upperBone.add(armPocket);
      const armZip = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.075, 0.014), orangeMat);
      armZip.position.set(0.085, -0.11, 0.02);
      upperBone.add(armZip);
    }

    // Elbow joint + ribbed cuff + muscular forearm
    const elbowSphere = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), jacketMat);
    upperBone.add(elbowSphere);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.06, 14), jacketRibMat);
    cuff.position.set(0, -0.04, 0);
    foreBone.add(cuff);

    const foreMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.052, 0.19, 14), skinMat);
    foreMesh.position.set(0, -0.145, 0);
    foreBone.add(foreMesh);

    // Apple Watch on LeftForeArm (+X)
    if (side === 1) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.028, 14), watchBandMat);
      band.position.set(0, -0.20, 0);
      foreBone.add(band);
      const watchBody = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.042, 0.016), watchScreenMat);
      watchBody.position.set(0.048, -0.20, 0.01);
      watchBody.rotation.y = Math.PI / 2;
      foreBone.add(watchBody);
    }

    // Hand
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.055), skinMat);
    palm.position.set(0, -0.045, 0.01);
    handBone.add(palm);

    // Props in hands
    if (side === 1) {
      // LeftHand: Smartphone
      const phone = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.135, 0.07), phoneBodyMat);
      phone.position.set(0.018, -0.065, 0.042);
      phone.rotation.x = 0.25;
      handBone.add(phone);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.122), phoneScreenMat);
      screen.rotation.y = Math.PI / 2;
      screen.position.set(0.026, -0.065, 0.042);
      screen.rotation.x = 0.25;
      handBone.add(screen);
    } else {
      // RightHand: Iced Coffee Cup with Dome Lid & Green Straw
      const cupGroup = new THREE.Group();
      cupGroup.position.set(-0.015, -0.04, 0.055);
      cupGroup.rotation.x = 0.15;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.13, 16), coffeeMat);
      cupGroup.add(cup);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.005, 8, 18), lidMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.065;
      cupGroup.add(rim);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.047, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
      dome.position.y = 0.065;
      cupGroup.add(dome);
      const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.11, 8), strawMat);
      straw.position.set(0, 0.12, 0);
      cupGroup.add(straw);
      handBone.add(cupGroup);
    }
  }

  buildArm(1, leftShoulder, leftArm, leftForeArm, leftHand);
  buildArm(-1, rightShoulder, rightArm, rightForeArm, rightHand);

  // --- LEGS & SNEAKERS ---
  function buildLeg(side: 1 | -1, upLeg: THREE.Bone, leg: THREE.Bone, foot: THREE.Bone, toe: THREE.Bone) {
    // Thigh (cargo shorts)
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.098, 0.40, 16), pantsMat);
    thigh.position.set(0, -0.20, 0);
    upLeg.add(thigh);

    // Side cargo pocket
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.14, 0.115), pantsDarkMat);
    pocket.position.set(side * 0.105, -0.24, 0);
    upLeg.add(pocket);

    // Knee joint
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.096, 14, 12), pantsMat);
    knee.position.set(0, 0, 0);
    leg.add(knee);

    // Capri lower pant + ribbed cuff
    const capri = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.082, 0.19, 14), pantsMat);
    capri.position.set(0, -0.095, 0);
    leg.add(capri);

    const capriCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.080, 0.045, 14), pantsDarkMat);
    capriCuff.position.set(0, -0.195, 0);
    leg.add(capriCuff);

    // Ankle + ribbed sock
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.058, 0.15, 14), sockMat);
    sock.position.set(0, -0.295, 0);
    leg.add(sock);

    // Sneaker heel + midfoot (on Foot bone)
    const heel = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.105, 0.16), shoeWhiteMat);
    heel.position.set(0, -0.02, 0.02);
    foot.add(heel);

    const orangeAccent = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.055, 0.075), shoeOrangeMat);
    orangeAccent.position.set(0, -0.015, -0.01);
    foot.add(orangeAccent);

    const blueAccent = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.04, 0.065), shoeBlueMat);
    blueAccent.position.set(0, -0.038, 0.045);
    foot.add(blueAccent);

    const soleHeel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.17), shoeSoleMat);
    soleHeel.position.set(0, -0.084, 0.02);
    foot.add(soleHeel);

    // Sneaker tongue
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.07, 0.03), shoeOrangeMat);
    tongue.position.set(0, 0.035, 0.075);
    tongue.rotation.x = -0.35;
    foot.add(tongue);

    // Toe box (on ToeBase bone for realistic toe-off flex!)
    const toeBox = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.072, 0.115), shoeWhiteMat);
    toeBox.position.set(0, 0.008, 0.03);
    toe.add(toeBox);

    const toeCap = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.038, 0.055), shoeOrangeMat);
    toeCap.position.set(0, 0.002, 0.068);
    toe.add(toeCap);

    const soleToe = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.032, 0.122), shoeSoleMat);
    soleToe.position.set(0, -0.024, 0.032);
    toe.add(soleToe);
  }

  buildLeg(1, leftUpLeg, leftLeg, leftFoot, leftToeBase);
  buildLeg(-1, rightUpLeg, rightLeg, rightFoot, rightToeBase);

  setShadow(root, true, true);
  return {root, hips, bones};
}
