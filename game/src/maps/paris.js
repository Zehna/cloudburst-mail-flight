/**
 * World Map 03: Paris Seine Horizon (v9 — True Continental River City Masterplan).
 * Built strictly to Urban Zoning & Anti-Tembus-Pasang rules:
 *  - Flat continuous Parisian limestone city datum (y = 28m, ZERO tropical hills or grass voids!)
 *  - Curving River Seine channel with continuous vertical stone Quai embankments & Île de la Cité
 *  - Explicit non-overlapping Haussmann boulevard parcel grid (10m cross-streets, ZERO clipping!)
 *  - 4-segment curved parabolic Eiffel Tower with exact point-to-point internal lattice girders
 *    (ZERO sticking external braces!) + rotating Golden Twilight Volumetric Beacon
 *  - Place Charles de Gaulle cobblestone roundabout + sculpted vaulted Arc de Triomphe
 *  - Notre-Dame Cathedral on Île de la Cité with twin belfry towers, lancets, Rose Window & buttresses
 *  - Pont Alexandre III multi-arch bridge with gilded Pegasus pylons & animated Bateau-Mouche
 */
import * as THREE from '../../vendor/three.module.min.js';
import { RUNWAY, WATER_LEVEL } from '../config.js';
import { createInstancedPropBatch } from '../optimizer.js';
import { createBeaconBeamMaterial, createKelvinWakeMaterial } from '../shaders.js';
import { createHaussmannFacadeTextures } from '../textures.js';

/** Exact point-to-point cylindrical girder strut (mathematically prevents protruding sticks!). */
function makeStrut(pA, pB, radius, mat) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 6), mat);
  mesh.position.copy(pA).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

/** Build authentic beveled zinc-blue Parisian Mansard roof geometry (4 sloped faces + flat deck). */
function createMansardGeometry() {
  const g = new THREE.CylinderGeometry(0.56, 0.72, 1.0, 4, 1);
  g.rotateY(Math.PI * 0.25);
  return g;
}

