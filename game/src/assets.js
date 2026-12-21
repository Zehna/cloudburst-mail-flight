/**
 * Precision Modular 3D World Asset Kit for Cloudburst Mail (v6 Production Asset Bible).
 * Builds every landmark, building, tree, palm, grass clump, pier, boat, sea arch, and ring
 * to real-world proportions relative to the 11.4m float biplane, enforcing matte Ghibli
 * roughness/flatShading rules (zero glossy plastic balloons).
 */
import * as THREE from '../vendor/three.module.min.js';
import { FUEL_BUOY, SEA_ARCH, WATER_LEVEL } from './config.js';
import {
  createBargeTargetTexture,
  createCliffStrataTextures,
  createLighthouseTexture,
  createVillageTextures,
} from './textures.js';
import { createBeaconBeamMaterial } from './shaders.js';

/**
 * Shared correlated PBR material kit adhering strictly to the v6 3x3 Atlas contract.
 */
export function createSharedPbrMaterials() {
  const cliffTex = createCliffStrataTextures();
  const villageTex = createVillageTextures();

  return {
    cliff: new THREE.MeshStandardMaterial({
      map: cliffTex.map,
      bumpMap: cliffTex.bumpMap,
      bumpScale: 0.45,
      roughness: 0.94,
      metalness: 0.0,
      flatShading: true,
      envMapIntensity: 0.25,
    }),
    stucco: new THREE.MeshStandardMaterial({
      map: villageTex.stuccoMap,
      bumpMap: villageTex.stuccoBump,
      bumpScale: 0.22,
      roughness: 0.90,
      metalness: 0.0,
      envMapIntensity: 0.28,
    }),
    roof: new THREE.MeshStandardMaterial({
      map: villageTex.roofMap,
      bumpMap: villageTex.roofBump,
      bumpScale: 0.40,
      roughness: 0.84,
      metalness: 0.0,
      envMapIntensity: 0.30,
    }),
    roofTerra: new THREE.MeshStandardMaterial({
      map: villageTex.roofMap,
      bumpMap: villageTex.roofBump,
      bumpScale: 0.42,
      roughness: 0.85,
      metalness: 0.0,
      envMapIntensity: 0.28,
    }),
    crate: new THREE.MeshStandardMaterial({
      color: '#a87442',
      map: villageTex.woodMap,
      bumpMap: villageTex.woodBump,
      bumpScale: 0.34,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.26,
    }),
    warmGlow: new THREE.MeshBasicMaterial({ color: '#ffdf92' }),
    wood: new THREE.MeshStandardMaterial({
      map: villageTex.woodMap,
      bumpMap: villageTex.woodBump,
      bumpScale: 0.32,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.28,
    }),
    roofTeal: new THREE.MeshStandardMaterial({
      color: '#2b7a7e',
      bumpMap: villageTex.roofBump,
      bumpScale: 0.20,
      roughness: 0.44,
      metalness: 0.36,
      envMapIntensity: 0.65,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: '#2d3744',
      roughness: 0.45,
      metalness: 0.68,
      envMapIntensity: 0.75,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: '#dfb04c',
      roughness: 0.26,
      metalness: 0.84,
      envMapIntensity: 1.0,
    }),
    barrel: new THREE.MeshStandardMaterial({
      color: '#dc4432',
      roughness: 0.38,
      metalness: 0.42,
      envMapIntensity: 0.65,
    }),
    // Strictly MATTE faceted Ghibli foliage palette (kills marble/balloon specular!)
    foliage: [
      new THREE.MeshStandardMaterial({ color: '#478f46', roughness: 0.96, metalness: 0.0, flatShading: true, envMapIntensity: 0.24 }),
      new THREE.MeshStandardMaterial({ color: '#6ba84a', roughness: 0.96, metalness: 0.0, flatShading: true, envMapIntensity: 0.24 }),
      new THREE.MeshStandardMaterial({ color: '#35733e', roughness: 0.96, metalness: 0.0, flatShading: true, envMapIntensity: 0.22 }),
      new THREE.MeshStandardMaterial({ color: '#589c48', roughness: 0.96, metalness: 0.0, flatShading: true, envMapIntensity: 0.24 }),
    ],
    palmFrond: new THREE.MeshStandardMaterial({
      color: '#3c8e45',
      roughness: 0.93,
      metalness: 0.0,
      flatShading: true,
      envMapIntensity: 0.22,
      side: THREE.DoubleSide,
    }),
    coconut: new THREE.MeshStandardMaterial({ color: '#5e3d24', roughness: 0.92, metalness: 0.0, envMapIntensity: 0.20 }),
  };
}

/**
 * Asset 02: Beacon Bluff Coastal Lighthouse — octagonal stone base, exterior stairs,
 * banded masonry shaft, iron gallery railing, mullioned lantern, copper dome, & twin beams.
 */
