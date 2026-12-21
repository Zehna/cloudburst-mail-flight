/**
 * Living Coastal Landmarks & Archipelago Wildlife (v7.5) — 100% procedural Three.js r175.
 * Deterministic simTime-driven animations (never Date.now()) for:
 *  - Smoking volcanic island caldera peak on the scenic horizon
 *  - Layered basalt cliff waterfall with scrolling GLSL foam & churning splash mist
 *  - Whitewashed coastal windmill with wind-speed-coupled lattice sails
 *  - Wooden harbor cargo jib crane, swinging mail net, market stall & dusk lantern
 *  - Articulated 9-bird coastal seagull flock soaring over Beacon Bluff
 *  - 3-dolphin lagoon pod leaping in parabolic arcs with expanding water splash rings
 */
import * as THREE from '../vendor/three.module.min.js';
import { createSoftParticleTexture } from './textures.js';
import { createWaterfallFlowMaterial } from './shaders.js';

/**
 * Landmark 01: Sculpted Volcanic Island Peak with 8 rising wind-drifted smoke plumes.
 */
export function buildVolcanoPeakAndSmoke(preset) {
  const root = new THREE.Group();
  root.name = 'VolcanoHorizonPeak';

  // Layered basalt caldera cone with organic radial ridges
  const coneG = new THREE.CylinderGeometry(36, 215, 195, 16, 5);
  const pos = coneG.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const hNorm = (vy + 97.5) / 195;
    const ridge =
      Math.sin(ang * 5.0 + 0.4) * 0.13 +
      Math.cos(ang * 8.0 - 1.1) * 0.07 +
      Math.sin(hNorm * 7.0 + ang * 2.0) * 0.04;
    const radialScale = 1.0 + ridge * (1.15 - hNorm * 0.55);
    const craterDip = hNorm > 0.94 ? -12.0 * Math.abs(Math.sin(ang * 3.0)) : 0;
    pos.setXYZ(i, vx * radialScale, vy + craterDip, vz * radialScale);
  }
  coneG.computeVertexNormals();

  // Subtle vertex-color elevation gradient: coastal emerald base -> warm basalt -> dusty caldera
  const vCount = pos.count;
  const colArr = new Float32Array(vCount * 3);
  const cBase = new THREE.Color('#476b53').lerp(new THREE.Color(preset.fogColor), 0.28);
  const cMid = new THREE.Color('#66564a').lerp(new THREE.Color(preset.fogColor), 0.34);
  const cRim = new THREE.Color('#806658').lerp(new THREE.Color(preset.fogColor), 0.25);
  const tmpC = new THREE.Color();
  for (let i = 0; i < vCount; i++) {
    const hNorm = Math.max(0, Math.min(1, (pos.getY(i) + 97.5) / 195));
    if (hNorm < 0.32) tmpC.copy(cBase).lerp(cMid, hNorm / 0.32);
    else tmpC.copy(cMid).lerp(cRim, (hNorm - 0.32) / 0.68);
    colArr[i * 3] = tmpC.r;
    colArr[i * 3 + 1] = tmpC.g;
    colArr[i * 3 + 2] = tmpC.b;
  }
  coneG.setAttribute('color', new THREE.BufferAttribute(colArr, 3));

  const volcanoMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
    flatShading: true,
    envMapIntensity: 0.18,
  });
  const mainCone = new THREE.Mesh(coneG, volcanoMat);
  mainCone.position.y = 84;
  root.add(mainCone);

  // Flanking shoulder ridge so silhouette reads as a natural volcanic island massif
  const shoulderG = new THREE.CylinderGeometry(24, 140, 108, 12, 3);
  const sPos = shoulderG.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const vx = sPos.getX(i);
    const vz = sPos.getZ(i);
    const a = Math.atan2(vz, vx);
    const w = 1 + Math.sin(a * 4.0 + 1.2) * 0.16;
    sPos.setX(i, vx * w);
    sPos.setZ(i, vz * w);
  }
  shoulderG.computeVertexNormals();
  const shoulderMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5a6b62').lerp(new THREE.Color(preset.fogColor), 0.38),
    roughness: 0.96,
    metalness: 0.0,
    flatShading: true,
    envMapIntensity: 0.16,
  });
  const shoulder = new THREE.Mesh(shoulderG, shoulderMat);
  shoulder.position.set(-148, 42, 32);
  shoulder.scale.set(1.25, 1.0, 0.85);
  root.add(shoulder);

  // East & Southeast rugged volcanic flank buttresses so peak reads as a layered caldera massif
  const buttressE = new THREE.Mesh(shoulderG, shoulderMat);
  buttressE.position.set(128, 36, 48);
  buttressE.scale.set(1.05, 0.88, 0.92);
  buttressE.rotation.y = 1.4;
  root.add(buttressE);
  const buttressNE = new THREE.Mesh(shoulderG, shoulderMat);
  buttressNE.position.set(58, 52, -108);
  buttressNE.scale.set(0.85, 0.72, 0.78);
  buttressNE.rotation.y = 2.6;
  root.add(buttressNE);

  // Subtle warm magma glow seated deep inside the caldera rim
  const craterGlow = new THREE.Mesh(
    new THREE.CircleGeometry(30, 14),
    new THREE.MeshBasicMaterial({ color: '#ff8a42', transparent: true, opacity: 0.44 })
  );
  craterGlow.rotation.x = -Math.PI * 0.5;
  craterGlow.position.y = 176;
  root.add(craterGlow);

  // 8 animated volcanic smoke puffs rising & drifting downwind deterministically
  const puffG = new THREE.IcosahedronGeometry(1, 1);
  const smokeTint = new THREE.Color('#d8cfc7').lerp(new THREE.Color(preset.sunGlow), 0.32);
  const smokePuffs = [];
  for (let i = 0; i < 8; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: smokeTint,
      roughness: 0.98,
      metalness: 0.0,
      flatShading: true,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      envMapIntensity: 0.15,
    });
    const puff = new THREE.Mesh(puffG, mat);
    root.add(puff);
    smokePuffs.push({ mesh: puff, phase: i / 8, seed: i * 1.91 });
  }

  function update(simTime, windDirX = 0.85, windDirZ = 0.32) {
    craterGlow.material.opacity = 0.38 + Math.sin(simTime * 2.1) * 0.10;
    for (const p of smokePuffs) {
      const cycle = (simTime * 0.055 + p.phase) % 1.0;
      const rise = cycle * 155;
      const drift = Math.pow(cycle, 1.35) * 185;
      const sway = Math.sin(simTime * 0.5 + p.seed) * (8 + cycle * 16);
      p.mesh.position.set(
        windDirX * drift + sway,
        178 + rise,
        windDirZ * drift + Math.cos(simTime * 0.4 + p.seed) * 10
      );
      const rad = 16 + cycle * 44;
      p.mesh.scale.set(rad * 1.18, rad * 0.78, rad);
      p.mesh.rotation.y = simTime * 0.15 + p.seed;
      const fadeIn = Math.min(1, cycle / 0.14);
      const fadeOut = Math.max(0, 1 - Math.max(0, (cycle - 0.58) / 0.42));
      p.mesh.material.opacity = fadeIn * fadeOut * 0.56;
    }
  }

  return { group: root, update };
}

