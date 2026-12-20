/**
 * Procedural sunlit tropical archipelago builder for Cloudburst Mail.
 * Single source of truth: getTerrainHeight(x, z) drives mesh geometry, foliage grounding, and collision.
 */
import * as THREE from '../vendor/three.module.min.js';
import { FUEL_BUOY, ISLAND_SPECS, RUNWAY, WATER_LEVEL } from './config.js';
import { clamp, createRng, fbm2D, lerp } from './random.js';
import {
  createBargeTargetTexture,
  createLighthouseTexture,
  createRunwayTexture,
} from './textures.js';
import {
  createBeaconBeamMaterial,
  createCloudMaterial,
  createOceanMaterial,
  createSkyDomeMaterial,
} from './shaders.js';

/** Convert world (x, z) to runway local coordinates (lateral u, longitudinal v along runway forward). */
export function worldToRunwayLocal(x, z) {
  const dx = x - RUNWAY.x;
  const dz = z - RUNWAY.z;
  const c = Math.cos(RUNWAY.headingRad);
  const s = Math.sin(RUNWAY.headingRad);
  // Runway local +Z points away from threshold, -Z points along landing heading
  const u = dx * c - dz * s;
  const v = dx * s + dz * c;
  return { u, v };
}

/** Convert runway local (u, v) back to world (x, z). */
export function runwayLocalToWorld(u, v) {
  const c = Math.cos(RUNWAY.headingRad);
  const s = Math.sin(RUNWAY.headingRad);
  return {
    x: RUNWAY.x + u * c + v * s,
    z: RUNWAY.z - u * s + v * c,
  };
}

/**
 * Exact elevation of terrain surface at world (x, z), including flattened Beacon Bluff runway plateau.
 */
export function getTerrainHeight(x, z) {
  let h = -8;
  for (let i = 0; i < ISLAND_SPECS.length; i++) {
    const isl = ISLAND_SPECS[i];
    const ca = Math.cos(isl.angle);
    const sa = Math.sin(isl.angle);
    const dx = x - isl.x;
    const dz = z - isl.z;
    const lx = (dx * ca - dz * sa) / isl.rx;
    const lz = (dx * sa + dz * ca) / isl.rz;
    const r = Math.sqrt(lx * lx + lz * lz);
    if (r >= 1.25) continue;

    const falloff = clamp(1 - r / 1.12, 0, 1);
    const smooth = falloff * falloff * (3 - 2 * falloff);
    const ridge = fbm2D(x * 0.0085 + 11.3, z * 0.0085 - 4.7, 4, 42 + i * 7);
    let ih = -5 + smooth * (isl.height * (0.62 + ridge * 0.62));

    if (isl.plateau) {
      // Sculpt a crisp cliffside mesa for Beacon Bluff airstrip
      const cliff = clamp((smooth - 0.14) / 0.32, 0, 1);
      ih = lerp(-5, RUNWAY.elevation + (ridge - 0.45) * 9, cliff * cliff * (3 - 2 * cliff));
      const { u, v } = worldToRunwayLocal(x, z);
      const halfW = RUNWAY.width * 0.5 + 22;
      const halfL = RUNWAY.length * 0.5 + 26;
      const bu = Math.max(0, Math.abs(u) - halfW);
      const bv = Math.max(0, Math.abs(v) - halfL);
      const bd = Math.sqrt(bu * bu + bv * bv);
      if (bd < 46) {
        const blend = 1 - clamp(bd / 46, 0, 1);
        const sblend = blend * blend * (3 - 2 * blend);
        ih = lerp(ih, RUNWAY.elevation - 0.18, sblend);
      }
      // Carve a scenic western lagoon cove beside the harbor pier
      const covDist = Math.hypot(x - FUEL_BUOY.x, z - FUEL_BUOY.z);
      if (covDist < 95) {
        const cb = 1 - clamp(covDist / 95, 0, 1);
        ih = lerp(ih, -4.5, cb * cb);
      }
    }
    if (ih > h) h = ih;
  }
  return h;
}