export function buildCoastalLighthouseAsset(mats) {
  const lhGroup = new THREE.Group();

  // Octagonal battered stone foundation plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 11.4, 5.4, 8), mats.cliff);
  plinth.position.y = 1.6;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  lhGroup.add(plinth);

  // Exterior stone steps climbing up to entry doorway
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 1.5), mats.cliff);
    step.position.set(-7.6 - s * 0.45, 3.8 - s * 0.72, 4.2 + s * 1.15);
    step.rotation.y = 0.35;
    step.receiveShadow = true;
    lhGroup.add(step);
  }
  const entryDoor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.6, 0.6), mats.wood);
  entryDoor.position.set(-5.8, 6.2, 3.4);
  entryDoor.rotation.y = -0.55;
  lhGroup.add(entryDoor);

  // Tapered banded masonry tower
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 6.9, 34, 18),
    new THREE.MeshStandardMaterial({
      map: createLighthouseTexture(),
      bumpMap: mats.stucco.bumpMap,
      bumpScale: 0.24,
      roughness: 0.76,
      metalness: 0.02,
      envMapIntensity: 0.35,
    })
  );
  tower.position.y = 20.6;
  tower.castShadow = true;
  tower.receiveShadow = true;
  lhGroup.add(tower);

  // 3 glowing brass-rimmed porthole windows climbing the masonry tower
  const portholeMats = [];
  for (let p = 0; p < 3; p++) {
    const py = 12.5 + p * 8.2;
    const rad = 6.2 - p * 0.72;
    const ang = -0.35 + p * 1.15;
    const phGroup = new THREE.Group();
    phGroup.position.set(Math.sin(ang) * rad, py, Math.cos(ang) * rad);
    phGroup.rotation.y = ang;
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.16, 8, 16), mats.brass);
    phGroup.add(bezel);
    const pMat = new THREE.MeshBasicMaterial({ color: '#ffdf8c' });
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.76, 12), pMat);
    glass.position.z = 0.04;
    phGroup.add(glass);
    lhGroup.add(phGroup);
    portholeMats.push(pMat);
  }

  // Corbelled iron gallery deck + vertical balusters + top rail
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 5.5, 1.4, 16), mats.iron);
  deck.position.y = 37.8;
  lhGroup.add(deck);
  const railRing = new THREE.Mesh(new THREE.TorusGeometry(5.85, 0.14, 6, 20), mats.iron);
  railRing.rotation.x = Math.PI * 0.5;
  railRing.position.y = 39.6;
  lhGroup.add(railRing);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.7, 5), mats.iron);
    post.position.set(Math.cos(a) * 5.85, 38.8, Math.sin(a) * 5.85);
    lhGroup.add(post);
  }

  // Mullioned lantern room + glowing Fresnel core
  const lanternMat = new THREE.MeshBasicMaterial({ color: '#ffeaad' });
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(3.6, 3.6, 5.0, 14),
    lanternMat
  );
  lantern.position.y = 41.2;
  lhGroup.add(lantern);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const mul = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.2, 0.24), mats.iron);
    mul.position.set(Math.cos(a) * 3.72, 41.2, Math.sin(a) * 3.72);
    lhGroup.add(mul);
  }

  // Oxidized copper-crimson cupola dome + brass weather finial
  const dome = new THREE.Mesh(
    new THREE.ConeGeometry(4.8, 4.4, 14),
    new THREE.MeshStandardMaterial({ color: '#c83929', roughness: 0.36, metalness: 0.38, envMapIntensity: 0.72 })
  );
  dome.position.y = 45.8;
  lhGroup.add(dome);
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 2.8, 6), mats.brass);
  finial.position.y = 49.0;
  lhGroup.add(finial);

  // Attached Gabled Limestone Lighthouse Keeper's Cottage (Board 1 precision upgrade!)
  const keeper = new THREE.Group();
  keeper.position.set(8.6, 2.2, 2.4);
  keeper.rotation.y = -0.35;
  const kBase = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.6, 6.2), mats.cliff);
  kBase.position.y = 0.6;
  const kWall = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.4, 5.6), mats.stucco);
  kWall.position.y = 3.8;
  kWall.castShadow = true;
  const kRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3.2, 4), mats.roofTerra);
  kRoof.rotation.y = Math.PI * 0.25;
  kRoof.scale.set(1.22, 1.0, 0.92);
  kRoof.position.y = 7.5;
  kRoof.castShadow = true;
  const kChimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.1), mats.roofTerra);
  kChimney.position.set(2.0, 8.2, -0.8);
  const kWin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 5.78), mats.warmGlow);
  kWin.position.set(0.6, 4.1, 0);
  const kDoor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 0.35), mats.wood);
  kDoor.position.set(-1.8, 3.1, 2.82);
  keeper.add(kBase, kWall, kRoof, kChimney, kWin, kDoor);
  lhGroup.add(keeper);

  // Twin rotating Volumetric God-Ray amber beams (zero hard cone edges!)
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 41.2;
  const beamMat = createBeaconBeamMaterial();
  for (const dir of [-1, 1]) {
    const beamG = new THREE.ConeGeometry(16.5, 118, 22, 1, true);
    beamG.translate(0, -59, 0);
    beamG.rotateZ(dir * Math.PI * 0.5);
    beamPivot.add(new THREE.Mesh(beamG, beamMat));
  }
  lhGroup.add(beamPivot);

  return { group: lhGroup, beamPivot, beamMat, portholeMats, lanternMat };
}

/**
 * Asset 03a: Seaplane Hangar — stone footing, timber-braced stucco walls, sliding doors ajar,
 * arched corrugated teal roof with rib seams & ridge ventilator.
 */