/**
 * Landmark 02: Layered Basalt Cliff Waterfall with GLSL scrolling water & 5 animated splash mist puffs.
 */
export function buildCliffWaterfallAndMist(mats) {
  const root = new THREE.Group();
  root.name = 'CliffWaterfall';

  // Flanking dark basalt rock chute ledges framing the cascade
  const ledgeG = new THREE.DodecahedronGeometry(1, 0);
  const ledgeSpecs = [
    [-5.8, 12.5, 0.5, 4.2, 11.5, 3.8],
    [5.8, 12.0, 0.8, 4.4, 11.0, 3.8],
    [-4.8, 3.2, 2.4, 3.8, 4.2, 3.5],
    [5.0, 3.0, 2.6, 4.0, 4.0, 3.6],
  ];
  for (const [x, y, z, sx, sy, sz] of ledgeSpecs) {
    const rock = new THREE.Mesh(ledgeG, mats.cliff);
    rock.position.set(x, y, z);
    rock.scale.set(sx, sy, sz);
    rock.receiveShadow = true;
    root.add(rock);
  }

  // Curved cascading water sheet using scrolling GLSL waterfall shader
  const wfMat = createWaterfallFlowMaterial();
  const sheetG = new THREE.PlaneGeometry(7.2, 24.0, 4, 14);
  const sp = sheetG.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const y = sp.getY(i); // -12 .. +12
    const t = (12 - y) / 24; // 0 at crest, 1 at splash pool
    // Graceful parabolic free-fall arc forward along +Z
    const curveZ = Math.pow(t, 1.45) * 4.4;
    sp.setZ(i, curveZ);
  }
  sheetG.computeVertexNormals();
  const sheet = new THREE.Mesh(sheetG, wfMat);
  sheet.position.set(0, 12.2, 0.4);
  root.add(sheet);

  // Turquoise plunge pool foam ring at sea level
  const foamRing = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 8.6, 20),
    new THREE.MeshBasicMaterial({
      color: '#e8fbff',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  foamRing.rotation.x = -Math.PI * 0.5;
  foamRing.position.set(0, 0.35, 5.2);
  root.add(foamRing);

  // 5 rising churning mist clouds at base of waterfall
  const mistTex = createSoftParticleTexture();
  const mistG = new THREE.PlaneGeometry(1, 1);
  const mistPuffs = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(
      mistG,
      new THREE.MeshBasicMaterial({
        map: mistTex,
        color: '#f2fcff',
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      })
    );
    root.add(m);
    mistPuffs.push({ mesh: m, phase: i / 5, xOff: (i - 2) * 1.9 });
  }

  function update(simTime, camera) {
    wfMat.uniforms.uTime.value = simTime;
    const ringPulse = 1 + Math.sin(simTime * 2.4) * 0.08;
    foamRing.scale.set(ringPulse, ringPulse, 1);
    for (const mp of mistPuffs) {
      const cyc = (simTime * 0.42 + mp.phase) % 1.0;
      mp.mesh.position.set(
        mp.xOff + Math.sin(simTime * 1.2 + mp.phase * 6) * 1.1,
        1.2 + cyc * 6.4,
        4.6 + cyc * 2.8
      );
      const sz = 4.2 + cyc * 6.2;
      mp.mesh.scale.setScalar(sz);
      mp.mesh.material.opacity = Math.sin(cyc * Math.PI) * 0.52;
      if (camera) mp.mesh.quaternion.copy(camera.quaternion);
    }
  }

  return { group: root, update };
}