/** Generate vertex-colored terrain geometry for a single island spec. */
function buildIslandMesh(isl) {
  const sizeX = isl.rx * 2.55;
  const sizeZ = isl.rz * 2.55;
  const seg = isl.plateau ? 64 : 42;
  const geom = new THREE.PlaneGeometry(sizeX, sizeZ, seg, seg);
  geom.rotateX(-Math.PI * 0.5);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();

  const cWetSand = new THREE.Color('#b69e74');
  const cBeach = new THREE.Color('#ecd8a7');
  const cGrass = new THREE.Color('#4f9a4b');
  const cGrassHi = new THREE.Color('#74b558');
  const cCliff = new THREE.Color('#c69262');
  const cRock = new THREE.Color('#8f7560');

  for (let i = 0; i < pos.count; i++) {
    const wx = isl.x + pos.getX(i);
    const wz = isl.z + pos.getZ(i);
    const wy = getTerrainHeight(wx, wz);
    pos.setXYZ(i, wx, wy, wz);

    // Estimate local slope via finite difference to color steep cliffs warm ochre-terracotta
    const hx = getTerrainHeight(wx + 3.5, wz);
    const hz = getTerrainHeight(wx, wz + 3.5);
    const slope = Math.hypot(hx - wy, hz - wy) / 3.5;

    if (wy < 1.2) {
      col.copy(cWetSand);
    } else if (wy < 4.6) {
      col.copy(cWetSand).lerp(cBeach, clamp((wy - 1.2) / 3.4, 0, 1));
    } else if (slope > 0.58) {
      col.copy(cCliff).lerp(cRock, clamp((slope - 0.58) / 0.65, 0, 1));
    } else {
      const grassMix = clamp((wy - 5) / 38, 0, 1);
      col.copy(cGrass).lerp(cGrassHi, grassMix);
      if (slope > 0.34) col.lerp(cCliff, clamp((slope - 0.34) / 0.28, 0, 1) * 0.65);
    }
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

/** Build instanced curved coconut palms anchored cleanly on beach/lowland terraces. */
function buildFoliage(rng) {
  const group = new THREE.Group();
  const palmSpots = [];
  const pineSpots = [];

  for (const isl of ISLAND_SPECS) {
    const count = isl.plateau ? 64 : 40;
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 0.22 + rng() * 0.72;
      const x = isl.x + Math.cos(ang) * isl.rx * rad;
      const z = isl.z + Math.sin(ang) * isl.rz * rad;
      const y = getTerrainHeight(x, z);
      if (y < 3.4) continue;
      if (isl.plateau) {
        const { u, v } = worldToRunwayLocal(x, z);
        // Keep full obstacle-free runway corridor & southern final approach path clear of trees
        if (Math.abs(u) < RUNWAY.width * 0.5 + 34 && v > -RUNWAY.length * 0.5 - 28 && v < RUNWAY.length * 0.5 + 95) continue;
        // Keep lighthouse apron open
        const lhPos = runwayLocalToWorld(38, -RUNWAY.length * 0.42);
        if (Math.hypot(x - lhPos.x, z - lhPos.z) < 24) continue;
      }
      if (y < 22) {
        palmSpots.push({ x, y, z, s: 0.85 + rng() * 0.6, rot: rng() * Math.PI * 2 });
      } else {
        pineSpots.push({ x, y, z, s: 0.9 + rng() * 0.65, rot: rng() * Math.PI * 2 });
      }
    }
  }

  // Curved palm trunks & 6-frond arched tropical coconut crowns (zero umbrella cones!)
  const matTrunk = new THREE.MeshStandardMaterial({ color: '#7d5b3e', roughness: 0.9 });
  const matFrond = new THREE.MeshStandardMaterial({ color: '#2f8f45', roughness: 0.72, side: THREE.DoubleSide });
  const matPine = new THREE.MeshStandardMaterial({ color: '#2c6f3e', roughness: 0.85 });

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.45, 3.2, 0.2),
    new THREE.Vector3(1.15, 6.8, 0.45),
    new THREE.Vector3(1.65, 9.6, 0.55),
  ]);
  const trunkGeom = new THREE.TubeGeometry(trunkCurve, 8, 0.36, 6, false);
  const trunks = new THREE.InstancedMesh(trunkGeom, matTrunk, Math.max(1, palmSpots.length));
  trunks.castShadow = true;

  // Individual arched frond blade geometry merged into 6-blade rosette
  const frondBlade = new THREE.PlaneGeometry(1.1, 4.8, 1, 4);
  const fPos = frondBlade.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const fy = fPos.getY(i) + 2.4; // 0..4.8 along length
    const t = fy / 4.8;
    const fx = fPos.getX(i) * (1 - t * 0.72); // taper to point
    const fz = Math.sin(t * Math.PI) * 1.1 - t * t * 2.1; // graceful droop arch
    fPos.setXYZ(i, fx, fz, fy);
  }
  frondBlade.computeVertexNormals();
  const fronds = [];
  for (let b = 0; b < 6; b++) {
    const m = new THREE.InstancedMesh(frondBlade, matFrond, Math.max(1, palmSpots.length));
    m.castShadow = true;
    fronds.push(m);
  }

  const dummy = new THREE.Object3D();
  const fDummy = new THREE.Object3D();
  palmSpots.forEach((p, idx) => {
    dummy.position.set(p.x, p.y - 0.35, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.setScalar(p.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    // Anchor all 6 arching frond blades at the bent crown tip
    for (let b = 0; b < 6; b++) {
      const ang = p.rot + (b / 6) * Math.PI * 2;
      const tipX = p.x + (1.65 * Math.cos(p.rot) + 0.55 * Math.sin(p.rot)) * p.s;
      const tipZ = p.z + (-1.65 * Math.sin(p.rot) + 0.55 * Math.cos(p.rot)) * p.s;
      fDummy.position.set(tipX, p.y + 9.3 * p.s, tipZ);
      fDummy.rotation.set(0.18, ang, 0);
      fDummy.scale.setScalar(p.s);
      fDummy.updateMatrix();
      fronds[b].setMatrixAt(idx, fDummy.matrix);
    }
  });
  if (palmSpots.length > 0) {
    group.add(trunks, ...fronds);
  }

  // Coastal cliff pines (two-tier silhouettes)
  if (pineSpots.length > 0) {
    const pTrunkG = new THREE.CylinderGeometry(0.35, 0.5, 5.5, 6);
    pTrunkG.translate(0, 2.75, 0);
    const pCrown1G = new THREE.ConeGeometry(3.8, 7.2, 7);
    pCrown1G.translate(0, 6.8, 0);
    const pCrown2G = new THREE.ConeGeometry(2.6, 5.5, 7);
    pCrown2G.translate(0, 10.2, 0);

    const pTrunks = new THREE.InstancedMesh(pTrunkG, matTrunk, pineSpots.length);
    const pC1 = new THREE.InstancedMesh(pCrown1G, matPine, pineSpots.length);
    const pC2 = new THREE.InstancedMesh(pCrown2G, matPine, pineSpots.length);
    pC1.castShadow = true;

    pineSpots.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.4, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      pTrunks.setMatrixAt(idx, dummy.matrix);
      pC1.setMatrixAt(idx, dummy.matrix);
      pC2.setMatrixAt(idx, dummy.matrix);
    });
    group.add(pTrunks, pC1, pC2);
  }

  return group;
}