export function buildSeaplaneHangarAsset(mats) {
  const hangar = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(21.2, 1.4, 23.2), mats.cliff);
  plinth.position.y = 0.2;
  plinth.receiveShadow = true;
  hangar.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(20, 9.5, 22), mats.stucco);
  body.position.y = 5.2;
  body.castShadow = true;
  body.receiveShadow = true;
  hangar.add(body);

  // Recessed dark hangar bay opening + sliding wooden doors pushed open on tracks
  const bay = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 7.2, 14.5),
    new THREE.MeshStandardMaterial({ color: '#1a2330', roughness: 0.94 })
  );
  bay.position.set(-10.05, 4.1, 0);
  hangar.add(bay);
  for (const dz of [-8.8, 8.8]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.4, 3.8), mats.wood);
    door.position.set(-10.25, 4.2, dz);
    hangar.add(door);
  }
  // Timber fascia header beam above hangar door
  const header = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 22.4), mats.wood);
  header.position.set(-10.1, 8.6, 0);
  hangar.add(header);

  // South & North gable architectural detail (visible on final approach & title vista)
  for (const gz of [-11.12, 11.12]) {
    const beltBeam = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.75, 0.48), mats.wood);
    beltBeam.position.set(0, 9.6, gz);
    hangar.add(beltBeam);

    // Twin timber corner pilasters
    for (const px of [-9.4, 9.4]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.85, 9.4, 0.52), mats.wood);
      pilaster.position.set(px, 5.2, gz);
      hangar.add(pilaster);
    }

    // Coastal crimson identification stripe + twin lit workshop windows
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(17.6, 0.62, 0.14),
      new THREE.MeshStandardMaterial({ color: '#c8422c', roughness: 0.72, metalness: 0.04, envMapIntensity: 0.28 })
    );
    stripe.position.set(0, 7.6, gz);
    hangar.add(stripe);

    for (const wx of [-4.6, 0, 4.6]) {
      const wFrame = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.3, 0.32), mats.wood);
      wFrame.position.set(wx, 5.1, gz);
      hangar.add(wFrame);
      const wPane = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.75, 0.38), mats.warmGlow);
      wPane.position.set(wx, 5.1, gz);
      hangar.add(wPane);
    }

    // Timber service door on south gable right side + louvered attic vent
    const ventBox = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.3, 0.42), mats.iron);
    ventBox.position.set(0, 11.6, gz * 0.99);
    hangar.add(ventBox);
  }

  // Corrugated arched teal roof + ridge vent cap
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(12.6, 12.6, 24.4, 16, 1, false, 0, Math.PI), mats.roofTeal);
  roof.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.5);
  roof.scale.set(1, 1, 0.36);
  roof.position.y = 10.0;
  roof.castShadow = true;
  hangar.add(roof);

  const vent = new THREE.Mesh(new THREE.BoxGeometry(16, 1.2, 2.2), mats.iron);
  vent.position.y = 14.7;
  hangar.add(vent);

  return hangar;
}

/**
 * Asset 03b: Beacon Bluff Control Tower — battered stone base, exterior stairwell,
 * mullioned IBL glass cab with glowing interior desk, teal hip roof, & radar mast.
 */
export function buildControlTowerAsset(mats) {
  const tower = new THREE.Group();

  const base = new THREE.Mesh(new THREE.BoxGeometry(9.0, 2.6, 9.0), mats.cliff);
  base.position.y = 0.7;
  base.receiveShadow = true;
  tower.add(base);

  const stem = new THREE.Mesh(new THREE.BoxGeometry(7.2, 15.2, 7.2), mats.stucco);
  stem.position.y = 8.4;
  stem.castShadow = true;
  stem.receiveShadow = true;
  tower.add(stem);

  // Exterior wooden timber staircase leaning up the side of the tower
  const stair = new THREE.Mesh(new THREE.BoxGeometry(1.4, 12.5, 0.6), mats.wood);
  stair.position.set(4.1, 7.2, 0.8);
  stair.rotation.x = 0.28;
  tower.add(stair);

  // Sloped timber entryway awning + "RWY 35" coastal plaque + twin corner beacon poles
  const awning = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 2.4), mats.wood);
  awning.position.set(0, 4.4, 4.4);
  awning.rotation.x = 0.32;
  tower.add(awning);
  const entryDoor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.4, 0.35), mats.wood);
  entryDoor.position.set(0, 2.5, 3.65);
  tower.add(entryDoor);

  // Exterior steel observation catwalk deck & railing around panoramic ATC glass cab
  const catwalk = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.2, 0.9, 8), mats.iron);
  catwalk.position.y = 15.6;
  tower.add(catwalk);
  const catRail = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.14, 6, 16), mats.iron);
  catRail.rotation.x = Math.PI * 0.5;
  catRail.position.y = 16.9;
  tower.add(catRail);

  // Outward-canted panoramic blue-tinted ATC control cab + corner mullions
  const cab = new THREE.Mesh(
    new THREE.CylinderGeometry(5.8, 4.9, 4.3, 8),
    new THREE.MeshStandardMaterial({
      color: '#6bc4e4',
      roughness: 0.14,
      metalness: 0.74,
      emissive: '#ffce7a',
      emissiveIntensity: 0.30,
      envMapIntensity: 0.98,
    })
  );
  cab.rotation.y = Math.PI / 8;
  cab.position.y = 18.0;
  tower.add(cab);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const mul = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.4, 0.32), mats.iron);
    mul.position.set(Math.cos(a) * 5.25, 18.0, Math.sin(a) * 5.25);
    tower.add(mul);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.8, 8), mats.roofTeal);
  roof.rotation.y = Math.PI / 8;
  roof.position.y = 21.6;
  roof.castShadow = true;
  tower.add(roof);

  // Spinning white parabolic ATC Radar Dish + dual weather anemometer masts
  const radarPivot = new THREE.Group();
  radarPivot.position.y = 23.6;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.6, 6), mats.iron);
  radarPivot.add(mast);
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
    new THREE.MeshStandardMaterial({ color: '#f3f6fa', roughness: 0.35, metalness: 0.25, side: THREE.DoubleSide })
  );
  dish.rotation.x = Math.PI * 0.48;
  dish.position.set(0, 1.5, 0.2);
  radarPivot.add(dish);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 0.24), mats.brass);
  bar.position.y = 0.85;
  radarPivot.add(bar);
  tower.add(radarPivot);

  return { group: tower, radarPivot };
}