/**
 * Landmark 03: Whitewashed Stone Coastal Windmill with 4 wind-driven wood-canvas lattice sails.
 */
export function buildCoastalWindmill(mats) {
  const root = new THREE.Group();
  root.name = 'CoastalWindmill';

  // Stepped basalt footing plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.4, 2.2, 10), mats.cliff);
  plinth.position.y = 0.8;
  plinth.receiveShadow = true;
  root.add(plinth);

  // Tapered whitewashed limestone stucco tower
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 5.1, 14.2, 12), mats.stucco);
  tower.position.y = 8.8;
  tower.castShadow = true;
  tower.receiveShadow = true;
  root.add(tower);

  // Wooden door + two glowing dusk windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.2, 0.6), mats.wood);
  door.position.set(0, 3.2, 4.8);
  root.add(door);

  const glowWindows = [];
  for (const [wx, wy, wz, ry] of [
    [-3.8, 9.2, 2.1, -1.05],
    [3.8, 9.2, 2.1, 1.05],
    [0, 12.2, 3.7, 0],
  ]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.8, 0.4), mats.wood);
    frame.position.set(wx, wy, wz);
    frame.rotation.y = ry;
    root.add(frame);
    const paneMat = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 0.45), paneMat);
    pane.position.set(wx, wy, wz);
    pane.rotation.y = ry;
    root.add(pane);
    glowWindows.push(paneMat);
  }

  // Timber gallery ring below terracotta conical roof cap
  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.1, 0.55, 12), mats.wood);
  balcony.position.y = 15.6;
  root.add(balcony);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(4.4, 4.8, 12), mats.roofTerra);
  cap.position.y = 18.2;
  cap.castShadow = true;
  root.add(cap);

  // Rotating 4-sail timber & cream-canvas rotor hub
  const rotor = new THREE.Group();
  rotor.position.set(0, 15.2, 3.9);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 1.4, 10), mats.iron);
  hub.rotation.x = Math.PI * 0.5;
  rotor.add(hub);

  const sailCanvasMat = new THREE.MeshStandardMaterial({
    color: '#f7ecda',
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.25,
  });

  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i / 4) * Math.PI * 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 10.6, 0.28), mats.wood);
    spar.position.y = 5.4;
    arm.add(spar);

    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 8.2), sailCanvasMat);
    cloth.position.set(1.25, 6.2, 0.08);
    cloth.rotation.y = 0.22; // aerodynamic pitch angle
    cloth.castShadow = true;
    arm.add(cloth);

    // Crossbars on lattice frame
    for (let r = 0; r < 5; r++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.14), mats.wood);
      rung.position.set(1.2, 2.6 + r * 1.8, 0.05);
      arm.add(rung);
    }
    rotor.add(arm);
  }
  root.add(rotor);

  function update(simTime, windKt = 8, duskFactor = 0.35) {
    const angularSpeed = 0.45 + Math.max(2, windKt) * 0.14;
    rotor.rotation.z = -simTime * angularSpeed;
    const warmCol = new THREE.Color('#c8d4de').lerp(new THREE.Color('#ffda7d'), Math.max(0.25, duskFactor));
    for (const m of glowWindows) m.color.copy(warmCol);
  }

  return { group: root, update };
}