/** Build Beacon Bluff airstrip, lighthouse, tower, hangar, windsock, PAPI lights, and harbor pier. */
function buildBeaconBluffStructures() {
  const group = new THREE.Group();
  const rwGroup = new THREE.Group();
  rwGroup.position.set(RUNWAY.x, RUNWAY.elevation, RUNWAY.z);
  rwGroup.rotation.y = RUNWAY.headingRad;

  // Textured runway strip
  const rwMat = new THREE.MeshStandardMaterial({
    map: createRunwayTexture(),
    roughness: 0.9,
    metalness: 0.02,
  });
  const rwMesh = new THREE.Mesh(new THREE.PlaneGeometry(RUNWAY.width, RUNWAY.length), rwMat);
  rwMesh.rotation.x = -Math.PI * 0.5;
  rwMesh.receiveShadow = true;
  rwGroup.add(rwMesh);

  // Runway edge amber/white beacon bulbs
  const matBulbW = new THREE.MeshBasicMaterial({ color: '#fff3d4' });
  const matBulbG = new THREE.MeshBasicMaterial({ color: '#4ff59a' });
  const bulbGeom = new THREE.SphereGeometry(0.65, 8, 8);
  for (let i = -5; i <= 5; i++) {
    const zPos = (i / 5) * (RUNWAY.length * 0.46);
    for (const side of [-1, 1]) {
      const bulb = new THREE.Mesh(bulbGeom, Math.abs(i) === 5 ? matBulbG : matBulbW);
      bulb.position.set(side * (RUNWAY.width * 0.5 + 1.4), 0.75, zPos);
      rwGroup.add(bulb);
    }
  }

  // PAPI 4-light Glideslope array beside the southern approach threshold (RWY 27)
  const papiLamps = [];
  for (let i = 0; i < 4; i++) {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 1.0, 1.3),
      new THREE.MeshStandardMaterial({ color: '#262d36', roughness: 0.6 })
    );
    box.position.set(-RUNWAY.width * 0.5 - 6.5 - i * 2.8, 0.7, RUNWAY.length * 0.34);
    rwGroup.add(box);
    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 8, 8),
      new THREE.MeshBasicMaterial({ color: i < 2 ? '#fff8df' : '#ff473a' })
    );
    lens.position.set(-RUNWAY.width * 0.5 - 6.5 - i * 2.8, 0.9, RUNWAY.length * 0.34 + 0.65);
    rwGroup.add(lens);
    papiLamps.push(lens);
  }

  // Red-and-cream striped coastal Lighthouse beside the runway's NE cliff overlook
  const lhGroup = new THREE.Group();
  lhGroup.position.set(36, 0, -RUNWAY.length * 0.34);
  const lhBase = new THREE.Mesh(
    new THREE.CylinderGeometry(8.2, 10.5, 4.5, 16),
    new THREE.MeshStandardMaterial({ color: '#d8cbb4', roughness: 0.85 })
  );
  lhBase.position.y = 2.0;
  lhBase.castShadow = true;
  lhBase.receiveShadow = true;
  lhGroup.add(lhBase);

  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 6.8, 34, 18),
    new THREE.MeshStandardMaterial({ map: createLighthouseTexture(), roughness: 0.65 })
  );
  lhTower.position.y = 20.5;
  lhTower.castShadow = true;
  lhGroup.add(lhTower);

  // Gallery deck + railing
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(6.0, 5.8, 1.2, 18),
    new THREE.MeshStandardMaterial({ color: '#2b3644', roughness: 0.5, metalness: 0.4 })
  );
  deck.position.y = 38.0;
  lhGroup.add(deck);

  // Glowing amber lantern room + cupola dome
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(3.7, 3.7, 5.2, 14),
    new THREE.MeshBasicMaterial({ color: '#ffe59c' })
  );
  lantern.position.y = 41.2;
  lhGroup.add(lantern);

  const dome = new THREE.Mesh(
    new THREE.ConeGeometry(4.8, 4.4, 14),
    new THREE.MeshStandardMaterial({ color: '#c83929', roughness: 0.45, metalness: 0.25 })
  );
  dome.position.y = 45.8;
  lhGroup.add(dome);

  // Rotating twin volumetric light beams
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 41.2;
  const beamMat = createBeaconBeamMaterial();
  for (const dir of [-1, 1]) {
    const beamG = new THREE.ConeGeometry(13, 86, 16, 1, true);
    beamG.translate(0, -43, 0);
    beamG.rotateZ(dir * Math.PI * 0.5);
    const beam = new THREE.Mesh(beamG, beamMat);
    beamPivot.add(beam);
  }
  lhGroup.add(beamPivot);
  rwGroup.add(lhGroup);

  // Timber Control Tower & Open-front Seaplane Hangar
  const matPlaster = new THREE.MeshStandardMaterial({ color: '#f3e7d0', roughness: 0.8 });
  const matRoofTeal = new THREE.MeshStandardMaterial({ color: '#2d7a7d', roughness: 0.58, metalness: 0.25 });
  const matTimber = new THREE.MeshStandardMaterial({ color: '#6e492c', roughness: 0.85 });

  const tower = new THREE.Group();
  tower.position.set(27, 0, 12);
  const tStem = new THREE.Mesh(new THREE.BoxGeometry(7.2, 15.5, 7.2), matPlaster);
  tStem.position.y = 7.75;
  tStem.castShadow = true;
  tStem.receiveShadow = true;
  tower.add(tStem);
  const tCab = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 4.2, 9.6),
    new THREE.MeshStandardMaterial({ color: '#79d0ea', roughness: 0.22, metalness: 0.55, emissive: '#ffce7a', emissiveIntensity: 0.28 })
  );
  tCab.position.y = 17.5;
  tower.add(tCab);
  const tRoof = new THREE.Mesh(new THREE.ConeGeometry(7.8, 3.6, 4), matRoofTeal);
  tRoof.rotation.y = Math.PI * 0.25;
  tRoof.position.y = 21.4;
  tower.add(tRoof);
  rwGroup.add(tower);

  const hangar = new THREE.Group();
  hangar.position.set(30, 0, 46);
  const hBody = new THREE.Mesh(new THREE.BoxGeometry(20, 9.5, 22), matPlaster);
  hBody.position.y = 4.75;
  hBody.castShadow = true;
  hBody.receiveShadow = true;
  hangar.add(hBody);
  const hDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 7.2, 15),
    new THREE.MeshStandardMaterial({ color: '#1b2634', roughness: 0.9 })
  );
  hDoor.position.set(-10.1, 3.6, 0);
  hangar.add(hDoor);
  const hRoof = new THREE.Mesh(new THREE.CylinderGeometry(12.6, 12.6, 24, 14, 1, false, 0, Math.PI), matRoofTeal);
  hRoof.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.5);
  hRoof.scale.set(1, 1, 0.36);
  hRoof.position.y = 9.5;
  hRoof.castShadow = true;
  hangar.add(hRoof);
  rwGroup.add(hangar);

  // Animated orange-and-white striped Windsock
  const wsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 12, 8), matTimber);
  wsPole.position.set(-22, 6, 42);
  rwGroup.add(wsPole);
  const windsockPivot = new THREE.Group();
  windsockPivot.position.set(-22, 11.4, 42);
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85 - i * 0.14, 0.95 - i * 0.14, 1.8, 10, 1, true),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? '#eb5234' : '#f8f2e4',
        side: THREE.DoubleSide,
        roughness: 0.72,
      })
    );
    seg.rotation.z = Math.PI * 0.5;
    seg.position.x = 1.0 + i * 1.8;
    windsockPivot.add(seg);
  }
  rwGroup.add(windsockPivot);

  group.add(rwGroup);

  // ── Harbor Pier, Fuel Buoy & Moored Sailboat down in the western lagoon cove ──
  const pierGroup = new THREE.Group();
  pierGroup.position.set(FUEL_BUOY.x + 28, WATER_LEVEL + 1.4, FUEL_BUOY.z);
  const deckMesh = new THREE.Mesh(new THREE.BoxGeometry(36, 1.1, 7.5), matTimber);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  pierGroup.add(deckMesh);
  for (let px = -14; px <= 14; px += 7) {
    for (const pz of [-3.2, 3.2]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 5.5, 8), matTimber);
      piling.position.set(px, -2.0, pz);
      pierGroup.add(piling);
    }
  }
  group.add(pierGroup);

  // Floating Fuel Station Buoy (visual ring + red/white fuel tank)
  const fuelGroup = new THREE.Group();
  fuelGroup.position.set(FUEL_BUOY.x, WATER_LEVEL + 1.5, FUEL_BUOY.z);
  const buoyHull = new THREE.Mesh(
    new THREE.CylinderGeometry(6.8, 7.4, 2.2, 16),
    new THREE.MeshStandardMaterial({ color: '#e6b13c', roughness: 0.45 })
  );
  fuelGroup.add(buoyHull);
  const fuelTank = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.6, 6.2, 14),
    new THREE.MeshStandardMaterial({ color: '#df4532', roughness: 0.4 })
  );
  fuelTank.rotation.z = Math.PI * 0.5;
  fuelTank.position.y = 3.2;
  fuelGroup.add(fuelTank);
  const fuelHalo = new THREE.Mesh(
    new THREE.TorusGeometry(13.5, 0.65, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#47f098', transparent: true, opacity: 0.68 })
  );
  fuelHalo.rotation.x = Math.PI * 0.5;
  fuelHalo.position.y = 0.2;
  fuelGroup.add(fuelHalo);
  group.add(fuelGroup);

  // Moored white sailboat drifting near the cove
  const boat = new THREE.Group();
  boat.position.set(FUEL_BUOY.x - 40, WATER_LEVEL + 0.8, FUEL_BUOY.z + 32);
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 2.1, 10.5),
    new THREE.MeshStandardMaterial({ color: '#f7f1e3', roughness: 0.5 })
  );
  boat.add(hull);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 12, 8), matTimber);
  mast.position.y = 6.2;
  boat.add(mast);
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(0, 10.5);
  sailShape.lineTo(5.6, 1.2);
  sailShape.closePath();
  const sail = new THREE.Mesh(
    new THREE.ShapeGeometry(sailShape),
    new THREE.MeshStandardMaterial({ color: '#fff8ea', side: THREE.DoubleSide, roughness: 0.78 })
  );
  sail.position.set(0.2, 1.5, 0);
  sail.rotation.y = Math.PI * 0.5;
  boat.add(sail);
  group.add(boat);

  return { group, beamPivot, windsockPivot, papiLamps, fuelHalo, boat };
}