/**
 * Asset 04: Grounded Terracotta Coastal Cottage — stone base, stucco walls, ribbed terracotta roof
 * with timber rafters, brick chimney, coastal shutters, porch overhang, fence, & matte shrubs.
 */
export function buildTerracottaCottageAsset(scale, mats, variant = 0) {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.8, 3.2, 9.0), mats.cliff);
  plinth.position.y = 0.1;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  const wall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.2, 7.6), mats.stucco);
  wall.position.y = 4.0;
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);

  // Ribbed terracotta hip roof + timber eaves fascia
  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.7, 3.8, 4), mats.roof);
  roof.rotation.y = Math.PI * 0.25;
  roof.scale.set(1.16, 1.0, 0.96);
  roof.position.y = 8.4;
  roof.castShadow = true;
  g.add(roof);

  // Brick chimney pot poking through roof slope
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.0, 1.3), mats.roof);
  chimney.position.set(variant % 2 === 0 ? 2.4 : -2.4, 8.8, -1.4);
  chimney.castShadow = true;
  g.add(chimney);

  // Glowing warm windows framed by painted coastal shutters
  const winMat = new THREE.MeshBasicMaterial({ color: '#ffe39e' });
  const shutterMat = new THREE.MeshStandardMaterial({
    color: variant % 2 === 0 ? '#2b7a7e' : '#c64b34',
    roughness: 0.85,
    envMapIntensity: 0.25,
  });
  for (const wx of [-2.5, 2.5]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), winMat);
    w.position.set(wx, 4.3, 3.86);
    g.add(w);
    for (const side of [-0.92, 0.92]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.7, 0.14), shutterMat);
      sh.position.set(wx + side, 4.3, 3.86);
      g.add(sh);
    }
  }

  // Timber entry door + small porch canopy
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.7, 0.22), mats.wood);
  door.position.set(0, 2.9, 3.86);
  g.add(door);
  const porch = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 1.6), mats.roof);
  porch.position.set(0, 4.5, 4.5);
  porch.rotation.x = 0.22;
  g.add(porch);

  // Grounding faceted MATTE shrubs + short wooden rail fence
  const bushG = new THREE.IcosahedronGeometry(1.3, 1);
  for (const [bx, bz, fi] of [[-5.5, 3.4, 0], [5.4, 2.8, 1], [-4.8, -3.9, 2], [4.9, -3.4, 3]]) {
    const b = new THREE.Mesh(bushG, mats.foliage[fi]);
    b.position.set(bx, 1.5, bz);
    b.scale.set(1.15, 0.82, 1.05);
    g.add(b);
  }
  const fence = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.52, 0.24), mats.wood);
  fence.position.set(0, 1.8, 5.2);
  g.add(fence);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Asset 05: Faceted Matte Ghibli Broadleaf Tree Batch (ZERO glossy balloons!).
 * Uses IcosahedronGeometry(1, 1) + flatShading: true, roughness: 0.96, envMapIntensity: 0.24
 * over tapered branching timber trunks.
 */
export function buildFacetedBroadleafBatch(spots, mats) {
  const group = new THREE.Group();
  if (spots.length === 0) return group;

  const trunkG = new THREE.CylinderGeometry(0.32, 0.62, 5.5, 6);
  trunkG.translate(0, 2.75, 0);
  const boughG = new THREE.CylinderGeometry(0.18, 0.30, 3.2, 5);
  boughG.translate(0, 1.6, 0);
  const puffG = new THREE.IcosahedronGeometry(1, 1);

  const trunks = new THREE.InstancedMesh(trunkG, mats.wood, spots.length);
  const boughs = new THREE.InstancedMesh(boughG, mats.wood, spots.length);
  const cans = mats.foliage.map((m) => {
    const im = new THREE.InstancedMesh(puffG, m, spots.length);
    im.castShadow = true;
    im.receiveShadow = true;
    return im;
  });
  trunks.castShadow = true;

  const d = new THREE.Object3D();
  spots.forEach((p, idx) => {
    const c = Math.cos(p.rot);
    const s = Math.sin(p.rot);
    d.position.set(p.x, p.y - 0.5, p.z);
    d.rotation.set(0.05 * c, p.rot, 0.05 * s);
    d.scale.setScalar(p.s);
    d.updateMatrix();
    trunks.setMatrixAt(idx, d.matrix);

    d.position.set(p.x, p.y + 3.4 * p.s, p.z);
    d.rotation.set(0.42, p.rot, 0.35);
    d.scale.setScalar(p.s);
    d.updateMatrix();
    boughs.setMatrixAt(idx, d.matrix);

    // 4 asymmetric matte faceted canopy lobes
    const lobes = [
      [0, 6.5, 0, 4.1, 2.8, 3.7],
      [c * 2.2, 8.2, s * 2.2, 2.9, 2.2, 2.8],
      [-c * 2.3, 5.4, -s * 2.0, 3.3, 2.1, 2.9],
      [-s * 1.9, 7.0, c * 1.9, 2.7, 2.0, 2.6],
    ];
    lobes.forEach(([ox, oy, oz, sx, sy, sz], li) => {
      d.position.set(p.x + ox * p.s, p.y + oy * p.s, p.z + oz * p.s);
      d.rotation.set(0.2 * li, p.rot + li * 0.9, 0.15 * li);
      d.scale.set(sx * p.s, sy * p.s, sz * p.s);
      d.updateMatrix();
      cans[li].setMatrixAt(idx, d.matrix);
    });
  });

  group.add(trunks, boughs, ...cans);
  return group;
}

/**
 * Asset 06: Curved 6-Frond Matte Coconut Palm Batch with under-crown coconut clusters.
 */
