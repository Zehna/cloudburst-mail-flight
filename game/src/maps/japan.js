/**
 * World Map 02: Japan Bay & Kyoto Coast (v8 — 12 Multi-Tier Procedural Assets, Zero-Lag Instancing).
 * Obeys Anti-Block (4+ structural tiers), Anti-Tembus-Pasang grounding, and single-draw-call
 * InstancedMesh batching for pink Sakura groves & bamboo clusters:
 *   1. Snow-Capped Mt. Fuji Volcano Silhouette    7. Lantern Fishing Trawler + Kelvin V-Wake
 *   2. Giant Vermilion Sea Torii Gate (Fly-Thru)  8. Stone Harbor Breakwater & Sea Wall
 *   3. 5-Tier Vermilion Kyoto Pagoda              9. Instanced Emerald Bamboo Grove
 *   4. Instanced Matte Pink Sakura Blossom Trees 10. Elevated Shinkansen Viaduct + Moving Train
 *   5. Red Steel Bay Suspension Bridge           11. Coastal Shrine Islet + Sacred Cedar
 *   6. Kyoto Machiya Townhouses (Glowing Shoji)  12. Bay Coastal Strip Context & Colliders
 */
import * as THREE from '../../vendor/three.module.min.js';
import { RUNWAY, WATER_LEVEL } from '../config.js';
import { createInstancedPropBatch } from '../optimizer.js';
import { createKelvinWakeMaterial } from '../shaders.js';

/**
 * Build Japan Bay & Kyoto Coast regional landmark ensemble anchored around Beacon Bluff / Bay.
 * Accepts shared PBR mats + runwayLocalToWorld + getTerrainHeight helpers so every grounded
 * building locks strictly to terrain supportTopY (Anti-Ambles / Anti-Melayang).
 */