/**
 * Landmark 04: Wooden Harbor Cargo Jib Crane, Red-Cream Market Stall & Warm Harbor Lantern.
 */
export function buildHarborCraneAndMarket(mats) {
  const root = new THREE.Group();
  root.name = 'HarborCraneAndMarket';

  // Heavy timber crane mast + angled jib boom + iron pivot collar
  const crane = new THREE.Group();
  const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 3.2), mats.cliff);
  baseBlock.position.y = 0.7;
  crane.add(baseBlock);

  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.75, 9.4, 0.75), mats.wood);
  mast.position.y = 5.6;
  mast.castShadow = true;
  crane.add(mast);

  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.8, 0.55), mats.wood);
  boom.position.set(2.8, 8.4, 0);
  boom.rotation.z = -0.82;
  boom.castShadow = true;
  crane.add(boom);

  const tieRod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.2, 5), mats.iron);
  tieRod.position.set(2.4, 9.6, 0);
  tieRod.rotation.z = 1.18;
  crane.add(tieRod);

  // Swinging suspended cargo crate on hoist cable
  const hoistPivot = new THREE.Group();
  hoistPivot.position.set(5.9, 11.1, 0);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.6, 5), mats.iron);
  cable.position.y = -2.3;
  hoistPivot.add(cable);
  const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.8, 2.1), mats.crate);
  cargoBox.position.y = -5.1;
  cargoBox.castShadow = true;
  hoistPivot.add(cargoBox);
  crane.add(hoistPivot);
  root.add(crane);

  // Coastal market stall with striped vermilion-cream awning canopy
  const stall = new THREE.Group();
  stall.position.set(-7.5, 0, 2.2);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.6, 3.0), mats.wood);
  counter.position.y = 0.8;
  stall.add(counter);
  for (const px of [-2.8, 2.8]) {
    for (const pz of [-1.2, 1.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.2, 6), mats.wood);
      post.position.set(px, 2.1, pz);
      stall.add(post);
    }
  }
  const awningRed = new THREE.MeshStandardMaterial({ color: '#d44830', roughness: 0.90, envMapIntensity: 0.24 });
  const awningCream = new THREE.MeshStandardMaterial({ color: '#f7ebd5', roughness: 0.92, envMapIntensity: 0.24 });
  for (let s = 0; s < 6; s++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.16, 4.0), s % 2 === 0 ? awningRed : awningCream);
    strip.position.set(-2.8 + s * 1.12, 4.35, 0);
    strip.rotation.x = 0.22;
    strip.castShadow = true;
    stall.add(strip);
  }
  root.add(stall);

  // Harbor iron lantern post with dusk-adaptive amber globe
  const lampPost = new THREE.Group();
  lampPost.position.set(-2.2, 0, 4.5);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 6.2, 6), mats.iron);
  pole.position.y = 3.1;
  lampPost.add(pole);
  const lampArm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.16), mats.iron);
  lampArm.position.set(0.65, 6.0, 0);
  lampPost.add(lampArm);
  const lampMat = new THREE.MeshBasicMaterial({ color: '#ffe18c' });
  const lampGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 8), lampMat);
  lampGlobe.position.set(1.25, 5.65, 0);
  lampPost.add(lampGlobe);
  root.add(lampPost);

  function update(simTime, duskFactor = 0.35) {
    hoistPivot.rotation.z = Math.sin(simTime * 1.35) * 0.08;
    hoistPivot.rotation.x = Math.cos(simTime * 0.95) * 0.05;
    crane.rotation.y = Math.sin(simTime * 0.18) * 0.22;
    lampMat.color.set('#d8d4c8').lerp(new THREE.Color('#ffda6b'), Math.max(0.3, duskFactor));
  }

  return { group: root, update };
}