export function buildCurvedPalmBatch(spots, mats) {
  const group = new THREE.Group();
  if (spots.length === 0) return group;

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.45, 3.2, 0.2),
    new THREE.Vector3(1.15, 6.8, 0.45),
    new THREE.Vector3(1.65, 9.6, 0.55),
  ]);
  const trunkGeom = new THREE.TubeGeometry(trunkCurve, 8, 0.34, 6, false);
  const trunks = new THREE.InstancedMesh(trunkGeom, mats.wood, spots.length);
  trunks.castShadow = true;

  const nutG = new THREE.DodecahedronGeometry(0.42, 0);
  const nuts = new THREE.InstancedMesh(nutG, mats.coconut, spots.length * 3);

  const frondBlade = new THREE.PlaneGeometry(1.2, 4.9, 1, 4);
  const fPos = frondBlade.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const fy = fPos.getY(i) + 2.45;
    const t = fy / 4.9;
    const fx = fPos.getX(i) * (1 - t * 0.72);
    const fz = Math.sin(t * Math.PI) * 1.1 - t * t * 2.15;
    fPos.setXYZ(i, fx, fz, fy);
  }
  frondBlade.computeVertexNormals();
  const fronds = [];
  for (let b = 0; b < 6; b++) {
    const m = new THREE.InstancedMesh(frondBlade, mats.palmFrond, spots.length);
    m.castShadow = true;
    fronds.push(m);
  }

  const d = new THREE.Object3D();
  spots.forEach((p, idx) => {
    d.position.set(p.x, p.y - 0.35, p.z);
    d.rotation.set(0, p.rot, 0);
    d.scale.setScalar(p.s);
    d.updateMatrix();
    trunks.setMatrixAt(idx, d.matrix);

    const tipX = p.x + (1.65 * Math.cos(p.rot) + 0.55 * Math.sin(p.rot)) * p.s;
    const tipZ = p.z + (-1.65 * Math.sin(p.rot) + 0.55 * Math.cos(p.rot)) * p.s;
    const tipY = p.y + 9.2 * p.s;

    for (let k = 0; k < 3; k++) {
      const a = p.rot + (k / 3) * Math.PI * 2;
      d.position.set(tipX + Math.cos(a) * 0.48 * p.s, tipY - 0.45 * p.s, tipZ + Math.sin(a) * 0.48 * p.s);
      d.rotation.set(0, a, 0);
      d.scale.setScalar(p.s);
      d.updateMatrix();
      nuts.setMatrixAt(idx * 3 + k, d.matrix);
    }

    for (let b = 0; b < 6; b++) {
      const ang = p.rot + (b / 6) * Math.PI * 2;
      d.position.set(tipX, tipY + 0.1 * p.s, tipZ);
      d.rotation.set(0.18, ang, 0);
      d.scale.setScalar(p.s);
      d.updateMatrix();
      fronds[b].setMatrixAt(idx, d.matrix);
    }
  });

  group.add(trunks, nuts, ...fronds);
  return group;
}

/**
 * Asset 11: Low, Lush Clumped Ghibli Grass Tufts (0.35x v5 height, wide soft leaves, strictly matte).
 */
export function buildLowClumpedGrassBatch(spots) {
  const group = new THREE.Group();
  if (spots.length === 0) return group;

  const positions = [];
  const colors = [];
  const indices = [];
  const cBase = new THREE.Color('#46793b');
  const cTip = new THREE.Color('#8ec654');
  const blades = [
    { rot: 0.0, lean: 0.34, h: 0.68, w: 0.72 },
    { rot: 1.05, lean: 0.38, h: 0.78, w: 0.76 },
    { rot: 2.10, lean: 0.30, h: 0.62, w: 0.68 },
    { rot: 3.14, lean: 0.32, h: 0.72, w: 0.70 },
  ];
  let vOff = 0;
  for (const b of blades) {
    const c = Math.cos(b.rot);
    const s = Math.sin(b.rot);
    const hw = b.w * 0.5;
    positions.push(-hw * c, 0, -hw * s);
    positions.push(hw * c, 0, hw * s);
    positions.push(b.lean * s, b.h, -b.lean * c);
    colors.push(cBase.r, cBase.g, cBase.b, cBase.r, cBase.g, cBase.b, cTip.r, cTip.g, cTip.b);
    indices.push(vOff, vOff + 1, vOff + 2);
    vOff += 3;
  }
  const tuftGeom = new THREE.BufferGeometry();
  tuftGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  tuftGeom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  tuftGeom.setIndex(indices);
  tuftGeom.computeVertexNormals();

  const tuftMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.20,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.InstancedMesh(tuftGeom, tuftMat, spots.length);
  mesh.receiveShadow = true;
  const d = new THREE.Object3D();
  spots.forEach((g, idx) => {
    d.position.set(g.x, g.y, g.z);
    d.rotation.set(0, g.rot, 0);
    d.scale.set(g.s * 1.15, g.s, g.s * 1.15);
    d.updateMatrix();
    mesh.setMatrixAt(idx, d.matrix);
  });
  group.add(mesh);
  return group;
}

/**
 * Asset 07: Dressed Timber Harbor Pier (pilings, davit crane, mail crates, fuel drums) + Fuel Buoy.
 */