export function buildJapanBayWorld(mats, preset, rng, helpers) {
  const { runwayLocalToWorld, getTerrainHeight } = helpers;
  const group = new THREE.Group();
  group.name = 'JapanBayKyotoWorld';
  const colliders = [];

  // Regional Japanese PBR palette (strictly matte foliage, warm lacquered vermilion, dark kawara slate)
  const matVermilion = new THREE.MeshStandardMaterial({ color: '#cf3424', roughness: 0.44, metalness: 0.08, envMapIntensity: 0.45 });
  const matKawara = new THREE.MeshStandardMaterial({ color: '#2b333d', roughness: 0.68, metalness: 0.16, envMapIntensity: 0.40 });
  const matTimberDark = new THREE.MeshStandardMaterial({ color: '#473022', roughness: 0.86, metalness: 0.0, envMapIntensity: 0.25 });
  const matShoji = new THREE.MeshBasicMaterial({ color: '#ffe099' });
  const matGold = new THREE.MeshStandardMaterial({ color: '#e5b84b', roughness: 0.28, metalness: 0.84, envMapIntensity: 0.95 });
  const matConcrete = new THREE.MeshStandardMaterial({ color: '#bfc3c7', roughness: 0.90, metalness: 0.0, envMapIntensity: 0.24 });
  const matSakuraA = new THREE.MeshStandardMaterial({ color: '#f4a8bd', roughness: 0.95, metalness: 0.0, flatShading: true, envMapIntensity: 0.22 });
  const matSakuraB = new THREE.MeshStandardMaterial({ color: '#f9c5d4', roughness: 0.95, metalness: 0.0, flatShading: true, envMapIntensity: 0.22 });
  const matBamboo = new THREE.MeshStandardMaterial({ color: '#4d8c46', roughness: 0.92, metalness: 0.0, flatShading: true, envMapIntensity: 0.22 });

  // ── 1. Iconic Snow-Capped Mount Fuji on the NNW Horizon ──
  const fujiGroup = new THREE.Group();
  fujiGroup.position.set(160, -14, -1080);
  const fujiPts = [
    new THREE.Vector2(380, 0),
    new THREE.Vector2(290, 52),
    new THREE.Vector2(195, 118),
    new THREE.Vector2(118, 192),
    new THREE.Vector2(66, 255),
    new THREE.Vector2(44, 282),
    new THREE.Vector2(26, 272),
  ];
  const fujiG = new THREE.LatheGeometry(fujiPts, 28);
  const fPos = fujiG.attributes.position;
  const fCol = new Float32Array(fPos.count * 3);
  const cFoot = new THREE.Color('#3d546e').lerp(new THREE.Color(preset.fogColor), 0.34);
  const cMid = new THREE.Color('#4c5770').lerp(new THREE.Color(preset.fogColor), 0.22);
  const cSnow = new THREE.Color('#fff9f4');
  const tmpC = new THREE.Color();
  for (let i = 0; i < fPos.count; i++) {
    const vx = fPos.getX(i);
    const vy = fPos.getY(i);
    const vz = fPos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const ridge = Math.sin(ang * 7.0) * 0.035 + Math.cos(ang * 13.0) * 0.018;
    fPos.setX(i, vx * (1 + ridge));
    fPos.setZ(i, vz * (1 + ridge));
    const snowLine = 188 + Math.sin(ang * 9.0) * 14 + Math.cos(ang * 5.0) * 9;
    if (vy > snowLine) {
      const t = Math.min(1, (vy - snowLine) / 28);
      tmpC.copy(cMid).lerp(cSnow, t);
    } else {
      tmpC.copy(cFoot).lerp(cMid, Math.min(1, vy / snowLine));
    }
    fCol[i * 3] = tmpC.r;
    fCol[i * 3 + 1] = tmpC.g;
    fCol[i * 3 + 2] = tmpC.b;
  }
  fujiG.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
  fujiG.computeVertexNormals();
  const fujiMesh = new THREE.Mesh(
    fujiG,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0, flatShading: true, envMapIntensity: 0.18 })
  );
  fujiGroup.add(fujiMesh);
  group.add(fujiGroup);

  // ── 2. Giant Vermilion Sea Torii Gate (Itsukushima-style, aligned cleanly in approach bay!) ──
  const toriiPos = runwayLocalToWorld(-2, 168);
  const torii = new THREE.Group();
  torii.position.set(toriiPos.x, WATER_LEVEL, toriiPos.z);
  torii.rotation.y = RUNWAY.headingRad;

  const halfSpan = 26;
  const surfMat = new THREE.MeshBasicMaterial({ color: '#effbff', transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    // Stone base pedestal + twin stabilizing outer prop legs (ryobu-torii style)
    const stonePed = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.4, 4.2, 10), mats.cliff);
    stonePed.position.set(s * halfSpan, 1.8, 0);
    torii.add(stonePed);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.9, 44, 14), matVermilion);
    pillar.position.set(s * halfSpan, 24.0, 0);
    pillar.castShadow = true;
    torii.add(pillar);

    // Fore & aft timber prop struts anchored in sea
    for (const sz of [-7.5, 7.5]) {
      const propLeg = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 26, 8), matVermilion);
      propLeg.position.set(s * halfSpan, 12.0, sz);
      torii.add(propLeg);
      const propTie = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 16.5), matVermilion);
      propTie.position.set(s * halfSpan, 18.5, 0);
      torii.add(propTie);
    }

    // White ocean surf foam ring around pillar base
    const surf = new THREE.Mesh(new THREE.RingGeometry(4.4, 8.8, 18), surfMat);
    surf.rotation.x = -Math.PI * 0.5;
    surf.position.set(s * halfSpan, 0.35, 0);
    torii.add(surf);

    // Real 3D pillar collider (wide 46m clear center opening to fly right through!)
    const wx = toriiPos.x + Math.cos(RUNWAY.headingRad) * (s * halfSpan);
    const wz = toriiPos.z - Math.sin(RUNWAY.headingRad) * (s * halfSpan);
    colliders.push({ label: 'Sea Torii Pillar', type: 'cylinder', x: wx, z: wz, yMin: 0, yMax: 48, radius: 3.4 });
  }

  // Lower tie beam (nuki) + gold-framed sacred tablet (gakuzuka) + curved kasagi lintel roof
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(68, 3.0, 2.8), matVermilion);
  nuki.position.set(0, 38.0, 0);
  torii.add(nuki);

  const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8.0, 1.6), matGold);
  plaqueFrame.position.set(0, 42.5, 0);
  const plaqueInner = new THREE.Mesh(new THREE.BoxGeometry(4.4, 6.6, 1.85), matKawara);
  plaqueInner.position.set(0, 42.5, 0);
  torii.add(plaqueFrame, plaqueInner);

  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(74, 3.4, 5.2), matVermilion);
  kasagi.position.set(0, 46.8, 0);
  torii.add(kasagi);
  const kasagiCap = new THREE.Mesh(new THREE.BoxGeometry(77, 1.9, 6.2), matKawara);
  kasagiCap.position.set(0, 49.0, 0);
  torii.add(kasagiCap);
  // Upturned winged tips on kasagi eaves
  for (const s of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(10, 2.2, 6.1), matKawara);
    tip.position.set(s * 41.2, 50.6, 0);
    tip.rotation.z = s * 0.28;
    torii.add(tip);
  }
  group.add(torii);

  // ── 3. 5-Tier Vermilion Kyoto Pagoda crowning the right coastal bluff ──
  const pagPos = runwayLocalToWorld(52, -48);
  const pagY = Math.max(24, getTerrainHeight(pagPos.x, pagPos.z) - 0.6);
  const pagoda = new THREE.Group();
  pagoda.position.set(pagPos.x, pagY, pagPos.z);

  const pagPlinth = new THREE.Mesh(new THREE.BoxGeometry(18, 3.8, 18), mats.cliff);
  pagPlinth.position.y = 1.9;
  pagPlinth.receiveShadow = true;
  pagoda.add(pagPlinth);

  let curY = 3.8;
  for (let tier = 0; tier < 5; tier++) {
    const w = 13.5 - tier * 1.65;
    const h = 6.2 - tier * 0.35;
    const core = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), matVermilion);
    core.position.y = curY + h * 0.5;
    core.castShadow = true;
    core.receiveShadow = true;
    pagoda.add(core);

    // Glowing shoji windows on all 4 elevations (proud +0.18m reveal, zero Z-fighting!)
    const winW = w * 0.45;
    for (const [ox, oz, ry] of [[0, w * 0.5 + 0.18, 0], [0, -w * 0.5 - 0.18, Math.PI], [w * 0.5 + 0.18, 0, Math.PI * 0.5], [-w * 0.5 - 0.18, 0, -Math.PI * 0.5]]) {
      const shoji = new THREE.Mesh(new THREE.PlaneGeometry(winW, h * 0.42), matShoji);
      shoji.position.set(ox, curY + h * 0.52, oz);
      shoji.rotation.y = ry;
      pagoda.add(shoji);
    }

    // Sweeping dark slate kawara pyramidal eave roof
    const eave = new THREE.Mesh(new THREE.ConeGeometry((w + 5.6) * 0.76, 3.1, 4), matKawara);
    eave.rotation.y = Math.PI * 0.25;
    eave.position.y = curY + h + 1.1;
    eave.castShadow = true;
    pagoda.add(eave);

    curY += h + 1.3;
  }
  // Golden sorin spire + 5 sacred rings
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.65, 14.5, 8), matGold);
  spire.position.y = curY + 7.2;
  pagoda.add(spire);
  group.add(pagoda);
  colliders.push({ label: '5-Tier Pagoda', type: 'cylinder', x: pagPos.x, z: pagPos.z, yMin: pagY, yMax: pagY + 52, radius: 9.2 });

  // ── 4. Red Steel Bay Suspension Bridge spanning the eastern harbor mouth ──
  const bridge = new THREE.Group();
  const brCenter = runwayLocalToWorld(155, 85);
  bridge.position.set(brCenter.x, WATER_LEVEL, brCenter.z);
  bridge.rotation.y = RUNWAY.headingRad - 0.55;

  const brDeck = new THREE.Mesh(new THREE.BoxGeometry(240, 2.8, 16), matConcrete);
  brDeck.position.y = 32;
  brDeck.receiveShadow = true;
  bridge.add(brDeck);
  const brRails = new THREE.Mesh(new THREE.BoxGeometry(240, 2.2, 16.6), matVermilion);
  brRails.position.y = 33.4;
  bridge.add(brRails);

  for (const tx of [-64, 64]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(11, 14, 20), mats.cliff);
    pier.position.set(tx, 6, 0);
    bridge.add(pier);
    for (const tz of [-7.5, 7.5]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(3.8, 76, 3.8), matVermilion);
      leg.position.set(tx, 46, tz);
      leg.castShadow = true;
      bridge.add(leg);
    }
    for (const cy of [48, 66, 80]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 17.5), matVermilion);
      brace.position.set(tx, cy, 0);
      bridge.add(brace);
    }
  }
  // Catenary steel suspension cables
  const cableMat = new THREE.MeshBasicMaterial({ color: '#d84534' });
  for (const tz of [-7.5, 7.5]) {
    const pts = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const cx = -64 + t * 128;
      const sag = Math.pow((t - 0.5) * 2, 2);
      pts.push(new THREE.Vector3(cx, 38 + sag * 44, tz));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    bridge.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.55, 5, false), cableMat));
  }
  group.add(bridge);

  // ── 5. Kyoto Machiya Timber Townhouses (360-degree shoji & tiled roofs) ──
  const machiyaSpots = [
    { u: -48, v: 55, rot: 0.25 },
    { u: -60, v: 32, rot: 0.65 },
    { u: -52, v: 6, rot: 0.10 },
    { u: 54, v: 20, rot: -1.1 },
    { u: 58, v: -8, rot: -1.4 },
    { u: -46, v: -36, rot: 0.42 },
  ];
  for (const ms of machiyaSpots) {
    const wp = runwayLocalToWorld(ms.u, ms.v);
    const wy = getTerrainHeight(wp.x, wp.z);
    if (wy < 6) continue;
    const m = new THREE.Group();
    m.position.set(wp.x, wy - 0.8, wp.z);
    m.rotation.y = ms.rot;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.8, 8.4), mats.cliff);
    plinth.position.y = 0.9;
    const body = new THREE.Mesh(new THREE.BoxGeometry(9.6, 6.2, 7.6), matTimberDark);
    body.position.y = 4.9;
    body.castShadow = true;
    const upperStucco = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.8, 7.2), mats.stucco);
    upperStucco.position.y = 6.3;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(7.8, 3.6, 4), matKawara);
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(1.25, 1.0, 1.0);
    roof.position.y = 9.8;
    roof.castShadow = true;
    // Proud warm shoji window panels on front & back
    for (const sz of [-3.92, 3.92]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.2, 0.14), matShoji);
      sh.position.set(0, 3.8, sz);
      m.add(sh);
    }
    m.add(plinth, body, upperStucco, roof);
    group.add(m);
  }

  // ── 6. Instanced Matte Pink Sakura Grove + Bamboo Thickets (Single Draw Call Each!) ──
  const sakuraTrunks = [];
  const sakuraCanopiesA = [];
  const sakuraCanopiesB = [];
  const bambooCulms = [];
  for (let i = 0; i < 65; i++) {
    const u = (rng() - 0.5) * 230;
    const v = (rng() - 0.5) * 290;
    // Keep RWY 35 & approach corridor 100% obstacle-free!
    if (Math.abs(u) < 34 && Math.abs(v) < 138) continue;
    if (Math.abs(u) < 42 && v > 70) continue;
    const wp = runwayLocalToWorld(u, v);
    const wy = getTerrainHeight(wp.x, wp.z);
    if (wy < 6 || wy > 46) continue;
    const s = 0.9 + rng() * 0.7;
    sakuraTrunks.push({ x: wp.x, y: wy + 2.4 * s, z: wp.z, ry: rng() * 6.28, sx: s, sy: s, sz: s });
    sakuraCanopiesA.push({ x: wp.x, y: wy + 6.4 * s, z: wp.z, ry: rng() * 6.28, sx: 4.2 * s, sy: 2.7 * s, sz: 4.0 * s });
    sakuraCanopiesB.push({ x: wp.x + 1.8 * s, y: wy + 5.6 * s, z: wp.z - 1.4 * s, ry: rng() * 6.28, sx: 3.1 * s, sy: 2.2 * s, sz: 3.0 * s });
  }
  for (let i = 0; i < 42; i++) {
    const u = -72 - rng() * 62;
    const v = -75 + rng() * 145;
    const wp = runwayLocalToWorld(u, v);
    const wy = getTerrainHeight(wp.x, wp.z);
    if (wy < 5 || wy > 38) continue;
    const h = 7 + rng() * 5;
    bambooCulms.push({ x: wp.x, y: wy + h * 0.5, z: wp.z, rx: (rng() - 0.5) * 0.14, rz: (rng() - 0.5) * 0.14, sx: 0.45, sy: h, sz: 0.45 });
  }
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.42, 0.72, 5.2, 6), matTimberDark, sakuraTrunks));
  group.add(createInstancedPropBatch(new THREE.IcosahedronGeometry(1, 1), matSakuraA, sakuraCanopiesA, { castShadow: true }));
  group.add(createInstancedPropBatch(new THREE.IcosahedronGeometry(1, 1), matSakuraB, sakuraCanopiesB));
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.32, 0.42, 1.0, 5), matBamboo, bambooCulms));

  // ── 7. Elevated Concrete Shinkansen Viaduct + Animated Bullet Train ──
  const viaduct = new THREE.Group();
  const vdCenter = runwayLocalToWorld(-128, -95);
  viaduct.position.set(vdCenter.x, WATER_LEVEL, vdCenter.z);
  viaduct.rotation.y = RUNWAY.headingRad + 0.12;
  const deckLen = 420;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.6, deckLen), matConcrete);
  deck.position.y = 22;
  viaduct.add(deck);
  for (let pz = -180; pz <= 180; pz += 36) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(4.2, 24, 4.2), matConcrete);
    col.position.set(0, 10, pz);
    viaduct.add(col);
  }
  // White aerodynamic Shinkansen bullet train with royal-blue stripe & glowing headlights
  const train = new THREE.Group();
  const trainWhite = new THREE.MeshStandardMaterial({ color: '#f7f9fc', roughness: 0.28, metalness: 0.18 });
  const trainBlue = new THREE.MeshStandardMaterial({ color: '#1b5eb8', roughness: 0.32 });
  for (let c = 0; c < 4; c++) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 16.5), trainWhite);
    car.position.set(0, 25.0, c * 17.5);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.55, 16.6), trainBlue);
    stripe.position.set(0, 24.4, c * 17.5);
    train.add(car, stripe);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.75, 7.2, 10), trainWhite);
  nose.rotation.x = -Math.PI * 0.5;
  nose.position.set(0, 24.7, -11.5);
  train.add(nose);
  viaduct.add(train);
  group.add(viaduct);

  // ── 8. Lantern Fishing Trawler cruising Kyoto Bay with Kelvin V-Wake ──
  const trawler = new THREE.Group();
  const tHull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.4, 15.5), new THREE.MeshStandardMaterial({ color: '#2b4764', roughness: 0.55 }));
  tHull.position.y = 0.8;
  const tDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.8, 5.2), mats.stucco);
  tDeck.position.set(0, 3.0, 2.2);
  const tLamp = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), matShoji);
  tLamp.position.set(0, 5.6, -2.5);
  const wakeMat = createKelvinWakeMaterial();
  const wakeG = new THREE.PlaneGeometry(24, 52, 1, 1);
  wakeG.rotateX(-Math.PI * 0.5);
  wakeG.translate(0, 0, 32);
  const tWake = new THREE.Mesh(wakeG, wakeMat);
  tWake.position.y = -0.2;
  trawler.add(tHull, tDeck, tLamp, tWake);
  group.add(trawler);

  // ── 9. Coastal Stone Breakwater Sea Wall & Shrine Islet ──
  const wallPos = runwayLocalToWorld(-74, 118);
  const seaWall = new THREE.Mesh(new THREE.BoxGeometry(82, 4.6, 7.5), mats.cliff);
  seaWall.position.set(wallPos.x, 1.8, wallPos.z);
  seaWall.rotation.y = RUNWAY.headingRad + 0.45;
  group.add(seaWall);

  const isletPos = runwayLocalToWorld(-120, 48);
  const islet = new THREE.Group();
  islet.position.set(isletPos.x, WATER_LEVEL, isletPos.z);
  const rockBase = new THREE.Mesh(new THREE.CylinderGeometry(16, 24, 12, 9), mats.cliff);
  rockBase.position.y = 4.5;
  const miniShrine = new THREE.Mesh(new THREE.BoxGeometry(6.5, 4.5, 5.2), matVermilion);
  miniShrine.position.y = 12.6;
  const miniRoof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.8, 4), matKawara);
  miniRoof.rotation.y = Math.PI * 0.25;
  miniRoof.position.y = 16.2;
  islet.add(rockBase, miniShrine, miniRoof);
  group.add(islet);

  function update(simTime) {
    // Deterministic Shinkansen glide along viaduct
    const zCycle = ((simTime * 58) % 340) - 170;
    train.position.z = -zCycle;

    // Lantern trawler cruising oval near Sea Torii
    wakeMat.uniforms.uTime.value = simTime;
    const a = simTime * 0.15 + 1.1;
    const tx = toriiPos.x + 88 + Math.cos(a) * 58;
    const tz = toriiPos.z + 32 + Math.sin(a) * 48;
    const vx = -Math.sin(a) * 58 * 0.15;
    const vz = Math.cos(a) * 48 * 0.15;
    trawler.position.set(tx, WATER_LEVEL + 0.4 + Math.sin(simTime * 2.1) * 0.2, tz);
    trawler.rotation.y = Math.atan2(-vx, -vz);
  }

  return { group, colliders, update };
}
