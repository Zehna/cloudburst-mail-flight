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
  const matCraneYellow = new THREE.MeshStandardMaterial({ color: '#e5a922', roughness: 0.42, metalness: 0.44, envMapIntensity: 0.65 });
  const matGlassTeal = new THREE.MeshStandardMaterial({
    color: '#3a7a96',
    emissive: '#1a4256',
    emissiveIntensity: 0.32,
    roughness: 0.16,
    metalness: 0.72,
    envMapIntensity: 0.98,
  });
  const matSnowRoof = new THREE.MeshStandardMaterial({ color: '#f2f6fb', roughness: 0.86, metalness: 0.02, envMapIntensity: 0.30 });
  const matZeppelin = new THREE.MeshStandardMaterial({ color: '#dcd7cc', roughness: 0.34, metalness: 0.56, envMapIntensity: 0.85 });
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

  // Parabolic Suspension Cables + Backstays + Dense High-Contrast Vertical Suspenders + Bridge Traffic!
  const cableMat = new THREE.MeshBasicMaterial({ color: '#ec6838' });
  const lampG = new THREE.SphereGeometry(0.75, 6, 6);
  const hangerG = new THREE.CylinderGeometry(0.32, 0.32, 1.0, 5);
  const hangerTransforms = [];
  for (const tz of [-9.6, 9.6]) {
    const mainPts = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const x = -64 + t * 128;
      const y = deckY + 8 + Math.pow((t - 0.5) * 2, 2) * 59;
      mainPts.push(new THREE.Vector3(x, y, tz));
      if (k > 0 && k < 16) {
        const hLen = y - deckY;
        hangerTransforms.push({ x, y: deckY + hLen * 0.5, z: tz, sx: 1, sy: hLen, sz: 1 });
        if (k % 2 === 0) {
          const pearl = new THREE.Mesh(lampG, matWinLit);
          pearl.position.set(x, y + 1.05, tz);
          bridge.add(pearl);
        }
      }
    }
    bridge.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mainPts), 24, 1.08, 6, false), cableMat));

    // Backstay side cables connecting towers down cleanly to West & East shoreline anchorages
    for (const dir of [-1, 1]) {
      const sidePts = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const x = dir * (64 + t * 66);
        const y = deckY + 2 + Math.pow(1 - t, 1.55) * 65;
        sidePts.push(new THREE.Vector3(x, y, tz));
        if (k > 0 && k < 8) {
          const hLen = y - deckY;
          hangerTransforms.push({ x, y: deckY + hLen * 0.5, z: tz, sx: 1, sy: hLen, sz: 1 });
        }
      }
      bridge.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sidePts), 14, 0.96, 6, false), cableMat));
    }
  }
  bridge.add(createInstancedPropBatch(hangerG, matBridgeOrange, hangerTransforms));

  // Animated flowing bridge vehicle headlights/taillights crossing the 260m Orange Span!
  const bridgeCars = [];
  const matTailGlow = new THREE.MeshBasicMaterial({ color: '#ff4b3a' });
  for (let bci = 0; bci < 6; bci++) {
    const dir = bci % 2 === 0 ? 1 : -1;
    const dot = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 1.8), dir === 1 ? matWinLit : matTailGlow);
    dot.position.set(0, deckY + 3.0, dir * 3.8);
    bridge.add(dot);
    bridgeCars.push({ mesh: dot, dir, phase: bci * 42 });
  }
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

  // ── 2b. Exoskeletal Teal-Glass Helipad Skyscraper (Parcel u = 60, v = -48 — Board 4 Row 1 Col 2!) ──
  const gTowerPos = runwayLocalToWorld(60, -48);
  registerFootprint('Glass Helipad Tower', 60, -48, 9.5, 9.5);
  const gTower = new THREE.Group();
  gTower.position.set(gTowerPos.x, CITY_Y, gTowerPos.z);
  gTower.rotation.y = RUNWAY.headingRad;
  const gPodium = new THREE.Mesh(new THREE.BoxGeometry(18.2, 6.2, 18.2), matConcrete);
  gPodium.position.y = 3.1;
  const gShaft = new THREE.Mesh(new THREE.BoxGeometry(15.6, 66, 15.6), matGlassTeal);
  gShaft.position.y = 39.0;
  gShaft.castShadow = true;
  const gRim = new THREE.Mesh(new THREE.BoxGeometry(16.4, 2.2, 16.4), matSeawall);
  gRim.position.y = 72.5;
  // Rooftop concrete Helipad ring + crisp white "H" + corner aviation beacon
  const gPad = new THREE.Mesh(new THREE.RingGeometry(4.4, 5.2, 20), new THREE.MeshBasicMaterial({ color: '#ffcf4d', side: THREE.DoubleSide }));
  gPad.rotation.x = -Math.PI * 0.5;
  gPad.position.y = 73.7;
  const gH1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 4.4), matSnowRoof);
  gH1.position.set(-1.5, 73.72, 0);
  const gH2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 4.4), matSnowRoof);
  gH2.position.set(1.5, 73.72, 0);
  const gH3 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 0.9), matSnowRoof);
  gH3.position.set(0, 73.72, 0);
  gTower.add(gPodium, gShaft, gRim, gPad, gH1, gH2, gH3);
  // Signature diagonal steel exoskeletal X-bracing on all 4 curtain-wall faces!
  for (const [fx, fz, ry] of [[0, 7.95, 0], [0, -7.95, Math.PI], [7.95, 0, Math.PI * 0.5], [-7.95, 0, -Math.PI * 0.5]]) {
    for (const yBand of [22, 52]) {
      for (const tilt of [-0.46, 0.46]) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(0.65, 29, 0.42), matSeawall);
        brace.position.set(fx, yBand, fz);
        brace.rotation.y = ry;
        brace.rotation.z = tilt;
        gTower.add(brace);
      }
    }
  }
  group.add(gTower);
  colliders.push({ label: 'Glass Helipad Tower', type: 'cylinder', x: gTowerPos.x, z: gTowerPos.z, yMin: CITY_Y, yMax: CITY_Y + 76, radius: 10 });

  // ── 2c. Art-Deco Airship Mooring Mast (Parcel u = 60, v = -84) + Cruising Silver Zeppelin (Board 4 Row 3 Col 4!) ──
  const mastPos = runwayLocalToWorld(60, -84);
  registerFootprint('Airship Mooring Mast', 60, -84, 9.5, 9.5);
  const mooringMast = new THREE.Group();
  mooringMast.position.set(mastPos.x, CITY_Y, mastPos.z);
  mooringMast.rotation.y = RUNWAY.headingRad;
  const mBase = new THREE.Mesh(new THREE.BoxGeometry(15.2, 10.0, 15.2), matConcrete);
  mBase.position.y = 5.0;
  const mCollar = new THREE.Mesh(new THREE.BoxGeometry(16.0, 1.5, 16.0), matGoldCrown);
  mCollar.position.y = 10.4;
  mooringMast.add(mBase, mCollar);
  // Tapered 4-leg brass/steel lattice tower shaft + observation crown + glowing mooring lantern
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.95, 48, 6), matGoldCrown);
      leg.position.set(sx * 4.2, 34, sz * 4.2);
      leg.rotation.z = sx * 0.068;
      leg.rotation.x = -sz * 0.068;
      mooringMast.add(leg);
    }
  }
  for (const ty of [22, 34, 46, 56]) {
    const sp = 10.8 - (ty - 10) * 0.12;
    const ring = new THREE.Mesh(new THREE.BoxGeometry(sp, 1.2, sp), matSeawall);
    ring.position.y = ty;
    mooringMast.add(ring);
  }
  const mDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, 3.6, 10), matGoldCrown);
  mDeck.position.y = 59.5;
  const mSpire = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9.5, 8), matGoldCrown);
  mSpire.position.y = 66.0;
  const mBeacon = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 8), matWinLit);
  mBeacon.position.y = 71.2;
  mooringMast.add(mDeck, mSpire, mBeacon);
  group.add(mooringMast);
  colliders.push({ label: 'Airship Mooring Mast', type: 'cylinder', x: mastPos.x, z: mastPos.z, yMin: CITY_Y, yMax: CITY_Y + 72, radius: 9 });

  // Vintage Ribbed Silver-and-Cream Zeppelin Airship cruising high above the Fjord Narrows!
  const zeppelin = new THREE.Group();
  const zPts = [
    new THREE.Vector2(0.2, -26),
    new THREE.Vector2(4.6, -20),
    new THREE.Vector2(7.6, -10),
    new THREE.Vector2(8.2, 0),
    new THREE.Vector2(7.4, 11),
    new THREE.Vector2(4.2, 20),
    new THREE.Vector2(0.3, 25),
  ];
  const zHullG = new THREE.LatheGeometry(zPts, 16);
  zHullG.rotateX(Math.PI * 0.5);
  const zHull = new THREE.Mesh(zHullG, matZeppelin);
  const zBand1 = new THREE.Mesh(new THREE.TorusGeometry(7.95, 0.42, 6, 18), matGoldCrown);
  zBand1.position.z = -5;
  const zBand2 = new THREE.Mesh(new THREE.TorusGeometry(7.65, 0.36, 6, 18), matBridgeOrange);
  zBand2.position.z = 8;
  const zGondola = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 12.5), matSeawall);
  zGondola.position.set(0, -8.8, -2.5);
  const zWin = new THREE.Mesh(new THREE.BoxGeometry(3.35, 1.1, 8.8), matWinLit);
  zWin.position.set(0, -8.6, -2.5);
  // Cruciform tail fins
  const zFinV = new THREE.Mesh(new THREE.BoxGeometry(0.45, 13.5, 7.5), matBridgeOrange);
  zFinV.position.set(0, 0, 17.5);
  const zFinH = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.45, 7.5), matZeppelin);
  zFinH.position.set(0, 0, 17.5);
  zeppelin.add(zHull, zBand1, zBand2, zGondola, zWin, zFinV, zFinH);
  group.add(zeppelin);
  const zepOrigin = runwayLocalToWorld(-24, -196);

  // Supporting Midtown Skyline Blocks strictly occupying remaining empty parcel cells (ZERO overlap!)
  const midtownParcels = [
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

  // ── 3. Engineered Concrete Container Wharf, Yellow Rail Gantry Cranes, Freighter & Tugboat (Board 4!) ──
  const wharfPos = runwayLocalToWorld(78, 88);
  const wharf = new THREE.Mesh(new THREE.BoxGeometry(72, CITY_Y + 2, 56), matConcrete);
  wharf.position.set(wharfPos.x, CITY_Y * 0.5, wharfPos.z);
  wharf.rotation.y = RUNWAY.headingRad;
  group.add(wharf);

  // Port-Yellow A-Frame Lattice Rail Gantry Cranes with suspended orange spreader & lifted container!
  for (let c = 0; c < 2; c++) {
    const cp = runwayLocalToWorld(70 + c * 24, 88);
    const crane = new THREE.Group();
    crane.position.set(cp.x, CITY_Y, cp.z);
    crane.rotation.y = RUNWAY.headingRad;
    for (const lx of [-5.5, 5.5]) {
      for (const lz of [-3.6, 3.6]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.3, 30, 1.3), matCraneYellow);
        leg.position.set(lx, 15, lz);
        leg.castShadow = true;
        crane.add(leg);
      }
      const xTie = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 8.2), matCraneYellow);
      xTie.position.set(lx, 16, 0);
      crane.add(xTie);
    }
    const jib = new THREE.Mesh(new THREE.BoxGeometry(38, 2.2, 4.4), matCraneYellow);
    jib.position.set(4, 28.5, 0);
    const apex = new THREE.Mesh(new THREE.BoxGeometry(2.2, 8.5, 6.2), matCraneYellow);
    apex.position.set(0, 33.5, 0);
    const trolley = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 3.2), matBridgeOrange);
    trolley.position.set(-10 + c * 16, 26.2, 0);
    const cableL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 9.5, 4), matSeawall);
    cableL.position.set(-10 + c * 16, 21.0, 0);
    const liftedBox = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.0, 7.6), matBridgeOrange);
    liftedBox.position.set(-10 + c * 16, 15.2, 0);
    crane.add(jib, apex, trolley, cableL, liftedBox);
    group.add(crane);
  }

  // Heavy Harbor Tugboat with black rubber tire fenders & red-white wheelhouse (Board 4 Row 2 Col 4!)
  const tugboat = new THREE.Group();
  const tugHull = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.8, 16.5), new THREE.MeshStandardMaterial({ color: '#21303f', roughness: 0.56 }));
  tugHull.position.y = 1.1;
  const tugDeck = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.5, 15.6), matBridgeOrange);
  tugDeck.position.y = 2.6;
  const tugHouse = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.4, 6.2), mats.stucco);
  tugHouse.position.set(0, 4.4, 0.5);
  const tugBridge = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.3, 4.4), matWinLit);
  tugBridge.position.set(0, 5.1, 0.1);
  const tugFunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.95, 3.6, 8), matCraneYellow);
  tugFunnel.position.set(0, 6.8, 2.2);
  const tugFunnelTop = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.9, 8), matSeawall);
  tugFunnelTop.position.set(0, 8.4, 2.2);
  tugboat.add(tugHull, tugDeck, tugHouse, tugBridge, tugFunnel, tugFunnelTop);
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.92 });
  for (const sx of [-3.55, 3.55]) {
    for (const tz of [-4.8, -1.6, 1.6, 4.8]) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.24, 6, 10), tireMat);
      tire.rotation.y = Math.PI * 0.5;
      tire.position.set(sx, 1.4, tz);
      tugboat.add(tire);
    }
  }
  const tugPos = runwayLocalToWorld(-62, 34);
  tugboat.position.set(tugPos.x, WATER_LEVEL + 0.3, tugPos.z);
  tugboat.rotation.y = RUNWAY.headingRad - 0.35;
  group.add(tugboat);

  // ── 3b. Snow-Capped Alpine Timber Chalets nestled cleanly along Harbor & Fjord Terraces (Board 4 Row 1 Col 3!) ──
  const chaletSpecs = [
    { u: 36, v: -82, rot: -0.35, baseY: CITY_Y },
    { u: 36, v: -56, rot: 0.22, baseY: CITY_Y },
    { u: 36, v: -28, rot: -0.18, baseY: CITY_Y },
  ];
  for (const cs of chaletSpecs) {
    const wp = runwayLocalToWorld(cs.u, cs.v);
    registerFootprint(`AlpineChalet_${cs.u}_${cs.v}`, cs.u, cs.v, 7.5, 7.5);
    const ch = new THREE.Group();
    ch.position.set(wp.x, cs.baseY, wp.z);
    ch.rotation.y = RUNWAY.headingRad + cs.rot;
    const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.4, 9.6), matSeawall);
    stoneBase.position.y = 1.2;
    const timberBody = new THREE.Mesh(new THREE.BoxGeometry(10.4, 5.2, 8.4), mats.wood);
    timberBody.position.y = 4.8;
    timberBody.castShadow = true;
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.85, 2.2), mats.wood);
    balcony.position.set(0, 4.6, 4.8);
    const winGlow = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.9, 8.6), matWinLit);
    winGlow.position.y = 5.0;
    const snowGable = new THREE.Mesh(new THREE.ConeGeometry(8.6, 4.8, 4), matSnowRoof);
    snowGable.rotation.y = Math.PI * 0.25;
    snowGable.scale.set(1.22, 1.0, 1.05);
    snowGable.position.y = 9.8;
    snowGable.castShadow = true;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.2, 1.3), matSeawall);
    chimney.position.set(2.6, 10.6, -1.4);
    ch.add(stoneBase, timberBody, balcony, winGlow, snowGable, chimney);
    group.add(ch);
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

  // ── 3c. Foreground Harbor Apron Containers, Bollards, Service Truck & Extended Skyline (Fills empty 4-debrief!) ──
  const cStackTransforms = [
    { u: -24, v: -62, col: '#d4482f', y: 1.5 },
    { u: -24, v: -53, col: '#226c8c', y: 1.5 },
    { u: -24, v: -53, col: '#e3a830', y: 4.5 },
    { u: -24, v: -44, col: '#267c6a', y: 1.5 },
    { u: -24, v: 78, col: '#226c8c', y: 1.5 },
    { u: -24, v: 87, col: '#d4482f', y: 1.5 },
    { u: -24, v: 87, col: '#e3a830', y: 4.5 },
    { u: -24, v: 96, col: '#31445a', y: 1.5 },
  ];
  for (const cs of cStackTransforms) {
    const cp = runwayLocalToWorld(cs.u, cs.v);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 2.9, 8.2),
      new THREE.MeshStandardMaterial({ color: cs.col, roughness: 0.68, metalness: 0.14 })
    );
    box.position.set(cp.x, CITY_Y + cs.y, cp.z);
    box.rotation.y = RUNWAY.headingRad;
    box.castShadow = true;
    group.add(box);
  }
  // Yellow quay edge safety bollards along the West Seawall (u = -28.5)
  const bollardTransforms = [];
  for (let bv = -102; bv <= 108; bv += 16) {
    const bp = runwayLocalToWorld(-28.4, bv);
    bollardTransforms.push({ x: bp.x, y: CITY_Y + 0.9, z: bp.z, sx: 0.55, sy: 1.8, sz: 0.55 });
  }
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.45, 0.55, 1, 8), matCraneYellow, bollardTransforms));

  // Detailed airport fuel/service truck cleanly separated south of Windsock pole (u = -21, v = 66!)
  const truckPos = runwayLocalToWorld(-21, 66);
  const truck = new THREE.Group();
  truck.position.set(truckPos.x, CITY_Y + 0.15, truckPos.z);
  truck.rotation.y = RUNWAY.headingRad;
  const tChassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 7.2), matSeawall);
  tChassis.position.y = 0.65;
  const tCab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.85, 2.5), matCraneYellow);
  tCab.position.set(0, 1.75, -2.0);
  const tBed = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 4.1, 10), matSnowRoof);
  tBed.rotation.x = Math.PI * 0.5;
  tBed.position.set(0, 1.9, 1.4);
  const tStripe = new THREE.Mesh(new THREE.CylinderGeometry(1.21, 1.21, 0.65, 10), matBridgeOrange);
  tStripe.rotation.x = Math.PI * 0.5;
  tStripe.position.set(0, 1.9, 1.4);
  const tTailL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.16), matTailGlow);
  tTailL.position.set(-0.78, 0.85, 3.62);
  const tTailR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.16), matTailGlow);
  tTailR.position.set(0.78, 0.85, 3.62);
  const tHeadL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), matWinLit);
  tHeadL.position.set(-0.78, 1.15, -3.28);
  const tHeadR = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), matWinLit);
  tHeadR.position.set(0.78, 1.15, -3.28);
  truck.add(tChassis, tCab, tBed, tStripe, tTailL, tTailR, tHeadL, tHeadR);
  for (const wx of [-1.22, 1.22]) {
    for (const wz of [-2.1, 1.9]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.36, 8), tireMat);
      wheel.rotation.z = Math.PI * 0.5;
      wheel.position.set(wx, 0.48, wz);
      truck.add(wheel);
    }
  }
  group.add(truck);

  // Extended Outer East Midtown Skyline Ring (8 receding lit towers so metropolis feels vast!)
  const outerSkyline = [];
  for (let oi = 0; oi < 8; oi++) {
    const ou = 196 + (oi % 2) * 32;
    const ov = -96 + Math.floor(oi / 2) * 46;
    const oh = 44 + ((oi * 19) % 42);
    const op = runwayLocalToWorld(ou, ov);
    outerSkyline.push({ x: op.x, y: CITY_Y + oh * 0.5, z: op.z, ry: RUNWAY.headingRad, sx: 18, sy: oh, sz: 18 });
  }
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matCityBlock, outerSkyline));

  // Soft low mist bands drifting lazily above the sapphire Fjord channel beneath the bridge
  const fjordMist = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 340),
    new THREE.MeshBasicMaterial({ color: '#c8dce8', transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide })
  );
  const mistPos = runwayLocalToWorld(-118, -165);
  fjordMist.rotation.x = -Math.PI * 0.5;
  fjordMist.rotation.z = -RUNWAY.headingRad;
  fjordMist.position.set(mistPos.x, WATER_LEVEL + 6.5, mistPos.z);
  group.add(fjordMist);

  // ── 4. High-Resolution Sculpted Glaciated Alpine Fjord Massifs + Glacial Cliff Waterfall ──
  function makeGlacialMassif(radius, height, seed) {
    const g = new THREE.CylinderGeometry(radius * 0.05, radius, height, 28, 10);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const cPineBase = new THREE.Color('#223c36').lerp(new THREE.Color(preset.fogColor), 0.18);
    const cGranite = new THREE.Color('#3f4c5d').lerp(new THREE.Color(preset.fogColor), 0.14);
    const cDarkSlate = new THREE.Color('#2d3746');
    const cSnow = new THREE.Color('#f7f9fc').lerp(new THREE.Color(preset.sunColor), 0.12);
    const tmp = new THREE.Color();

    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const hNorm = (vy + height * 0.5) / height;
      const ang = Math.atan2(vz, vx);
      // Sharp serrated alpine ridges (triangular angular folding instead of blobby smooth sine bumps!)
      const r1 = 1.0 - Math.abs(Math.sin(ang * 3.0 + seed));
      const r2 = 1.0 - Math.abs(Math.cos(ang * 6.0 - seed * 1.7));
      const r3 = Math.sin(ang * 11.0 + hNorm * 8.0) * 0.05;
      const serrate = (r1 * 0.28 + r2 * 0.14 + r3);
      const concavity = 1.0 - Math.sin(hNorm * Math.PI) * 0.22;
      p.setXYZ(
        i,
        vx * (0.92 + serrate * (1.15 - hNorm * 0.35)) * concavity,
        vy + (r1 * 0.12 + r2 * 0.06) * height * hNorm,
        vz * (0.92 + serrate * 0.65) * concavity
      );

      const snowLine = 0.42 + r1 * 0.16 - r2 * 0.10;
      if (hNorm > snowLine) {
        tmp.copy(cGranite).lerp(cSnow, Math.min(1, (hNorm - snowLine) / 0.12));
      } else if (hNorm < 0.24) {
        tmp.copy(cPineBase).lerp(cDarkSlate, hNorm / 0.24);
      } else {
        tmp.copy(cDarkSlate).lerp(cGranite, r2);
      }
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0, flatShading: true, envMapIntensity: 0.22 })
    );
  }

  // Positioned cleanly behind the West Fjord wall & northern fjord headlands (never clipping the bridge!)
  const massifSpecs = [
    { u: -345, v: -365, r: 245, h: 270, seed: 0.8 },
    { u: -85, v: -560, r: 295, h: 325, seed: 2.1 },
    { u: 245, v: -540, r: 265, h: 290, seed: 3.7 },
    { u: -380, v: -85, r: 215, h: 245, seed: 5.2 },
    { u: 68, v: -620, r: 240, h: 260, seed: 1.4 },
  ];
  for (const ms of massifSpecs) {
    const wp = runwayLocalToWorld(ms.u, ms.v);
    const peak = makeGlacialMassif(ms.r, ms.h, ms.seed);
    peak.position.set(wp.x, ms.h * 0.44 - 14, wp.z);
    peak.scale.set(1.32, 1.0, 0.88);
    group.add(peak);
  }

  // ── 4b. Curved Concrete Hydroelectric Arch Dam + Spillway Waterfall & Turbine Powerhouse (Board 4 Row 3 Col 3!) ──
  const wfMat = createWaterfallFlowMaterial();
  const wfPos = runwayLocalToWorld(-212, -88);
  const damGroup = new THREE.Group();
  damGroup.position.set(wfPos.x, WATER_LEVEL, wfPos.z);
  damGroup.rotation.y = RUNWAY.headingRad + Math.PI * 0.5;
  // Curved concave concrete arch dam wall wedged cleanly into the West Fjord basalt canyon
  const damArc = new THREE.Mesh(
    new THREE.CylinderGeometry(52, 56, 86, 18, 1, true, -0.58, 1.16),
    new THREE.MeshStandardMaterial({ color: '#9ca3aa', roughness: 0.86, metalness: 0.04, side: THREE.DoubleSide })
  );
  damArc.position.set(0, 43, -46);
  damGroup.add(damArc);
  for (const ix of [-22, 22]) {
    const intakeTower = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 92, 10), matSeawall);
    intakeTower.position.set(ix, 46, -2);
    damGroup.add(intakeTower);
  }
  const powerhouse = new THREE.Mesh(new THREE.BoxGeometry(20, 14, 12), matConcrete);
  powerhouse.position.set(22, 7, 10);
  const phGlow = new THREE.Mesh(new THREE.BoxGeometry(14, 4.2, 12.2), matWinLit);
  phGlow.position.set(22, 7.5, 10);
  const wfMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 84, 2, 8), wfMat);
  wfMesh.position.set(0, 43, 6.2);
  const plungeFoam = new THREE.Mesh(
    new THREE.RingGeometry(6, 15, 20),
    new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.58, depthWrite: false, side: THREE.DoubleSide })
  );
  plungeFoam.rotation.x = -Math.PI * 0.5;
  plungeFoam.position.set(0, 0.35, 10);
  damGroup.add(powerhouse, phGlow, wfMesh, plungeFoam);
  group.add(damGroup);

  // ── 4c. Fjord Cable-Car Gondola Station + Taut Cables + Animated Orange Gondola Cabins (Board 4 Row 1 Col 4!) ──
  const gondPos = runwayLocalToWorld(-208, -142);
  const gondolaSys = new THREE.Group();
  gondolaSys.position.set(gondPos.x, 42, gondPos.z);
  gondolaSys.rotation.y = RUNWAY.headingRad;
  const gStation = new THREE.Mesh(new THREE.BoxGeometry(14, 9.5, 11), mats.wood);
  gStation.position.y = 4.8;
  const gRoof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 4.2, 4), matSnowRoof);
  gRoof.rotation.y = Math.PI * 0.25;
  gRoof.position.y = 11.4;
  const gPylon = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.45, 22, 6), matSeawall);
  gPylon.position.set(-48, 38, 0);
  gondolaSys.add(gStation, gRoof, gPylon);
  for (const cz of [-2.4, 2.4]) {
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(0, 7.5, cz), new THREE.Vector3(-95, 76, cz)), 6, 0.22, 4, false),
      matSeawall
    );
    gondolaSys.add(cable);
  }
  const gondolaCab = new THREE.Group();
  const cabBox = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.4, 3.2), matBridgeOrange);
  const cabWin = new THREE.Mesh(new THREE.BoxGeometry(4.55, 1.4, 2.6), matWinLit);
  cabWin.position.y = 0.4;
  const cabHanger = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.4, 4), matSeawall);
  cabHanger.position.y = 3.2;
  gondolaCab.add(cabBox, cabWin, cabHanger);
  gondolaSys.add(gondolaCab);
  group.add(gondolaSys);

  // ── 4d. Alpine Stone Arch Rail Viaduct across High Northern Gorge (Board 4 Row 2 Col 2!) ──
  const viaPos = runwayLocalToWorld(-212, -248);
  const viaduct = new THREE.Group();
  viaduct.position.set(viaPos.x, 44, viaPos.z);
  viaduct.rotation.y = RUNWAY.headingRad + 0.18;
  const vDeck = new THREE.Mesh(new THREE.BoxGeometry(88, 3.2, 10), matSeawall);
  vDeck.position.y = 26;
  viaduct.add(vDeck);
  for (const px of [-36, -18, 0, 18, 36]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(4.6, 30, 10.6), matSeawall);
    pier.position.set(px, 11, 0);
    const catPole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.5, 5), matSeawall);
    catPole.position.set(px, 32, 4.2);
    viaduct.add(pier, catPole);
    if (px < 36) {
      const archSpan = new THREE.Mesh(new THREE.TorusGeometry(6.8, 1.6, 6, 14, Math.PI), matSeawall);
      archSpan.position.set(px + 9, 18, 0);
      viaduct.add(archSpan);
    }
  }
  group.add(viaduct);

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
    // Heavy harbor tugboat gentle harbor bobbing
    tugboat.position.y = WATER_LEVEL + 0.35 + Math.sin(simTime * 2.2 + 0.8) * 0.14;
    // Vintage Silver Zeppelin serenely cruising high over the Fjord Narrows & 260m Orange Bridge!
    const za = simTime * 0.09 + 0.42;
    const zx = zepOrigin.x + Math.cos(za) * 44;
    const zz = zepOrigin.z + Math.sin(za) * 32;
    zeppelin.position.set(zx, 134 + Math.sin(simTime * 0.5) * 3.5, zz);
    zeppelin.rotation.y = Math.atan2(Math.sin(za) * 44, -Math.cos(za) * 32);
    // Cable-car gondola cabin gliding smoothly up & down the Alpine Fjord traction wire
    const gt = 0.5 + Math.sin(simTime * 0.32) * 0.36;
    gondolaCab.position.set(-gt * 90, 4.2 + gt * 66, 2.4);
    // Flowing traffic headlights across the 260m Orange Suspension Bridge
    for (const bc of bridgeCars) {
      const span = 248;
      const offset = (simTime * 22 + bc.phase) % span;
      bc.mesh.position.x = bc.dir === 1 ? (-124 + offset) : (124 - offset);
    }
    fjordMist.position.y = WATER_LEVEL + 6.5 + Math.sin(simTime * 0.45) * 1.4;
  }

  return { group, colliders, footprints, update };
}