export function buildHarborPierAndFuelBuoyAsset(mats) {
  const group = new THREE.Group();

  const pier = new THREE.Group();
  pier.position.set(FUEL_BUOY.x + 28, WATER_LEVEL + 1.4, FUEL_BUOY.z);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(38, 1.1, 8.4), mats.wood);
  deck.castShadow = true;
  deck.receiveShadow = true;
  pier.add(deck);

  for (let px = -15; px <= 15; px += 7.5) {
    for (const pz of [-3.5, 3.5]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 5.6, 8), mats.wood);
      piling.position.set(px, -2.0, pz);
      pier.add(piling);
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.15, 8), mats.wood);
      bollard.position.set(px, 1.0, pz);
      pier.add(bollard);
    }
  }
  // Small timber cargo davit crane at pier end
  const davitPost = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.4, 6), mats.wood);
  davitPost.position.set(-16.5, 3.0, -2.4);
  pier.add(davitPost);
  const davitArm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.2, 6), mats.wood);
  davitArm.position.set(-18.0, 5.2, -2.4);
  davitArm.rotation.z = 1.05;
  pier.add(davitArm);

  // Stacked mail crates & red fuel drums
  for (const [cx, cy, cz, cs] of [[-11, 1.4, -1.5, 1.8], [-9, 1.4, -1.7, 1.5], [-10, 3.0, -1.6, 1.35], [8, 1.4, 1.6, 1.9]]) {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(cs, cs, cs), mats.wood);
    cr.position.set(cx, cy, cz);
    cr.castShadow = true;
    pier.add(cr);
  }
  for (const [bx, bz] of [[-4, 2.0], [-2.2, 2.3], [12, -1.8]]) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.9, 10), mats.barrel);
    br.position.set(bx, 1.5, bz);
    pier.add(br);
  }
  group.add(pier);

  // Floating Red-White Maritime Refuel Buoy with blinking amber nav beacon
  const fuelGroup = new THREE.Group();
  fuelGroup.position.set(FUEL_BUOY.x, WATER_LEVEL + 1.5, FUEL_BUOY.z);
  const buoyHull = new THREE.Mesh(
    new THREE.CylinderGeometry(6.6, 7.6, 2.4, 16),
    new THREE.MeshStandardMaterial({ color: '#d83f2d', roughness: 0.42, metalness: 0.24, envMapIntensity: 0.62 })
  );
  fuelGroup.add(buoyHull);
  const buoyBand = new THREE.Mesh(
    new THREE.CylinderGeometry(6.72, 6.72, 0.9, 16),
    new THREE.MeshStandardMaterial({ color: '#f6efe0', roughness: 0.52 })
  );
  buoyBand.position.y = 0.25;
  fuelGroup.add(buoyBand);
  const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 5.8, 14), mats.barrel);
  fuelTank.rotation.z = Math.PI * 0.5;
  fuelTank.position.y = 2.9;
  fuelGroup.add(fuelTank);
  // Steel lattice tower + twin angled blue solar panels + blinking amber top beacon (Board 1 precision!)
  const beaconMast = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 2.15, 5.8, 4), mats.barrel);
  beaconMast.position.y = 5.6;
  fuelGroup.add(beaconMast);
  const solarMat = new THREE.MeshStandardMaterial({ color: '#1b4a7a', roughness: 0.22, metalness: 0.65, envMapIntensity: 0.9 });
  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 0.14), solarMat);
    panel.position.set(0, 5.8, side * 1.45);
    panel.rotation.x = side * 0.28;
    fuelGroup.add(panel);
  }
  const buoyBeaconMat = new THREE.MeshBasicMaterial({ color: '#ffca52' });
  const buoyBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), buoyBeaconMat);
  buoyBeacon.position.y = 9.0;
  fuelGroup.add(buoyBeacon);
  const fuelHalo = new THREE.Mesh(
    new THREE.TorusGeometry(13.5, 0.55, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#47f098', transparent: true, opacity: 0.62 })
  );
  fuelHalo.rotation.x = Math.PI * 0.5;
  fuelHalo.position.y = 0.2;
  fuelGroup.add(fuelHalo);
  group.add(fuelGroup);

  return { group, fuelHalo, fuelGroup, buoyBeaconMat };
}

/**
 * Asset 07b: Over-Water Stilt Coral Bungalow (Board 1 Row 1 Col 1) — 4 timber pilings in lagoon,
 * veranda deck with wrap-around railings, water ladder, warm doorway & woven thatched hip roof.
 */
export function buildStiltCoralBungalowAsset(mats, scale = 1.0) {
  const g = new THREE.Group();
  const thatchMat = new THREE.MeshStandardMaterial({
    color: '#c9a462',
    bumpMap: mats.roof.bumpMap,
    bumpScale: 0.45,
    roughness: 0.94,
    metalness: 0.0,
    flatShading: true,
    envMapIntensity: 0.22,
  });
  for (const px of [-3.4, 3.4]) {
    for (const pz of [-3.0, 3.0]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 7.2, 7), mats.wood);
      piling.position.set(px, -0.8, pz);
      g.add(piling);
    }
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.55, 8.2), mats.wood);
  deck.position.y = 2.6;
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);
  // Veranda railing posts & top rails around front porch
  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.24, 0.22), mats.wood);
  frontRail.position.set(0, 3.85, 3.85);
  g.add(frontRail);
  for (const rx of [-4.0, -1.6, 1.6, 4.0]) {
    const rp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.3, 0.22), mats.wood);
    rp.position.set(rx, 3.3, 3.85);
    g.add(rp);
  }
  // Wooden lagoon swim ladder descending into turquoise water
  for (const lx of [-0.65, 0.65]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.4, 0.16), mats.wood);
    rail.position.set(lx, 1.2, 4.25);
    rail.rotation.x = 0.22;
    g.add(rail);
  }
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.4, 5.4), mats.crate);
  cabin.position.set(0, 4.55, -0.6);
  cabin.castShadow = true;
  g.add(cabin);
  const doorGlow = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.3, 0.24), mats.warmGlow);
  doorGlow.position.set(0, 4.1, 2.15);
  g.add(doorGlow);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.6, 3.6, 4), thatchMat);
  roof.rotation.y = Math.PI * 0.25;
  roof.scale.set(1.16, 1.0, 1.05);
  roof.position.set(0, 7.9, -0.4);
  roof.castShadow = true;
  g.add(roof);
  // Turquoise water ripple ring around pilings
  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(4.8, 6.2, 20),
    new THREE.MeshBasicMaterial({ color: '#e6fdff', transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide })
  );
  ripple.rotation.x = -Math.PI * 0.5;
  ripple.position.y = 0.25;
  g.add(ripple);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Asset 08: Curved-Hull Tropical Sailboat (v7.5) — swept wooden hull with navy trim,
 * teak deck cabin, billowed cambered mainsail + jib, rigging, and Kelvin V-Wake.
 */
