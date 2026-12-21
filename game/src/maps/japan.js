/**
 * World Map 02: Japan Bay & Kyoto Coast (v9 — Authentic Miyajima + Suruga Bay + Kyoto Sanctuary).
 * Built strictly to 1-by-1 architectural craft & Anti-Tembus-Pasang spatial rules:
 *  - Dedicated Japan Bay geography (calm shallow bay south of Kyoto Crescent Peninsula + open
 *    eastern bay strait + Outer Shrine Island -> ZERO bridge-to-hill clipping!)
 *  - Unobstructed Snow-Capped Mount Fuji with concave exponential slope & lenticular cloud halo
 *  - Giant Floating Miyajima O-Torii Gate with gracefully upturned curved `sori` kasagi roof,
 *    4 stability prop legs (ryobu-torii), sacred hengaku tablet & ocean surf foam rings
 *  - 5-Tier Kyoto Pagoda (`Goju-no-to`) with concave upturned `sori` tiled roofs, wrap-around
 *    veranda railings, stone terrace, twin stone lanterns (`ishi-doro`), & 9-ringed golden sorin
 *  - Higashiyama Machiya timber street aligned along stone paving with noren curtains & lanterns
 *  - Red Steel Bay Suspension Bridge spanning pure OPEN SEA STRAIT with vertical suspender rods
 *  - Coastal Shinkansen concrete viaduct with animated N700 bullet train + instanced Sakura & Sugi
 */
import * as THREE from '../../vendor/three.module.min.js';
import { RUNWAY, WATER_LEVEL } from '../config.js';
import { createInstancedPropBatch } from '../optimizer.js';
import { createKelvinWakeMaterial } from '../shaders.js';

/** Build an authentic Japanese pagoda roof with concave upturned `sori` eaves (never a flat cone!). */
function createCurvedPagodaRoofGeometry(baseSpan, topSpan, height) {
  const g = new THREE.CylinderGeometry(topSpan * 0.72, baseSpan * 0.72, height, 4, 4);
  g.rotateY(Math.PI * 0.25);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i);
    const vy = p.getY(i);
    const vz = p.getZ(i);
    const t = (vy + height * 0.5) / height; // 0 = outer eave rim, 1 = ridge top
    const distCorner = Math.hypot(vx, vz) / (baseSpan * 0.52);
    // Concave downward swoop in middle + graceful upturned corner flare (`sori`) at tips!
    const swoop = -Math.sin(t * Math.PI) * height * 0.28;
    const cornerFlare = (1 - t) * Math.pow(Math.max(0, distCorner - 0.65), 2) * height * 0.95;
    p.setY(i, vy + swoop + cornerFlare);
  }
  g.computeVertexNormals();
  return g;
}