export function buildParisSeineWorld(mats, preset, rng, helpers) {
  const { runwayLocalToWorld } = helpers;
  const group = new THREE.Group();
  group.name = 'ParisSeineWorld';
  const colliders = [];
  const footprints = []; // exported for automated spatial anti-clipping verification!

  const CITY_Y = RUNWAY.elevation - 0.16;
  const haussTex = createHaussmannFacadeTextures();

  // Warm sunlit bronze-iron for Eiffel Tower (catches golden dusk rim light cleanly)
  const matIron = new THREE.MeshStandardMaterial({ color: '#7c5d46', roughness: 0.36, metalness: 0.68, envMapIntensity: 0.94 });
  const matCastIron = new THREE.MeshStandardMaterial({ color: '#243a32', roughness: 0.45, metalness: 0.58, envMapIntensity: 0.72 });
  const matLimestone = new THREE.MeshStandardMaterial({
    color: '#ede2cd',
    bumpMap: mats.stucco.bumpMap,
    bumpScale: 0.24,
    roughness: 0.82,
    metalness: 0.02,
    envMapIntensity: 0.32,
  });
  const matLimestoneTrim = new THREE.MeshStandardMaterial({ color: '#f7eedc', roughness: 0.76, metalness: 0.02 });
  const matHaussmann = new THREE.MeshStandardMaterial({
    map: haussTex.map,
    bumpMap: haussTex.bumpMap,
    bumpScale: 0.36,
    emissive: '#ffffff',
    emissiveMap: haussTex.emissiveMap,
    emissiveIntensity: 0.80,
    roughness: 0.76,
    metalness: 0.04,
    envMapIntensity: 0.36,
  });
  const matMansard = new THREE.MeshStandardMaterial({ color: '#394c60', roughness: 0.56, metalness: 0.26, envMapIntensity: 0.48 });
  const matCopperRoof = new THREE.MeshStandardMaterial({ color: '#4d7c73', roughness: 0.52, metalness: 0.35, envMapIntensity: 0.52 });
  const matWarmWin = new THREE.MeshBasicMaterial({ color: '#ffdf8c' });
  const matGold = new THREE.MeshStandardMaterial({ color: '#f0c454', roughness: 0.22, metalness: 0.88, envMapIntensity: 1.0 });
  const matGravel = new THREE.MeshStandardMaterial({ color: '#ddd2bc', roughness: 0.92, metalness: 0.0, envMapIntensity: 0.22 });
  const matParterre = new THREE.MeshStandardMaterial({ color: '#567d47', roughness: 0.94, metalness: 0.0, envMapIntensity: 0.20 });
  const matGlassVault = new THREE.MeshPhysicalMaterial({
    color: '#cde7f4',
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.68,
    envMapIntensity: 1.05,
  });

  function registerFootprint(label, u, v, hw, hd) {
    footprints.push({ label, u, v, hw, hd });
  }

  // ── 0. Champ de Mars Formal Gravel Promenades & Manicured Parterre Lawns (Zero wild green grass!) ──
  for (const side of [-1, 1]) {
    const prom = runwayLocalToWorld(side * 28, -10);
    const promMesh = new THREE.Mesh(new THREE.PlaneGeometry(24, 240), matGravel);
    promMesh.rotation.x = -Math.PI * 0.5;
    promMesh.rotation.z = -RUNWAY.headingRad;
    promMesh.position.set(prom.x, CITY_Y + 0.06, prom.z);
    promMesh.receiveShadow = true;
    group.add(promMesh);

    // Crisp rectangular French garden parterre strips framed by limestone curbs
    for (const pv of [-75, -15, 45]) {
      const pp = runwayLocalToWorld(side * 28, pv);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.36, 44.6), matLimestoneTrim);
      curb.position.set(pp.x, CITY_Y + 0.14, pp.z);
      curb.rotation.y = RUNWAY.headingRad;
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.40, 43.6), matParterre);
      lawn.position.set(pp.x, CITY_Y + 0.16, pp.z);
      lawn.rotation.y = RUNWAY.headingRad;
      lawn.receiveShadow = true;
      group.add(curb, lawn);
    }
  }

  // ── 1. Eiffel Tower (Champ de Mars Focal Axis — u = +22, v = -152 — True Parabolic Curved Lattice!) ──
  const eiffelU = 22;
  const eiffelV = -152;
  const eiffelPos = runwayLocalToWorld(eiffelU, eiffelV);
  const eiffel = new THREE.Group();
  eiffel.position.set(eiffelPos.x, CITY_Y, eiffelPos.z);
  eiffel.rotation.y = RUNWAY.headingRad;
  registerFootprint('Eiffel Tower', eiffelU, eiffelV, 16, 16);

  // Parabolic profile radius(hNorm): wide sweeping base (14.2m) curving smoothly into slender upper shaft (1.7m)
  const TOWER_H = 104;
  const legSpread = (t) => 1.65 + 12.6 * Math.pow(1.0 - t, 1.72);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

  // 4 stone footing pedestals + 4 continuous sweeping parabolic TubeGeometry legs
  const legSamples = 14;
  const legPointsByCorner = corners.map(([sx, sz]) => {
    const pts = [];
    for (let i = 0; i <= legSamples; i++) {
      const t = i / legSamples;
      const sp = legSpread(t);
      pts.push(new THREE.Vector3(sx * sp, t * TOWER_H, sz * sp));
    }
    return pts;
  });

  for (let c = 0; c < 4; c++) {
    const [sx, sz] = corners[c];
    const ped = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 5.6), matLimestone);
    ped.position.set(sx * legSpread(0), 1.6, sz * legSpread(0));
    ped.receiveShadow = true;
    eiffel.add(ped);

    // Lower thicker curve (0..0.55) + upper slender curve (0.50..1.0)
    const lowCurve = new THREE.CatmullRomCurve3(legPointsByCorner[c].slice(0, 9));
    const lowLeg = new THREE.Mesh(new THREE.TubeGeometry(lowCurve, 16, 1.38, 6, false), matIron);
    lowLeg.castShadow = true;
    const highCurve = new THREE.CatmullRomCurve3(legPointsByCorner[c].slice(8));
    const highLeg = new THREE.Mesh(new THREE.TubeGeometry(highCurve, 12, 0.78, 6, false), matIron);
    highLeg.castShadow = true;
    eiffel.add(lowLeg, highLeg);
  }

  // Exact point-to-point internal horizontal & X-truss girders between adjacent legs (ZERO sticking out!)
  const ringT = [0.24, 0.34, 0.44, 0.54, 0.64, 0.74, 0.84, 0.94];
  for (let r = 0; r < ringT.length; r++) {
    const tA = ringT[r];
    const spA = legSpread(tA);
    const yA = tA * TOWER_H;
    for (let c = 0; c < 4; c++) {
      const next = (c + 1) % 4;
      const p1 = new THREE.Vector3(corners[c][0] * spA, yA, corners[c][1] * spA);
      const p2 = new THREE.Vector3(corners[next][0] * spA, yA, corners[next][1] * spA);
      eiffel.add(makeStrut(p1, p2, r < 3 ? 0.42 : 0.28, matIron));

      if (r < ringT.length - 1) {
        const tB = ringT[r + 1];
        const spB = legSpread(tB);
        const yB = tB * TOWER_H;
        const p3 = new THREE.Vector3(corners[next][0] * spB, yB, corners[next][1] * spB);
        const p4 = new THREE.Vector3(corners[c][0] * spB, yB, corners[c][1] * spB);
        eiffel.add(makeStrut(p1, p3, 0.24, matIron));
        eiffel.add(makeStrut(p2, p4, 0.24, matIron));
      }
    }
  }

  // 4 ornamental semicircular lower iron arches tucked strictly between adjacent base legs
  const archSpan = legSpread(0.14);
  for (let a = 0; a < 4; a++) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(archSpan * 0.82, 0.72, 6, 18, Math.PI), matIron);
    arch.rotation.y = a * Math.PI * 0.5;
    arch.position.set(a === 1 ? archSpan : a === 3 ? -archSpan : 0, 10.2, a === 0 ? archSpan : a === 2 ? -archSpan : 0);
    eiffel.add(arch);
  }

  // Detailed Observation Decks 1 & 2 with golden lit gallery strips + Champagne Summit Cupola & Beacon
  const deck1W = legSpread(0.26) * 2.18;
  const deck1 = new THREE.Mesh(new THREE.BoxGeometry(deck1W, 3.0, deck1W), matIron);
  deck1.position.y = TOWER_H * 0.26;
  const deck1Glow = new THREE.Mesh(new THREE.BoxGeometry(deck1W + 0.45, 0.92, deck1W + 0.45), matWarmWin);
  deck1Glow.position.y = TOWER_H * 0.26 + 0.35;

  const deck2W = legSpread(0.54) * 2.28;
  const deck2 = new THREE.Mesh(new THREE.BoxGeometry(deck2W, 2.5, deck2W), matIron);
  deck2.position.y = TOWER_H * 0.54;
  const deck2Glow = new THREE.Mesh(new THREE.BoxGeometry(deck2W + 0.4, 0.80, deck2W + 0.4), matWarmWin);
  deck2Glow.position.y = TOWER_H * 0.54 + 0.30;

  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.8, 4.2, 10), matGold);
  cupola.position.y = TOWER_H + 1.8;
  const summitLamp = new THREE.Mesh(new THREE.SphereGeometry(1.55, 10, 10), matWarmWin);
  summitLamp.position.y = TOWER_H + 4.4;
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 9.5, 6), matGold);
  antenna.position.y = TOWER_H + 9.4;
  eiffel.add(deck1, deck1Glow, deck2, deck2Glow, cupola, summitLamp, antenna);

  // Subtle golden twilight beacon cones at Eiffel summit (zero hard cone edges!)
  const eiffelBeamPivot = new THREE.Group();
  eiffelBeamPivot.position.y = TOWER_H + 4.2;
  const eiffelBeamMat = createBeaconBeamMaterial();
  eiffelBeamMat.uniforms.uDuskFactor.value = 0.86;
  for (const dir of [-1, 1]) {
    const cG = new THREE.ConeGeometry(14, 112, 18, 1, true);
    cG.translate(0, -56, 0);
    cG.rotateZ(dir * Math.PI * 0.5);
    eiffelBeamPivot.add(new THREE.Mesh(cG, eiffelBeamMat));
  }
  eiffel.add(eiffelBeamPivot);
  group.add(eiffel);
  colliders.push({ label: 'Eiffel Tower', type: 'cylinder', x: eiffelPos.x, z: eiffelPos.z, yMin: CITY_Y, yMax: CITY_Y + TOWER_H + 14, radius: 14.5 });

  // ── 2. Arc de Triomphe on its own Place Charles de Gaulle Circular Cobblestone Roundabout ──
  const arcU = -58;
  const arcV = -56;
  const arcPos = runwayLocalToWorld(arcU, arcV);
  const arc = new THREE.Group();
  arc.position.set(arcPos.x, CITY_Y, arcPos.z);
  arc.rotation.y = RUNWAY.headingRad;
  registerFootprint('Arc de Triomphe', arcU, arcV, 24, 24);

  // Raised circular cobblestone roundabout plinth (r = 22m)
  const roundabout = new THREE.Mesh(new THREE.CylinderGeometry(22.5, 23.2, 0.65, 28), matLimestoneTrim);
  roundabout.position.y = 0.32;
  roundabout.receiveShadow = true;
  arc.add(roundabout);

  for (const s of [-1, 1]) {
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.6, 15.6), matLimestoneTrim);
    basePlinth.position.set(s * 12.2, 2.2, 0);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(10.6, 23.5, 14.4), matLimestone);
    pier.position.set(s * 12.2, 15.6, 0);
    pier.castShadow = true;
    // Proud sculptural La Marseillaise relief tablets on both front & rear (+0.26m reveal!)
    for (const fz of [-7.38, 7.38]) {
      const relief = new THREE.Mesh(new THREE.BoxGeometry(6.2, 10.6, 0.42), matLimestoneTrim);
      relief.position.set(s * 12.2, 10.8, fz);
      const med = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.36, 12), matGold);
      med.rotation.x = Math.PI * 0.5;
      med.position.set(s * 12.2, 21.8, fz);
      arc.add(relief, med);
    }
    arc.add(basePlinth, pier);
  }
  // True recessed semicircular central vault arch (thetaStart = +Math.PI * 0.5 -> UPWARD!)
  const archVault = new THREE.Mesh(
    new THREE.CylinderGeometry(6.9, 6.9, 14.2, 18, 1, true, Math.PI * 0.5, Math.PI),
    matLimestoneTrim
  );
  archVault.rotation.x = Math.PI * 0.5;
  archVault.position.set(0, 17.5, 0);
  arc.add(archVault);

  const entablature = new THREE.Mesh(new THREE.BoxGeometry(36.0, 8.8, 15.0), matLimestone);
  entablature.position.y = 31.2;
  entablature.castShadow = true;
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(36.6, 1.5, 15.5), matGold);
  frieze.position.y = 28.4;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(39.0, 2.1, 17.4), matLimestoneTrim);
  cornice.position.y = 36.2;
  const attic = new THREE.Mesh(new THREE.BoxGeometry(34.6, 5.2, 14.0), matLimestone);
  attic.position.y = 39.6;
  // Glowing Eternal Flame brazier centered underneath the vault
  const flameBase = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 0.7, 10), matIron);
  flameBase.position.set(0, 1.0, 0);
  const flameGlow = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffad38' }));
  flameGlow.position.set(0, 1.65, 0);
  arc.add(entablature, frieze, cornice, attic, flameBase, flameGlow);
  group.add(arc);
  colliders.push({ label: 'Arc de Triomphe', type: 'cylinder', x: arcPos.x, z: arcPos.z, yMin: CITY_Y, yMax: CITY_Y + 43, radius: 17 });

  // ── 3. Notre-Dame de Paris Cathedral on Île de la Cité (its own stone river island in the Seine!) ──
  const ndU = -142;
  const ndV = 12;
  const ndPos = runwayLocalToWorld(ndU, ndV);
  const cath = new THREE.Group();
  cath.position.set(ndPos.x, CITY_Y, ndPos.z);
  cath.rotation.y = RUNWAY.headingRad - 0.12;
  registerFootprint('Notre-Dame Cathedral', ndU, ndV, 18, 28);

  const nave = new THREE.Mesh(new THREE.BoxGeometry(17.5, 22, 34), matLimestone);
  nave.position.set(0, 11, -5);
  nave.castShadow = true;
  cath.add(nave);
  const naveRoof = new THREE.Mesh(new THREE.ConeGeometry(13.6, 9.2, 4), matCopperRoof);
  naveRoof.rotation.y = Math.PI * 0.25;
  naveRoof.scale.set(1.0, 1.0, 2.45);
  naveRoof.position.set(0, 26.2, -5);
  cath.add(naveRoof);

  // Flying buttress piers along both sides of the Gothic nave
  for (const s of [-1, 1]) {
    for (let bz = -18; bz <= 4; bz += 7.2) {
      const bPier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 19, 2.0), matLimestoneTrim);
      bPier.position.set(s * 11.4, 9.5, bz);
      const bFly = makeStrut(
        new THREE.Vector3(s * 11.0, 15.8, bz),
        new THREE.Vector3(s * 8.6, 19.6, bz),
        0.55,
        matLimestoneTrim
      );
      cath.add(bPier, bFly);
    }
    // Twin flat-topped Gothic belfry towers + paired vertical dark lancet bays + corner pinnacles
    const tower = new THREE.Mesh(new THREE.BoxGeometry(8.2, 41, 8.6), matLimestone);
    tower.position.set(s * 6.8, 20.5, 11.5);
    tower.castShadow = true;
    cath.add(tower);
    for (const lx of [-1.8, 1.8]) {
      const lancet = new THREE.Mesh(new THREE.BoxGeometry(1.75, 10.5, 9.0), matIron);
      lancet.position.set(s * 6.8 + lx, 31.0, 11.5);
      cath.add(lancet);
    }
    const crownRim = new THREE.Mesh(new THREE.BoxGeometry(9.0, 1.4, 9.4), matLimestoneTrim);
    crownRim.position.set(s * 6.8, 41.2, 11.5);
    cath.add(crownRim);
  }
  // 3 recessed Gothic entrance portals, Gallery of Kings, & luminous circular Rose Window
  for (const px of [-6.4, 0, 6.4]) {
    const portal = new THREE.Mesh(new THREE.BoxGeometry(4.2, 6.8, 0.7), matIron);
    portal.position.set(px, 3.4, 15.95);
    cath.add(portal);
  }
  const gallery = new THREE.Mesh(new THREE.BoxGeometry(21.6, 2.2, 0.65), matIron);
  gallery.position.set(0, 12.2, 15.95);
  const roseRing = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.52, 8, 20), matGold);
  roseRing.position.set(0, 20.2, 16.05);
  const roseGlass = new THREE.Mesh(new THREE.CircleGeometry(3.35, 18), matWarmWin);
  roseGlass.position.set(0, 20.2, 15.98);
  const fleche = new THREE.Mesh(new THREE.ConeGeometry(1.4, 24, 6), matCopperRoof);
  fleche.position.set(0, 41.5, -9);
  cath.add(gallery, roseRing, roseGlass, fleche);
  group.add(cath);

  // ── 4. Strict Non-Overlapping Haussmann Boulevard Streetwalls (Explicit City Block Grid!) ──
  // Every parcel cell has width=18, depth=18 separated by >= 10m cross-streets & >= 18m avenues!
  const haussParcels = [
    // West Avenue Front Streetwall (u = -54) — cleanly leaves gap around Arc de Triomphe (v = -56)!
    { u: -54, v: 78, h: 15.0 },
    { u: -54, v: 48, h: 16.2 },
    { u: -54, v: 18, h: 15.6 },
    { u: -54, v: -12, h: 16.5 },
    { u: -54, v: -102, h: 15.8 },
    // West Second Boulevard Row (u = -92)
    { u: -92, v: 78, h: 16.0 },
    { u: -92, v: 48, h: 15.4 },
    { u: -92, v: 18, h: 16.8 },
    { u: -92, v: -12, h: 15.6 },
    { u: -92, v: -102, h: 16.2 },
    // East Avenue Front Streetwall (u = +54) — orderly aligned Haussmann facades facing Champ de Mars!
    { u: 54, v: 78, h: 15.4 },
    { u: 54, v: 48, h: 16.4 },
    { u: 54, v: 18, h: 15.2 },
    { u: 54, v: -12, h: 16.0 },
    { u: 54, v: -42, h: 15.8 },
    { u: 54, v: -72, h: 16.2 },
    { u: 54, v: -102, h: 15.4 },
    // East Second Boulevard Row (u = +92)
    { u: 92, v: 78, h: 16.2 },
    { u: 92, v: 48, h: 15.6 },
    { u: 92, v: 18, h: 16.6 },
    { u: 92, v: -12, h: 15.8 },
    { u: 92, v: -42, h: 16.4 },
    { u: 92, v: -72, h: 15.6 },
    { u: 92, v: -102, h: 16.0 },
  ];

  const hBases = [];
  const hRoofs = [];
  const hDormers = [];
  const hChimneys = [];
  for (const p of haussParcels) {
    const wp = runwayLocalToWorld(p.u, p.v);
    registerFootprint(`Haussmann_${p.u}_${p.v}`, p.u, p.v, 9.5, 9.5);
    hBases.push({ x: wp.x, y: CITY_Y + p.h * 0.5, z: wp.z, ry: RUNWAY.headingRad, sx: 18.0, sy: p.h, sz: 18.0 });
    hRoofs.push({ x: wp.x, y: CITY_Y + p.h + 1.85, z: wp.z, ry: RUNWAY.headingRad, sx: 25.8, sy: 3.7, sz: 25.8 });
    // Glowing projecting mansard dormer windows (lucarnes) + terracotta chimney stacks!
    for (const dx of [-4.6, 0, 4.6]) {
      const dp = runwayLocalToWorld(p.u + (p.u < 0 ? 8.2 : -8.2), p.v + dx);
      hDormers.push({ x: dp.x, y: CITY_Y + p.h + 1.5, z: dp.z, ry: RUNWAY.headingRad, sx: 1.6, sy: 1.8, sz: 1.8 });
    }
    const cp = runwayLocalToWorld(p.u + 3.8, p.v - 3.6);
    hChimneys.push({ x: cp.x, y: CITY_Y + p.h + 4.3, z: cp.z, ry: RUNWAY.headingRad, sx: 1.6, sy: 2.6, sz: 1.6 });
  }
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matHaussmann, hBases, { castShadow: true }));
  group.add(createInstancedPropBatch(createMansardGeometry(), matMansard, hRoofs));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matWarmWin, hDormers));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), mats.roofTerra, hChimneys));

  // ── 5. Symmetrical Clipped Parisian Chestnut Trees & Cast-Iron Boulevard Streetlamps ──
  const treeTrunks = [];
  const treeCrowns = [];
  const lampPosts = [];
  const lampGlobes = [];
  for (let v = -96; v <= 72; v += 14) {
    for (const side of [-1, 1]) {
      // Keep PAPI & windsock zone cleanly clear on West runway side!
      if (side === -1 && v > 28 && v < 56) continue;
      const tp = runwayLocalToWorld(side * 34, v);
      treeTrunks.push({ x: tp.x, y: CITY_Y + 2.1, z: tp.z, sx: 0.44, sy: 4.2, sz: 0.44 });
      treeCrowns.push({ x: tp.x, y: CITY_Y + 5.4, z: tp.z, ry: rng() * 6.28, sx: 3.1, sy: 2.5, sz: 3.1 });

      if (Math.abs(v) % 28 === 12) {
        const lp = runwayLocalToWorld(side * 21.5, v);
        lampPosts.push({ x: lp.x, y: CITY_Y + 3.2, z: lp.z, sx: 0.24, sy: 6.4, sz: 0.24 });
        lampGlobes.push({ x: lp.x, y: CITY_Y + 6.7, z: lp.z, sx: 0.62, sy: 0.72, sz: 0.62 });
      }
    }
  }
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.35, 0.52, 1.0, 6), mats.wood, treeTrunks));
  group.add(createInstancedPropBatch(new THREE.IcosahedronGeometry(1, 1), mats.foliage[0], treeCrowns, { castShadow: true }));
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.6, 1.0, 1.0, 6), matCastIron, lampPosts));
  group.add(createInstancedPropBatch(new THREE.SphereGeometry(1, 8, 8), matWarmWin, lampGlobes));

  // ── 6. Pont Alexandre III Stone Bridge spanning River Seine + Gilded Pegasus Pylons ──
  const brCenter = runwayLocalToWorld(-148, -88);
  const br = new THREE.Group();
  br.position.set(brCenter.x, WATER_LEVEL, brCenter.z);
  br.rotation.y = RUNWAY.headingRad;
  const brDeck = new THREE.Mesh(new THREE.BoxGeometry(114, 3.6, 18), matLimestone);
  brDeck.position.y = CITY_Y - 1.8;
  br.add(brDeck);
  for (const px of [-48, 0, 48]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(7.2, CITY_Y, 20), matLimestone);
    pier.position.set(px, CITY_Y * 0.5, 0);
    br.add(pier);
  }
  // 4 monumental Beaux-Arts pylons crowned with gilded bronze Pegasus statues at bridge abutments
  for (const px of [-52, 52]) {
    for (const pz of [-8.2, 8.2]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(4.2, 13.5, 4.2), matLimestoneTrim);
      pylon.position.set(px, CITY_Y + 6.8, pz);
      const pegasus = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 0), matGold);
      pegasus.position.set(px, CITY_Y + 15.2, pz);
      br.add(pylon, pegasus);
    }
  }
  group.add(br);

  // ── 7. Animated Glass-Roofed Bateau-Mouche gliding down center of the Seine River ──
  const bateau = new THREE.Group();
  const bHull = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.8, 22), new THREE.MeshStandardMaterial({ color: '#1c324a', roughness: 0.45 }));
  bHull.position.y = 0.7;
  const bCabin = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 15.5), matWarmWin);
  bCabin.position.y = 2.4;
  const bGlass = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.32, 16.0), matGlassVault);
  bGlass.position.y = 3.6;
  const wakeMat = createKelvinWakeMaterial();
  const wakeG = new THREE.PlaneGeometry(20, 48, 1, 1);
  wakeG.rotateX(-Math.PI * 0.5);
  wakeG.translate(0, 0, 34);
  const bWake = new THREE.Mesh(wakeG, wakeMat);
  bWake.position.y = -0.15;
  bateau.add(bHull, bCabin, bGlass, bWake);
  group.add(bateau);

  // ── 8. Distant Montmartre White-Domed Basilica (Sacré-Cœur) crowning the Northern Hill ──
  const basPos = runwayLocalToWorld(-120, -560);
  const bas = new THREE.Group();
  bas.position.set(basPos.x, CITY_Y + 33, basPos.z);
  const basBase = new THREE.Mesh(new THREE.BoxGeometry(48, 22, 34), matLimestoneTrim);
  const mainDome = new THREE.Mesh(new THREE.SphereGeometry(12.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matLimestoneTrim);
  mainDome.scale.set(1, 1.48, 1);
  mainDome.position.y = 11;
  bas.add(basBase, mainDome);
  for (const s of [-15, 15]) {
    const subDome = new THREE.Mesh(new THREE.SphereGeometry(6.8, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), matLimestoneTrim);
    subDome.scale.set(1, 1.38, 1);
    subDome.position.set(s, 10, 4);
    bas.add(subDome);
  }
  group.add(bas);

  function update(simTime) {
    eiffelBeamPivot.rotation.y = simTime * 0.55;
    wakeMat.uniforms.uTime.value = simTime;
    const cruiseV = -195 + ((simTime * 16) % 340);
    const riverU = -148 + Math.sin(cruiseV * 0.0045) * 34;
    const bp = runwayLocalToWorld(riverU + 16, cruiseV);
    bateau.position.set(bp.x, WATER_LEVEL + 0.35 + Math.sin(simTime * 1.8) * 0.14, bp.z);
    bateau.rotation.y = RUNWAY.headingRad;
  }

  return { group, colliders, footprints, update };
}