export function buildSailboatAsset(route, mats, wakeMat, wakeGeom) {
  const b = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: route.hullCol, roughness: 0.44, metalness: 0.14, envMapIntensity: 0.55 });
  const navyTrimMat = new THREE.MeshStandardMaterial({ color: '#1b3556', roughness: 0.46, metalness: 0.12 });
  const sailMat = new THREE.MeshStandardMaterial({ color: route.sailCol, side: THREE.DoubleSide, roughness: 0.86, envMapIntensity: 0.28 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#dc4430', side: THREE.DoubleSide, roughness: 0.84, envMapIntensity: 0.28 });

  if (route.isCatamaran) {
    // Twin-pontoon Red-Striped Tropical Catamaran (Board 1 Row 1 Col 4!)
    for (const sx of [-2.35, 2.35]) {
      const pnt = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 12.6, 10), hullMat);
      pnt.rotation.x = Math.PI * 0.5;
      pnt.scale.set(0.88, 1.0, 0.72);
      pnt.position.set(sx, 0.55, 0);
      pnt.castShadow = true;
      b.add(pnt);
    }
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.45, 7.2), mats.wood);
    bridgeDeck.position.set(0, 1.15, 0.5);
    const tramp = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), sailMat);
    tramp.rotation.x = -Math.PI * 0.5;
    tramp.position.set(0, 1.22, -3.4);
    b.add(bridgeDeck, tramp);
  } else {
    // Sculpted curved boat hull using squeezed LatheGeometry profile (bow tapers cleanly to point)
    const hullPts = [
      new THREE.Vector2(0.05, -7.8),
      new THREE.Vector2(1.45, -4.8),
      new THREE.Vector2(2.35, -1.2),
      new THREE.Vector2(2.40, 2.2),
      new THREE.Vector2(1.85, 5.4),
      new THREE.Vector2(0.45, 6.6),
    ];
    const hullG = new THREE.LatheGeometry(hullPts, 12);
    hullG.rotateX(Math.PI * 0.5);
    hullG.scale(1.0, 0.58, 1.0);
    const hull = new THREE.Mesh(hullG, hullMat);
    hull.position.y = 0.35;
    hull.castShadow = true;
    b.add(hull);

    // Navy sheer-line rub rail + teak deck + raised cabin trunk
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 0.32, 10), mats.wood);
    deck.scale.set(0.96, 1, 2.55);
    deck.position.set(0, 1.05, 0.15);
    b.add(deck);

    const trimBand = new THREE.Mesh(new THREE.CylinderGeometry(2.32, 2.28, 0.38, 12), navyTrimMat);
    trimBand.scale.set(1.0, 1, 2.65);
    trimBand.position.set(0, 0.85, 0.1);
    b.add(trimBand);
  }

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.15, 3.6), mats.wood);
  cabin.position.set(0, 1.65, 1.2);
  cabin.castShadow = true;
  b.add(cabin);
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.22, 3.8), sailMat);
  cabinRoof.position.set(0, 2.28, 1.2);
  b.add(cabinRoof);

  // Bowsprit, main mast, wooden boom & gaff spar
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 4.0, 6), mats.wood);
  bowsprit.rotation.x = Math.PI * 0.45;
  bowsprit.position.set(0, 1.45, -7.4);
  b.add(bowsprit);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.23, 13.8, 8), mats.wood);
  mast.position.set(0, 7.4, -0.4);
  b.add(mast);

  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 6.6, 6), mats.wood);
  boom.rotation.x = Math.PI * 0.5;
  boom.position.set(0, 2.9, 2.9);
  b.add(boom);

  // Cambered (wind-bellied) mainsail + curved jib sail
  const makeBillowedSail = (w, h, flipZ) => {
    const g = new THREE.PlaneGeometry(w, h, 4, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i); // -w/2 .. +w/2
      const py = p.getY(i); // -h/2 .. +h/2
      const u = (px + w * 0.5) / w;
      const v = (py + h * 0.5) / h;
      // Taper width to peak at top (v -> 1)
      const taperedX = (u * (1 - v * 0.88)) * w * (flipZ ? -1 : 1);
      const belly = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 1.05;
      p.setXYZ(i, belly, v * h, taperedX);
    }
    g.computeVertexNormals();
    return g;
  };

  const sailRig = new THREE.Group();
  const mainSail = new THREE.Mesh(makeBillowedSail(6.4, 10.8, false), sailMat);
  mainSail.position.set(0.12, 2.95, -0.25);
  mainSail.castShadow = true;
  sailRig.add(mainSail);

  if (route.isCatamaran) {
    for (const sy of [4.8, 7.6, 10.2]) {
      const redBand = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, Math.max(1.4, 5.4 - (sy - 3) * 0.45)), stripeMat);
      redBand.position.set(0.55, sy, 2.4 - (sy - 3) * 0.22);
      sailRig.add(redBand);
    }
  }

  const jibSail = new THREE.Mesh(makeBillowedSail(5.2, 8.6, true), route.isCatamaran ? stripeMat : sailMat);
  jibSail.position.set(-0.08, 3.05, -0.65);
  sailRig.add(jibSail);
  b.add(sailRig);

  const wake = new THREE.Mesh(wakeGeom, wakeMat);
  wake.position.y = -0.35;
  b.add(wake);

  return { group: b, sailRig, route };
}

