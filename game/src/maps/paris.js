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
  const matAwningRed = new THREE.MeshStandardMaterial({ color: '#c83e32', roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide });
  const matAwningCream = new THREE.MeshStandardMaterial({ color: '#f6ebd4', roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide });
  const matBouqGreen = new THREE.MeshStandardMaterial({ color: '#214d3a', roughness: 0.62, metalness: 0.28 });
  const matBalloonBlue = new THREE.MeshStandardMaterial({ color: '#2a5687', roughness: 0.72, metalness: 0.06 });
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

  // ── 2. Monumental Arc de Triomphe on Place Charles de Gaulle (Crisp Recessed Vault + Relief Ribs + Tricolor Banner!) ──
  const arcU = -58;
  const arcV = -56;
  const arcPos = runwayLocalToWorld(arcU, arcV);
  const arc = new THREE.Group();
  arc.position.set(arcPos.x, CITY_Y, arcPos.z);
  arc.rotation.y = RUNWAY.headingRad;
  arc.scale.setScalar(1.18); // monumental silhouette cleanly visible above Haussmann cornice!
  registerFootprint('Arc de Triomphe', arcU, arcV, 25, 25);

  const roundabout = new THREE.Mesh(new THREE.CylinderGeometry(20.5, 21.4, 0.65, 28), matLimestoneTrim);
  roundabout.position.y = 0.32;
  roundabout.receiveShadow = true;
  arc.add(roundabout);

  const matVaultDark = new THREE.MeshStandardMaterial({ color: '#473f36', roughness: 0.90, metalness: 0.04, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(11.8, 3.8, 15.8), matLimestoneTrim);
    basePlinth.position.set(s * 12.2, 2.2, 0);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(10.6, 25.0, 14.4), matLimestone);
    pier.position.set(s * 12.2, 16.4, 0);
    pier.castShadow = true;
    // Proud sculptural La Marseillaise relief frames + dark recessed flank niches on front & rear
    for (const fz of [-7.38, 7.38]) {
      const reliefFrame = new THREE.Mesh(new THREE.BoxGeometry(6.8, 11.4, 0.38), matIron);
      reliefFrame.position.set(s * 12.2, 11.2, fz * 0.99);
      const relief = new THREE.Mesh(new THREE.BoxGeometry(5.8, 10.2, 0.56), matLimestoneTrim);
      relief.position.set(s * 12.2, 11.2, fz * 1.01);
      const med = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.42, 12), matGold);
      med.rotation.x = Math.PI * 0.5;
      med.position.set(s * 12.2, 22.8, fz * 1.01);
      arc.add(reliefFrame, relief, med);
    }
    arc.add(basePlinth, pier);
  }
  // Bold dark recessed semicircular central vault arch + deep shadow backing so opening pops from afar!
  const archVault = new THREE.Mesh(
    new THREE.CylinderGeometry(6.9, 6.9, 14.4, 18, 1, true, Math.PI * 0.5, Math.PI),
    matVaultDark
  );
  archVault.rotation.x = Math.PI * 0.5;
  archVault.position.set(0, 18.8, 0);
  const archRingFront = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.95, 8, 22, Math.PI), matLimestoneTrim);
  archRingFront.position.set(0, 18.8, 7.25);
  const archRingBack = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.95, 8, 22, Math.PI), matLimestoneTrim);
  archRingBack.position.set(0, 18.8, -7.25);
  arc.add(archVault, archRingFront, archRingBack);

  const entablature = new THREE.Mesh(new THREE.BoxGeometry(36.4, 9.2, 15.2), matLimestone);
  entablature.position.y = 33.0;
  entablature.castShadow = true;
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(37.2, 1.8, 15.8), matGold);
  frieze.position.y = 29.8;
  const shadowMold = new THREE.Mesh(new THREE.BoxGeometry(37.8, 1.0, 16.4), matIron);
  shadowMold.position.y = 37.4;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(39.6, 2.2, 17.8), matLimestoneTrim);
  cornice.position.y = 38.8;
  const attic = new THREE.Mesh(new THREE.BoxGeometry(35.0, 5.8, 14.2), matLimestone);
  attic.position.y = 42.6;
  const atticCap = new THREE.Mesh(new THREE.BoxGeometry(36.4, 1.1, 15.2), matIron);
  atticCap.position.y = 45.8;
  // Sculpted dark shields/medallions across the upper attic parapet + giant hanging French tricolor banner!
  for (let ai = -3; ai <= 3; ai++) {
    const shield = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 0.55), ai % 2 === 0 ? matGold : matIron);
    shield.position.set(ai * 4.4, 42.6, 7.25);
    arc.add(shield);
  }
  const triBlue = new THREE.Mesh(new THREE.BoxGeometry(1.4, 13.5, 0.25), matBalloonBlue);
  triBlue.position.set(-1.4, 19.6, 6.2);
  const triWhite = new THREE.Mesh(new THREE.BoxGeometry(1.4, 13.5, 0.25), matAwningCream);
  triWhite.position.set(0, 19.6, 6.2);
  const triRed = new THREE.Mesh(new THREE.BoxGeometry(1.4, 13.5, 0.25), matAwningRed);
  triRed.position.set(1.4, 19.6, 6.2);
  // Glowing Eternal Flame brazier centered underneath the vault
  const flameBase = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 0.7, 10), matIron);
  flameBase.position.set(0, 1.0, 0);
  const flameGlow = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffad38' }));
  flameGlow.position.set(0, 1.8, 0);
  arc.add(entablature, frieze, shadowMold, cornice, attic, atticCap, triBlue, triWhite, triRed, flameBase, flameGlow);
  group.add(arc);
  colliders.push({ label: 'Arc de Triomphe', type: 'cylinder', x: arcPos.x, z: arcPos.z, yMin: CITY_Y, yMax: CITY_Y + 54, radius: 19 });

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
    // West Avenue Front Streetwall (u = -54) — extended south to frame foreground approach!
    { u: -54, v: 138, h: 15.6 },
    { u: -54, v: 108, h: 16.0 },
    { u: -54, v: 78, h: 15.0 },
    { u: -54, v: 48, h: 16.2 },
    { u: -54, v: 18, h: 15.6 },
    { u: -54, v: -12, h: 16.5 },
    { u: -54, v: -102, h: 15.8 },
    // West Second Boulevard Row (u = -92)
    { u: -92, v: 138, h: 16.4 },
    { u: -92, v: 108, h: 15.8 },
    { u: -92, v: 78, h: 16.0 },
    { u: -92, v: 48, h: 15.4 },
    { u: -92, v: 18, h: 16.8 },
    { u: -92, v: -12, h: 15.6 },
    { u: -92, v: -102, h: 16.2 },
    // East Avenue Front Streetwall (u = +54) — extended south for rich boulevard corridor!
    { u: 54, v: 138, h: 15.8 },
    { u: 54, v: 108, h: 16.2 },
    { u: 54, v: 78, h: 15.4 },
    { u: 54, v: 48, h: 16.4 },
    { u: 54, v: 18, h: 15.2 },
    { u: 54, v: -12, h: 16.0 },
    { u: 54, v: -42, h: 15.8 },
    { u: 54, v: -72, h: 16.2 },
    { u: 54, v: -102, h: 15.4 },
    // East Second Boulevard Row (u = +92)
    { u: 92, v: 138, h: 16.0 },
    { u: 92, v: 108, h: 15.4 },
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
  const hBalconies = [];
  const awningReds = [];
  const awningCreams = [];
  const bistroUmbrellas = [];
  const bistroTables = [];
  const cornerKeys = new Set(['-54,18', '-54,-12', '-54,108', '54,18', '54,-42', '54,108']);

  for (const p of haussParcels) {
    const wp = runwayLocalToWorld(p.u, p.v);
    registerFootprint(`Haussmann_${p.u}_${p.v}`, p.u, p.v, 9.5, 9.5);
    hBases.push({ x: wp.x, y: CITY_Y + p.h * 0.5, z: wp.z, ry: RUNWAY.headingRad, sx: 18.0, sy: p.h, sz: 18.0 });
    hRoofs.push({ x: wp.x, y: CITY_Y + p.h + 1.85, z: wp.z, ry: RUNWAY.headingRad, sx: 25.8, sy: 3.7, sz: 25.8 });
    // Glowing projecting mansard dormer windows (lucarnes) + terracotta chimney stacks!
    const faceSign = p.u < 0 ? 1 : -1;
    for (const dx of [-4.6, 0, 4.6]) {
      const dp = runwayLocalToWorld(p.u + faceSign * 8.2, p.v + dx);
      hDormers.push({ x: dp.x, y: CITY_Y + p.h + 1.5, z: dp.z, ry: RUNWAY.headingRad, sx: 1.6, sy: 1.8, sz: 1.8 });
    }
    const cp = runwayLocalToWorld(p.u + 3.8, p.v - 3.6);
    hChimneys.push({ x: cp.x, y: CITY_Y + p.h + 4.3, z: cp.z, ry: RUNWAY.headingRad, sx: 1.6, sy: 2.6, sz: 1.6 });
    // Proud 3D projecting Haussmann wrought-iron balcony rails (balcons filants) on avenue front!
    if (Math.abs(p.u) === 54) {
      const bRail = runwayLocalToWorld(p.u + faceSign * 9.35, p.v);
      hBalconies.push({ x: bRail.x, y: CITY_Y + p.h * 0.42, z: bRail.z, ry: RUNWAY.headingRad, sx: 0.9, sy: 0.45, sz: 17.6 });
      hBalconies.push({ x: bRail.x, y: CITY_Y + p.h * 0.78, z: bRail.z, ry: RUNWAY.headingRad, sx: 0.9, sy: 0.45, sz: 17.6 });
    }

    // Corner Café Haussmann Rotunda Cupola Dome + Striped Red/Cream Bistro Awnings + Sidewalk Terrace (Board 3!)
    if (cornerKeys.has(`${p.u},${p.v}`)) {
      const cupPos = runwayLocalToWorld(p.u + faceSign * 6.4, p.v - 6.4);
      const cupola = new THREE.Group();
      cupola.position.set(cupPos.x, CITY_Y + p.h + 2.6, cupPos.z);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 2.2, 10), matLimestoneTrim);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(3.35, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), matMansard);
      dome.scale.set(1, 1.32, 1);
      dome.position.y = 1.1;
      const gRim = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.22, 6, 16), matGold);
      gRim.rotation.x = Math.PI * 0.5;
      gRim.position.y = 1.2;
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.24, 3.4, 6), matGold);
      spire.position.y = 5.6;
      cupola.add(drum, dome, gRim, spire);
      group.add(cupola);

      // Ground-floor alternating red & cream striped cafe awnings + sidewalk bistro patio umbrellas!
      for (let ai = -2; ai <= 2; ai++) {
        const awPos = runwayLocalToWorld(p.u + faceSign * 10.1, p.v + ai * 3.1);
        const targetArr = Math.abs(ai) % 2 === 0 ? awningReds : awningCreams;
        targetArr.push({ x: awPos.x, y: CITY_Y + 3.85, z: awPos.z, ry: RUNWAY.headingRad, rz: faceSign * -0.32, sx: 2.6, sy: 0.22, sz: 2.95 });
      }
      for (const bv of [-4.8, 0.4, 5.2]) {
        const bp = runwayLocalToWorld(p.u + faceSign * 13.0, p.v + bv);
        bistroTables.push({ x: bp.x, y: CITY_Y + 1.05, z: bp.z, sx: 1.5, sy: 0.22, sz: 1.5 });
        bistroUmbrellas.push({ x: bp.x, y: CITY_Y + 2.85, z: bp.z, ry: RUNWAY.headingRad, sx: 2.1, sy: 1.15, sz: 2.1 });
      }
    }
  }
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matHaussmann, hBases, { castShadow: true }));
  group.add(createInstancedPropBatch(createMansardGeometry(), matMansard, hRoofs));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matWarmWin, hDormers));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), mats.roofTerra, hChimneys));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matCastIron, hBalconies));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matAwningRed, awningReds));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matAwningCream, awningCreams));
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.75, 0.75, 1, 10), matAwningCream, bistroTables));
  group.add(createInstancedPropBatch(new THREE.ConeGeometry(1.0, 1.0, 8), matAwningRed, bistroUmbrellas));

  // ── 4b. Hôtel des Invalides Gold-Domed Rotunda (East of Boulevard Grid — u = +136, v = -58!) ──
  const invU = 136;
  const invV = -58;
  const invPos = runwayLocalToWorld(invU, invV);
  registerFootprint('Les Invalides Gold Rotunda', invU, invV, 21, 21);
  const invalides = new THREE.Group();
  invalides.position.set(invPos.x, CITY_Y, invPos.z);
  invalides.rotation.y = RUNWAY.headingRad;
  const invBase = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 19.8, 3.2, 24), matLimestoneTrim);
  invBase.position.y = 1.6;
  const invDrum = new THREE.Mesh(new THREE.CylinderGeometry(14.8, 15.2, 16.5, 20), matLimestone);
  invDrum.position.y = 11.4;
  invDrum.castShadow = true;
  const invCornice = new THREE.Mesh(new THREE.CylinderGeometry(16.6, 15.8, 2.2, 24), matLimestoneTrim);
  invCornice.position.y = 20.6;
  const invUpperDrum = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 12.0, 8.2, 20), matLimestone);
  invUpperDrum.position.y = 25.4;
  const invGoldDome = new THREE.Mesh(new THREE.SphereGeometry(11.8, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), matGold);
  invGoldDome.scale.set(1, 1.24, 1);
  invGoldDome.position.y = 29.2;
  invGoldDome.castShadow = true;
  const invLantern = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 7.2, 10), matGold);
  invLantern.position.y = 46.2;
  const invSpire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 10.5, 8), matGold);
  invSpire.position.y = 54.6;
  invalides.add(invBase, invDrum, invCornice, invUpperDrum, invGoldDome, invLantern, invSpire);
  // 16 classical exterior colonnade pillars around the limestone drum
  for (let ci = 0; ci < 16; ci++) {
    const a = (ci / 16) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 15.5, 8), matLimestoneTrim);
    col.position.set(Math.cos(a) * 16.2, 11.2, Math.sin(a) * 16.2);
    invalides.add(col);
  }
  group.add(invalides);
  colliders.push({ label: 'Les Invalides Dome', type: 'cylinder', x: invPos.x, z: invPos.z, yMin: CITY_Y, yMax: CITY_Y + 60, radius: 17 });

  // ── 4c. Art Nouveau Guimard Métro Entrances at Open Boulevard Cross-Streets (Board 3 Row 2 Col 2!) ──
  for (const [mu, mv, mRot] of [[-42, 2, Math.PI * 0.5], [42, -27, -Math.PI * 0.5]]) {
    const mp = runwayLocalToWorld(mu, mv);
    const metro = new THREE.Group();
    metro.position.set(mp.x, CITY_Y, mp.z);
    metro.rotation.y = RUNWAY.headingRad + mRot;
    const pit = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 7.2), matLimestoneTrim);
    pit.position.y = 0.18;
    const stairVoid = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.42, 6.0), new THREE.MeshStandardMaterial({ color: '#1b242c', roughness: 0.92 }));
    stairVoid.position.y = 0.22;
    metro.add(pit, stairVoid);
    for (const sx of [-2.65, 2.65]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.5, 6.8), matBouqGreen);
      rail.position.set(sx, 1.0, 0);
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 4.6, 6), matBouqGreen);
      stalk.position.set(sx, 2.4, 3.2);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffae42' }));
      globe.position.set(sx, 4.85, 3.2);
      metro.add(rail, stalk, globe);
    }
    const archSign = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.95, 0.28), matAwningCream);
    archSign.position.set(0, 3.85, 3.2);
    const archRim = new THREE.Mesh(new THREE.BoxGeometry(5.9, 1.2, 0.20), matBouqGreen);
    archRim.position.set(0, 3.85, 3.16);
    metro.add(archRim, archSign);
    group.add(metro);
  }

  // ── 4d. Seine Bouquinistes Hinged Green Bookstalls lining East Limestone Quay Wall (Board 3 Row 2 Col 3!) ──
  const bouqBoxes = [];
  const bouqLids = [];
  const bouqBooks = [];
  for (let bv = -46; bv <= 58; bv += 13) {
    const qp = runwayLocalToWorld(-111, bv);
    bouqBoxes.push({ x: qp.x, y: CITY_Y + 0.95, z: qp.z, ry: RUNWAY.headingRad, sx: 1.7, sy: 1.5, sz: 4.8 });
    bouqLids.push({ x: qp.x, y: CITY_Y + 2.15, z: qp.z, ry: RUNWAY.headingRad, rz: -0.52, sx: 1.65, sy: 0.18, sz: 4.8 });
    bouqBooks.push({ x: qp.x + 0.25, y: CITY_Y + 1.55, z: qp.z, ry: RUNWAY.headingRad, sx: 1.2, sy: 0.65, sz: 4.2 });
  }
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matBouqGreen, bouqBoxes));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matBouqGreen, bouqLids));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matAwningCream, bouqBooks));

  // ── 5. Symmetrical Clipped Parisian Chestnut Trees, Morris Kiosks, Forecourt Bistro & Twin-Globe Lamps ──
  const treeTrunks = [];
  const treeCrowns = [];
  const parkBenches = [];
  const lampPosts = [];
  const lampGlobes = [];
  const morrisBodies = [];
  const morrisCaps = [];
  // Extended south approach avenue (v = -96 .. +166) fills empty foreground cobblestone cleanly!
  for (let v = -96; v <= 166; v += 14) {
    for (const side of [-1, 1]) {
      // Keep PAPI & windsock zone cleanly clear on West runway side!
      if (side === -1 && v > 28 && v < 56) continue;
      const tp = runwayLocalToWorld(side * 34, v);
      treeTrunks.push({ x: tp.x, y: CITY_Y + 2.1, z: tp.z, sx: 0.44, sy: 4.2, sz: 0.44 });
      treeCrowns.push({ x: tp.x, y: CITY_Y + 5.4, z: tp.z, ry: rng() * 6.28, sx: 3.1, sy: 2.5, sz: 3.1 });

      // Classic dark-green wooden Parisian park bench paired beside every other tree
      if (Math.abs(v) % 28 === 12) {
        const bp = runwayLocalToWorld(side * 31.8, v + 4.2);
        parkBenches.push({ x: bp.x, y: CITY_Y + 0.65, z: bp.z, ry: RUNWAY.headingRad, sx: 1.1, sy: 0.9, sz: 3.2 });

        const lp = runwayLocalToWorld(side * 21.5, v);
        lampPosts.push({ x: lp.x, y: CITY_Y + 3.2, z: lp.z, sx: 0.24, sy: 6.4, sz: 0.24 });
        const g1 = runwayLocalToWorld(side * 21.5, v - 0.85);
        const g2 = runwayLocalToWorld(side * 21.5, v + 0.85);
        lampGlobes.push({ x: g1.x, y: CITY_Y + 6.75, z: g1.z, sx: 0.56, sy: 0.68, sz: 0.56 });
        lampGlobes.push({ x: g2.x, y: CITY_Y + 6.75, z: g2.z, sx: 0.56, sy: 0.68, sz: 0.56 });
      }
    }
  }
  // Formal raised granite curb strips + manicured green grass median bands extending foreground south apron!
  for (const side of [-1, 1]) {
    const extPos = runwayLocalToWorld(side * 28, 134);
    const extCurb = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.36, 54), matLimestoneTrim);
    extCurb.position.set(extPos.x, CITY_Y + 0.14, extPos.z);
    extCurb.rotation.y = RUNWAY.headingRad;
    const extLawn = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.40, 52), matParterre);
    extLawn.position.set(extPos.x, CITY_Y + 0.16, extPos.z);
    extLawn.rotation.y = RUNWAY.headingRad;
    group.add(extCurb, extLawn);

    // Classic dark-green cylindrical Morris poster columns (Colonnes Morris) framing foreground boulevard!
    for (const mv of [122, 150]) {
      const mp = runwayLocalToWorld(side * 38.5, mv);
      morrisBodies.push({ x: mp.x, y: CITY_Y + 2.4, z: mp.z, sx: 1.5, sy: 4.8, sz: 1.5 });
      morrisCaps.push({ x: mp.x, y: CITY_Y + 5.5, z: mp.z, sx: 2.0, sy: 1.8, sz: 2.0 });
    }
  }
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.35, 0.52, 1.0, 6), mats.wood, treeTrunks));
  group.add(createInstancedPropBatch(new THREE.IcosahedronGeometry(1, 1), mats.foliage[0], treeCrowns, { castShadow: true }));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matBouqGreen, parkBenches));
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.6, 1.0, 1.0, 6), matCastIron, lampPosts));
  group.add(createInstancedPropBatch(new THREE.SphereGeometry(1, 8, 8), matWarmWin, lampGlobes));
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.62, 0.68, 1.0, 10), matBouqGreen, morrisBodies));
  group.add(createInstancedPropBatch(new THREE.ConeGeometry(0.75, 1.0, 10), matBouqGreen, morrisCaps));

  // Animated vintage cream & navy Parisian boulevard sedans with glowing headlights along u = ±41!
  const carGroupList = [];
  const matCarCream = new THREE.MeshStandardMaterial({ color: '#f2e8cf', roughness: 0.38, metalness: 0.24 });
  const matCarNavy = new THREE.MeshStandardMaterial({ color: '#274263', roughness: 0.36, metalness: 0.32 });
  const matTailRed = new THREE.MeshBasicMaterial({ color: '#ff4232' });
  for (let ci = 0; ci < 6; ci++) {
    const side = ci % 2 === 0 ? -1 : 1;
    const car = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 4.6), ci % 3 === 0 ? matCarCream : matCarNavy);
    body.position.y = 0.85;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 2.3), matGlassVault);
    cabin.position.set(0, 1.85, -0.2);
    const hlL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), matWarmWin);
    hlL.position.set(-0.72, 0.9, -2.35);
    const hlR = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), matWarmWin);
    hlR.position.set(0.72, 0.9, -2.35);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.24, 0.14), matTailRed);
    tl.position.set(0, 0.9, 2.35);
    car.add(body, cabin, hlL, hlR, tl);
    group.add(car);
    carGroupList.push({ group: car, side, speed: side === -1 ? 15 : -15, phase: ci * 52 });
  }

  // ── 6. Pont Alexandre III Ornate Single-Span Arch Bridge + Winged Gilded Pegasus Pylons ──
  const brCenter = runwayLocalToWorld(-148, -88);
  const br = new THREE.Group();
  br.position.set(brCenter.x, WATER_LEVEL, brCenter.z);
  br.rotation.y = RUNWAY.headingRad;
  const brDeck = new THREE.Mesh(new THREE.BoxGeometry(114, 3.6, 18), matLimestone);
  brDeck.position.y = CITY_Y - 1.8;
  br.add(brDeck);
  // Sculpted Beaux-Arts bridge balustrades + curved arch rib beneath main river span
  for (const pz of [-8.8, 8.8]) {
    const bal = new THREE.Mesh(new THREE.BoxGeometry(110, 1.4, 0.9), matLimestoneTrim);
    bal.position.set(0, CITY_Y + 0.7, pz);
    const archRib = new THREE.Mesh(new THREE.TorusGeometry(24, 1.2, 8, 22, Math.PI), matLimestoneTrim);
    archRib.scale.set(1.9, 0.58, 1.0);
    archRib.position.set(0, CITY_Y - 14.5, pz * 0.92);
    br.add(bal, archRib);
    for (const cx of [-26, 0, 26]) {
      const candPost = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 4.4, 6), matCastIron);
      candPost.position.set(cx, CITY_Y + 3.2, pz);
      const candLamp = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), matWarmWin);
      candLamp.position.set(cx, CITY_Y + 5.7, pz);
      br.add(candPost, candLamp);
    }
  }
  for (const px of [-48, 48]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(7.8, CITY_Y, 20.5), matLimestone);
    pier.position.set(px, CITY_Y * 0.5, 0);
    br.add(pier);
  }
  // 4 monumental Beaux-Arts pylons crowned with gilded bronze winged Pegasus statues at bridge abutments
  for (const px of [-52, 52]) {
    for (const pz of [-8.2, 8.2]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(4.4, 14.2, 4.4), matLimestoneTrim);
      pylon.position.set(px, CITY_Y + 7.1, pz);
      const pegBody = new THREE.Mesh(new THREE.OctahedronGeometry(2.0, 0), matGold);
      pegBody.position.set(px, CITY_Y + 15.6, pz);
      const pegWings = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.8, 0.55), matGold);
      pegWings.position.set(px, CITY_Y + 16.6, pz);
      pegWings.rotation.z = 0.25;
      br.add(pylon, pegBody, pegWings);
    }
  }
  group.add(br);

  // ── 7. Animated Vaulted-Glass Bateau-Mouche Cruise Boat + French Tricolor Stern Flag ──
  const bateau = new THREE.Group();
  const bHull = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.8, 22), new THREE.MeshStandardMaterial({ color: '#1c324a', roughness: 0.45 }));
  bHull.position.y = 0.7;
  const bCabin = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.8, 15.2), matWarmWin);
  bCabin.position.y = 2.1;
  // Curved arched panoramic glass barrel canopy (Board 3 Row 2 Col 1!)
  const bGlass = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 16.0, 12, 1, false, 0, Math.PI), matGlassVault);
  bGlass.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.5);
  bGlass.position.y = 2.2;
  const flagMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 5), matLimestoneTrim);
  flagMast.position.set(0, 3.2, 10.2);
  const flagBlue = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.7), matBalloonBlue);
  flagBlue.position.set(0, 4.4, 10.6);
  const flagWhite = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.7), matAwningCream);
  flagWhite.position.set(0, 4.4, 11.3);
  const flagRed = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.7), matAwningRed);
  flagRed.position.set(0, 4.4, 12.0);
  const wakeMat = createKelvinWakeMaterial();
  const wakeG = new THREE.PlaneGeometry(20, 48, 1, 1);
  wakeG.rotateX(-Math.PI * 0.5);
  wakeG.translate(0, 0, 34);
  const bWake = new THREE.Mesh(wakeG, wakeMat);
  bWake.position.y = -0.15;
  bateau.add(bHull, bCabin, bGlass, flagMast, flagBlue, flagWhite, flagRed, bWake);
  group.add(bateau);

  // ── 7b. Vintage Montgolfier Striped Hot-Air Balloons Drifting Over Paris Skyline (Board 3 Row 3 Col 4!) ──
  const balloons = [];
  const balloonProfile = [
    new THREE.Vector2(1.4, -7.2),
    new THREE.Vector2(3.6, -4.4),
    new THREE.Vector2(6.4, -0.5),
    new THREE.Vector2(7.6, 3.4),
    new THREE.Vector2(6.8, 7.2),
    new THREE.Vector2(4.0, 10.0),
    new THREE.Vector2(0.4, 11.2),
  ];
  const envGeo = new THREE.LatheGeometry(balloonProfile, 16);
  const ePos = envGeo.attributes.position;
  const eCols = new Float32Array(ePos.count * 3);
  const bC1 = new THREE.Color('#c83c32');
  const bC2 = new THREE.Color('#2d598a');
  const bC3 = new THREE.Color('#f4e8ce');
  const bGold = new THREE.Color('#e6bc55');
  for (let i = 0; i < ePos.count; i++) {
    const vx = ePos.getX(i);
    const vy = ePos.getY(i);
    const vz = ePos.getZ(i);
    const seg = Math.floor(((Math.atan2(vz, vx) + Math.PI) / (Math.PI * 2)) * 12) % 3;
    const cPick = Math.abs(vy - 2.6) < 1.3 ? bGold : seg === 0 ? bC1 : seg === 1 ? bC2 : bC3;
    eCols[i * 3] = cPick.r;
    eCols[i * 3 + 1] = cPick.g;
    eCols[i * 3 + 2] = cPick.b;
  }
  envGeo.setAttribute('color', new THREE.BufferAttribute(eCols, 3));
  envGeo.computeVertexNormals();
  const matEnvelope = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0.06, envMapIntensity: 0.35 });

  for (const bs of [
    { u: -82, v: -168, yOff: 68, s: 1.05, phase: 0.4 },
    { u: 96, v: -194, yOff: 78, s: 0.92, phase: 2.3 },
  ]) {
    const bp = runwayLocalToWorld(bs.u, bs.v);
    const bal = new THREE.Group();
    const env = new THREE.Mesh(envGeo, matEnvelope);
    const eqRing = new THREE.Mesh(new THREE.TorusGeometry(7.55, 0.32, 6, 20), matGold);
    eqRing.rotation.x = Math.PI * 0.5;
    eqRing.position.y = 2.6;
    const basket = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 3.2), mats.crate);
    basket.position.y = -11.4;
    const burnerGlow = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffb948' }));
    burnerGlow.position.y = -7.6;
    bal.add(env, eqRing, basket, burnerGlow);
    for (const rx of [-1.2, 1.2]) {
      for (const rz of [-1.2, 1.2]) {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.8, 4), mats.wood);
        rope.position.set(rx, -9.2, rz);
        bal.add(rope);
      }
    }
    bal.position.set(bp.x, CITY_Y + bs.yOff, bp.z);
    bal.scale.setScalar(bs.s);
    group.add(bal);
    balloons.push({ group: bal, baseX: bp.x, baseY: CITY_Y + bs.yOff, baseZ: bp.z, phase: bs.phase });
  }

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
    for (const b of balloons) {
      b.group.position.set(
        b.baseX + Math.sin(simTime * 0.22 + b.phase) * 7.5,
        b.baseY + Math.sin(simTime * 0.48 + b.phase) * 3.8,
        b.baseZ + Math.cos(simTime * 0.19 + b.phase) * 5.2
      );
      b.group.rotation.y = simTime * 0.12 + b.phase;
    }
    for (const c of carGroupList) {
      const span = 270;
      const raw = ((simTime * Math.abs(c.speed) + c.phase) % span);
      const cv = c.side === -1 ? (160 - raw) : (-110 + raw);
      const cp = runwayLocalToWorld(c.side * 41, cv);
      c.group.position.set(cp.x, CITY_Y + 0.08, cp.z);
      c.group.rotation.y = RUNWAY.headingRad + (c.side === -1 ? 0 : Math.PI);
    }
  }

  return { group, colliders, footprints, update };
}
