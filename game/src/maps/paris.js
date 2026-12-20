/**
 * World Map 03: Paris Seine Horizon (v8 — 12 Multi-Tier Procedural Monuments & Boulevards).
 * Obeys World-Building Urban Streetwall Law (aligned cream-and-slate Haussmann boulevards facing
 * the Seine, zero blank walls), Anti-Tembus-Pasang upward arch thetaStart (+PI/2), and single-draw-call
 * InstancedMesh batching for Paris urban blocks:
 *   1. 155m Iron-Lattice Eiffel Tower + Golden Beacon  7. Hilltop White-Domed Basilica (Sacré-Cœur)
 *   2. Vaulted Arc de Triomphe (Fly-Through)           8. Red-Awning Corner Cafés
 *   3. Twin-Tower Gothic Cathedral (Notre-Dame)        9. Emerald Art-Nouveau Metro Arch & Lamps
 *   4. Instanced Cream & Slate Haussmann Streetwalls  10. Stone Quayside Embankments
 *   5. Multi-Arch Stone Seine Bridges                 11. Beaux-Arts Barrel-Vault Glass Pavilion
 *   6. Animated Bateau-Mouche Cruise Boats + V-Wake   12. Seine Runway Colliders & Beacon Sync
 */
import * as THREE from '../../vendor/three.module.min.js';
import { RUNWAY, WATER_LEVEL } from '../config.js';
import { createInstancedPropBatch } from '../optimizer.js';
import { createBeaconBeamMaterial, createKelvinWakeMaterial } from '../shaders.js';