/**
 * Wildlife 01: Articulated 9-Bird Coastal Seagull Flock soaring in sunlit thermal circles.
 */
export function buildSeagullFlock(count = 9) {
  const root = new THREE.Group();
  root.name = 'CoastalSeagullFlock';

  const matBody = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85, flatShading: true });
  const matTip = new THREE.MeshStandardMaterial({ color: '#2b3440', roughness: 0.88, flatShading: true });
  const matBeak = new THREE.MeshStandardMaterial({ color: '#e6942e', roughness: 0.72 });

  const bodyG = new THREE.ConeGeometry(0.36, 1.95, 5);
  bodyG.rotateX(Math.PI * 0.5);
  const beakG = new THREE.ConeGeometry(0.11, 0.55, 4);
  beakG.rotateX(-Math.PI * 0.5);

  const innerWingG = new THREE.BoxGeometry(1.75, 0.09, 0.62);
  const outerWingG = new THREE.BoxGeometry(1.15, 0.07, 0.44);

  const birds = [];
  for (let i = 0; i < count; i++) {
    const bird = new THREE.Group();

    const body = new THREE.Mesh(bodyG, matBody);
    bird.add(body);
    const beak = new THREE.Mesh(beakG, matBeak);
    beak.position.set(0, 0.02, -1.18);
    bird.add(beak);

    // Left & Right articulated wing pivots
    const wingL = new THREE.Group();
    const wLInner = new THREE.Mesh(innerWingG, matBody);
    wLInner.position.set(-0.88, 0, 0.06);
    const wLTip = new THREE.Mesh(outerWingG, matTip);
    wLTip.position.set(-2.22, -0.06, 0.20);
    wLTip.rotation.y = 0.18;
    wingL.add(wLInner, wLTip);

    const wingR = new THREE.Group();
    const wRInner = new THREE.Mesh(innerWingG, matBody);
    wRInner.position.set(0.88, 0, 0.06);
    const wRTip = new THREE.Mesh(outerWingG, matTip);
    wRTip.position.set(2.22, -0.06, 0.20);
    wRTip.rotation.y = -0.18;
    wingR.add(wRInner, wRTip);

    bird.add(wingL, wingR);
    bird.scale.setScalar(1.32 + (i % 3) * 0.14);
    root.add(bird);

    birds.push({
      group: bird,
      wingL,
      wingR,
      angle0: (i / count) * Math.PI * 2 + (i % 2) * 0.22,
      radius: 92 + (i % 4) * 26,
      altBase: 64 + (i % 3) * 11,
      speed: 0.17 + (i % 3) * 0.025,
      flapFreq: 4.8 + (i % 4) * 0.45,
      flapPhase: i * 1.15,
    });
  }

  function update(simTime) {
    for (const b of birds) {
      const a = b.angle0 + simTime * b.speed;
      const x = Math.cos(a) * b.radius;
      const z = Math.sin(a) * b.radius;
      const y = b.altBase + Math.sin(simTime * 0.75 + b.flapPhase) * 4.5;
      b.group.position.set(x, y, z);
      // Tangent heading around circle + gentle inward bank
      b.group.rotation.set(0, -a, 0.26);

      // Alternating active flapping vs soaring glide cycle
      const glideMod = Math.sin(simTime * 0.65 + b.flapPhase) > -0.25 ? 1.0 : 0.18;
      const flap = Math.sin(simTime * b.flapFreq + b.flapPhase) * 0.48 * glideMod;
      b.wingL.rotation.z = -flap;
      b.wingR.rotation.z = flap;
    }
  }

  return { group: root, update };
}