export function buildJapanBayWorld(mats, preset, rng, helpers) {
  const { runwayLocalToWorld, getTerrainHeight } = helpers;
  const group = new THREE.Group();
  group.name = 'JapanBayKyotoWorld';
  const colliders = [];
  const footprints = [];

  const TERRA_Y = RUNWAY.elevation - 0.16;
  const matVermilion = new THREE.MeshStandardMaterial({ color: '#d13524', roughness: 0.42, metalness: 0.08, envMapIntensity: 0.48 });
  const matKawara = new THREE.MeshStandardMaterial({ color: '#2a323d', roughness: 0.64, metalness: 0.18, envMapIntensity: 0.42 });
  const matTimberDark = new THREE.MeshStandardMaterial({ color: '#452e20', roughness: 0.86, metalness: 0.0, envMapIntensity: 0.24 });
  const matShikkui = new THREE.MeshStandardMaterial({ color: '#f4eee2', roughness: 0.88, metalness: 0.0, envMapIntensity: 0.26 });
  const matIshigaki = new THREE.MeshStandardMaterial({
    color: '#767168',
    bumpMap: mats.cliff.bumpMap,
    bumpScale: 0.45,
    roughness: 0.92,
    metalness: 0.0,
    flatShading: true,
    envMapIntensity: 0.24,
  });
  const matShoji = new THREE.MeshBasicMaterial({ color: '#ffe199' });
  const matGold = new THREE.MeshStandardMaterial({ color: '#ebb948', roughness: 0.24, metalness: 0.86, envMapIntensity: 1.0 });
  const matConcrete = new THREE.MeshStandardMaterial({ color: '#c4c7cb', roughness: 0.88, metalness: 0.0, envMapIntensity: 0.24 });
  const matSakuraA = new THREE.MeshStandardMaterial({ color: '#f6aec2', roughness: 0.95, metalness: 0.0, flatShading: true, envMapIntensity: 0.22 });
  const matSakuraB = new THREE.MeshStandardMaterial({ color: '#fbd0dc', roughness: 0.95, metalness: 0.0, flatShading: true, envMapIntensity: 0.22 });
  const matSugi = new THREE.MeshStandardMaterial({ color: '#29563b', roughness: 0.96, metalness: 0.0, flatShading: true, envMapIntensity: 0.20 });
  const matBamboo = new THREE.MeshStandardMaterial({ color: '#4d8e46', roughness: 0.72, metalness: 0.04, envMapIntensity: 0.28 });
  const matChochinRed = new THREE.MeshBasicMaterial({ color: '#ff5238' });
  const matNorenIndigo = new THREE.MeshStandardMaterial({ color: '#1f3e6e', roughness: 0.88, side: THREE.DoubleSide });

  function registerFootprint(label, u, v, hw, hd) {
    footprints.push({ label, u, v, hw, hd });
  }

  // ── 1. Unobstructed Snow-Capped Mount Fuji + Delicate Lenticular Cloud Halo (Kasagumo) ──
  const fujiGroup = new THREE.Group();
  fujiGroup.position.set(275, -16, -1140); // framed cleanly right of Torii axis across open northern bay!
  const fujiPts = [
    new THREE.Vector2(420, 0),
    new THREE.Vector2(315, 48),
    new THREE.Vector2(212, 114),
    new THREE.Vector2(128, 192),
    new THREE.Vector2(72, 260),
    new THREE.Vector2(48, 292),
    new THREE.Vector2(28, 282),
  ];
  const fujiG = new THREE.LatheGeometry(fujiPts, 32);
  const fPos = fujiG.attributes.position;
  const fCol = new Float32Array(fPos.count * 3);
  const cFoot = new THREE.Color('#39516b').lerp(new THREE.Color(preset.fogColor), 0.30);
  const cMid = new THREE.Color('#4d5874').lerp(new THREE.Color(preset.fogColor), 0.18);
  const cSnow = new THREE.Color('#fffaf6');
  const tmpC = new THREE.Color();
  for (let i = 0; i < fPos.count; i++) {
    const vx = fPos.getX(i);
    const vy = fPos.getY(i);
    const vz = fPos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const gully = Math.sin(ang * 8.0) * 0.028 + Math.cos(ang * 15.0) * 0.015;
    fPos.setX(i, vx * (1 + gully));
    fPos.setZ(i, vz * (1 + gully));
    const snowLine = 186 + Math.sin(ang * 9.0) * 16 + Math.cos(ang * 5.0) * 11;
    if (vy > snowLine) tmpC.copy(cMid).lerp(cSnow, Math.min(1, (vy - snowLine) / 24));
    else tmpC.copy(cFoot).lerp(cMid, Math.min(1, vy / snowLine));
    fCol[i * 3] = tmpC.r;
    fCol[i * 3 + 1] = tmpC.g;
    fCol[i * 3 + 2] = tmpC.b;
  }
  fujiG.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
  fujiG.computeVertexNormals();
  fujiGroup.add(new THREE.Mesh(
    fujiG,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0, flatShading: true, envMapIntensity: 0.18 })
  ));
  // Multi-layered soft Ghibli lenticular cloud halo (`kasagumo`) — replaces flat grey saucer disc!
  const kasagumoGroup = new THREE.Group();
  const kCloudMatA = new THREE.MeshBasicMaterial({ color: '#fff3ec', transparent: true, opacity: 0.36, depthWrite: false });
  const kCloudMatB = new THREE.MeshBasicMaterial({ color: '#ffd9d2', transparent: true, opacity: 0.24, depthWrite: false });
  for (const [ox, oy, oz, sx, sy, sz, isWarm] of [
    [-12, 314, 14, 86, 13, 62, false],
    [18, 318, 8, 74, 11, 56, true],
    [-42, 308, 22, 58, 9, 44, false],
    [46, 309, 16, 54, 9, 42, true],
    [-8, 326, 4, 48, 10, 38, false],
    [8, 302, -4, 92, 8, 66, true],
  ]) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), isWarm ? kCloudMatB : kCloudMatA);
    puff.scale.set(sx, sy, sz);
    puff.position.set(ox, oy, oz);
    kasagumoGroup.add(puff);
  }
  fujiGroup.add(kasagumoGroup);
  group.add(fujiGroup);

  // ── 2. Giant Floating Miyajima O-Torii Gate in Calm Open Bay (u = -2, v = +186) ──
  const toriiPos = runwayLocalToWorld(-2, 186);
  const torii = new THREE.Group();
  torii.position.set(toriiPos.x, WATER_LEVEL, toriiPos.z);
  torii.rotation.y = RUNWAY.headingRad;

  const halfSpan = 26;
  const surfMat = new THREE.MeshBasicMaterial({ color: '#effbff', transparent: true, opacity: 0.60, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    // Battered Edo stone footing pedestal + ocean surf ring
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.6, 4.8, 10), matIshigaki);
    ped.position.set(s * halfSpan, 2.0, 0);
    torii.add(ped);

    // Tapered vermilion main pillar (hashira)
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.95, 43, 14), matVermilion);
    pillar.position.set(s * halfSpan, 23.8, 0);
    pillar.castShadow = true;
    torii.add(pillar);

    // Ryobu-Torii twin fore & aft stability legs (chigo-bashira) + cross-tie beams + small shingled caps
    for (const sz of [-7.6, 7.6]) {
      const braceLeg = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.45, 25, 8), matVermilion);
      braceLeg.position.set(s * halfSpan, 11.8, sz);
      const braceCap = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.4, 4), matKawara);
      braceCap.rotation.y = Math.PI * 0.25;
      braceCap.position.set(s * halfSpan, 24.8, sz);
      torii.add(braceLeg, braceCap);
    }
    const crossTie = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.1, 16.8), matVermilion);
    crossTie.position.set(s * halfSpan, 17.8, 0);
    torii.add(crossTie);

    const surf = new THREE.Mesh(new THREE.RingGeometry(4.6, 9.0, 18), surfMat);
    surf.rotation.x = -Math.PI * 0.5;
    surf.position.set(s * halfSpan, 0.34, 0);
    torii.add(surf);

    const wx = toriiPos.x + Math.cos(RUNWAY.headingRad) * (s * halfSpan);
    const wz = toriiPos.z - Math.sin(RUNWAY.headingRad) * (s * halfSpan);
    colliders.push({ label: 'Sea Torii Pillar', type: 'cylinder', x: wx, z: wz, yMin: 0, yMax: 49, radius: 3.4 });
  }

  // Lower tie beam (nuki) + wedges (kusabi) + gold-framed sacred calligraphy tablet (hengaku)
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(66, 2.9, 2.8), matVermilion);
  nuki.position.set(0, 36.8, 0);
  torii.add(nuki);
  const tabletFrame = new THREE.Mesh(new THREE.BoxGeometry(5.8, 8.2, 1.6), matGold);
  tabletFrame.position.set(0, 41.6, 0);
  const tabletCore = new THREE.Mesh(new THREE.BoxGeometry(4.5, 6.8, 1.85), matKawara);
  tabletCore.position.set(0, 41.6, 0);
  torii.add(tabletFrame, tabletCore);

  // Gracefully curved upturned `kasagi` double-lintel roof (vertex-swept parabolic curve!)
  const kasagiG = new THREE.BoxGeometry(82, 3.6, 5.4, 20, 1, 1);
  const kp = kasagiG.attributes.position;
  for (let i = 0; i < kp.count; i++) {
    const x = kp.getX(i);
    const uNorm = Math.abs(x) / 41.0;
    kp.setY(i, kp.getY(i) + Math.pow(uNorm, 2.3) * 5.8);
  }
  kasagiG.computeVertexNormals();
  const kasagi = new THREE.Mesh(kasagiG, matVermilion);
  kasagi.position.set(0, 45.8, 0);
  const kasagiCap = new THREE.Mesh(kasagiG, matKawara);
  kasagiCap.scale.set(1.03, 0.54, 1.16);
  kasagiCap.position.set(0, 48.2, 0);
  torii.add(kasagi, kasagiCap);
  group.add(torii);

  // ── 3. Stepped Edo Ishigaki Stone Harbor Seawall along Kyoto Waterfront ──
  const seawallPos = runwayLocalToWorld(0, 108);
  const seawall = new THREE.Mesh(new THREE.BoxGeometry(245, 29, 10), matIshigaki);
  seawall.position.set(seawallPos.x, 13.5, seawallPos.z);
  seawall.rotation.y = RUNWAY.headingRad;
  seawall.receiveShadow = true;
  group.add(seawall);

  // ── 4. 5-Tier Vermilion Kyoto Pagoda (Goju-no-to) on Stone Terrace (u = +64, v = -42) ──
  const pagU = 64;
  const pagV = -42;
  const pagPos = runwayLocalToWorld(pagU, pagV);
  const pagoda = new THREE.Group();
  pagoda.position.set(pagPos.x, TERRA_Y, pagPos.z);
  pagoda.rotation.y = RUNWAY.headingRad;
  registerFootprint('Kyoto 5-Tier Pagoda', pagU, pagV, 14, 14);

  // Stepped ishigaki stone sanctuary plinth + twin carved stone lanterns (ishi-doro)
  const pagBase = new THREE.Mesh(new THREE.BoxGeometry(21, 3.8, 21), matIshigaki);
  pagBase.position.y = 1.9;
  pagBase.receiveShadow = true;
  pagoda.add(pagBase);
  for (const lx of [-8.8, 8.8]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 3.4, 6), matIshigaki);
    post.position.set(lx, 5.2, 9.6);
    const lanternGlow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), matShoji);
    lanternGlow.position.set(lx, 7.2, 9.6);
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.9, 4), matIshigaki);
    lanternCap.rotation.y = Math.PI * 0.25;
    lanternCap.position.set(lx, 8.2, 9.6);
    pagoda.add(post, lanternGlow, lanternCap);
  }

  let curY = 3.8;
  for (let tier = 0; tier < 5; tier++) {
    const w = 13.4 - tier * 1.6;
    const h = 5.8 - tier * 0.30;
    const core = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), matVermilion);
    core.position.y = curY + h * 0.5;
    core.castShadow = true;
    pagoda.add(core);

    // Wrap-around crimson wooden veranda balustrade + proud warm shoji doors on all 4 sides
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 0.85, w + 2.4), matVermilion);
    balcony.position.y = curY + 0.5;
    pagoda.add(balcony);

    const winW = w * 0.44;
    for (const [ox, oz, ry] of [[0, w * 0.5 + 0.16, 0], [0, -w * 0.5 - 0.16, Math.PI], [w * 0.5 + 0.16, 0, Math.PI * 0.5], [-w * 0.5 - 0.16, 0, -Math.PI * 0.5]]) {
      const frame = new THREE.Mesh(new THREE.PlaneGeometry(winW + 0.6, h * 0.48), matTimberDark);
      frame.position.set(ox * 0.99, curY + h * 0.54, oz * 0.99);
      frame.rotation.y = ry;
      const shoji = new THREE.Mesh(new THREE.PlaneGeometry(winW, h * 0.38), matShoji);
      shoji.position.set(ox, curY + h * 0.54, oz);
      shoji.rotation.y = ry;
      pagoda.add(frame, shoji);
    }

    // Concave upturned `sori` curved pagoda eave roof!
    const eaveG = createCurvedPagodaRoofGeometry(w + 6.4, w * 0.72, 3.0);
    const eave = new THREE.Mesh(eaveG, matKawara);
    eave.position.y = curY + h + 1.1;
    eave.castShadow = true;
    pagoda.add(eave);
    curY += h + 1.4;
  }
  // Authentic 9-ringed golden bronze Sorin finial spire
  const spireShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.58, 15.0, 8), matGold);
  spireShaft.position.y = curY + 7.5;
  pagoda.add(spireShaft);
  for (let r = 0; r < 5; r++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95 - r * 0.08, 0.14, 6, 12), matGold);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = curY + 4.2 + r * 1.4;
    pagoda.add(ring);
  }
  group.add(pagoda);
  colliders.push({ label: 'Kyoto 5-Tier Pagoda', type: 'cylinder', x: pagPos.x, z: pagPos.z, yMin: TERRA_Y, yMax: TERRA_Y + 52, radius: 10.5 });

  // ── 5. Higashiyama Machiya Timber Townhouse Street (Strictly Aligned on Flat Stone Terrace!) ──
  const streetPos = runwayLocalToWorld(-56, 8);
  const streetPaving = new THREE.Mesh(new THREE.PlaneGeometry(24, 158), matIshigaki);
  streetPaving.rotation.x = -Math.PI * 0.5;
  streetPaving.rotation.z = -RUNWAY.headingRad;
  streetPaving.position.set(streetPos.x, TERRA_Y + 0.08, streetPos.z);
  streetPaving.receiveShadow = true;
  group.add(streetPaving);

  const machiyaVs = [60, 32, 4, -24, -52];
  for (const mv of machiyaVs) {
    const wp = runwayLocalToWorld(-56, mv);
    registerFootprint(`Machiya_${mv}`, -56, mv, 8.5, 9.5);
    const m = new THREE.Group();
    m.position.set(wp.x, TERRA_Y, wp.z);
    m.rotation.y = RUNWAY.headingRad;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.4, 15.0), matIshigaki);
    plinth.position.y = 0.7;
    const groundFloor = new THREE.Mesh(new THREE.BoxGeometry(11.4, 4.4, 14.0), matTimberDark);
    groundFloor.position.y = 3.6;
    groundFloor.castShadow = true;
    const upperFloor = new THREE.Mesh(new THREE.BoxGeometry(11.0, 3.6, 13.4), matShikkui);
    upperFloor.position.y = 7.6;

    // Hanging indigo noren curtain + glowing paper chochin street lantern facing the avenue!
    const noren = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.8), matNorenIndigo);
    noren.position.set(5.95, 3.8, 0);
    noren.rotation.y = Math.PI * 0.5;
    const chochin = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), matShoji);
    chochin.scale.set(0.85, 1.35, 0.85);
    chochin.position.set(6.2, 4.8, 4.2);

    // Proud shoji windows on East & West elevations
    for (const sx of [-5.68, 5.68]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 8.8), matShoji);
      sh.position.set(sx, 7.6, 0);
      m.add(sh);
    }

    // Curved kawara gable roof with overhanging timber eaves
    const roofG = createCurvedPagodaRoofGeometry(15.2, 6.2, 3.8);
    const roof = new THREE.Mesh(roofG, matKawara);
    roof.scale.set(0.95, 1.0, 1.12);
    roof.position.y = 11.2;
    roof.castShadow = true;

    m.add(plinth, groundFloor, upperFloor, noren, chochin, roof);
    group.add(m);
  }

  // ── 5b. Feudal Japanese Castle Keep (Tenshukaku) on NW Kyoto Headland Crest (Board 2 Row 3 Col 2!) ──
  const castleU = -86;
  const castleV = -96;
  const castlePos = runwayLocalToWorld(castleU, castleV);
  const castleGroundY = Math.max(TERRA_Y, getTerrainHeight(castlePos.x, castlePos.z, 'japan') - 1.5);
  registerFootprint('Kyoto Tenshukaku Castle', castleU, castleV, 18, 18);
  const castle = new THREE.Group();
  castle.position.set(castlePos.x, castleGroundY, castlePos.z);
  castle.rotation.y = RUNWAY.headingRad + 0.14;
  // Massive battered Edo ishigaki stone fortress base
  const ishigakiBase = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 19.5, 11.5, 4), matIshigaki);
  ishigakiBase.rotation.y = Math.PI * 0.25;
  ishigakiBase.position.y = 5.4;
  ishigakiBase.castShadow = true;
  ishigakiBase.receiveShadow = true;
  castle.add(ishigakiBase);
  let cy = 11.0;
  for (let tier = 0; tier < 3; tier++) {
    const cw = 15.8 - tier * 3.2;
    const ch = 6.2 - tier * 0.6;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cw), matShikkui);
    wall.position.y = cy + ch * 0.5;
    wall.castShadow = true;
    const trimBand = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.35, 1.0, cw + 0.35), matTimberDark);
    trimBand.position.y = cy + 0.7;
    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.22, 1.35, cw * 0.58), matTimberDark);
    winStrip.position.y = cy + ch * 0.6;
    const eave = new THREE.Mesh(createCurvedPagodaRoofGeometry(cw + 6.4, cw * 0.62, 3.2), matKawara);
    eave.position.y = cy + ch + 1.1;
    eave.castShadow = true;
    castle.add(wall, trimBand, winStrip, eave);
    cy += ch + 1.6;
  }
  // Top chidori-hafu gable ridge + twin gleaming golden Shachihoko fish finials!
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.2, 1.3), matKawara);
  ridge.position.y = cy + 1.8;
  castle.add(ridge);
  for (const sx of [-3.4, 3.4]) {
    const shachi = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.5, 6), matGold);
    shachi.position.set(sx, cy + 3.4, 0);
    castle.add(shachi);
  }
  group.add(castle);
  colliders.push({ label: 'Kyoto Castle Keep', type: 'cylinder', x: castlePos.x, z: castlePos.z, yMin: castleGroundY, yMax: castleGroundY + 38, radius: 15 });

  // ── 5c. Ine-Style Over-Water Funaya Timber Boathouses lining East Kyoto Cove (Board 2 Row 3 Col 3!) ──
  for (const [fu, fv] of [[72, 118], [90, 117], [108, 116]]) {
    const fp = runwayLocalToWorld(fu, fv);
    const funaya = new THREE.Group();
    funaya.position.set(fp.x, WATER_LEVEL, fp.z);
    funaya.rotation.y = RUNWAY.headingRad;
    for (const px of [-5.2, 0, 5.2]) {
      for (const pz of [-4.2, 4.2]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 6), matTimberDark);
        piling.position.set(px, 1.8, pz);
        funaya.add(piling);
      }
    }
    const dockDeck = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.65, 10.6), matTimberDark);
    dockDeck.position.y = 3.2;
    const dockHouse = new THREE.Mesh(new THREE.BoxGeometry(11.2, 5.8, 9.2), matTimberDark);
    dockHouse.position.y = 6.2;
    dockHouse.castShadow = true;
    // Open lower boat-garage arch sheltering a moored wooden skiff + glowing upper shoji balcony
    const boatBay = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 9.4), new THREE.MeshStandardMaterial({ color: '#1c1816', roughness: 0.94 }));
    boatBay.position.set(-1.6, 4.2, 0);
    const skiff = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 7.6), mats.wood);
    skiff.position.set(-1.6, 0.55, 2.2);
    const upperWin = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.8, 9.35), matShoji);
    upperWin.position.set(0.4, 7.4, 0);
    const fRoof = new THREE.Mesh(createCurvedPagodaRoofGeometry(14.8, 5.6, 3.4), matKawara);
    fRoof.position.y = 10.5;
    fRoof.castShadow = true;
    funaya.add(dockDeck, dockHouse, boatBay, skiff, upperWin, fRoof);
    group.add(funaya);
  }

  // ── 5d. Arched Vermilion Taiko-Bashi Drum Bridge, Ramen Yatai Carts, Bonsai Sea Rock & Bamboo Grove ──
  // Taiko-Bashi Drum Bridge & Stone Tōrō Sanctuary Garden (u = +42, v = +58 — clean east terrace!)
  const tbPos = runwayLocalToWorld(42, 58);
  registerFootprint('Taiko-Bashi Drum Bridge', 42, 58, 11, 10);
  const taiko = new THREE.Group();
  taiko.position.set(tbPos.x, TERRA_Y, tbPos.z);
  taiko.rotation.y = RUNWAY.headingRad;
  const koiPond = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 8.8, 0.32, 18),
    new THREE.MeshStandardMaterial({ color: '#2b7d88', roughness: 0.20, metalness: 0.25 })
  );
  koiPond.position.y = 0.16;
  const pondRim = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.55, 6, 20), matIshigaki);
  pondRim.rotation.x = Math.PI * 0.5;
  pondRim.position.y = 0.38;
  const drumArch = new THREE.Mesh(new THREE.TorusGeometry(5.6, 1.35, 8, 18, Math.PI), matVermilion);
  drumArch.scale.set(1.25, 0.72, 1.65);
  drumArch.position.y = 0.2;
  for (const rz of [-1.85, 1.85]) {
    const railArch = new THREE.Mesh(new THREE.TorusGeometry(5.8, 0.22, 6, 18, Math.PI), matVermilion);
    railArch.scale.set(1.25, 0.76, 1.0);
    railArch.position.set(0, 1.4, rz);
    taiko.add(railArch);
    for (const gx of [-6.8, 0, 6.8]) {
      const giboshi = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), matGold);
      giboshi.position.set(gx, gx === 0 ? 5.95 : 2.1, rz);
      taiko.add(giboshi);
    }
  }
  taiko.add(koiPond, pondRim, drumArch);
  group.add(taiko);

  // 2 Ramen Yatai Street Carts along Higashiyama Machiya stone promenade (Board 2 Row 3 Col 1!)
  for (const yv of [46, 18]) {
    const yp = runwayLocalToWorld(-41, yv);
    const yatai = new THREE.Group();
    yatai.position.set(yp.x, TERRA_Y, yp.z);
    yatai.rotation.y = RUNWAY.headingRad;
    const cart = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 5.2), mats.wood);
    cart.position.y = 1.1;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.32, 6.0), matShikkui);
    canopy.position.y = 4.2;
    canopy.rotation.z = -0.14;
    const potGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.7, 8), matShoji);
    potGlow.position.set(0.2, 2.35, -0.8);
    yatai.add(cart, canopy, potGlow);
    for (const lz of [-2.4, 2.4]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 3.8, 5), matTimberDark);
      pole.position.set(1.5, 2.2, lz);
      const redLantern = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 8), matChochinRed);
      redLantern.scale.set(0.85, 1.35, 0.85);
      redLantern.position.set(1.85, 3.4, lz);
      yatai.add(pole, redLantern);
    }
    group.add(yatai);
  }

  // Coastal Kuromatsu Bonsai Pine perched on Granite Sea Rock left of Floating O-Torii (Board 2 Row 2 Col 3!)
  const bonPos = runwayLocalToWorld(-56, 168);
  const bonsai = new THREE.Group();
  bonsai.position.set(bonPos.x, WATER_LEVEL, bonPos.z);
  const seaRock = new THREE.Mesh(new THREE.DodecahedronGeometry(9.5, 0), matIshigaki);
  seaRock.scale.set(1.35, 0.72, 1.15);
  seaRock.position.y = 2.8;
  const rockSurf = new THREE.Mesh(new THREE.RingGeometry(10.2, 14.2, 18), surfMat);
  rockSurf.rotation.x = -Math.PI * 0.5;
  rockSurf.position.y = 0.30;
  const bCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.2, 6.5, 0),
    new THREE.Vector3(2.2, 11.2, 1.4),
    new THREE.Vector3(-0.6, 15.6, -1.0),
    new THREE.Vector3(3.2, 18.4, 0.6),
  ]);
  const bTrunk = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 10, 0.95, 6, false), matTimberDark);
  bonsai.add(seaRock, rockSurf, bTrunk);
  for (const [px, py, pz, r] of [[-2.4, 14.5, 1.8, 4.2], [3.6, 18.8, 0.8, 5.2], [4.5, 13.8, -2.0, 3.8], [0.5, 16.8, -2.4, 3.6]]) {
    const pad = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), matSugi);
    pad.scale.set(1.35, 0.42, 1.2);
    pad.position.set(px, py, pz);
    bonsai.add(pad);
  }
  group.add(bonsai);

  // Segmented Emerald Bamboo Grove & Carved Granite Water Basin behind Pagoda (Board 2 Row 3 Col 4!)
  const bambooStalks = [];
  const bamOrigin = runwayLocalToWorld(85, -42);
  for (let bi = 0; bi < 32; bi++) {
    const ba = (bi / 32) * Math.PI * 2 + (bi % 3) * 0.4;
    const br = 3.2 + (bi % 5) * 1.9;
    bambooStalks.push({
      x: bamOrigin.x + Math.cos(ba) * br,
      y: TERRA_Y + 6.8 + (bi % 4) * 1.2,
      z: bamOrigin.z + Math.sin(ba) * br,
      rx: (rng() - 0.5) * 0.14,
      rz: (rng() - 0.5) * 0.14,
      sx: 0.34,
      sy: 14.0 + (bi % 4) * 2.4,
      sz: 0.34,
    });
  }
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.32, 0.42, 1, 5), matBamboo, bambooStalks));
  const basin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 3.2), matIshigaki);
  basin.position.set(bamOrigin.x, TERRA_Y + 0.7, bamOrigin.z);
  group.add(basin);

  // ── 6. Red Steel Bay Suspension Bridge spanning PURE OPEN SEA STRAIT (u = +130 -> +344, v = +42!) ──
  const brStart = runwayLocalToWorld(237, 42);
  const bridge = new THREE.Group();
  bridge.position.set(brStart.x, WATER_LEVEL, brStart.z);
  bridge.rotation.y = RUNWAY.headingRad;

  const spanLen = 228;
  const deckY = 30;
  const brDeck = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 2.8, 15.5), matConcrete);
  brDeck.position.y = deckY;
  const brTruss = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 3.4, 16.4), matVermilion);
  brTruss.position.y = deckY + 0.6;
  bridge.add(brDeck, brTruss);

  // Twin shoreline concrete anchorage abutments cleanly joining Kyoto Headland (x=-112) & Outer Island (x=+112)
  for (const ax of [-112, 112]) {
    const abut = new THREE.Mesh(new THREE.BoxGeometry(16, deckY + 2, 20), matIshigaki);
    abut.position.set(ax, deckY * 0.5, 0);
    bridge.add(abut);
  }

  // Twin crimson H-frame steel towers grounded on concrete sea caissons in OPEN WATER
  for (const tx of [-54, 54]) {
    const caisson = new THREE.Mesh(new THREE.BoxGeometry(12, 14, 21), matIshigaki);
    caisson.position.set(tx, 6, 0);
    bridge.add(caisson);
    for (const tz of [-7.8, 7.8]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(3.6, 78, 3.6), matVermilion);
      leg.position.set(tx, 46, tz);
      leg.castShadow = true;
      bridge.add(leg);
    }
    for (const cy of [46, 65, 81]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.6, 17.8), matVermilion);
      brace.position.set(tx, cy, 0);
      bridge.add(brace);
    }
  }
  // Catenary suspension cables + REAL vertical hanger rods dropping down to the roadway deck!
  const cableMat = new THREE.MeshBasicMaterial({ color: '#d84534' });
  const hangerG = new THREE.CylinderGeometry(0.18, 0.18, 1.0, 4);
  const hangerTransforms = [];
  for (const tz of [-7.8, 7.8]) {
    const mainPts = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const cx = -54 + t * 108;
      const cy = 36 + Math.pow((t - 0.5) * 2, 2) * 46;
      mainPts.push(new THREE.Vector3(cx, cy, tz));
      if (k > 0 && k < 16 && k % 2 === 0) {
        const hLen = cy - deckY;
        hangerTransforms.push({ x: cx, y: deckY + hLen * 0.5, z: tz, sx: 1, sy: hLen, sz: 1 });
      }
    }
    bridge.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mainPts), 18, 0.55, 5, false), cableMat));
    // Backstay side cables down to shoreline anchorages!
    for (const dir of [-1, 1]) {
      const sideCurve = new THREE.LineCurve3(
        new THREE.Vector3(dir * 54, 82, tz),
        new THREE.Vector3(dir * 112, deckY + 2, tz)
      );
      bridge.add(new THREE.Mesh(new THREE.TubeGeometry(sideCurve, 8, 0.50, 5, false), cableMat));
    }
  }
  bridge.add(createInstancedPropBatch(hangerG, matVermilion, hangerTransforms));
  group.add(bridge);

  // ── 7. Elevated Shinkansen Coastal Viaduct + Animated N700 Bullet Train (Cleanly seated in West Bay u = -176) ──
  const vdCenter = runwayLocalToWorld(-176, -55);
  const viaduct = new THREE.Group();
  viaduct.position.set(vdCenter.x, WATER_LEVEL, vdCenter.z);
  viaduct.rotation.y = RUNWAY.headingRad;
  const vDeck = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.8, 360), matConcrete);
  vDeck.position.y = 22;
  viaduct.add(vDeck);
  for (let pz = -165; pz <= 165; pz += 33) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(4.0, 24, 4.0), matConcrete);
    col.position.set(0, 10, pz);
    viaduct.add(col);
  }
  const train = new THREE.Group();
  const trainWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.26, metalness: 0.18 });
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

  // ── 8. Dense Kyoto Hillside Dressing: Senbon Torii Tunnel, Minka Farmhouses, Sakura & Sugi Forests ──
  // Fushimi-style Vermilion Senbon Torii shrine gate tunnel climbing the sparse West Kyoto hillside!
  const senbonPosts = [];
  const senbonBeams = [];
  for (let ti = 0; ti < 16; ti++) {
    const tu = -102 + ti * 1.4;
    const tv = 82 - ti * 8.2;
    const wp = runwayLocalToWorld(tu, tv);
    const wy = Math.max(TERRA_Y, getTerrainHeight(wp.x, wp.z, 'japan') - 0.6);
    for (const ps of [-2.3, 2.3]) {
      const pp = runwayLocalToWorld(tu + ps, tv);
      senbonPosts.push({ x: pp.x, y: wy + 3.2, z: pp.z, ry: RUNWAY.headingRad, sx: 0.52, sy: 6.4, sz: 0.52 });
    }
    senbonBeams.push({ x: wp.x, y: wy + 6.4, z: wp.z, ry: RUNWAY.headingRad, sx: 6.8, sy: 0.72, sz: 0.85 });
  }
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.45, 0.55, 1, 6), matVermilion, senbonPosts));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matVermilion, senbonBeams));

  // 3 Traditional Thatched Minka Hillside Farmhouses grounded on stone plinths across West & North slopes!
  for (const [mu, mv, mRot] of [[-124, 24, 0.25], [-118, -28, -0.18], [-34, -142, 0.12]]) {
    const mp = runwayLocalToWorld(mu, mv);
    const my = Math.max(TERRA_Y, getTerrainHeight(mp.x, mp.z, 'japan') - 1.2);
    const minka = new THREE.Group();
    minka.position.set(mp.x, my, mp.z);
    minka.rotation.y = RUNWAY.headingRad + mRot;
    const base = new THREE.Mesh(new THREE.BoxGeometry(13.5, 3.0, 10.5), matIshigaki);
    base.position.y = 1.0;
    const body = new THREE.Mesh(new THREE.BoxGeometry(12.2, 4.4, 9.2), matTimberDark);
    body.position.y = 4.6;
    const glow = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.8, 9.4), matShoji);
    glow.position.y = 4.7;
    const thatch = new THREE.Mesh(createCurvedPagodaRoofGeometry(16.2, 4.2, 5.2), new THREE.MeshStandardMaterial({ color: '#7a6346', roughness: 0.96 }));
    thatch.position.y = 9.0;
    minka.add(base, body, glow, thatch);
    group.add(minka);
  }

  // Instanced Pink Sakura Blossom Trees & Deep Sugi Cedar Forest (2.2x richer across West & North ridges!)
  const sakuraTrunks = [];
  const sakuraA = [];
  const sakuraB = [];
  const sugiCrowns = [];
  for (let i = 0; i < 195; i++) {
    const u = (rng() - 0.5) * 285;
    const v = -215 + rng() * 315;
    if (Math.abs(u) < 32 && v > -120 && v < 108) continue; // Keep RWY 35 & PAPI clear
    if (footprints.some((f) => Math.abs(u - f.u) < f.hw + 6 && Math.abs(v - f.v) < f.hd + 6)) continue;
    const wp = runwayLocalToWorld(u, v);
    const wy = getTerrainHeight(wp.x, wp.z, 'japan');
    if (wy < 12 || wy > 72) continue;
    const s = 0.92 + rng() * 0.78;
    if (u > 12 || v > -15 || i % 3 === 0) {
      sakuraTrunks.push({ x: wp.x, y: wy + 2.4 * s, z: wp.z, ry: rng() * 6.28, sx: s, sy: s, sz: s });
      sakuraA.push({ x: wp.x, y: wy + 6.4 * s, z: wp.z, ry: rng() * 6.28, sx: 4.3 * s, sy: 2.7 * s, sz: 4.2 * s });
      sakuraB.push({ x: wp.x + 1.6 * s, y: wy + 5.7 * s, z: wp.z - 1.3 * s, ry: rng() * 6.28, sx: 3.2 * s, sy: 2.2 * s, sz: 3.2 * s });
    } else {
      sugiCrowns.push({ x: wp.x, y: wy + 6.8 * s, z: wp.z, ry: rng() * 6.28, sx: 3.6 * s, sy: 13.8 * s, sz: 3.6 * s });
    }
  }
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.42, 0.72, 5.2, 6), matTimberDark, sakuraTrunks));
  group.add(createInstancedPropBatch(new THREE.IcosahedronGeometry(1, 1), matSakuraA, sakuraA, { castShadow: true }));
  group.add(createInstancedPropBatch(new THREE.IcosahedronGeometry(1, 1), matSakuraB, sakuraB));
  group.add(createInstancedPropBatch(new THREE.ConeGeometry(1, 1, 6), matSugi, sugiCrowns, { castShadow: true }));

  // ── 9. Authentic Squid-Fishing Wooden Boat (`Ika-tsuri-bune`) with Glowing Lamp Festoon Line (Board 2!) ──
  const trawler = new THREE.Group();
  const tHull = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, 17.5), new THREE.MeshStandardMaterial({ color: '#ece6d8', roughness: 0.58 }));
  tHull.position.y = 0.8;
  const tTrim = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.65, 17.7), new THREE.MeshStandardMaterial({ color: '#274666', roughness: 0.52 }));
  tTrim.position.y = 1.9;
  const tDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.2, 5.6), mats.wood);
  tDeck.position.set(0, 3.4, 2.8);
  const tCabWin = new THREE.Mesh(new THREE.BoxGeometry(4.52, 1.2, 3.4), matShoji);
  tCabWin.position.set(0, 4.1, 2.4);
  trawler.add(tHull, tTrim, tDeck, tCabWin);
  // Fore & aft timber rigging masts strung with glowing parabolic squid-lure tungsten lamps!
  for (const mz of [-6.8, 6.2]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 7.6, 6), matTimberDark);
    mast.position.set(0, 5.4, mz);
    trawler.add(mast);
  }
  for (let li = 0; li < 7; li++) {
    const t = li / 6;
    const lz = -6.2 + t * 11.8;
    const ly = 8.4 - Math.sin(t * Math.PI) * 1.65;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 7, 7), matShoji);
    bulb.position.set(0, ly, lz);
    trawler.add(bulb);
  }
  const wakeMat = createKelvinWakeMaterial();
  const wakeG = new THREE.PlaneGeometry(24, 52, 1, 1);
  wakeG.rotateX(-Math.PI * 0.5);
  wakeG.translate(0, 0, 32);
  const tWake = new THREE.Mesh(wakeG, wakeMat);
  tWake.position.y = -0.2;
  trawler.add(tWake);
  group.add(trawler);

  function update(simTime) {
    const zCycle = ((simTime * 58) % 320) - 160;
    train.position.z = -zCycle;

    wakeMat.uniforms.uTime.value = simTime;
    const a = simTime * 0.14 + 1.1;
    const tx = toriiPos.x + 86 + Math.cos(a) * 52;
    const tz = toriiPos.z + 44 + Math.sin(a) * 42;
    const vx = -Math.sin(a) * 52 * 0.14;
    const vz = Math.cos(a) * 42 * 0.14;
    trawler.position.set(tx, WATER_LEVEL + 0.4 + Math.sin(simTime * 2.1) * 0.18, tz);
    trawler.rotation.y = Math.atan2(-vx, -vz);
  }

  return { group, colliders, footprints, update };
}
