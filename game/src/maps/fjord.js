/**
 * World Map 04: Coastal Metropolis & Alpine Fjord (v8.1 — Museum-Craft Art-Deco & Glaciated Fjord).
 * Uses correlated Art-Deco fluted limestone + twilight office window grid PBR (zero flat boxes!),
 * sculpted multi-ridge craggy snow-capped Alpine Fjord peaks, 260m illuminated Orange Suspension
 * Bridge, Port Gantry Cranes, Container Freighter, Alpine Cable Car, Nordic Ferry & Instanced Pines.
 */
import * as THREE from '../../vendor/three.module.min.js';
import { RUNWAY, WATER_LEVEL } from '../config.js';
import { createInstancedPropBatch } from '../optimizer.js';
import { createKelvinWakeMaterial } from '../shaders.js';
import { createArtDecoFacadeTextures } from '../textures.js';

export function buildMetropolisFjordWorld(mats, preset, rng, helpers) {
  const { runwayLocalToWorld, getTerrainHeight } = helpers;
  const group = new THREE.Group();
  group.name = 'MetropolisFjordWorld';
  const colliders = [];

  const decoTex = createArtDecoFacadeTextures();

  const matBridgeOrange = new THREE.MeshStandardMaterial({ color: '#d84e28', roughness: 0.40, metalness: 0.36, envMapIntensity: 0.68 });
  const matArtDecoMain = new THREE.MeshStandardMaterial({
    map: decoTex.map,
    bumpMap: decoTex.bumpMap,
    bumpScale: 0.38,
    emissive: '#ffffff',
    emissiveMap: decoTex.emissiveMap,
    emissiveIntensity: 0.85,
    roughness: 0.58,
    metalness: 0.24,
    envMapIntensity: 0.60,
  });
  const matCityBlock = new THREE.MeshStandardMaterial({
    color: '#c2cdd8',
    map: decoTex.map,
    bumpMap: decoTex.bumpMap,
    bumpScale: 0.28,
    emissive: '#ffe09e',
    emissiveMap: decoTex.emissiveMap,
    emissiveIntensity: 0.72,
    roughness: 0.62,
    metalness: 0.30,
    envMapIntensity: 0.55,
  });
  const matGoldCrown = new THREE.MeshStandardMaterial({
    color: '#f2c858',
    emissive: '#6e4c12',
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.88,
    envMapIntensity: 1.0,
  });
  const matWinLit = new THREE.MeshBasicMaterial({ color: '#ffe194' });
  const matCraneTeal = new THREE.MeshStandardMaterial({ color: '#227c85', roughness: 0.46, metalness: 0.48 });
  const matPine = new THREE.MeshStandardMaterial({ color: '#2c5c3e', roughness: 0.96, metalness: 0.0, flatShading: true, envMapIntensity: 0.20 });
  const matPineDark = new THREE.MeshStandardMaterial({ color: '#1f442e', roughness: 0.96, metalness: 0.0, flatShading: true, envMapIntensity: 0.20 });

  // ── 1. 260m Monumental Orange Suspension Bridge with Twilight Cable Lamps ──
  const brPos = runwayLocalToWorld(38, -145);
  const bridge = new THREE.Group();
  bridge.position.set(brPos.x, WATER_LEVEL, brPos.z);
  bridge.rotation.y = RUNWAY.headingRad - 0.18;

  const roadDeck = new THREE.Mesh(new THREE.BoxGeometry(270, 3.8, 20), matBridgeOrange);
  roadDeck.position.y = 40;
  roadDeck.castShadow = true;
  bridge.add(roadDeck);
  const asphaltTop = new THREE.Mesh(new THREE.BoxGeometry(270, 0.4, 17.5), new THREE.MeshStandardMaterial({ color: '#2b323b', roughness: 0.88 }));
  asphaltTop.position.y = 42.1;
  bridge.add(asphaltTop);

  for (const tx of [-78, 78]) {
    const caisson = new THREE.Mesh(new THREE.BoxGeometry(15, 16, 26), mats.cliff);
    caisson.position.set(tx, 7, 0);
    bridge.add(caisson);
    for (const tz of [-9.5, 9.5]) {
      const legLow = new THREE.Mesh(new THREE.BoxGeometry(5.6, 56, 5.6), matBridgeOrange);
      legLow.position.set(tx, 38, tz);
      legLow.castShadow = true;
      const legHigh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 46, 4.2), matBridgeOrange);
      legHigh.position.set(tx, 86, tz);
      legHigh.castShadow = true;
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.15, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff4a38' }));
      beacon.position.set(tx, 110.5, tz);
      bridge.add(legLow, legHigh, beacon);
    }
    for (const cy of [56, 76, 94, 106]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.6, 21.5), matBridgeOrange);
      strut.position.set(tx, cy, 0);
      bridge.add(strut);
    }
  }
  const cableMat = new THREE.MeshBasicMaterial({ color: '#e45c32' });
  const lampG = new THREE.SphereGeometry(0.62, 6, 6);
  for (const tz of [-9.5, 9.5]) {
    const pts = [];
    for (let k = 0; k <= 18; k++) {
      const t = k / 18;
      const x = -78 + t * 156;
      const sag = Math.pow((t - 0.5) * 2, 2);
      const y = 48 + sag * 60;
      pts.push(new THREE.Vector3(x, y, tz));
      // Warm suspension cable pearls & deck lamps
      if (k % 2 === 1) {
        const pearl = new THREE.Mesh(lampG, matWinLit);
        pearl.position.set(x, y + 0.9, tz);
        bridge.add(pearl);
      }
    }
    bridge.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.72, 6, false), cableMat));
  }
  group.add(bridge);

  // ── 2. Trio of Gold-Crowned Art-Deco Skyscrapers + Instanced Glittering Downtown Skyline ──
  const towerSpecs = [
    { u: 78, v: -48, h: 112, w: 19 },
    { u: 106, v: -22, h: 88, w: 17 },
    { u: 68, v: -12, h: 76, w: 16 },
  ];
  for (const ts of towerSpecs) {
    const wp = runwayLocalToWorld(ts.u, ts.v);
    const wy = Math.max(18, getTerrainHeight(wp.x, wp.z) - 1.5);
    const sk = new THREE.Group();
    sk.position.set(wp.x, wy, wp.z);
    sk.rotation.y = RUNWAY.headingRad;

    const t1 = new THREE.Mesh(new THREE.BoxGeometry(ts.w, ts.h * 0.54, ts.w), matArtDecoMain);
    t1.position.y = ts.h * 0.27;
    t1.castShadow = true;
    const collar1 = new THREE.Mesh(new THREE.BoxGeometry(ts.w * 1.04, 1.4, ts.w * 1.04), matGoldCrown);
    collar1.position.y = ts.h * 0.54;

    const t2 = new THREE.Mesh(new THREE.BoxGeometry(ts.w * 0.76, ts.h * 0.26, ts.w * 0.76), matArtDecoMain);
    t2.position.y = ts.h * 0.67;
    const collar2 = new THREE.Mesh(new THREE.BoxGeometry(ts.w * 0.80, 1.2, ts.w * 0.80), matGoldCrown);
    collar2.position.y = ts.h * 0.80;

    const t3 = new THREE.Mesh(new THREE.BoxGeometry(ts.w * 0.52, ts.h * 0.12, ts.w * 0.52), matArtDecoMain);
    t3.position.y = ts.h * 0.86;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(ts.w * 0.34, ts.h * 0.16, 4), matGoldCrown);
    crown.rotation.y = Math.PI * 0.25;
    crown.position.y = ts.h * 0.99;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 11, 6), matGoldCrown);
    spire.position.y = ts.h * 1.07 + 4.5;
    sk.add(t1, collar1, t2, collar2, t3, crown, spire);
    group.add(sk);
    colliders.push({ label: 'Art-Deco Tower', type: 'cylinder', x: wp.x, z: wp.z, yMin: wy, yMax: wy + ts.h + 14, radius: ts.w * 0.58 });
  }

  // Instanced glittering twilight downtown skyline blocks (1 draw call!)
  const cityBlocks = [];
  for (let i = 0; i < 22; i++) {
    const u = 62 + (i % 4) * 20 + rng() * 6;
    const v = -95 + Math.floor(i / 4) * 32 + rng() * 8;
    const wp = runwayLocalToWorld(u, v);
    const wy = getTerrainHeight(wp.x, wp.z);
    if (wy < 4) continue;
    const bh = 24 + rng() * 34;
    cityBlocks.push({ x: wp.x, y: wy + bh * 0.5 - 1.5, z: wp.z, ry: RUNWAY.headingRad, sx: 13 + rng() * 4, sy: bh, sz: 13 + rng() * 4 });
  }
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matCityBlock, cityBlocks, { castShadow: true }));

  // ── 3. Port Container Gantry Cranes + Ocean Container Freighter ──
  const portPos = runwayLocalToWorld(112, 84);
  for (let c = 0; c < 2; c++) {
    const crane = new THREE.Group();
    crane.position.set(portPos.x + c * 26, WATER_LEVEL + 2, portPos.z + c * 10);
    crane.rotation.y = RUNWAY.headingRad;
    for (const lx of [-6, 6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.8, 30, 1.8), matCraneTeal);
      leg.position.set(lx, 15, 0);
      crane.add(leg);
    }
    const jib = new THREE.Mesh(new THREE.BoxGeometry(36, 2.2, 4.2), matCraneTeal);
    jib.position.set(6, 28, 0);
    crane.add(jib);
    group.add(crane);
  }

  const freighter = new THREE.Group();
  const frPos = runwayLocalToWorld(148, 120);
  freighter.position.set(frPos.x, WATER_LEVEL + 1.2, frPos.z);
  freighter.rotation.y = RUNWAY.headingRad + 0.35;
  const fHull = new THREE.Mesh(new THREE.BoxGeometry(14, 6.2, 54), new THREE.MeshStandardMaterial({ color: '#7e2620', roughness: 0.62 }));
  fHull.position.y = 2.0;
  const fSuper = new THREE.Mesh(new THREE.BoxGeometry(12.5, 11, 10), mats.stucco);
  fSuper.position.set(0, 10.5, 18);
  freighter.add(fHull, fSuper);
  const boxColors = ['#d84c30', '#2b6cb0', '#e3a532', '#288a7a'];
  for (let r = 0; r < 4; r++) {
    for (let col = -1; col <= 1; col++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 3.0, 8.2),
        new THREE.MeshStandardMaterial({ color: boxColors[(r + col + 4) % 4], roughness: 0.68 })
      );
      box.position.set(col * 3.8, 6.8 + (r % 2) * 3.1, -18 + r * 9.2);
      freighter.add(box);
    }
  }
  group.add(freighter);

  // ── 4. Sculpted Craggy Snow-Capped Glaciated Alpine Fjord Peaks (Zero Smooth Cones!) ──
  function makeAlpinePeak(radius, height, seed) {
    const g = new THREE.CylinderGeometry(radius * 0.08, radius, height, 14, 6);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const cPineBase = new THREE.Color('#2d4742').lerp(new THREE.Color(preset.fogColor), 0.25);
    const cGranite = new THREE.Color('#4a5869').lerp(new THREE.Color(preset.fogColor), 0.22);
    const cSnow = new THREE.Color('#f7f4f0').lerp(new THREE.Color(preset.sunColor), 0.14);
    const tmp = new THREE.Color();

    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const hNorm = (vy + height * 0.5) / height;
      const ang = Math.atan2(vz, vx);
      const crag =
        Math.sin(ang * 3.0 + seed) * 0.24 +
        Math.cos(ang * 5.0 - seed * 1.4) * 0.15 +
        Math.sin(ang * 8.0 + hNorm * 6.0) * 0.07;
      const rx = vx * (1 + crag * (1.0 - hNorm * 0.25));
      const rz = vz * (1 - crag * 0.65);
      const ry = vy + Math.sin(ang * 4.0 + seed) * height * 0.06 * hNorm;
      p.setXYZ(i, rx, ry, rz);

      const snowLine = 0.56 + Math.sin(ang * 5.0 + seed) * 0.10 + Math.cos(ang * 9.0) * 0.05;
      if (hNorm > snowLine) {
        tmp.copy(cGranite).lerp(cSnow, Math.min(1, (hNorm - snowLine) / 0.16));
      } else if (hNorm < 0.28) {
        tmp.copy(cPineBase).lerp(cGranite, hNorm / 0.28);
      } else {
        tmp.copy(cGranite);
      }
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0, flatShading: true, envMapIntensity: 0.20 })
    );
  }

  const peakSpecs = [
    { x: -340, z: -560, r: 235, h: 245, seed: 0.8 },
    { x: -65, z: -850, r: 275, h: 290, seed: 2.1 },
    { x: 325, z: -790, r: 255, h: 258, seed: 3.7 },
    { x: -495, z: -220, r: 215, h: 210, seed: 5.2 },
  ];
  for (const pk of peakSpecs) {
    const peak = makeAlpinePeak(pk.r, pk.h, pk.seed);
    peak.position.set(pk.x, pk.h * 0.44 - 16, pk.z);
    peak.scale.set(1.28, 1.0, 0.86);
    group.add(peak);
  }

  // ── 5. Alpine Cable Car Station + Animated Moving Red Gondola ──
  const ccLow = runwayLocalToWorld(-66, 22);
  const ccHigh = runwayLocalToWorld(-145, -62);
  const lowY = Math.max(20, getTerrainHeight(ccLow.x, ccLow.z)) + 6;
  const highY = lowY + 46;
  const station = new THREE.Mesh(new THREE.BoxGeometry(10, 8, 9), mats.stucco);
  station.position.set(ccLow.x, lowY - 3, ccLow.z);
  group.add(station);
  const cableCurve = new THREE.LineCurve3(new THREE.Vector3(ccLow.x, lowY + 2, ccLow.z), new THREE.Vector3(ccHigh.x, highY, ccHigh.z));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 8, 0.25, 4, false), new THREE.MeshBasicMaterial({ color: '#2b323b' })));
  const gondola = new THREE.Group();
  const gCab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 4.4), matBridgeOrange);
  const gWin = new THREE.Mesh(new THREE.BoxGeometry(3.52, 1.1, 3.6), matWinLit);
  gCab.position.y = -2.8;
  gWin.position.y = -2.5;
  gondola.add(gCab, gWin);
  group.add(gondola);

  // ── 6. Coastal Helipad ("H") ──
  const heliPos = runwayLocalToWorld(-30, 44);
  const heliY = Math.max(26, getTerrainHeight(heliPos.x, heliPos.z) + 0.35);
  const heliPad = new THREE.Group();
  heliPad.position.set(heliPos.x, heliY, heliPos.z);
  const padSlab = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.2, 0.9, 16), new THREE.MeshStandardMaterial({ color: '#39434f', roughness: 0.86 }));
  const padRing = new THREE.Mesh(new THREE.RingGeometry(6.2, 7.1, 20), new THREE.MeshBasicMaterial({ color: '#ffcf4d', side: THREE.DoubleSide }));
  padRing.rotation.x = -Math.PI * 0.5;
  padRing.position.y = 0.52;
  heliPad.add(padSlab, padRing);
  group.add(heliPad);

  // ── 7. Nordic Passenger Ferry + Kelvin V-Wake crossing the Fjord ──
  const ferry = new THREE.Group();
  const fBody = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.8, 24), mats.stucco);
  fBody.position.y = 1.2;
  const fStripe = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.8, 24.1), matBridgeOrange);
  fStripe.position.y = 1.0;
  const fCab = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.6, 14), matWinLit);
  fCab.position.y = 3.6;
  const wakeMat = createKelvinWakeMaterial();
  const wakeG = new THREE.PlaneGeometry(24, 54, 1, 1);
  wakeG.rotateX(-Math.PI * 0.5);
  wakeG.translate(0, 0, 38);
  const fWake = new THREE.Mesh(wakeG, wakeMat);
  fWake.position.y = -0.15;
  ferry.add(fBody, fStripe, fCab, fWake);
  group.add(ferry);

  // ── 8. Instanced Matte Alpine Spruce Pine Forest (1 Draw Call per Tier!) ──
  const pineLow = [];
  const pineTop = [];
  for (let i = 0; i < 95; i++) {
    const u = (rng() - 0.5) * 260;
    const v = (rng() - 0.5) * 310;
    if (Math.abs(u) < 36 && Math.abs(v) < 140) continue;
    if (Math.abs(u) < 46 && v > 72) continue;
    if (u > 50 && v > -105 && v < 45) continue;
    const wp = runwayLocalToWorld(u, v);
    const wy = getTerrainHeight(wp.x, wp.z);
    if (wy < 6 || wy > 46) continue;
    const s = 0.9 + rng() * 0.85;
    pineLow.push({ x: wp.x, y: wy + 4.4 * s, z: wp.z, ry: rng() * 6.28, sx: 3.1 * s, sy: 8.6 * s, sz: 3.1 * s });
    pineTop.push({ x: wp.x, y: wy + 8.6 * s, z: wp.z, ry: rng() * 6.28, sx: 2.2 * s, sy: 6.4 * s, sz: 2.2 * s });
  }
  group.add(createInstancedPropBatch(new THREE.ConeGeometry(1, 1, 6), matPineDark, pineLow, { castShadow: true }));
  group.add(createInstancedPropBatch(new THREE.ConeGeometry(1, 1, 6), matPine, pineTop));

  function update(simTime) {
    const t = Math.sin(simTime * 0.22) * 0.5 + 0.5;
    gondola.position.set(
      ccLow.x + (ccHigh.x - ccLow.x) * t,
      lowY + 2 + (highY - (lowY + 2)) * t,
      ccLow.z + (ccHigh.z - ccLow.z) * t
    );

    wakeMat.uniforms.uTime.value = simTime;
    const a = simTime * 0.12 + 0.6;
    const fx = brPos.x - 18 + Math.cos(a) * 65;
    const fz = brPos.z + 64 + Math.sin(a) * 46;
    const vx = -Math.sin(a) * 65 * 0.12;
    const vz = Math.cos(a) * 46 * 0.12;
    ferry.position.set(fx, WATER_LEVEL + 0.4 + Math.sin(simTime * 1.9) * 0.18, fz);
    ferry.rotation.y = Math.atan2(-vx, -vz);
  }

  return { group, colliders, update };
}