/**
 * Wildlife 02: 3-Dolphin Lagoon Pod leaping along staggered parabolic arcs with splash rings.
 */
export function buildJumpingDolphinPod() {
  const root = new THREE.Group();
  root.name = 'LagoonDolphinPod';

  const matBack = new THREE.MeshStandardMaterial({
    color: '#4c758a',
    roughness: 0.34,
    metalness: 0.08,
    envMapIntensity: 0.72,
  });
  const matFin = new THREE.MeshStandardMaterial({ color: '#395a6d', roughness: 0.42 });

  const bodyG = new THREE.CapsuleGeometry(0.68, 3.6, 5, 10);
  bodyG.rotateX(Math.PI * 0.5);
  const snoutG = new THREE.ConeGeometry(0.34, 1.25, 7);
  snoutG.rotateX(-Math.PI * 0.5);
  const dorsalG = new THREE.ConeGeometry(0.42, 1.1, 4);
  const flukeG = new THREE.BoxGeometry(2.1, 0.14, 0.82);
  const ringG = new THREE.RingGeometry(0.8, 1.5, 18);

  const dolphins = [];
  const offsets = [
    { x: 0, z: 0, phase: 0.0, yaw: 0.42 },
    { x: 9.5, z: -6.2, phase: 0.28, yaw: 0.48 },
    { x: -8.2, z: 7.4, phase: 0.58, yaw: 0.36 },
  ];

  for (const cfg of offsets) {
    const dGroup = new THREE.Group();
    const body = new THREE.Mesh(bodyG, matBack);
    dGroup.add(body);
    const snout = new THREE.Mesh(snoutG, matBack);
    snout.position.set(0, -0.05, -2.6);
    dGroup.add(snout);
    const dorsal = new THREE.Mesh(dorsalG, matFin);
    dorsal.position.set(0, 0.85, 0.25);
    dorsal.rotation.x = 0.45;
    dGroup.add(dorsal);
    const fluke = new THREE.Mesh(flukeG, matFin);
    fluke.position.set(0, 0, 2.45);
    dGroup.add(fluke);
    dGroup.scale.setScalar(1.38);

    const splashMat = new THREE.MeshBasicMaterial({
      color: '#f2fcff',
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const splashRing = new THREE.Mesh(ringG, splashMat);
    splashRing.rotation.x = -Math.PI * 0.5;
    splashRing.position.set(cfg.x, 0.30, cfg.z);

    root.add(dGroup, splashRing);
    dolphins.push({ group: dGroup, splash: splashRing, cfg });
  }

  function update(simTime) {
    for (const d of dolphins) {
      const cyc = (simTime * 0.32 + d.cfg.phase) % 1.0;
      const forwardDist = (cyc - 0.5) * 26.0;
      const arcH = Math.sin(cyc * Math.PI) * 7.8 - 2.6;
      const pitch = Math.cos(cyc * Math.PI) * 0.82;

      const sinY = Math.sin(d.cfg.yaw);
      const cosY = Math.cos(d.cfg.yaw);
      d.group.position.set(
        d.cfg.x - sinY * forwardDist,
        arcH,
        d.cfg.z - cosY * forwardDist
      );
      d.group.rotation.set(pitch, d.cfg.yaw, 0);
      d.group.visible = arcH > -2.1;

      // Expanding white splash ring near breach (cyc ~ 0.14) and dive re-entry (cyc ~ 0.86)
      const breachT = Math.abs(cyc - 0.16);
      const entryT = Math.abs(cyc - 0.84);
      const best = Math.min(breachT, entryT);
      const splashAlpha = Math.max(0, 1 - best / 0.14);
      d.splash.material.opacity = splashAlpha * 0.72;
      const ringScale = 1.0 + (1 - splashAlpha) * 3.8;
      d.splash.scale.setScalar(ringScale);
      const ringF = (breachT < entryT ? -0.34 : 0.34) * 26.0;
      d.splash.position.set(d.cfg.x - sinY * ringF, 0.32, d.cfg.z - cosY * ringF);
    }
  }

  return { group: root, update };
}
