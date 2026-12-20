/**
 * World Map 04: Coastal Metropolis & Alpine Fjord (v9 — Glaciated U-Shaped Fjord + Non-Overlapping City Grid).
 * Built strictly to Urban Zoning & Anti-Tembus-Pasang rules:
 *  - Deep U-shaped sapphire Fjord channel bordered on East by flat concrete Harbor Metropolis
 *    (y = 28m seawall quay — ZERO green grass under towers!) and on West by glaciated basalt cliffs
 *  - Explicit non-overlapping Downtown Parcel Grid (minimum 10m paved avenues between EVERY tower!)
 *  - Trio of Gold-Crowned Art-Deco Skyscrapers + 12 supporting midtown towers with correlated
 *    twilight office window PBR + rooftop HVAC penthouses & illuminated sunburst spires
 *  - 260m Orange Suspension Bridge spanning pure OPEN FJORD WATER (u = -196 -> +42 at v = -175)
 *    with twin caisson towers, parabolic cables, REAL vertical suspender hangers & shoreline anchorages
 *  - Multi-segment sculpted glaciated Alpine Fjord peaks + cascading glacial cliff waterfall
 *  - Engineered concrete container wharf, rail-mounted Port Gantry Cranes, Freighter & Nordic Ferry
 */
import * as THREE from '../../vendor/three.module.min.js';
import { RUNWAY, WATER_LEVEL } from '../config.js';
import { createInstancedPropBatch } from '../optimizer.js';
import { createKelvinWakeMaterial, createWaterfallFlowMaterial } from '../shaders.js';
import { createArtDecoFacadeTextures, createConcretePortTextures } from '../textures.js';