/** Build dramatic organic limestone sea arch framing the lagoon channel. */
function buildSeaArch() {
  const group = new THREE.Group();
  group.position.set(-205, 0, -290);
  group.rotation.y = 0.62;
  const matArch = new THREE.MeshStandardMaterial({ color: '#b7895c', roughness: 0.92 });
  const matMoss = new THREE.MeshStandardMaterial({ color: '#4d9247', roughness: 0.88 });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(34, 8.8, 12, 28, Math.PI), matArch);
  arch.position.y = -3;
  arch.castShadow = true;
  arch.receiveShadow = true;
  group.add(arch);
  // Natural stepped rock shoulders & rounded vegetated crest (no flat box!)
  const rockG = new THREE.DodecahedronGeometry(1, 1);
  for (const [rx, ry, rz, sx, sy, sz, isTop] of [
    [-33, 6, 0, 14, 15, 13, false],
    [33, 6, 0, 14, 15, 13, false],
    [-16, 31, 0, 15, 6, 11, true],
    [0, 34, 0, 16, 7, 12, true],
    [16, 31, 0, 15, 6, 11, true],
  ]) {
    const m = new THREE.Mesh(rockG, isTop ? matMoss : matArch);
    m.position.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

/** Build volumetric-style sunlit cumulus cloud clusters arranged around the archipelago sky. */
function buildClouds(preset, rng) {
  const group = new THREE.Group();
  const matCloud = createCloudMaterial(preset);
  const puffGeom = new THREE.IcosahedronGeometry(1, 2);

  const rings = [
    { dist: 560, alt: 175, count: 8 },
    { dist: 920, alt: 215, count: 10 },
    { dist: 1280, alt: 260, count: 8 },
  ];
  for (const r of rings) {
    for (let i = 0; i < r.count; i++) {
      const a = (i / r.count) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const d = r.dist + (rng() - 0.5) * 160;
      const cluster = new THREE.Group();
      cluster.position.set(Math.cos(a) * d, r.alt + (rng() - 0.5) * 55, Math.sin(a) * d);
      const puffs = 4 + Math.floor(rng() * 4);
      for (let p = 0; p < puffs; p++) {
        const sx = 28 + rng() * 34;
        const sy = 16 + rng() * 20;
        const sz = 24 + rng() * 30;
        const puff = new THREE.Mesh(puffGeom, matCloud);
        puff.position.set((rng() - 0.5) * 68, (rng() - 0.3) * 18, (rng() - 0.5) * 52);
        puff.scale.set(sx, sy, sz);
        cluster.add(puff);
      }
      group.add(cluster);
    }
  }
  return { group, matCloud };
}

/** Build golden wind boost ring course for a given sortie. */
function buildRings(sortie) {
  // Scenic looping route curving over turquoise reefs, sea arch, and lining up on RWY 27
  const baseCourse = [
    { x: 10, y: 78, z: 210, yaw: 0.25 },
    { x: -72, y: 84, z: 105, yaw: 0.55 },
    { x: -160, y: 92, z: -12, yaw: 0.42 },
    { x: -245, y: 100, z: -145, yaw: -0.25 },
    { x: -185, y: 102, z: -285, yaw: -0.82 },
    { x: -65, y: 96, z: -380, yaw: -1.35 },
    { x: 95, y: 94, z: -435, yaw: -1.62 },
    { x: 265, y: 98, z: -385, yaw: -2.25 },
    { x: 355, y: 92, z: -225, yaw: -2.92 },
    { x: 310, y: 86, z: -40, yaw: 2.72 },
    { x: 215, y: 72, z: 115, yaw: 0.48 },
    // Final gate lines up cleanly with Runway 35 approach path!
    { x: 158, y: 54, z: -55, yaw: RUNWAY.headingRad },
  ];

  const picked = sortie.ringCount === 8
    ? [baseCourse[0], baseCourse[2], baseCourse[4], baseCourse[6], baseCourse[7], baseCourse[9], baseCourse[10], baseCourse[11]]
    : baseCourse;

  const group = new THREE.Group();
  const rings = [];
  const matGold = new THREE.MeshStandardMaterial({
    color: '#f5b83d',
    emissive: '#f59f1f',
    emissiveIntensity: 0.55,
    roughness: 0.26,
    metalness: 0.85,
  });
  const matHalo = new THREE.MeshBasicMaterial({
    color: '#ffe38c',
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
  });
  const matChevron = new THREE.MeshBasicMaterial({ color: '#fff4c9' });

  picked.forEach((pt, idx) => {
    const rGroup = new THREE.Group();
    const ry = pt.y + sortie.ringAltOffset;
    rGroup.position.set(pt.x, ry, pt.z);
    rGroup.rotation.y = pt.yaw;

    const outer = new THREE.Mesh(new THREE.TorusGeometry(21, 1.15, 14, 42), matGold.clone());
    rGroup.add(outer);

    const inner = new THREE.Mesh(new THREE.TorusGeometry(18.2, 0.42, 8, 36), matHalo.clone());
    rGroup.add(inner);

    const spinner = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.ConeGeometry(1.35, 4.2, 4), matChevron);
      fin.position.set(Math.cos(a) * 23.0, Math.sin(a) * 23.0, 0);
      fin.rotation.z = a + Math.PI * 0.5;
      spinner.add(fin);
    }
    rGroup.add(spinner);

    group.add(rGroup);
    rings.push({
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
    });
  });

  return { group, rings };
}

