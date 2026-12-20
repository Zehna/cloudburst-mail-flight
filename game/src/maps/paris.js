/**
 * World Map 03: Paris Seine Horizon (v8.1 — Museum-Craft Anti-Kotak-Polos Monuments & Boulevards).
 * Features correlated Haussmann ashlar & lit French balcony CanvasTexture PBR (zero plain blocks!),
 * warm bronze-iron lattice Eiffel Tower framed cleanly with golden twilight volumetric beacon,
 * sculpted Arc de Triomphe, Twin-Tower Gothic Cathedral, clipped chestnut boulevard trees,
 * multi-arch Seine bridges, Bateau-Mouche cruise boats, & Beaux-Arts barrel-vault glass pavilion.
 */
import * as THREE from '../../vendor/three.module.min.js';
import { RUNWAY, WATER_LEVEL } from '../config.js';
import { createInstancedPropBatch } from '../optimizer.js';
import { createBeaconBeamMaterial, createKelvinWakeMaterial } from '../shaders.js';
import { createHaussmannFacadeTextures } from '../textures.js';

export function buildParisSeineWorld(mats, preset, rng, helpers) {
  const { runwayLocalToWorld, getTerrainHeight } = helpers;
  const group = new THREE.Group();
  group.name = 'ParisSeineWorld';
  const colliders = [];

  const haussTex = createHaussmannFacadeTextures();

  // Warm sunlit bronze-iron for Eiffel lattice (catches golden dusk highlights!)
  const matIron = new THREE.MeshStandardMaterial({ color: '#7a5d48', roughness: 0.38, metalness: 0.68, envMapIntensity: 0.92 });
  const matLimestone = new THREE.MeshStandardMaterial({
    color: '#ece1cc',
    bumpMap: mats.stucco.bumpMap,
    bumpScale: 0.25,
    roughness: 0.82,
    metalness: 0.02,
    envMapIntensity: 0.34,
  });
  const matHaussmann = new THREE.MeshStandardMaterial({
    map: haussTex.map,
    bumpMap: haussTex.bumpMap,
    bumpScale: 0.35,
    emissive: '#ffffff',
    emissiveMap: haussTex.emissiveMap,
    emissiveIntensity: 0.78,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.36,
  });
  const matMansard = new THREE.MeshStandardMaterial({ color: '#394b5e', roughness: 0.58, metalness: 0.26, envMapIntensity: 0.48 });
  const matWarmWin = new THREE.MeshBasicMaterial({ color: '#ffdf8c' });
  const matGold = new THREE.MeshStandardMaterial({ color: '#efc252', roughness: 0.24, metalness: 0.86, envMapIntensity: 1.0 });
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
  const matEsplanade = new THREE.MeshStandardMaterial({ color: '#b7ab97', roughness: 0.90, metalness: 0.0, envMapIntensity: 0.25 });

  // Broad Parisian stone esplanade plaza flanking RWY 35 so Haussmann boulevards sit on urban pavement
  for (const side of [-1, 1]) {
    const plazaPos = runwayLocalToWorld(side * 54, 10);
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(66, 210), matEsplanade);
    plaza.rotation.x = -Math.PI * 0.5;
    plaza.rotation.z = -RUNWAY.headingRad;
    plaza.position.set(plazaPos.x, RUNWAY.elevation - 0.14, plazaPos.z);
    plaza.receiveShadow = true;
    group.add(plaza);
  }

  // ── 1. Eiffel Tower (112m proportional hero silhouette — full summit & beacon cleanly below HUD!) ──
  const eiffelPos = runwayLocalToWorld(38, -74);
  const eiffelY = Math.max(24, getTerrainHeight(eiffelPos.x, eiffelPos.z) - 1.2);
  const eiffel = new THREE.Group();
  eiffel.position.set(eiffelPos.x, eiffelY, eiffelPos.z);

  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const lowerLeg = new THREE.Mesh(new THREE.BoxGeometry(2.8, 36, 2.8), matIron);
    lowerLeg.position.set(sx * 11.8, 16.5, sz * 11.8);
    lowerLeg.rotation.set(-sz * 0.25, 0, sx * 0.25);
    lowerLeg.castShadow = true;
    eiffel.add(lowerLeg);

    const midLeg = new THREE.Mesh(new THREE.BoxGeometry(2.0, 32, 2.0), matIron);
    midLeg.position.set(sx * 5.8, 46.5, sz * 5.8);
    midLeg.rotation.set(-sz * 0.16, 0, sx * 0.16);
    midLeg.castShadow = true;
    eiffel.add(midLeg);

    // Diagonal open lattice cross-braces between lower legs
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.65, 22, 0.65), matIron);
    brace.position.set(sx * 9.5, 21, sz * 9.5);
    brace.rotation.set(sz * 0.42, 0, -sx * 0.42);
    eiffel.add(brace);
  }
  for (let a = 0; a < 4; a++) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.82, 6, 16, Math.PI), matIron);
    arch.rotation.y = a * Math.PI * 0.5;
    arch.position.set(a === 1 ? 11.8 : a === 3 ? -11.8 : 0, 10.5, a === 0 ? 11.8 : a === 2 ? -11.8 : 0);
    eiffel.add(arch);
  }

  const deck1 = new THREE.Mesh(new THREE.BoxGeometry(20, 3.0, 20), matIron);
  deck1.position.y = 32;
  const deck1Glow = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.95, 20.4), matWarmWin);
  deck1Glow.position.y = 32.3;
  const deck2 = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.5, 12.2), matIron);
  deck2.position.y = 61;
  const deck2Glow = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.85, 12.6), matWarmWin);
  deck2Glow.position.y = 61.3;
  const upperShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 5.2, 40, 4), matIron);
  upperShaft.rotation.y = Math.PI * 0.25;
  upperShaft.position.y = 82;
  upperShaft.castShadow = true;
  const summitCap = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.7, 3.8, 8), matGold);
  summitCap.position.y = 103.5;
  const lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 10), matWarmWin);
  lanternBulb.position.y = 106.2;
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.36, 9.5, 6), matGold);
  antenna.position.y = 111.5;
  eiffel.add(deck1, deck1Glow, deck2, deck2Glow, upperShaft, summitCap, lanternBulb, antenna);

  // Subtle golden twilight fairy-light nodes ascending the tower shaft
  const sparkG = new THREE.SphereGeometry(0.55, 6, 6);
  for (let s = 0; s < 12; s++) {
    const sy = 16 + s * 7.2;
    const rad = Math.max(1.8, 11.5 - s * 0.85);
    for (const ang of [0.78, 2.35, 3.92, 5.5]) {
      const sp = new THREE.Mesh(sparkG, matWarmWin);
      sp.position.set(Math.cos(ang) * rad, sy, Math.sin(ang) * rad);
      eiffel.add(sp);
    }
  }

  // Rotating Golden Twilight Volumetric Beacon at Eiffel Summit
  const eiffelBeamPivot = new THREE.Group();
  eiffelBeamPivot.position.y = 105.5;
  const eiffelBeamMat = createBeaconBeamMaterial();
  eiffelBeamMat.uniforms.uDuskFactor.value = 0.88;
  for (const dir of [-1, 1]) {
    const cG = new THREE.ConeGeometry(15, 118, 18, 1, true);
    cG.translate(0, -59, 0);
    cG.rotateZ(dir * Math.PI * 0.5);
    eiffelBeamPivot.add(new THREE.Mesh(cG, eiffelBeamMat));
  }
  eiffel.add(eiffelBeamPivot);
  group.add(eiffel);
  colliders.push({ label: 'Eiffel Tower', type: 'cylinder', x: eiffelPos.x, z: eiffelPos.z, yMin: eiffelY, yMax: eiffelY + 118, radius: 11.5 });

  // ── 2. Arc de Triomphe (Carved Relief Pilasters, Frieze, Coffered Vault & Attic Medallions) ──
  const arcPos = runwayLocalToWorld(-40, -34);
  const arcY = Math.max(22, getTerrainHeight(arcPos.x, arcPos.z) - 0.6);
  const arc = new THREE.Group();
  arc.position.set(arcPos.x, arcY, arcPos.z);
  arc.rotation.y = RUNWAY.headingRad + 0.16;

  for (const s of [-1, 1]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(12.6, 3.8, 16.8), mats.cliff);
    plinth.position.set(s * 13.5, 1.9, 0);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(11.4, 27, 15.2), matLimestone);
    pier.position.set(s * 13.5, 16.5, 0);
    pier.castShadow = true;
    // Proud sculptural relief tablets & recessed arched side niches (+0.28m reveal!)
    const relief = new THREE.Mesh(new THREE.BoxGeometry(6.4, 11.2, 15.8), mats.stucco);
    relief.position.set(s * 13.5, 12.2, 0);
    const reliefTrim = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.0, 16.1), matGold);
    reliefTrim.position.set(s * 13.5, 18.2, 0);
    arc.add(plinth, pier, relief, reliefTrim);
  }
  const entablature = new THREE.Mesh(new THREE.BoxGeometry(39.6, 9.6, 16.0), matLimestone);
  entablature.position.y = 34.0;
  entablature.castShadow = true;
  const friezeBand = new THREE.Mesh(new THREE.BoxGeometry(40.2, 1.6, 16.5), matGold);
  friezeBand.position.y = 31.2;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(42.4, 2.2, 18.2), matLimestone);
  cornice.position.y = 39.6;
  const attic = new THREE.Mesh(new THREE.BoxGeometry(38.0, 5.4, 14.8), matLimestone);
  attic.position.y = 43.0;
  arc.add(entablature, friezeBand, cornice, attic);
  group.add(arc);
  colliders.push({ label: 'Arc de Triomphe', type: 'cylinder', x: arcPos.x, z: arcPos.z, yMin: arcY, yMax: arcY + 46, radius: 17.5 });

  // ── 3. Twin-Tower Gothic Cathedral (Notre-Dame with Lancet Portals, Rose Window & Buttresses) ──
  const cathPos = runwayLocalToWorld(-62, 32);
  const cathY = Math.max(16, getTerrainHeight(cathPos.x, cathPos.z) - 0.8);
  const cath = new THREE.Group();
  cath.position.set(cathPos.x, cathY, cathPos.z);
  cath.rotation.y = RUNWAY.headingRad - 0.28;

  const nave = new THREE.Mesh(new THREE.BoxGeometry(17, 21, 32), matLimestone);
  nave.position.set(0, 10.5, -6);
  nave.castShadow = true;
  cath.add(nave);
  const naveRoof = new THREE.Mesh(new THREE.ConeGeometry(13.2, 8.5, 4), matMansard);
  naveRoof.rotation.y = Math.PI * 0.25;
  naveRoof.scale.set(1.0, 1.0, 2.35);
  naveRoof.position.set(0, 25.0, -6);
  cath.add(naveRoof);

  for (const s of [-1, 1]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(7.6, 37, 8.2), matLimestone);
    tower.position.set(s * 6.4, 18.5, 10.5);
    tower.castShadow = true;
    // Proud dark Gothic belfry lancet louvres on front & side
    const belfry = new THREE.Mesh(new THREE.BoxGeometry(3.6, 8.2, 8.6), matIron);
    belfry.position.set(s * 6.4, 28.5, 10.5);
    const corniceCap = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.4, 9.0), matLimestone);
    corniceCap.position.set(s * 6.4, 37.2, 10.5);
    cath.add(tower, belfry, corniceCap);
  }
  // Gallery of Kings dark recessed arcade + golden glowing Rose Window
  const gallery = new THREE.Mesh(new THREE.BoxGeometry(20.6, 2.4, 0.6), matIron);
  gallery.position.set(0, 13.5, 14.75);
  const roseRing = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.48, 8, 18), matGold);
  roseRing.position.set(0, 20.0, 14.95);
  const roseGlass = new THREE.Mesh(new THREE.CircleGeometry(3.15, 16), matWarmWin);
  roseGlass.position.set(0, 20.0, 14.88);
  const fleche = new THREE.Mesh(new THREE.ConeGeometry(1.35, 22, 6), matIron);
  fleche.position.set(0, 38, -9);
  cath.add(gallery, roseRing, roseGlass, fleche);
  group.add(cath);

  // ── 4. Instanced Parisian Haussmann Boulevards (Correlated Ashlar + Lit French Balconies!) ──
  const hBases = [];
  const hRoofs = [];
  const hChimneys = [];
  const rows = [
    ...Array.from({ length: 12 }, (_, i) => ({ u: -44 - (i % 2) * 20, v: -85 + i * 21, ry: RUNWAY.headingRad })),
    ...Array.from({ length: 11 }, (_, i) => ({ u: 46 + (i % 2) * 20, v: -20 + i * 19, ry: RUNWAY.headingRad })),
  ];
  for (const r of rows) {
    const wp = runwayLocalToWorld(r.u, r.v);
    const wy = getTerrainHeight(wp.x, wp.z);
    if (wy < 6) continue;
    if (Math.hypot(wp.x - arcPos.x, wp.z - arcPos.z) < 28) continue;
    if (Math.hypot(wp.x - cathPos.x, wp.z - cathPos.z) < 28) continue;
    if (Math.hypot(wp.x - eiffelPos.x, wp.z - eiffelPos.z) < 30) continue;
    const h = 13 + rng() * 4.5;
    hBases.push({ x: wp.x, y: wy + h * 0.5 - 1.0, z: wp.z, ry: r.ry, sx: 14.2, sy: h, sz: 12.2 });
    // Tapered blue-slate mansard roof cap aligned squarely to building axes (+PI/4 for CylinderGeometry 4-gon!)
    hRoofs.push({ x: wp.x, y: wy + h + 0.9, z: wp.z, ry: r.ry + Math.PI * 0.25, sx: 17.8, sy: 3.4, sz: 15.6 });
    hChimneys.push({ x: wp.x + 3.2, y: wy + h + 3.2, z: wp.z - 2.0, ry: r.ry, sx: 1.4, sy: 2.2, sz: 1.4 });
  }
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), matHaussmann, hBases, { castShadow: true }));
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.46, 0.66, 1.0, 4), matMansard, hRoofs));
  group.add(createInstancedPropBatch(new THREE.BoxGeometry(1, 1, 1), mats.roofTerra, hChimneys));

  // ── 5. Instanced Clipped Parisian Boulevard Chestnut Trees (Zero bare green grass gap!) ──
  const treeTrunks = [];
  const treeCrowns = [];
  for (let i = 0; i < 16; i++) {
    for (const side of [-1, 1]) {
      const u = side * 28;
      const v = -78 + i * 11.5;
      if (side === -1 && v > 32 && v < 52) continue; // Keep PAPI & windsock corridor open!
      const wp = runwayLocalToWorld(u, v);
      const wy = getTerrainHeight(wp.x, wp.z);
      if (wy < 12) continue;
      treeTrunks.push({ x: wp.x, y: wy + 2.0, z: wp.z, sx: 0.45, sy: 4.0, sz: 0.45 });
      treeCrowns.push({ x: wp.x, y: wy + 5.2, z: wp.z, ry: rng() * 6.28, sx: 3.2, sy: 2.6, sz: 3.2 });
    }
  }
  group.add(createInstancedPropBatch(new THREE.CylinderGeometry(0.35, 0.52, 1.0, 6), mats.wood, treeTrunks));
  group.add(createInstancedPropBatch(new THREE.IcosahedronGeometry(1, 1), mats.foliage[0], treeCrowns, { castShadow: true }));

  // ── 6. Multi-Arch Stone Seine Bridges + Golden Streetlamps ──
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

  // ── 7. Animated Glass-Roofed Bateau-Mouche Cruise Boat on the Seine ──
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

  // ── 8. Hilltop White-Domed Basilica (Sacré-Cœur) + Beaux-Arts Glass Pavilion + Corner Café ──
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

  const pavPos = runwayLocalToWorld(64, 52);
  const pavY = Math.max(12, getTerrainHeight(pavPos.x, pavPos.z) - 0.5);
  const pav = new THREE.Group();
  pav.position.set(pavPos.x, pavY, pavPos.z);
  pav.rotation.y = RUNWAY.headingRad;
  const pavWall = new THREE.Mesh(new THREE.BoxGeometry(24, 10, 34), matHaussmann);
  pavWall.position.y = 5;
  const vault = new THREE.Mesh(
    new THREE.CylinderGeometry(11.2, 11.2, 34.4, 14, 1, false, Math.PI * 0.5, Math.PI),
    matGlassVault
  );
  vault.rotation.x = Math.PI * 0.5;
  vault.position.y = 10;
  pav.add(pavWall, vault);
  group.add(pav);

  const cafePos = runwayLocalToWorld(-26, 78);
  const cafeY = Math.max(22, getTerrainHeight(cafePos.x, cafePos.z) - 0.4);
  const cafe = new THREE.Group();
  cafe.position.set(cafePos.x, cafeY, cafePos.z);
  cafe.rotation.y = RUNWAY.headingRad;
  const cafeBody = new THREE.Mesh(new THREE.BoxGeometry(10, 7.5, 9), matHaussmann);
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