export function buildMetropolisFjordWorld(mats, preset, rng, helpers) {
  const { runwayLocalToWorld, getTerrainHeight } = helpers;
  const group = new THREE.Group();
  group.name = 'MetropolisFjordWorld';
  const colliders = [];
  const footprints = [];

  const CITY_Y = RUNWAY.elevation - 0.16;
  const decoTex = createArtDecoFacadeTextures();
  const portTex = createConcretePortTextures();

  const matBridgeOrange = new THREE.MeshStandardMaterial({ color: '#d84e28', roughness: 0.40, metalness: 0.36, envMapIntensity: 0.68 });
  const matConcrete = new THREE.MeshStandardMaterial({
    color: '#88929c',
    map: portTex.map,
    bumpMap: portTex.bumpMap,
    bumpScale: 0.25,
    roughness: 0.88,
    metalness: 0.04,
    envMapIntensity: 0.26,
  });
  const matSeawall = new THREE.MeshStandardMaterial({ color: '#535d68', roughness: 0.90, metalness: 0.04, envMapIntensity: 0.24 });
  const matArtDecoMain = new THREE.MeshStandardMaterial({
    map: decoTex.map,
    bumpMap: decoTex.bumpMap,
    bumpScale: 0.38,
    emissive: '#ffffff',
    emissiveMap: decoTex.emissiveMap,
    emissiveIntensity: 0.86,
    roughness: 0.56,
    metalness: 0.26,
    envMapIntensity: 0.62,
  });
  const matCityBlock = new THREE.MeshStandardMaterial({
    color: '#c6d0da',
    map: decoTex.map,
    bumpMap: decoTex.bumpMap,
    bumpScale: 0.28,
    emissive: '#ffe09e',
    emissiveMap: decoTex.emissiveMap,
    emissiveIntensity: 0.72,
    roughness: 0.60,
    metalness: 0.30,
    envMapIntensity: 0.55,
  });
  const matGoldCrown = new THREE.MeshStandardMaterial({
    color: '#f2c858',
    emissive: '#755214',
    emissiveIntensity: 0.48,
    roughness: 0.22,
    metalness: 0.88,
    envMapIntensity: 1.0,
  });
  const matWinLit = new THREE.MeshBasicMaterial({ color: '#ffe194' });
  const matCraneTeal = new THREE.MeshStandardMaterial({ color: '#227c85', roughness: 0.46, metalness: 0.48 });
  const matPine = new THREE.MeshStandardMaterial({ color: '#29573b', roughness: 0.96, metalness: 0.0, flatShading: true, envMapIntensity: 0.20 });
  const matPineDark = new THREE.MeshStandardMaterial({ color: '#1d422c', roughness: 0.96, metalness: 0.0, flatShading: true, envMapIntensity: 0.20 });

  function registerFootprint(label, u, v, hw, hd) {
    footprints.push({ label, u, v, hw, hd });
  }

  // ── 0. Solid Engineered Concrete Harbor & Waterfront Metropolis Deck (Zero gaps, zero grass under towers!) ──
  const deckPos = runwayLocalToWorld(82, 20);
  const citySlab = new THREE.Mesh(new THREE.BoxGeometry(224, CITY_Y + 4, 266), matConcrete);
  citySlab.position.set(deckPos.x, CITY_Y * 0.5 - 2.04, deckPos.z);
  citySlab.rotation.y = RUNWAY.headingRad;
  citySlab.receiveShadow = true;
  group.add(citySlab);

  const swPos = runwayLocalToWorld(-30, 20);
  const seawall = new THREE.Mesh(new THREE.BoxGeometry(4.5, CITY_Y + 5, 268), matSeawall);
  seawall.position.set(swPos.x, CITY_Y * 0.5 - 1.8, swPos.z);
  seawall.rotation.y = RUNWAY.headingRad;
  seawall.receiveShadow = true;
  group.add(seawall);

  // North concrete seawall bulkhead framing runway end overlooking the open Fjord narrows (v = -114)
  const nwPos = runwayLocalToWorld(82, -114);
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(228, CITY_Y + 5, 4.5), matSeawall);
  northWall.position.set(nwPos.x, CITY_Y * 0.5 - 1.8, nwPos.z);
  northWall.rotation.y = RUNWAY.headingRad;
  group.add(northWall);

  // ── 1. 260m Monumental Orange Suspension Bridge spanning PURE OPEN FJORD WATER (v = -178!) ──
  // West anchorage u = -202 (meets West Fjord cliff cleanly!), East anchorage u = +54 (concrete pier),
  // Twin Art-Deco orange towers in open fjord water at u = -132 and u = -16!
  const brCenter = runwayLocalToWorld(-74, -178);
  const bridge = new THREE.Group();
  bridge.position.set(brCenter.x, WATER_LEVEL, brCenter.z);
  bridge.rotation.y = RUNWAY.headingRad;

  const deckY = 44;
  const spanLen = 264;
  const roadDeck = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 3.8, 20), matBridgeOrange);
  roadDeck.position.y = deckY;
  roadDeck.castShadow = true;
  const asphaltTop = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.42, 17.4), new THREE.MeshStandardMaterial({ color: '#2b323b', roughness: 0.88 }));
  asphaltTop.position.y = deckY + 2.1;
  bridge.add(roadDeck, asphaltTop);

  // Shoreline Concrete Anchorage Blocks (x = -130 West Cliff, x = +130 East Harbor Pier)
  for (const ax of [-130, 130]) {
    const abut = new THREE.Mesh(new THREE.BoxGeometry(18, deckY + 4, 24), matConcrete);
    abut.position.set(ax, deckY * 0.5, 0);
    bridge.add(abut);
  }

  // Twin Art-Deco Stepped Steel Towers on Concrete Sea Caissons in Open Fjord Narrows
  const towerXs = [-64, 64];
  for (const tx of towerXs) {
    const caisson = new THREE.Mesh(new THREE.BoxGeometry(16, 16, 26), matConcrete);
    caisson.position.set(tx, 7, 0);
    bridge.add(caisson);
    for (const tz of [-9.6, 9.6]) {
      const legLow = new THREE.Mesh(new THREE.BoxGeometry(5.6, 58, 5.6), matBridgeOrange);
      legLow.position.set(tx, 39, tz);
      legLow.castShadow = true;
      const legHigh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 48, 4.2), matBridgeOrange);
      legHigh.position.set(tx, 89, tz);
      legHigh.castShadow = true;
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff4a38' }));
      beacon.position.set(tx, 114.5, tz);
      bridge.add(legLow, legHigh, beacon);
    }
    for (const cy of [58, 78, 96, 109]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.6, 21.8), matBridgeOrange);
      strut.position.set(tx, cy, 0);
      bridge.add(strut);
    }
  }

  // Parabolic Suspension Cables + Backstays + REAL Vertical Suspender Hangers + Warm Cable Pearls!
  const cableMat = new THREE.MeshBasicMaterial({ color: '#e45c32' });
  const lampG = new THREE.SphereGeometry(0.65, 6, 6);
  const hangerG = new THREE.CylinderGeometry(0.20, 0.20, 1.0, 4);
  const hangerTransforms = [];
  for (const tz of [-9.6, 9.6]) {
    const mainPts = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const x = -64 + t * 128;
      const y = deckY + 8 + Math.pow((t - 0.5) * 2, 2) * 59;
      mainPts.push(new THREE.Vector3(x, y, tz));
      if (k > 0 && k < 16 && k % 2 === 0) {
        const hLen = y - deckY;
        hangerTransforms.push({ x, y: deckY + hLen * 0.5, z: tz, sx: 1, sy: hLen, sz: 1 });
        const pearl = new THREE.Mesh(lampG, matWinLit);
        pearl.position.set(x, y + 0.9, tz);
        bridge.add(pearl);
      }
    }
    bridge.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mainPts), 20, 0.74, 6, false), cableMat));

    // Backstay side cables connecting towers down cleanly to West & East shoreline anchorages
    for (const dir of [-1, 1]) {
      const sidePts = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const x = dir * (64 + t * 66);
        const y = deckY + 2 + Math.pow(1 - t, 1.55) * 65;
        sidePts.push(new THREE.Vector3(x, y, tz));
        if (k > 0 && k < 8 && k % 2 === 0) {
          const hLen = y - deckY;
          hangerTransforms.push({ x, y: deckY + hLen * 0.5, z: tz, sx: 1, sy: hLen, sz: 1 });
        }
      }
      bridge.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sidePts), 12, 0.66, 6, false), cableMat));
    }
  }
  bridge.add(createInstancedPropBatch(hangerG, matBridgeOrange, hangerTransforms));
  group.add(bridge);

  // ── 2. Explicit Non-Overlapping Urban Parcel Grid (ZERO Overlapping Skyscrapers!) ──
  // Columns: u = 60, 92, 126, 160 (32–34m pitch, max building width 20m -> >= 12m avenues!)
  // Rows:    v = -84, -48, -12, +24 (36m pitch, max building depth 20m -> >= 16m cross-streets!)
  const heroTowers = [
    { u: 92, v: -84, w: 20, d: 20, h: 118, name: 'Fjord Sentinel Tower' },
    { u: 126, v: -48, w: 19, d: 19, h: 98, name: 'Nordic Crown Tower' },
    { u: 92, v: -12, w: 18, d: 18, h: 86, name: 'Harbor Spire Tower' },
  ];
  for (const ts of heroTowers) {
    const wp = runwayLocalToWorld(ts.u, ts.v);
    registerFootprint(ts.name, ts.u, ts.v, ts.w * 0.5 + 1.0, ts.d * 0.5 + 1.0);
    const sk = new THREE.Group();
    sk.position.set(wp.x, CITY_Y, wp.z);
    sk.rotation.y = RUNWAY.headingRad;

    // 4-tier Art-Deco setback silhouette + illuminated gold cornice bands + sunlit pyramidal crown spire
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(ts.w + 1.6, 5.0, ts.d + 1.6), matConcrete);
    plinth.position.y = 2.5;
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(ts.w, ts.h * 0.50, ts.d), matArtDecoMain);
    t1.position.y = 5.0 + ts.h * 0.25;
    t1.castShadow = true;
    const collar1 = new THREE.Mesh(new THREE.BoxGeometry(ts.w + 0.8, 1.5, ts.d + 0.8), matGoldCrown);
    collar1.position.y = 5.0 + ts.h * 0.50;

    const t2 = new THREE.Mesh(new THREE.BoxGeometry(ts.w * 0.76, ts.h * 0.26, ts.d * 0.76), matArtDecoMain);
    t2.position.y = 5.0 + ts.h * 0.63;
    const collar2 = new THREE.Mesh(new THREE.BoxGeometry(ts.w * 0.80, 1.3, ts.d * 0.80), matGoldCrown);
    collar2.position.y = 5.0 + ts.h * 0.76;

    const t3 = new THREE.Mesh(new THREE.BoxGeometry(ts.w * 0.52, ts.h * 0.12, ts.d * 0.52), matArtDecoMain);
    t3.position.y = 5.0 + ts.h * 0.82;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(ts.w * 0.34, ts.h * 0.15, 4), matGoldCrown);
    crown.rotation.y = Math.PI * 0.25;
    crown.position.y = 5.0 + ts.h * 0.95;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 12, 6), matGoldCrown);
    spire.position.y = 5.0 + ts.h * 1.03 + 5.0;

    sk.add(plinth, t1, collar1, t2, collar2, t3, crown, spire);
    group.add(sk);
    colliders.push({ label: ts.name, type: 'cylinder', x: wp.x, z: wp.z, yMin: CITY_Y, yMax: CITY_Y + ts.h + 18, radius: ts.w * 0.56 });
  }

  // Supporting Midtown Skyline Blocks strictly occupying empty parcel cells (ZERO overlap!)
  const midtownParcels = [
    { u: 60, v: -84, w: 16, d: 16, h: 48 },
    { u: 60, v: -48, w: 16, d: 18, h: 58 },
    { u: 60, v: -12, w: 16, d: 16, h: 42 },
    { u: 60, v: 24, w: 16, d: 16, h: 34 },
    { u: 92, v: -48, w: 18, d: 18, h: 66 },
    { u: 92, v: 24, w: 18, d: 16, h: 44 },
    { u: 126, v: -84, w: 18, d: 18, h: 72 },
    { u: 126, v: -12, w: 18, d: 18, h: 62 },
    { u: 126, v: 24, w: 18, d: 16, h: 46 },
    { u: 160, v: -84, w: 18, d: 18, h: 56 },
    { u: 160, v: -48, w: 18, d: 18, h: 64 },
    { u: 160, v: -12, w: 18, d: 18, h: 50 },
  ];
  const blockTransforms = [];
  const roofCapTransforms = [];
  for (const mp of midtownParcels) {
    const wp = runwayLocalToWorld(mp.u, mp.v);
    registerFootprint(`Midtown_${mp.u}_${mp.v}`, mp.u, mp.v, mp.w * 0.5 + 1.0, mp.d * 0.5 + 1.0);
    blockTransforms.push({ x: wp.x, y: CITY_Y + mp.h * 0.5, z: wp.z, ry: RUNWAY.headingRad, sx: mp.w, sy: mp.h, sz: mp.d });
    // Rooftop mechanical penthouse cap
    roofCapTransforms.push({ x: wp.x, y: CITY_Y + mp.h + 2.4, z: wp.z, ry: RUNWAY.headingRad, sx: mp.w * 0.52, sy: 4.8, sz: mp.d * 0.52 });
  }
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matCityBlock, blockTransforms, { castShadow: true }));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matConcrete, roofCapTransforms));

  // ── 3. Engineered Concrete Container Wharf, Port Gantry Cranes & Freighter (u = +78, v = +88) ──
  const wharfPos = runwayLocalToWorld(78, 88);
  const wharf = new THREE.Mesh(new THREE.BoxGeometry(72, CITY_Y + 2, 56), matConcrete);
  wharf.position.set(wharfPos.x, CITY_Y * 0.5, wharfPos.z);
  wharf.rotation.y = RUNWAY.headingRad;
  group.add(wharf);

  for (let c = 0; c < 2; c++) {
    const cp = runwayLocalToWorld(70 + c * 24, 88);
    const crane = new THREE.Group();
    crane.position.set(cp.x, CITY_Y, cp.z);
    crane.rotation.y = RUNWAY.headingRad;
    for (const lx of [-5.5, 5.5]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.8, 28, 1.8), matCraneTeal);
      leg.position.set(lx, 14, 0);
      crane.add(leg);
    }
    const jib = new THREE.Mesh(new THREE.BoxGeometry(34, 2.2, 4.0), matCraneTeal);
    jib.position.set(4, 26.5, 0);
    crane.add(jib);
    group.add(crane);
  }

  // Ocean Container Freighter moored cleanly in deep Fjord channel (u = -84, v = +62)
  const freighter = new THREE.Group();
  const frPos = runwayLocalToWorld(-84, 62);
  freighter.position.set(frPos.x, WATER_LEVEL + 1.2, frPos.z);
  freighter.rotation.y = RUNWAY.headingRad;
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

  // ── 4. High-Resolution Sculpted Glaciated Alpine Fjord Massifs + Glacial Cliff Waterfall ──
  function makeGlacialMassif(radius, height, seed) {
    const g = new THREE.CylinderGeometry(radius * 0.06, radius, height, 22, 8);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const cPineBase = new THREE.Color('#28433d').lerp(new THREE.Color(preset.fogColor), 0.22);
    const cGranite = new THREE.Color('#475566').lerp(new THREE.Color(preset.fogColor), 0.18);
    const cSnow = new THREE.Color('#f7f5f2').lerp(new THREE.Color(preset.sunColor), 0.14);
    const tmp = new THREE.Color();

    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const hNorm = (vy + height * 0.5) / height;
      const ang = Math.atan2(vz, vx);
      // Multi-octave organic alpine ridgelines (zero stiff 7-sided cone pyramids!)
      const ridge =
        Math.sin(ang * 3.0 + seed) * 0.20 +
        Math.cos(ang * 5.0 - seed * 1.4) * 0.13 +
        Math.sin(ang * 9.0 + hNorm * 5.0) * 0.06;
      const concavity = 1.0 - Math.sin(hNorm * Math.PI) * 0.14;
      p.setXYZ(
        i,
        vx * (1 + ridge * (1 - hNorm * 0.3)) * concavity,
        vy + Math.sin(ang * 4.0 + seed) * height * 0.055 * hNorm,
        vz * (1 - ridge * 0.55) * concavity
      );

      const snowLine = 0.48 + Math.sin(ang * 5.0 + seed) * 0.11 + Math.cos(ang * 11.0) * 0.05;
      if (hNorm > snowLine) tmp.copy(cGranite).lerp(cSnow, Math.min(1, (hNorm - snowLine) / 0.15));
      else if (hNorm < 0.25) tmp.copy(cPineBase).lerp(cGranite, hNorm / 0.25);
      else tmp.copy(cGranite);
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

  // Positioned cleanly behind the West Fjord wall & northern fjord headlands (never clipping the bridge!)
  const massifSpecs = [
    { u: -345, v: -365, r: 245, h: 270, seed: 0.8 },
    { u: -85, v: -560, r: 295, h: 315, seed: 2.1 },
    { u: 245, v: -540, r: 265, h: 280, seed: 3.7 },
    { u: -380, v: -85, r: 215, h: 235, seed: 5.2 },
  ];
  for (const ms of massifSpecs) {
    const wp = runwayLocalToWorld(ms.u, ms.v);
    const peak = makeGlacialMassif(ms.r, ms.h, ms.seed);
    peak.position.set(wp.x, ms.h * 0.44 - 14, wp.z);
    peak.scale.set(1.32, 1.0, 0.88);
    group.add(peak);
  }

  // Glacial Cliff Waterfall plunging down the West Fjord Wall into sapphire fjord water
  const wfMat = createWaterfallFlowMaterial();
  const wfPos = runwayLocalToWorld(-212, -88);
  const wfMesh = new THREE.Mesh(new THREE.PlaneGeometry(11, 95, 2, 8), wfMat);
  wfMesh.position.set(wfPos.x, 48, wfPos.z);
  wfMesh.rotation.y = RUNWAY.headingRad + Math.PI * 0.5;
  group.add(wfMesh);

  // ── 5. Waterfront Helipad ("H") cleanly separated 28m north of Windsock pole (u = -22, v = 14!) ──
  const heliPos = runwayLocalToWorld(-22, 14);
  const heliPad = new THREE.Group();
  heliPad.position.set(heliPos.x, CITY_Y + 0.08, heliPos.z);
  const padSlab = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 8.2, 0.55, 16), matSeawall);
  const padRing = new THREE.Mesh(new THREE.RingGeometry(5.5, 6.4, 20), new THREE.MeshBasicMaterial({ color: '#ffcf4d', side: THREE.DoubleSide }));
  padRing.rotation.x = -Math.PI * 0.5;
  padRing.position.y = 0.34;
  heliPad.add(padSlab, padRing);
  group.add(heliPad);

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

  // ── 6. Instanced Matte Alpine Spruce Pine Forest (Strictly clear of concrete parcels & runway!) ──
  const pineLow = [];
  const pineTop = [];
  for (let i = 0; i < 88; i++) {
    const u = i < 48 ? (22 + rng() * 22) : (-265 + rng() * 68);
    const v = -105 + rng() * 215;
    if (Math.abs(u) < 26 && v > -115 && v < 110) continue;
    if (footprints.some((f) => Math.abs(u - f.u) < f.hw + 5 && Math.abs(v - f.v) < f.hd + 5)) continue;
    const wp = runwayLocalToWorld(u, v);
    const wy = getTerrainHeight(wp.x, wp.z, 'fjord');
    if (wy < 14 || wy > 98) continue;
    const s = 0.85 + rng() * 0.72;
    pineLow.push({ x: wp.x, y: wy + 4.2 * s, z: wp.z, ry: rng() * 6.28, sx: 2.9 * s, sy: 8.2 * s, sz: 2.9 * s });
    pineTop.push({ x: wp.x, y: wy + 8.2 * s, z: wp.z, ry: rng() * 6.28, sx: 2.1 * s, sy: 6.0 * s, sz: 2.1 * s });
  }
  group.add(createInstancedPropBatch(new THREE.ConeGeometry(1, 1, 6), matPineDark, pineLow, { castShadow: true }));
  group.add(createInstancedPropBatch(new THREE.ConeGeometry(1, 1, 6), matPine, pineTop));

  function update(simTime) {
    wfMat.uniforms.uTime.value = simTime;
    wakeMat.uniforms.uTime.value = simTime;
    // Nordic ferry gliding smoothly down the deep sapphire Fjord channel
    const fv = -140 + ((simTime * 15) % 240);
    const fp = runwayLocalToWorld(-118, fv);
    ferry.position.set(fp.x, WATER_LEVEL + 0.4 + Math.sin(simTime * 1.9) * 0.16, fp.z);
    ferry.rotation.y = RUNWAY.headingRad;
  }

  return { group, colliders, footprints, update };
}