/** Build floating bullseye supply barges for Sortie 2 Mail Drop. */
function buildDropBarges(sortie) {
  const group = new THREE.Group();
  const drops = [];
  if (!sortie.dropTargets || sortie.dropTargets.length === 0) return { group, drops };

  const targetTex = createBargeTargetTexture();
  const matDeck = new THREE.MeshStandardMaterial({ map: targetTex, roughness: 0.72 });
  const matHull = new THREE.MeshStandardMaterial({ color: '#6b482e', roughness: 0.8 });

  sortie.dropTargets.forEach((d, idx) => {
    const g = new THREE.Group();
    g.position.set(d.x, WATER_LEVEL + 1.2, d.z);
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(14, 15, 2.4, 20), matHull);
    g.add(hull);
    const deck = new THREE.Mesh(new THREE.CircleGeometry(13.6, 24), matDeck);
    deck.rotation.x = -Math.PI * 0.5;
    deck.position.y = 1.26;
    g.add(deck);
    const beacon = new THREE.Mesh(
      new THREE.TorusGeometry(16.5, 0.7, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#5ee6e8', transparent: true, opacity: 0.72 })
    );
    beacon.rotation.x = Math.PI * 0.5;
    beacon.position.y = 0.5;
    g.add(beacon);

    group.add(g);
    drops.push({
      index: idx,
      id: d.id,
      label: d.label,
      x: d.x,
      y: WATER_LEVEL + 1.5,
      z: d.z,
      radius: 26,
      hit: false,
      group: g,
      beacon,
    });
  });
  return { group, drops };
}