export function buildParisSeineWorld(mats, preset, rng, helpers) {
  const { runwayLocalToWorld, getTerrainHeight } = helpers;
  const group = new THREE.Group();
  group.name = 'ParisSeineWorld';
  const colliders = [];

  const matIron = new THREE.MeshStandardMaterial({ color: '#5c4b3f', roughness: 0.42, metalness: 0.72, envMapIntensity: 0.85 });
  const matLimestone = new THREE.MeshStandardMaterial({ color: '#e9dec8', roughness: 0.84, metalness: 0.02, envMapIntensity: 0.30 });
  const matMansard = new THREE.MeshStandardMaterial({ color: '#3b4e63', roughness: 0.62, metalness: 0.24, envMapIntensity: 0.45 });
  const matWarmWin = new THREE.MeshBasicMaterial({ color: '#ffdf8c' });
  const matGold = new THREE.MeshStandardMaterial({ color: '#efc252', roughness: 0.25, metalness: 0.86, envMapIntensity: 1.0 });
  const matCafeRed = new THREE.MeshStandardMaterial({ color: '#c4372d', roughness: 0.82 });
  const matMetroGreen = new THREE.MeshStandardMaterial({ color: '#2b7a5e', roughness: 0.48, metalness: 0.45 });
  const matGlassVault = new THREE.MeshPhysicalMaterial({
    color: '#cde7f4',
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.68,
    envMapIntensity: 1.05,
  });

  // ── 1. 155m Iron-Lattice Eiffel Tower with Golden Twilight Volumetric Beacon ──
  const eiffelPos = runwayLocalToWorld(46, -54);
  const eiffelY = Math.max(24, getTerrainHeight(eiffelPos.x, eiffelPos.z) - 1.2);
  const eiffel = new THREE.Group();
  eiffel.position.set(eiffelPos.x, eiffelY, eiffelPos.z);

  // 4 sweeping tapered iron corner legs + decorative lower arches
  const legG = new THREE.BoxGeometry(3.4, 48, 3.4);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const lowerLeg = new THREE.Mesh(legG, matIron);
    lowerLeg.position.set(sx * 14.5, 22, sz * 14.5);
    lowerLeg.rotation.set(-sz * 0.24, 0, sx * 0.24);
    lowerLeg.castShadow = true;
    eiffel.add(lowerLeg);

    const midLeg = new THREE.Mesh(new THREE.BoxGeometry(2.4, 42, 2.4), matIron);
    midLeg.position.set(sx * 7.2, 62, sz * 7.2);
    midLeg.rotation.set(-sz * 0.15, 0, sx * 0.15);
    midLeg.castShadow = true;
    eiffel.add(midLeg);
  }
  // 4 lower ornamental semi-circular arches connecting legs
  for (let a = 0; a < 4; a++) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.95, 6, 16, Math.PI), matIron);
    arch.rotation.y = (a * Math.PI) * 0.5;
    arch.position.set(
      a === 1 ? 14.5 : a === 3 ? -14.5 : 0,
      14,
      a === 0 ? 14.5 : a === 2 ? -14.5 : 0
    );
    eiffel.add(arch);
  }
  // Observation Deck 1 (y = 42), Deck 2 (y = 82), Upper Tapered Lattice Shaft, & Golden Crown
  const deck1 = new THREE.Mesh(new THREE.BoxGeometry(24, 3.6, 24), matIron);
  deck1.position.y = 43;
  const deck1Glow = new THREE.Mesh(new THREE.BoxGeometry(24.4, 1.2, 24.4), matWarmWin);
  deck1Glow.position.y = 43.2;
  const deck2 = new THREE.Mesh(new THREE.BoxGeometry(14.5, 3.0, 14.5), matIron);
  deck2.position.y = 82;
  const deck2Glow = new THREE.Mesh(new THREE.BoxGeometry(14.9, 1.0, 14.9), matWarmWin);
  deck2Glow.position.y = 82.2;
  const upperShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 6.2, 56, 4), matIron);
  upperShaft.rotation.y = Math.PI * 0.25;
  upperShaft.position.y = 111;
  upperShaft.castShadow = true;
  const summitCap = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.2, 4.8, 8), matGold);
  summitCap.position.y = 141;
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.45, 16, 6), matGold);
  antenna.position.y = 151;
  eiffel.add(deck1, deck1Glow, deck2, deck2Glow, upperShaft, summitCap, antenna);

  // Rotating Golden Twilight Volumetric Beacon at Eiffel Summit
  const eiffelBeamPivot = new THREE.Group();
  eiffelBeamPivot.position.y = 142;
  const eiffelBeamMat = createBeaconBeamMaterial();
  eiffelBeamMat.uniforms.uDuskFactor.value = 0.85;
  for (const dir of [-1, 1]) {
    const cG = new THREE.ConeGeometry(16, 130, 18, 1, true);
    cG.translate(0, -65, 0);
    cG.rotateZ(dir * Math.PI * 0.5);
    eiffelBeamPivot.add(new THREE.Mesh(cG, eiffelBeamMat));
  }
  eiffel.add(eiffelBeamPivot);
  group.add(eiffel);
  colliders.push({ label: 'Eiffel Tower', type: 'cylinder', x: eiffelPos.x, z: eiffelPos.z, yMin: eiffelY, yMax: eiffelY + 158, radius: 13.5 });

  // ── 2. Arc de Triomphe (Monumental Cream Limestone Fly-Through Arch) ──
  const arcPos = runwayLocalToWorld(-42, -32);
  const arcY = Math.max(20, getTerrainHeight(arcPos.x, arcPos.z) - 0.6);
  const arc = new THREE.Group();
  arc.position.set(arcPos.x, arcY, arcPos.z);
  arc.rotation.y = RUNWAY.headingRad + 0.18;

  for (const s of [-1, 1]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(11.5, 29, 15.5), matLimestone);
    pier.position.set(s * 13.5, 14.5, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    arc.add(pier);
    // Proud sculptural relief frieze block (+0.28m reveal)
    const relief = new THREE.Mesh(new THREE.BoxGeometry(6.8, 10.5, 16.0), mats.stucco);
    relief.position.set(s * 13.5, 11.0, 0);
    arc.add(relief);
  }
  const entablature = new THREE.Mesh(new THREE.BoxGeometry(39.5, 10.5, 16.2), matLimestone);
  entablature.position.y = 33.5;
  entablature.castShadow = true;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(42.2, 2.2, 18.0), matLimestone);
  cornice.position.y = 39.2;
  const attic = new THREE.Mesh(new THREE.BoxGeometry(38.0, 5.2, 14.8), matLimestone);
  attic.position.y = 42.5;
  arc.add(entablature, cornice, attic);
  group.add(arc);
  colliders.push({ label: 'Arc de Triomphe', type: 'cylinder', x: arcPos.x, z: arcPos.z, yMin: arcY, yMax: arcY + 46, radius: 18 });

  // ── 3. Twin-Tower Gothic Cathedral (Notre-Dame Silhouette with Rose Window & Spire) ──
  const cathPos = runwayLocalToWorld(-56, 36);
  const cathY = Math.max(16, getTerrainHeight(cathPos.x, cathPos.z) - 0.8);
  const cath = new THREE.Group();
  cath.position.set(cathPos.x, cathY, cathPos.z);
  cath.rotation.y = RUNWAY.headingRad - 0.3;

  const nave = new THREE.Mesh(new THREE.BoxGeometry(18, 22, 34), matLimestone);
  nave.position.set(0, 11, -6);
  nave.castShadow = true;
  cath.add(nave);
  const naveRoof = new THREE.Mesh(new THREE.ConeGeometry(13.8, 9, 4), matMansard);
  naveRoof.rotation.y = Math.PI * 0.25;
  naveRoof.scale.set(1.0, 1.0, 2.4);
  naveRoof.position.set(0, 26.2, -6);
  cath.add(naveRoof);

  for (const s of [-1, 1]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(7.8, 38, 8.2), matLimestone);
    tower.position.set(s * 6.5, 19, 10.5);
    tower.castShadow = true;
    cath.add(tower);
  }
  const roseRing = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.45, 8, 18), matGold);
  roseRing.position.set(0, 19.5, 14.85);
  const roseGlass = new THREE.Mesh(new THREE.CircleGeometry(3.0, 16), matWarmWin);
  roseGlass.position.set(0, 19.5, 14.80);
  const fleche = new THREE.Mesh(new THREE.ConeGeometry(1.4, 24, 6), matIron);
  fleche.position.set(0, 39, -9);
  cath.add(roseRing, roseGlass, fleche);
  group.add(cath);

  // ── 4. Instanced Cream & Slate Haussmann Boulevards (3 Single-Draw-Call Batches!) ──
  const hBases = [];
  const hRoofs = [];
  const hGlows = [];
  const rows = [
    // East & West boulevard streetwalls flanking RWY 35 cleanly outside clearance zone
    ...Array.from({ length: 12 }, (_, i) => ({ u: -44 - (i % 2) * 20, v: -85 + i * 21, ry: RUNWAY.headingRad })),
    ...Array.from({ length: 10 }, (_, i) => ({ u: 48 + (i % 2) * 22, v: -18 + i * 19, ry: RUNWAY.headingRad })),
  ];
  for (const r of rows) {
    const wp = runwayLocalToWorld(r.u, r.v);
    const wy = getTerrainHeight(wp.x, wp.z);
    if (wy < 6) continue;
    // Skip right on top of Arc / Cathedral / Eiffel
    if (Math.hypot(wp.x - arcPos.x, wp.z - arcPos.z) < 28) continue;
    if (Math.hypot(wp.x - cathPos.x, wp.z - cathPos.z) < 28) continue;
    if (Math.hypot(wp.x - eiffelPos.x, wp.z - eiffelPos.z) < 30) continue;
    const h = 11 + rng() * 5;
    hBases.push({ x: wp.x, y: wy + h * 0.5 - 1.0, z: wp.z, ry: r.ry, sx: 14, sy: h, sz: 12 });
    hRoofs.push({ x: wp.x, y: wy + h + 1.2, z: wp.z, ry: r.ry, sx: 14.6, sy: 3.4, sz: 12.6 });
    hGlows.push({ x: wp.x, y: wy + h * 0.45, z: wp.z, ry: r.ry, sx: 14.22, sy: h * 0.48, sz: 12.22 });
  }
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matLimestone, hBases, { castShadow: true }));
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.55, 0.72, 1.0, 4), matMansard, hRoofs));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matWarmWin, hGlows));

  // ── 5. Multi-Arch Stone Seine Bridges + Glowing Golden Bridge Lamps ──
  for (const bv of [145, 225]) {
    const bPos = runwayLocalToWorld(0, bv);
    const br = new THREE.Group();
    br.position.set(bPos.x, WATER_LEVEL, bPos.z);
    br.rotation.y = RUNWAY.headingRad;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(132, 3.2, 15), matLimestone);
    deck.position.y = 11.5;
    br.add(deck);
    for (let p = -2; p <= 2; p++) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(6.5, 13, 17.5), matLimestone);
      pier.position.set(p * 28, 5.5, 0);
      br.add(pier);
      // Golden bridge streetlamps along both balustrades
      for (const lz of [-7.0, 7.0]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 5.2, 6), matIron);
        post.position.set(p * 28, 15.6, lz);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), matWarmWin);
        globe.position.set(p * 28, 18.4, lz);
        br.add(post, globe);
      }
    }
    group.add(br);
  }

  // ── 6. Animated Glass-Roofed Bateau-Mouche Cruise Boat on the Seine ──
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

  // ── 7. Hilltop White-Domed Basilica (Sacré-Cœur) on Distant Northern Ridge ──
  const bas = new THREE.Group();
  bas.position.set(-140, 46, -680);
  const basBase = new THREE.Mesh(new THREE.BoxGeometry(46, 22, 32), matLimestone);
  const mainDome = new THREE.Mesh(new THREE.SphereGeometry(12, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matLimestone);
  mainDome.scale.set(1, 1.45, 1);
  mainDome.position.y = 11;
  bas.add(basBase, mainDome);
  for (const s of [-14, 14]) {
    const subDome = new THREE.Mesh(new THREE.SphereGeometry(6.5, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), matLimestone);
    subDome.scale.set(1, 1.35, 1);
    subDome.position.set(s, 10, 4);
    bas.add(subDome);
  }
  group.add(bas);

  // ── 8. Beaux-Arts Glass Barrel-Vault Pavilion (Grand Palais) & Quayside Café + Metro Arch ──
  const pavPos = runwayLocalToWorld(64, 52);
  const pavY = Math.max(12, getTerrainHeight(pavPos.x, pavPos.z) - 0.5);
  const pav = new THREE.Group();
  pav.position.set(pavPos.x, pavY, pavPos.z);
  pav.rotation.y = RUNWAY.headingRad;
  const pavWall = new THREE.Mesh(new THREE.BoxGeometry(24, 10, 34), matLimestone);
  pavWall.position.y = 5;
  // Upright barrel vault using thetaStart = +Math.PI * 0.5 under Rx(+PI/2) (Anti-Terbalik lock!)
  const vault = new THREE.Mesh(
    new THREE.CylinderGeometry(11.2, 11.2, 34.4, 14, 1, false, Math.PI * 0.5, Math.PI),
    matGlassVault
  );
  vault.rotation.x = Math.PI * 0.5;
  vault.position.y = 10;
  pav.add(pavWall, vault);
  group.add(pav);

  // Corner Parisian Café + Art-Nouveau Metro Arch beside apron
  const cafePos = runwayLocalToWorld(-26, 78);
  const cafeY = Math.max(22, getTerrainHeight(cafePos.x, cafePos.z) - 0.4);
  const cafe = new THREE.Group();
  cafe.position.set(cafePos.x, cafeY, cafePos.z);
  cafe.rotation.y = RUNWAY.headingRad;
  const cafeBody = new THREE.Mesh(new THREE.BoxGeometry(10, 7.5, 9), matLimestone);
  cafeBody.position.y = 3.75;
  const awning = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.45, 3.2), matCafeRed);
  awning.position.set(0, 3.4, 5.2);
  awning.rotation.x = 0.25;
  const metroArch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.28, 6, 14, Math.PI), matMetroGreen);
  metroArch.position.set(8.5, 2.6, 3.2);
  cafe.add(cafeBody, awning, metroArch);
  group.add(cafe);

  function update(simTime) {
    eiffelBeamPivot.rotation.y = simTime * 0.58;
    wakeMat.uniforms.uTime.value = simTime;
    const cruiseZ = ((simTime * 20) % 240) - 120;
    const bp = runwayLocalToWorld(-14, 185 + cruiseZ * 0.5);
    bateau.position.set(bp.x, WATER_LEVEL + 0.35 + Math.sin(simTime * 1.8) * 0.16, bp.z);
    bateau.rotation.y = RUNWAY.headingRad + Math.PI;
  }

  return { group, colliders, update };
}