/**
 * Asset 09: Faceted Stratified-Rock Limestone Sea Arch with matte scrub crown & white ocean surf collars.
 */
export function buildTerracedSeaArchAsset(mats) {
  const group = new THREE.Group();
  group.position.set(SEA_ARCH.x, 0, SEA_ARCH.z);
  group.rotation.y = SEA_ARCH.yaw;

  const arch = new THREE.Mesh(new THREE.TorusGeometry(SEA_ARCH.spanRadius, 8.6, 10, 22, Math.PI), mats.cliff);
  arch.position.y = -3;
  arch.castShadow = true;
  arch.receiveShadow = true;
  group.add(arch);

  const rockG = new THREE.DodecahedronGeometry(1, 0);
  const mossG = new THREE.IcosahedronGeometry(1, 1);
  for (const [rx, ry, rz, sx, sy, sz, isTop] of [
    [-SEA_ARCH.spanRadius, 6, 0, 14, 15, 13, false],
    [SEA_ARCH.spanRadius, 6, 0, 14, 15, 13, false],
    [-17, 30, 0, 14, 5.5, 11, true],
    [0, 33, 0, 16, 6.2, 12, true],
    [17, 30, 0, 14, 5.5, 11, true],
  ]) {
    const m = new THREE.Mesh(isTop ? mossG : rockG, isTop ? mats.foliage[0] : mats.cliff);
    m.position.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  // White surf foam collars breaking around both limestone piers
  const surfMat = new THREE.MeshBasicMaterial({
    color: '#eefbff',
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const side of [-1, 1]) {
    const foam = new THREE.Mesh(new THREE.RingGeometry(11.8, 17.6, 20), surfMat);
    foam.rotation.x = -Math.PI * 0.5;
    foam.position.set(side * SEA_ARCH.spanRadius, 0.32, 0);
    group.add(foam);
  }
  return group;
}

/**
 * Asset 10: Golden Wind-Boost Ring with active focus vs subtle dimmed distant state.
 */
export function buildWindBoostRingAsset(pt, idx, sortie) {
  const rGroup = new THREE.Group();
  const ry = pt.y + sortie.ringAltOffset;
  rGroup.position.set(pt.x, ry, pt.z);
  rGroup.rotation.y = pt.yaw;

  const outerMat = new THREE.MeshStandardMaterial({
    color: '#f5b83d',
    emissive: '#f59f1f',
    emissiveIntensity: 0.55,
    roughness: 0.24,
    metalness: 0.86,
    transparent: true,
    opacity: 1.0,
  });
  const innerMat = new THREE.MeshBasicMaterial({
    color: '#ffe38c',
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
  });
  const chevronMat = new THREE.MeshBasicMaterial({ color: '#fff4c9', transparent: true, opacity: 1.0 });

  const outer = new THREE.Mesh(new THREE.TorusGeometry(21, 1.05, 14, 42), outerMat);
  rGroup.add(outer);

  const inner = new THREE.Mesh(new THREE.TorusGeometry(18.2, 0.38, 8, 36), innerMat);
  rGroup.add(inner);

  const spinner = new THREE.Group();
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.ConeGeometry(1.3, 4.0, 4), chevronMat);
    fin.position.set(Math.cos(a) * 23.0, Math.sin(a) * 23.0, 0);
    fin.rotation.z = a + Math.PI * 0.5;
    spinner.add(fin);
  }
  rGroup.add(spinner);

  return {
    index: idx,
    x: pt.x,
    y: ry,
    z: pt.z,
    radius: 24,
    yaw: pt.yaw,
    cleared: false,
    group: rGroup,
    outer,
    inner,
    spinner,
    chevronMat,
  };
}

/** Build floating bullseye supply barges for Sortie 2 Mail Drop. */
export function buildDropBargesAsset(sortie, mats) {
  const group = new THREE.Group();
  const drops = [];
  if (!sortie.dropTargets || sortie.dropTargets.length === 0) return { group, drops };

  const targetTex = createBargeTargetTexture();
  const matDeck = new THREE.MeshStandardMaterial({ map: targetTex, roughness: 0.80, envMapIntensity: 0.30 });

  sortie.dropTargets.forEach((d, idx) => {
    const g = new THREE.Group();
    g.position.set(d.x, WATER_LEVEL + 1.2, d.z);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(14, 15, 2.4, 20), mats.wood));
    const deck = new THREE.Mesh(new THREE.CircleGeometry(13.6, 24), matDeck);
    deck.rotation.x = -Math.PI * 0.5;
    deck.position.y = 1.26;
    g.add(deck);
    const beacon = new THREE.Mesh(
      new THREE.TorusGeometry(16.5, 0.6, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#5ee6e8', transparent: true, opacity: 0.72 })
    );
    beacon.rotation.x = Math.PI * 0.5;
    beacon.position.y = 0.5;
    g.add(beacon);

    group.add(g);
    drops.push({ index: idx, id: d.id, label: d.label, x: d.x, y: WATER_LEVEL + 1.5, z: d.z, radius: 26, hit: false, group: g, beacon });
  });
  return { group, drops };
}