/** Build soaring seabirds circling Beacon Bluff thermals. */
function buildSeabirds(rng) {
  const group = new THREE.Group();
  const matBird = new THREE.MeshBasicMaterial({ color: '#fffdf7', side: THREE.DoubleSide });
  const birds = [];
  for (let i = 0; i < 14; i++) {
    const b = new THREE.Group();
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.7), matBird);
    lw.position.x = -1.3;
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.7), matBird);
    rw.position.x = 1.3;
    b.add(lw, rw);
    group.add(b);
    birds.push({
      group: b,
      lw,
      rw,
      cx: RUNWAY.x + (rng() - 0.5) * 260,
      cz: RUNWAY.z + (rng() - 0.5) * 240,
      alt: 58 + rng() * 55,
      rad: 55 + rng() * 85,
      speed: 0.16 + rng() * 0.18,
      phase: rng() * Math.PI * 2,
    });
  }
  return { group, birds };
}

/** Assemble the entire sunlit tropical archipelago world for a sortie. */
export function buildWorld(scene, preset, sortie, seed = 1) {
  const rng = createRng(seed * 7919 + sortie.id * 97 + 13);
  const root = new THREE.Group();

  // Sky dome
  const skyMat = createSkyDomeMaterial(preset);
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(2800, 32, 20), skyMat);
  root.add(skyDome);

  // Ocean plane with animated Fresnel, island reef turquoise tint, and shoreline foam
  const oceanMat = createOceanMaterial(ISLAND_SPECS, preset);
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200, 72, 72), oceanMat);
  ocean.rotation.x = -Math.PI * 0.5;
  ocean.position.y = WATER_LEVEL;
  root.add(ocean);

  // Procedural islands
  for (const isl of ISLAND_SPECS) {
    root.add(buildIslandMesh(isl));
  }

  // Distant volcanic/mesa horizon islands (smooth multi-lobe silhouettes, zero raw pyramids!)
  const matFar = new THREE.MeshStandardMaterial({ color: '#6b9496', roughness: 0.95 });
  const moundGeom = new THREE.SphereGeometry(1, 14, 10);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.18;
    const d = 1320 + rng() * 340;
    const ig = new THREE.Group();
    ig.position.set(Math.cos(a) * d, -14, Math.sin(a) * d);
    const lobes = 2 + Math.floor(rng() * 2);
    for (let k = 0; k < lobes; k++) {
      const r = 115 + rng() * 110;
      const h = 48 + rng() * 68;
      const m = new THREE.Mesh(moundGeom, matFar);
      m.position.set((k - (lobes - 1) * 0.5) * 115, 0, (rng() - 0.5) * 60);
      m.scale.set(r, h, r * (0.7 + rng() * 0.35));
      ig.add(m);
    }
    root.add(ig);
  }

  root.add(buildFoliage(rng));
  const structures = buildBeaconBluffStructures();
  root.add(structures.group);
  root.add(buildSeaArch());

  const clouds = buildClouds(preset, rng);
  root.add(clouds.group);

  const ringSet = buildRings(sortie);
  root.add(ringSet.group);

  const dropSet = buildDropBarges(sortie);
  root.add(dropSet.group);

  const birdSet = buildSeabirds(rng);
  root.add(birdSet.group);

  scene.add(root);

  return {
    root,
    skyMat,
    oceanMat,
    cloudMat: clouds.matCloud,
    rings: ringSet.rings,
    drops: dropSet.drops,
    structures,
    birds: birdSet.birds,
    update(timeSec, sortieObj, activeRingIdx, glideslopeDeg) {
      skyMat.uniforms.uTime.value = timeSec;
      oceanMat.uniforms.uTime.value = timeSec;

      // Rotate lighthouse beam smoothly
      structures.beamPivot.rotation.y = timeSec * 0.72;

      // Align windsock with sortie wind direction & ripple
      const windRad = (sortieObj.windDirDeg * Math.PI) / 180;
      structures.windsockPivot.rotation.y = windRad + Math.sin(timeSec * 4.5) * 0.12;
      structures.fuelHalo.rotation.z = timeSec * 0.9;
      structures.boat.rotation.z = Math.sin(timeSec * 1.4) * 0.04;
      structures.boat.position.y = WATER_LEVEL + 0.8 + Math.sin(timeSec * 1.8) * 0.25;

      // Update PAPI 4-light glideslope (ideal = 3.2 deg)
      const whiteCount = clamp(Math.round((glideslopeDeg - 1.5) / 1.1), 0, 4);
      structures.papiLamps.forEach((lamp, i) => {
        lamp.material.color.set(i < whiteCount ? '#fff8df' : '#ff473a');
      });

      // Animate golden boost rings & color active vs cleared
      for (const r of ringSet.rings) {
        r.spinner.rotation.z = timeSec * (r.cleared ? 0.4 : 1.5);
        if (r.cleared) {
          r.outer.material.color.set('#56e095');
          r.outer.material.emissive.set('#229b5b');
          r.outer.material.emissiveIntensity = 0.25;
          r.inner.material.opacity = 0.14;
        } else if (r.index === activeRingIdx) {
          const pulse = 0.85 + Math.sin(timeSec * 5.0) * 0.22;
          r.outer.material.color.set('#ffe27a');
          r.outer.material.emissive.set('#ffa61f');
          r.outer.material.emissiveIntensity = 0.85 * pulse;
          r.inner.material.color.set('#fff3b0');
          r.inner.material.opacity = 0.48;
        } else {
          r.outer.material.color.set('#f2b43a');
          r.outer.material.emissive.set('#e08a18');
          r.outer.material.emissiveIntensity = 0.40;
          r.inner.material.opacity = 0.26;
        }
      }

      // Pulse remaining drop-barge halos
      for (const d of dropSet.drops) {
        d.beacon.material.color.set(d.hit ? '#56e095' : '#5ee6e8');
        d.beacon.scale.setScalar(d.hit ? 0.88 : 0.96 + Math.sin(timeSec * 3.8 + d.index) * 0.08);
      }

      // Flap & circle seabirds
      for (const b of birdSet.birds) {
        const a = timeSec * b.speed + b.phase;
        const bx = b.cx + Math.cos(a) * b.rad;
        const bz = b.cz + Math.sin(a) * b.rad;
        const by = b.alt + Math.sin(a * 2.0) * 3.0;
        b.group.position.set(bx, by, bz);
        b.group.rotation.y = -a;
        const flap = Math.sin(timeSec * 6.5 + b.phase * 3) * 0.42;
        b.lw.rotation.z = flap;
        b.rw.rotation.z = -flap;
      }
    },
    dispose() {
      scene.remove(root);
    },
  };
}
