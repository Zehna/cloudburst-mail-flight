/**
 * Procedural sunlit tropical archipelago builder for Cloudburst Mail (v5 PBR World Building).
 * Single source of truth: getTerrainHeight(x, z) and buildObstacleColliders() drive:
 * - World-space onBeforeCompile terrain shader (wet shoreline, horizontal cliff strata, drifting cloud shadows)
 * - Procedural PBR albedo + bump maps (terrain grain, cliff strata, stucco, terracotta tiles, timber, runway apron)
 * - 16 faceted limestone cliff crags + 360 instanced Ghibli crossed-blade grass tufts + multi-lobe broadleaf & 6-frond palms
 * - Grounded Beacon Bluff village (stone foundations, fences, shrubs, apron/taxiway, PAPI halos, Kelvin V-wake sailboats)
 * - 3-deck flat-bottom Henyey-Greenstein cumulus clouds & aerial perspective horizon islands
 */
import * as THREE from '../vendor/three.module.min.js';
import { FUEL_BUOY, ISLAND_SPECS, RUNWAY, SEA_ARCH, WATER_LEVEL } from './config.js';
import { clamp, createRng, fbm2D, lerp } from './random.js';
import {
  createApronTexture,
  createBargeTargetTexture,
  createCliffStrataTextures,
  createLighthouseTexture,
  createRunwayTexture,
  createSoftParticleTexture,
  createTerrainGrainTextures,
  createVillageTextures,
} from './textures.js';
import {
  createBeaconBeamMaterial,
  createCloudMaterial,
  createKelvinWakeMaterial,
  createOceanMaterial,
  createSkyDomeMaterial,
} from './shaders.js';

export function worldToRunwayLocal(x, z) {
  const dx = x - RUNWAY.x;
  const dz = z - RUNWAY.z;
  const c = Math.cos(RUNWAY.headingRad);
  const s = Math.sin(RUNWAY.headingRad);
  return { u: dx * c - dz * s, v: dx * s + dz * c };
}

export function runwayLocalToWorld(u, v) {
  const c = Math.cos(RUNWAY.headingRad);
  const s = Math.sin(RUNWAY.headingRad);
  return {
    x: RUNWAY.x + u * c + v * s,
    z: RUNWAY.z - u * s + v * c,
  };
}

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

export function getTerrainNormal(x, z) {
  const e = 2.5;
  const hL = getTerrainHeight(x - e, z);
  const hR = getTerrainHeight(x + e, z);
  const hD = getTerrainHeight(x, z - e);
  const hU = getTerrainHeight(x, z + e);
  const nx = hL - hR;
  const ny = 2 * e;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { nx: nx / len, ny: ny / len, nz: nz / len };
}

export function buildObstacleColliders() {
  const lh = runwayLocalToWorld(36, -RUNWAY.length * 0.34);
  const tw = runwayLocalToWorld(27, 12);
  const hg = runwayLocalToWorld(30, 46);
  const radio = runwayLocalToWorld(46, -24);
  const ac = Math.cos(SEA_ARCH.yaw);
  const as = Math.sin(SEA_ARCH.yaw);
  const archLeft = { x: SEA_ARCH.x - SEA_ARCH.spanRadius * ac, z: SEA_ARCH.z + SEA_ARCH.spanRadius * as };
  const archRight = { x: SEA_ARCH.x + SEA_ARCH.spanRadius * ac, z: SEA_ARCH.z - SEA_ARCH.spanRadius * as };

  return [
    { id: 'lighthouse', label: 'Beacon Lighthouse', kind: 'cylinder', x: lh.x, z: lh.z, yMin: RUNWAY.elevation - 2, yMax: RUNWAY.elevation + 48, radius: 7.2 },
    { id: 'tower', label: 'Control Tower', kind: 'cylinder', x: tw.x, z: tw.z, yMin: RUNWAY.elevation - 2, yMax: RUNWAY.elevation + 24, radius: 6.2 },
    { id: 'hangar', label: 'Seaplane Hangar', kind: 'cylinder', x: hg.x, z: hg.z, yMin: RUNWAY.elevation - 2, yMax: RUNWAY.elevation + 14.5, radius: 12.2 },
    { id: 'radio', label: 'Radio Beacon Mast', kind: 'cylinder', x: radio.x, z: radio.z, yMin: RUNWAY.elevation - 2, yMax: RUNWAY.elevation + 26, radius: 2.5 },
    { id: 'arch-left', label: 'Sea Arch Pillar', kind: 'cylinder', x: archLeft.x, z: archLeft.z, yMin: -4, yMax: 37, radius: SEA_ARCH.pillarRadius },
    { id: 'arch-right', label: 'Sea Arch Pillar', kind: 'cylinder', x: archRight.x, z: archRight.z, yMin: -4, yMax: 37, radius: SEA_ARCH.pillarRadius },
  ];
}

/**
 * Shared PBR Terrain Material with onBeforeCompile world-space sedimentary cliff strata,
 * wet shoreline darkening, mottled meadow grain, and slowly drifting soft cloud shadows!
 */
function createTerrainMaterial(terrainTex, cloudTimeUniform) {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: terrainTex.map,
    bumpMap: terrainTex.bumpMap,
    bumpScale: 0.72,
    roughness: 0.88,
    metalness: 0.02,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCloudTime = cloudTimeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vTerrainWPos;\nvarying vec3 vTerrainWNorm;`)
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 tWPos = modelMatrix * vec4(transformed, 1.0);
         vTerrainWPos = tWPos.xyz;
         vTerrainWNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uCloudTime;
         varying vec3 vTerrainWPos;
         varying vec3 vTerrainWNorm;
         float tHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
         float tNoise(vec2 p) {
           vec2 i = floor(p); vec2 f = fract(p); vec2 u = f*f*(3.0-2.0*f);
           return mix(mix(tHash(i), tHash(i+vec2(1.0,0.0)), u.x), mix(tHash(i+vec2(0.0,1.0)), tHash(i+vec2(1.0,1.0)), u.x), u.y);
         }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         // World-space triplanar sedimentary rock strata on steep cliffs (normal.y < 0.78)
         float cliffMask = smoothstep(0.82, 0.56, vTerrainWNorm.y) * smoothstep(1.5, 4.0, vTerrainWPos.y);
         float strata = sin(vTerrainWPos.y * 1.15 + tNoise(vTerrainWPos.xz * 0.05) * 4.5) * 0.5 + 0.5;
         float microRock = tNoise(vTerrainWPos.xz * 0.28 + vTerrainWPos.y * 0.32);
         vec3 rockCol = mix(vec3(0.42, 0.31, 0.24), vec3(0.76, 0.58, 0.40), strata * 0.72 + microRock * 0.28);
         diffuseColor.rgb = mix(diffuseColor.rgb, rockCol, cliffMask * 0.85);

         // Warm mottled grass meadow variation breaks up uniform hill surfaces
         float meadowVar = tNoise(vTerrainWPos.xz * 0.045) * 0.65 + tNoise(vTerrainWPos.xz * 0.16) * 0.35;
         float grassZone = smoothstep(3.5, 6.0, vTerrainWPos.y) * (1.0 - cliffMask);
         diffuseColor.rgb *= mix(1.0, 0.86 + meadowVar * 0.28, grassZone);

         // Wet sand darkening right along water tide line (y < 1.8)
         float wetMask = 1.0 - smoothstep(-0.2, 1.85, vTerrainWPos.y);
         diffuseColor.rgb *= mix(1.0, 0.72, wetMask);

         // Soft drifting cloud shadows cast across island hillsides for deep Ghibli relief
         vec2 cUv = vTerrainWPos.xz * 0.0055 + vec2(uCloudTime * 0.008, -uCloudTime * 0.005);
         float cMask = tNoise(cUv) * 0.65 + tNoise(cUv * 2.3 + 4.1) * 0.35;
         float cloudShade = smoothstep(0.56, 0.84, cMask);
         diffuseColor.rgb *= mix(1.0, 0.80, cloudShade * 0.75);`
      );
  };
  return mat;
}

function buildIslandMesh(isl, terrainMat) {
  const sizeX = isl.rx * 2.55;
  const sizeZ = isl.rz * 2.55;
  const seg = isl.plateau ? 74 : 50;
  const geom = new THREE.PlaneGeometry(sizeX, sizeZ, seg, seg);
  geom.rotateX(-Math.PI * 0.5);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();

  const cWetSand = new THREE.Color('#c9b084');
  const cBeach = new THREE.Color('#f4e2b0');
  const cGrassWarm = new THREE.Color('#63aa4c');
  const cGrassDeep = new THREE.Color('#428444');
  const cMossPeak = new THREE.Color('#77a24d');
  const cStrataA = new THREE.Color('#bf8354');
  const cStrataB = new THREE.Color('#7f6452');

  for (let i = 0; i < pos.count; i++) {
    const wx = isl.x + pos.getX(i);
    const wz = isl.z + pos.getZ(i);
    const wy = getTerrainHeight(wx, wz);
    pos.setXYZ(i, wx, wy, wz);

    const n = getTerrainNormal(wx, wz);
    const patch = fbm2D(wx * 0.025, wz * 0.025, 3, 19);

    if (wy < 2.2) {
      col.copy(cWetSand).lerp(cBeach, clamp((wy + 1.0) / 3.2, 0, 1));
    } else if (n.ny < 0.74) {
      const strataWave = Math.sin(wy * 0.85 + patch * 3.0) * 0.5 + 0.5;
      col.copy(cStrataB).lerp(cStrataA, strataWave);
    } else if (wy < 4.5) {
      col.copy(cBeach).lerp(cGrassWarm, clamp((wy - 2.2) / 2.3, 0, 1));
    } else {
      col.copy(cGrassDeep).lerp(cGrassWarm, patch);
      if (wy > 38) col.lerp(cMossPeak, clamp((wy - 38) / 28, 0, 1) * 0.7);
    }

    // Winding sandy dirt path from Harbor Pier up to Hangar apron
    if (isl.plateau && wy > 3.0) {
      const pathT = clamp((wx - (FUEL_BUOY.x + 42)) / 180, 0, 1);
      const pathZ = lerp(FUEL_BUOY.z + 10, RUNWAY.z + 52, pathT) + Math.sin(pathT * Math.PI * 2) * 14;
      const dPath = Math.abs(wz - pathZ);
      if (dPath < 5.8 && wx > FUEL_BUOY.x + 35 && wx < RUNWAY.x + 42) {
        const { u, v } = worldToRunwayLocal(wx, wz);
        if (Math.abs(u) > RUNWAY.width * 0.5 + 6 || Math.abs(v) > RUNWAY.length * 0.5 + 6) {
          col.lerp(cBeach, (1 - dPath / 5.8) * 0.7);
        }
      }
    }

    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();

  const mesh = new THREE.Mesh(geom, terrainMat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

/** Build crossed-blade stylized Ghibli grass tuft geometry with earth-blended base & bright sunlit tip. */
function createGrassTuftGeometry() {
  const positions = [];
  const colors = [];
  const indices = [];
  const cBase = new THREE.Color('#3b6e37');
  const cTip = new THREE.Color('#9cd65e');

  const blades = [
    { rot: 0.0, lean: 0.25, h: 1.8, w: 0.42 },
    { rot: 1.08, lean: 0.30, h: 2.1, w: 0.44 },
    { rot: 2.14, lean: 0.22, h: 1.6, w: 0.38 },
  ];
  let vOff = 0;
  for (const b of blades) {
    const c = Math.cos(b.rot);
    const s = Math.sin(b.rot);
    const hw = b.w * 0.5;
    // Triangle blade (base-left, base-right, tilted tip)
    positions.push(-hw * c, 0, -hw * s);
    positions.push(hw * c, 0, hw * s);
    positions.push(b.lean * s, b.h, -b.lean * c);
    colors.push(cBase.r, cBase.g, cBase.b, cBase.r, cBase.g, cBase.b, cTip.r, cTip.g, cTip.b);
    indices.push(vOff, vOff + 1, vOff + 2);
    vOff += 3;
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/** Build instanced 6-frond palms, asymmetric broadleaf canopies, 360+ grass tufts, & faceted cliff crags. */
function buildFoliageCragsAndGrass(rng, cliffMat, woodMat) {
  const group = new THREE.Group();
  const palmSpots = [];
  const broadleafSpots = [];
  const rockSpots = [];
  const grassSpots = [];

  for (const isl of ISLAND_SPECS) {
    const count = isl.plateau ? 78 : 48;
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 0.20 + rng() * 0.80;
      const x = isl.x + Math.cos(ang) * isl.rx * rad;
      const z = isl.z + Math.sin(ang) * isl.rz * rad;
      const y = getTerrainHeight(x, z);

      if (y > -1.2 && y < 3.6) {
        if (isl.plateau) {
          const { u, v } = worldToRunwayLocal(x, z);
          if (Math.abs(u) < 44 && v > 70) continue; // keep south approach glidepath clear of rocks
        }
        rockSpots.push({ x, y: Math.max(-0.5, y - 0.6), z, sx: 2.8 + rng() * 4.5, sy: 1.8 + rng() * 3.0, sz: 2.4 + rng() * 4.0, rot: rng() * Math.PI * 2 });
        continue;
      }
      if (y < 3.4) continue;
      const n = getTerrainNormal(x, z);
      if (n.ny < 0.72) {
        if (isl.plateau) {
          const { u, v } = worldToRunwayLocal(x, z);
          if (Math.abs(u) < 44 && v > 70) continue; // keep south approach glidepath clear of crags
        }
        rockSpots.push({ x, y: y - 1.2, z, sx: 4.5 + rng() * 5.8, sy: 4.0 + rng() * 5.2, sz: 4.2 + rng() * 5.0, rot: rng() * Math.PI * 2 });
        continue;
      }

      if (isl.plateau) {
        const { u, v } = worldToRunwayLocal(x, z);
        if (Math.abs(u) < RUNWAY.width * 0.5 + 34 && v > -RUNWAY.length * 0.5 - 28 && v < RUNWAY.length * 0.5 + 98) continue;
        const lhPos = runwayLocalToWorld(36, -RUNWAY.length * 0.34);
        if (Math.hypot(x - lhPos.x, z - lhPos.z) < 26) continue;
        if (x > -60 && x < 45 && z > -245 && z < -145) continue;
      }

      if (y < 20) palmSpots.push({ x, y, z, s: 0.85 + rng() * 0.55, rot: rng() * Math.PI * 2 });
      else broadleafSpots.push({ x, y, z, s: 0.85 + rng() * 0.68, rot: rng() * Math.PI * 2 });
    }
  }

  // Hand-placed dramatic cliff crags framing Beacon Bluff outer headland edges (keep RWY 35 approach corridor 100% clear!)
  const bluffCrags = [
    [-76, 110, 12, 11, 10], [-88, 62, 14, 13, 11], [-92, -32, 15, 14, 12],
    [82, 95, 13, 12, 11], [94, 18, 15, 13, 12], [78, -92, 14, 15, 12],
    [-48, -125, 13, 12, 11], [32, -135, 14, 13, 10], [64, -122, 11, 11, 10],
    [-72, 132, 11, 10, 9], [58, 132, 12, 10, 10],
  ];
  for (const [u, v, sx, sy, sz] of bluffCrags) {
    const wp = runwayLocalToWorld(u, v);
    const wy = getTerrainHeight(wp.x, wp.z);
    if (wy > -2 && wy < 29) {
      rockSpots.push({ x: wp.x, y: wy - 1.4, z: wp.z, sx, sy, sz, rot: rng() * Math.PI * 2 });
    }
  }

  // 360+ Instanced Ghibli grass tufts around RWY 35 shoulders, cottages, and lighthouse bluff
  for (let i = 0; i < 380; i++) {
    const u = (rng() - 0.5) * 180;
    const v = (rng() - 0.5) * 260;
    // Keep directly off the tarmac surface & apron
    if (Math.abs(u) < RUNWAY.width * 0.5 + 3.2 && Math.abs(v) < RUNWAY.length * 0.5 + 3) continue;
    if (u > 14 && u < 44 && v > 26 && v < 62) continue; // keep off hangar apron
    const wp = runwayLocalToWorld(u, v);
    const wy = getTerrainHeight(wp.x, wp.z);
    if (wy < 6 || wy > 36) continue;
    const n = getTerrainNormal(wp.x, wp.z);
    if (n.ny < 0.80) continue;
    grassSpots.push({ x: wp.x, y: wy - 0.12, z: wp.z, s: 0.75 + rng() * 0.85, rot: rng() * Math.PI * 2 });
  }

  const matFrond = new THREE.MeshStandardMaterial({ color: '#339648', roughness: 0.68, side: THREE.DoubleSide });
  const matLeafA = new THREE.MeshStandardMaterial({ color: '#479948', roughness: 0.78 });
  const matLeafB = new THREE.MeshStandardMaterial({ color: '#72ba4c', roughness: 0.74 });
  const matLeafC = new THREE.MeshStandardMaterial({ color: '#337640', roughness: 0.84 });
  const matLeafD = new THREE.MeshStandardMaterial({ color: '#58a84b', roughness: 0.76 });

  const dummy = new THREE.Object3D();
  const fDummy = new THREE.Object3D();

  // ── 6-frond arched coconut palms ──
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.45, 3.2, 0.2),
    new THREE.Vector3(1.15, 6.8, 0.45),
    new THREE.Vector3(1.65, 9.6, 0.55),
  ]);
  const trunkGeom = new THREE.TubeGeometry(trunkCurve, 8, 0.35, 6, false);
  const trunks = new THREE.InstancedMesh(trunkGeom, woodMat, Math.max(1, palmSpots.length));
  trunks.castShadow = true;

  const frondBlade = new THREE.PlaneGeometry(1.1, 4.8, 1, 4);
  const fPos = frondBlade.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const fy = fPos.getY(i) + 2.4;
    const t = fy / 4.8;
    const fx = fPos.getX(i) * (1 - t * 0.72);
    const fz = Math.sin(t * Math.PI) * 1.1 - t * t * 2.1;
    fPos.setXYZ(i, fx, fz, fy);
  }
  frondBlade.computeVertexNormals();
  const fronds = [];
  for (let b = 0; b < 6; b++) {
    const m = new THREE.InstancedMesh(frondBlade, matFrond, Math.max(1, palmSpots.length));
    m.castShadow = true;
    fronds.push(m);
  }

  palmSpots.forEach((p, idx) => {
    dummy.position.set(p.x, p.y - 0.35, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.setScalar(p.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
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
  if (palmSpots.length > 0) group.add(trunks, ...fronds);

  // ── Asymmetric 4-Cluster Sunlit Broadleaf Tropical Trees ──
  if (broadleafSpots.length > 0) {
    const bTrunkG = new THREE.CylinderGeometry(0.32, 0.58, 5.4, 6);
    bTrunkG.translate(0, 2.7, 0);
    const puffG = new THREE.IcosahedronGeometry(1, 1);

    const bTrunks = new THREE.InstancedMesh(bTrunkG, woodMat, broadleafSpots.length);
    const bCan1 = new THREE.InstancedMesh(puffG, matLeafA, broadleafSpots.length);
    const bCan2 = new THREE.InstancedMesh(puffG, matLeafB, broadleafSpots.length);
    const bCan3 = new THREE.InstancedMesh(puffG, matLeafC, broadleafSpots.length);
    const bCan4 = new THREE.InstancedMesh(puffG, matLeafD, broadleafSpots.length);
    bCan1.castShadow = true;
    bCan2.castShadow = true;

    broadleafSpots.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.45, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      bTrunks.setMatrixAt(idx, dummy.matrix);

      const c = Math.cos(p.rot);
      const s = Math.sin(p.rot);
      fDummy.position.set(p.x, p.y + 6.4 * p.s, p.z);
      fDummy.rotation.set(0.12, p.rot, 0.08);
      fDummy.scale.set(4.1 * p.s, 2.9 * p.s, 3.7 * p.s);
      fDummy.updateMatrix();
      bCan1.setMatrixAt(idx, fDummy.matrix);

      fDummy.position.set(p.x + c * 2.1 * p.s, p.y + 8.1 * p.s, p.z + s * 2.1 * p.s);
      fDummy.scale.set(2.9 * p.s, 2.3 * p.s, 2.8 * p.s);
      fDummy.updateMatrix();
      bCan2.setMatrixAt(idx, fDummy.matrix);

      fDummy.position.set(p.x - c * 2.2 * p.s, p.y + 5.3 * p.s, p.z - s * 1.9 * p.s);
      fDummy.scale.set(3.2 * p.s, 2.2 * p.s, 2.9 * p.s);
      fDummy.updateMatrix();
      bCan3.setMatrixAt(idx, fDummy.matrix);

      fDummy.position.set(p.x - s * 1.9 * p.s, p.y + 6.9 * p.s, p.z + c * 1.8 * p.s);
      fDummy.scale.set(2.7 * p.s, 2.1 * p.s, 2.6 * p.s);
      fDummy.updateMatrix();
      bCan4.setMatrixAt(idx, fDummy.matrix);
    });
    group.add(bTrunks, bCan1, bCan2, bCan3, bCan4);
  }

  // ── Instanced Faceted Stratified Cliff Crags & Shoreline Boulders ──
  if (rockSpots.length > 0) {
    const rockG = new THREE.DodecahedronGeometry(1, 0);
    const rocks = new THREE.InstancedMesh(rockG, cliffMat, rockSpots.length);
    rocks.receiveShadow = true;
    rocks.castShadow = true;
    rockSpots.forEach((r, idx) => {
      dummy.position.set(r.x, r.y, r.z);
      dummy.rotation.set(r.rot * 0.35, r.rot, r.rot * 0.25);
      dummy.scale.set(r.sx, r.sy, r.sz);
      dummy.updateMatrix();
      rocks.setMatrixAt(idx, dummy.matrix);
    });
    group.add(rocks);
  }

  // ── 360+ Instanced Ghibli Crossed-Blade Grass Tufts ──
  if (grassSpots.length > 0) {
    const tuftGeom = createGrassTuftGeometry();
    const tuftMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const grassMesh = new THREE.InstancedMesh(tuftGeom, tuftMat, grassSpots.length);
    grassMesh.receiveShadow = true;
    grassSpots.forEach((g, idx) => {
      dummy.position.set(g.x, g.y, g.z);
      dummy.rotation.set(0, g.rot, 0);
      dummy.scale.setScalar(g.s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(idx, dummy.matrix);
    });
    group.add(grassMesh);
  }

  return group;
}

/** Build a grounded coastal cottage with stone foundation, stucco plaster, ribbed tile roof, shutters & perimeter shrubs. */
function createCottageMesh(scale, mats) {
  const g = new THREE.Group();

  // Stone masonry foundation plinth so cottage never floats on hillside slopes!
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.6, 2.8, 8.8), mats.cliff);
  plinth.position.y = 0.2;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  const wall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.2, 7.6), mats.stucco);
  wall.position.y = 3.8;
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.5, 3.7, 4), mats.roof);
  roof.rotation.y = Math.PI * 0.25;
  roof.scale.set(1.14, 1.0, 0.94);
  roof.position.y = 8.1;
  roof.castShadow = true;
  g.add(roof);

  // Warm glowing cottage windows & timber door
  const winMat = new THREE.MeshBasicMaterial({ color: '#ffe39e' });
  for (const wx of [-2.4, 2.4]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.7), winMat);
    w.position.set(wx, 4.1, 3.85);
    g.add(w);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.2), mats.wood);
  door.position.set(0, 2.7, 3.85);
  g.add(door);

  // Grounding perimeter shrubs & short wooden fence rail
  const bushMat = new THREE.MeshStandardMaterial({ color: '#3e8442', roughness: 0.85 });
  const bushG = new THREE.IcosahedronGeometry(1.35, 1);
  for (const [bx, bz] of [[-5.4, 3.4], [5.4, 2.8], [-4.8, -3.9], [4.9, -3.4]]) {
    const b = new THREE.Mesh(bushG, bushMat);
    b.position.set(bx, 1.4, bz);
    b.scale.set(1.1, 0.85, 1.0);
    g.add(b);
  }
  const fence = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.55, 0.25), mats.wood);
  fence.position.set(0, 1.7, 5.2);
  g.add(fence);

  g.scale.setScalar(scale);
  return g;
}

/** Build Beacon Bluff airstrip, apron/taxiway, lighthouse, tower, hangar, village, dressed pier & Kelvin sailboats. */
function buildBeaconBluffStructures(mats) {
  const group = new THREE.Group();
  const rwGroup = new THREE.Group();
  rwGroup.position.set(RUNWAY.x, RUNWAY.elevation, RUNWAY.z);
  rwGroup.rotation.y = RUNWAY.headingRad;

  // Textured runway strip
  const rwMat = new THREE.MeshStandardMaterial({
    map: createRunwayTexture(),
    roughness: 0.88,
    metalness: 0.03,
  });
  const rwMesh = new THREE.Mesh(new THREE.PlaneGeometry(RUNWAY.width, RUNWAY.length), rwMat);
  rwMesh.rotation.x = -Math.PI * 0.5;
  rwMesh.receiveShadow = true;
  rwGroup.add(rwMesh);

  // Textured Hangar Apron & Taxiway connecting Hangar cleanly to RWY 35!
  const apronMat = new THREE.MeshStandardMaterial({
    map: createApronTexture(),
    roughness: 0.90,
    metalness: 0.02,
  });
  const apronMesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), apronMat);
  apronMesh.rotation.x = -Math.PI * 0.5;
  apronMesh.position.set(27, -0.02, 46);
  apronMesh.receiveShadow = true;
  rwGroup.add(apronMesh);

  // Taxiway shoulder strip bridging apron to runway edge
  const taxiMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), apronMat);
  taxiMesh.rotation.x = -Math.PI * 0.5;
  taxiMesh.position.set(12, -0.03, 46);
  taxiMesh.receiveShadow = true;
  rwGroup.add(taxiMesh);

  // Emissive soft glow halo sprite material for PAPI & runway threshold beacons
  const glowTex = createSoftParticleTexture();
  const haloGeom = new THREE.PlaneGeometry(4.4, 4.4);
  const haloSprites = [];

  const matBulbW = new THREE.MeshBasicMaterial({ color: '#fff3d4' });
  const matBulbG = new THREE.MeshBasicMaterial({ color: '#4ff59a' });
  const bulbGeom = new THREE.SphereGeometry(0.62, 8, 8);
  for (let i = -5; i <= 5; i++) {
    const zPos = (i / 5) * (RUNWAY.length * 0.46);
    const isThresh = Math.abs(i) === 5;
    for (const side of [-1, 1]) {
      const bx = side * (RUNWAY.width * 0.5 + 1.4);
      const bulb = new THREE.Mesh(bulbGeom, isThresh ? matBulbG : matBulbW);
      bulb.position.set(bx, 0.75, zPos);
      rwGroup.add(bulb);
      if (isThresh) {
        const halo = new THREE.Mesh(
          haloGeom,
          new THREE.MeshBasicMaterial({ map: glowTex, color: '#58ffaa', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        halo.position.set(bx, 0.95, zPos);
        rwGroup.add(halo);
        haloSprites.push(halo);
      }
    }
  }

  // PAPI 4-light Glideslope array with soft additive light halos
  const papiLamps = [];
  const papiHalos = [];
  for (let i = 0; i < 4; i++) {
    const px = -RUNWAY.width * 0.5 - 6.5 - i * 2.8;
    const pz = RUNWAY.length * 0.34;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 1.0, 1.3),
      new THREE.MeshStandardMaterial({ color: '#262d36', roughness: 0.55, metalness: 0.35 })
    );
    box.position.set(px, 0.7, pz);
    rwGroup.add(box);
    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 8, 8),
      new THREE.MeshBasicMaterial({ color: i < 2 ? '#fff8df' : '#ff473a' })
    );
    lens.position.set(px, 0.9, pz + 0.65);
    rwGroup.add(lens);
    papiLamps.push(lens);

    const pHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({ map: glowTex, color: i < 2 ? '#fff2c2' : '#ff5040', transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pHalo.position.set(px, 1.0, pz + 0.85);
    rwGroup.add(pHalo);
    papiHalos.push(pHalo);
    haloSprites.push(pHalo);
  }

  // Red-and-cream striped coastal Lighthouse with stone plinth & metallic cupola
  const lhGroup = new THREE.Group();
  lhGroup.position.set(36, 0, -RUNWAY.length * 0.34);
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 11.2, 5.2, 16), mats.cliff);
  lhBase.position.y = 1.6;
  lhBase.castShadow = true;
  lhBase.receiveShadow = true;
  lhGroup.add(lhBase);

  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 6.8, 34, 18),
    new THREE.MeshStandardMaterial({ map: createLighthouseTexture(), bumpMap: mats.stucco.bumpMap, bumpScale: 0.28, roughness: 0.58 })
  );
  lhTower.position.y = 20.5;
  lhTower.castShadow = true;
  lhGroup.add(lhTower);

  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(6.0, 5.8, 1.2, 18),
    new THREE.MeshStandardMaterial({ color: '#2b3644', roughness: 0.35, metalness: 0.68 })
  );
  deck.position.y = 38.0;
  lhGroup.add(deck);

  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(3.7, 3.7, 5.2, 14),
    new THREE.MeshBasicMaterial({ color: '#ffe59c' })
  );
  lantern.position.y = 41.2;
  lhGroup.add(lantern);

  const dome = new THREE.Mesh(
    new THREE.ConeGeometry(4.8, 4.4, 14),
    new THREE.MeshStandardMaterial({ color: '#c83929', roughness: 0.32, metalness: 0.45 })
  );
  dome.position.y = 45.8;
  lhGroup.add(dome);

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

  // Control Tower & Grounded Open-front Seaplane Hangar (with IBL reflective glass & metallic teal roof!)
  const matRoofTeal = new THREE.MeshStandardMaterial({ color: '#2b7d80', bumpMap: mats.roof.bumpMap, bumpScale: 0.2, roughness: 0.38, metalness: 0.42 });

  const tower = new THREE.Group();
  tower.position.set(27, 0, 12);
  const tBase = new THREE.Mesh(new THREE.BoxGeometry(8.6, 2.2, 8.6), mats.cliff);
  tBase.position.y = 0.6;
  tower.add(tBase);
  const tStem = new THREE.Mesh(new THREE.BoxGeometry(7.2, 15.5, 7.2), mats.stucco);
  tStem.position.y = 8.0;
  tStem.castShadow = true;
  tStem.receiveShadow = true;
  tower.add(tStem);
  const tCab = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 4.2, 9.6),
    new THREE.MeshStandardMaterial({ color: '#79d0ea', roughness: 0.14, metalness: 0.72, emissive: '#ffce7a', emissiveIntensity: 0.25 })
  );
  tCab.position.y = 17.6;
  tower.add(tCab);
  const tRoof = new THREE.Mesh(new THREE.ConeGeometry(7.8, 3.6, 4), matRoofTeal);
  tRoof.rotation.y = Math.PI * 0.25;
  tRoof.position.y = 21.5;
  tower.add(tRoof);
  rwGroup.add(tower);

  const hangar = new THREE.Group();
  hangar.position.set(30, 0, 46);
  const hBody = new THREE.Mesh(new THREE.BoxGeometry(20, 9.5, 22), mats.stucco);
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

  // Red-and-white Radio Beacon Mast with blinking obstruction lamp
  const radioGroup = new THREE.Group();
  radioGroup.position.set(46, 0, -24);
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65 - i * 0.12, 0.85 - i * 0.12, 6.2, 6),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#d83f2b' : '#f6efe0', roughness: 0.45, metalness: 0.32 })
    );
    seg.position.y = 3.1 + i * 6.2;
    radioGroup.add(seg);
  }
  const radioLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#ff3b30' })
  );
  radioLamp.position.y = 25.5;
  radioGroup.add(radioLamp);
  rwGroup.add(radioGroup);

  // Animated orange-and-white striped Windsock
  const wsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 12, 8), mats.wood);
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

  // ── Beacon Bluff Grounded Coastal Village (5 Terracotta-Tile Cottages!) ──
  const cottageSpecs = [
    { u: -44, v: 62, rot: 0.35, s: 1.05 },
    { u: -56, v: 42, rot: 0.82, s: 0.92 },
    { u: -48, v: 18, rot: 0.15, s: 1.00 },
    { u: 56, v: 26, rot: -0.9, s: 0.95 },
    { u: 52, v: -6, rot: -1.35, s: 1.08 },
  ];
  for (const cs of cottageSpecs) {
    const wp = runwayLocalToWorld(cs.u, cs.v);
    const wy = getTerrainHeight(wp.x, wp.z);
    if (wy > 6) {
      const c = createCottageMesh(cs.s, mats);
      c.position.set(wp.x, wy - 0.8, wp.z);
      c.rotation.y = cs.rot;
      group.add(c);
    }
  }

  // ── Dressed Weathered-Timber Harbor Pier with Cargo Crates & Fuel Barrels ──
  const pierGroup = new THREE.Group();
  pierGroup.position.set(FUEL_BUOY.x + 28, WATER_LEVEL + 1.4, FUEL_BUOY.z);
  const deckMesh = new THREE.Mesh(new THREE.BoxGeometry(38, 1.1, 8.2), mats.wood);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  pierGroup.add(deckMesh);
  for (let px = -15; px <= 15; px += 7.5) {
    for (const pz of [-3.4, 3.4]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 5.5, 8), mats.wood);
      piling.position.set(px, -2.0, pz);
      pierGroup.add(piling);
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.1, 8), mats.wood);
      bollard.position.set(px, 1.0, pz);
      pierGroup.add(bollard);
    }
  }
  const matBarrel = new THREE.MeshStandardMaterial({ color: '#df4532', roughness: 0.34, metalness: 0.45 });
  for (const [cx, cy, cz, cs] of [[-11, 1.4, -1.5, 1.8], [-9, 1.4, -1.7, 1.5], [-10, 3.0, -1.6, 1.35], [8, 1.4, 1.6, 1.9]]) {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(cs, cs, cs), mats.wood);
    cr.position.set(cx, cy, cz);
    cr.castShadow = true;
    pierGroup.add(cr);
  }
  for (const [bx, bz] of [[-4, 2.0], [-2.2, 2.3], [12, -1.8]]) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.9, 10), matBarrel);
    br.position.set(bx, 1.5, bz);
    pierGroup.add(br);
  }
  group.add(pierGroup);

  // Floating Fuel Station Buoy
  const fuelGroup = new THREE.Group();
  fuelGroup.position.set(FUEL_BUOY.x, WATER_LEVEL + 1.5, FUEL_BUOY.z);
  const buoyHull = new THREE.Mesh(
    new THREE.CylinderGeometry(6.8, 7.4, 2.2, 16),
    new THREE.MeshStandardMaterial({ color: '#e6b13c', roughness: 0.38, metalness: 0.32 })
  );
  fuelGroup.add(buoyHull);
  const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 6.2, 14), matBarrel);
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

  // ── 3 Animated Coastal Sailboats with Analytical Kelvin V-Wakes ──
  const wakeMat = createKelvinWakeMaterial();
  const wakeGeom = new THREE.PlaneGeometry(26, 60, 1, 1);
  wakeGeom.rotateX(-Math.PI * 0.5);
  wakeGeom.translate(0, 0, 34);

  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(0, 11.2);
  sailShape.lineTo(6.2, 1.4);
  sailShape.closePath();
  const sailGeom = new THREE.ShapeGeometry(sailShape);

  const boatRoutes = [
    { cx: 55, cz: 30, rx: 115, rz: 95, speed: 0.14, phase: 0.4, hullCol: '#f7f1e3', sailCol: '#fff8ea' },
    { cx: -120, cz: -140, rx: 68, rz: 74, speed: -0.17, phase: 2.1, hullCol: '#d94834', sailCol: '#fff4da' },
    { cx: 265, cz: -165, rx: 90, rz: 105, speed: 0.12, phase: 4.3, hullCol: '#24587e', sailCol: '#fffaee' },
  ];
  const sailboats = [];
  for (const r of boatRoutes) {
    const b = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.0, 11.0),
      new THREE.MeshStandardMaterial({ color: r.hullCol, roughness: 0.38, metalness: 0.14 })
    );
    hull.castShadow = true;
    b.add(hull);
    const prow = new THREE.Mesh(
      new THREE.ConeGeometry(2.15, 3.6, 4),
      new THREE.MeshStandardMaterial({ color: r.hullCol, roughness: 0.38, metalness: 0.14 })
    );
    prow.rotation.set(-Math.PI * 0.5, Math.PI * 0.25, 0);
    prow.position.z = -7.2;
    b.add(prow);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 12.6, 8), mats.wood);
    mast.position.y = 6.4;
    b.add(mast);
    const sail = new THREE.Mesh(
      sailGeom,
      new THREE.MeshStandardMaterial({ color: r.sailCol, side: THREE.DoubleSide, roughness: 0.72 })
    );
    sail.position.set(0.15, 1.5, 0);
    sail.rotation.y = Math.PI * 0.5;
    b.add(sail);
    const wake = new THREE.Mesh(wakeGeom, wakeMat);
    wake.position.y = -0.35;
    b.add(wake);
    group.add(b);
    sailboats.push({ group: b, route: r });
  }

  return { group, beamPivot, windsockPivot, papiLamps, papiHalos, haloSprites, fuelHalo, radioLamp, sailboats, wakeMat };
}

/** Build textured stratified-rock Sea Arch at SEA_ARCH coordinates. */
function buildSeaArch(cliffMat) {
  const group = new THREE.Group();
  group.position.set(SEA_ARCH.x, 0, SEA_ARCH.z);
  group.rotation.y = SEA_ARCH.yaw;
  const matMoss = new THREE.MeshStandardMaterial({ color: '#4d9447', roughness: 0.86 });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(SEA_ARCH.spanRadius, 8.6, 12, 28, Math.PI), cliffMat);
  arch.position.y = -3;
  arch.castShadow = true;
  arch.receiveShadow = true;
  group.add(arch);

  const rockG = new THREE.DodecahedronGeometry(1, 1);
  for (const [rx, ry, rz, sx, sy, sz, isTop] of [
    [-SEA_ARCH.spanRadius, 6, 0, 14, 15, 13, false],
    [SEA_ARCH.spanRadius, 6, 0, 14, 15, 13, false],
    [-16, 31, 0, 15, 6, 11, true],
    [0, 34, 0, 16, 7, 12, true],
    [16, 31, 0, 15, 6, 11, true],
  ]) {
    const m = new THREE.Mesh(rockG, isTop ? matMoss : cliffMat);
    m.position.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

function buildClouds(preset, rng) {
  const group = new THREE.Group();
  const matCloud = createCloudMaterial(preset);
  const puffGeom = new THREE.IcosahedronGeometry(1, 2);
  const cloudCenters = [];

  const decks = [
    { dist: 460, alt: 138, spread: 24, count: 9, scale: 0.85 },
    { dist: 840, alt: 235, spread: 38, count: 10, scale: 1.15 },
    { dist: 1240, alt: 305, spread: 44, count: 9, scale: 1.38 },
  ];
  for (const r of decks) {
    for (let i = 0; i < r.count; i++) {
      const a = (i / r.count) * Math.PI * 2 + (rng() - 0.5) * 0.34;
      const d = r.dist + (rng() - 0.5) * 150;
      const cx = Math.cos(a) * d;
      const cy = r.alt + (rng() - 0.5) * r.spread;
      const cz = Math.sin(a) * d;
      const cluster = new THREE.Group();
      cluster.position.set(cx, cy, cz);
      const puffs = 5 + Math.floor(rng() * 3);
      for (let p = 0; p < puffs; p++) {
        const isCenter = p === 0;
        const sx = (isCenter ? 38 : 24 + rng() * 24) * r.scale;
        const sy = (isCenter ? 24 : 14 + rng() * 14) * r.scale;
        const sz = (isCenter ? 34 : 22 + rng() * 22) * r.scale;
        const puff = new THREE.Mesh(puffGeom, matCloud);
        puff.position.set(
          isCenter ? 0 : (rng() - 0.5) * 62 * r.scale,
          isCenter ? 4 * r.scale : rng() * 6 * r.scale,
          isCenter ? 0 : (rng() - 0.5) * 48 * r.scale
        );
        puff.scale.set(sx, sy, sz);
        cluster.add(puff);
      }
      group.add(cluster);
      cloudCenters.push({ x: cx, y: cy + 8 * r.scale, z: cz, r: 52 * r.scale });
    }
  }
  return { group, matCloud, cloudCenters };
}

function buildRings(sortie) {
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
    roughness: 0.22,
    metalness: 0.88,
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

function buildDropBarges(sortie, woodMat) {
  const group = new THREE.Group();
  const drops = [];
  if (!sortie.dropTargets || sortie.dropTargets.length === 0) return { group, drops };

  const targetTex = createBargeTargetTexture();
  const matDeck = new THREE.MeshStandardMaterial({ map: targetTex, roughness: 0.72 });

  sortie.dropTargets.forEach((d, idx) => {
    const g = new THREE.Group();
    g.position.set(d.x, WATER_LEVEL + 1.2, d.z);
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(14, 15, 2.4, 20), woodMat);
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

export function buildWorld(scene, preset, sortie, seed = 1) {
  const rng = createRng(seed * 7919 + sortie.id * 97 + 13);
  const root = new THREE.Group();

  // Shared PBR material kit (zero duplicate texture uploads!)
  const terrainTex = createTerrainGrainTextures();
  const cliffTex = createCliffStrataTextures();
  const villageTex = createVillageTextures();
  const cloudTimeUniform = { value: 0 };

  const terrainMat = createTerrainMaterial(terrainTex, cloudTimeUniform);
  const mats = {
    cliff: new THREE.MeshStandardMaterial({
      map: cliffTex.map,
      bumpMap: cliffTex.bumpMap,
      bumpScale: 0.85,
      roughness: 0.92,
      metalness: 0.04,
    }),
    stucco: new THREE.MeshStandardMaterial({
      map: villageTex.stuccoMap,
      bumpMap: villageTex.stuccoBump,
      bumpScale: 0.25,
      roughness: 0.84,
      metalness: 0.02,
    }),
    roof: new THREE.MeshStandardMaterial({
      map: villageTex.roofMap,
      bumpMap: villageTex.roofBump,
      bumpScale: 0.45,
      roughness: 0.68,
      metalness: 0.06,
    }),
    wood: new THREE.MeshStandardMaterial({
      map: villageTex.woodMap,
      bumpMap: villageTex.woodBump,
      bumpScale: 0.35,
      roughness: 0.82,
      metalness: 0.04,
    }),
  };

  const skyMat = createSkyDomeMaterial(preset);
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(2800, 32, 20), skyMat);
  root.add(skyDome);

  const oceanMat = createOceanMaterial(ISLAND_SPECS, preset);
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200, 72, 72), oceanMat);
  ocean.rotation.x = -Math.PI * 0.5;
  ocean.position.y = WATER_LEVEL;
  root.add(ocean);

  for (const isl of ISLAND_SPECS) {
    root.add(buildIslandMesh(isl, terrainMat));
  }

  // Horizon silhouette islands tinted smoothly toward aerial perspective haze
  const farColor = new THREE.Color('#6b9496').lerp(new THREE.Color(preset.fogColor), 0.35);
  const matFar = new THREE.MeshStandardMaterial({ color: farColor, roughness: 0.96 });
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

  root.add(buildFoliageCragsAndGrass(rng, mats.cliff, mats.wood));
  const structures = buildBeaconBluffStructures(mats);
  root.add(structures.group);
  root.add(buildSeaArch(mats.cliff));

  const clouds = buildClouds(preset, rng);
  root.add(clouds.group);

  const ringSet = buildRings(sortie);
  root.add(ringSet.group);

  const dropSet = buildDropBarges(sortie, mats.wood);
  root.add(dropSet.group);

  const birdSet = buildSeabirds(rng);
  root.add(birdSet.group);

  const colliders = buildObstacleColliders();
  scene.add(root);

  return {
    root,
    skyMat,
    oceanMat,
    cloudMat: clouds.matCloud,
    cloudCenters: clouds.cloudCenters,
    colliders,
    rings: ringSet.rings,
    drops: dropSet.drops,
    structures,
    birds: birdSet.birds,
    update(timeSec, sortieObj, activeRingIdx, glideslopeDeg, camera) {
      skyMat.uniforms.uTime.value = timeSec;
      oceanMat.uniforms.uTime.value = timeSec;
      structures.wakeMat.uniforms.uTime.value = timeSec;
      cloudTimeUniform.value = timeSec;

      structures.beamPivot.rotation.y = timeSec * 0.72;
      const windRad = (sortieObj.windDirDeg * Math.PI) / 180;
      structures.windsockPivot.rotation.y = windRad + Math.sin(timeSec * 4.5) * 0.12;
      structures.fuelHalo.rotation.z = timeSec * 0.9;

      const blink = Math.sin(timeSec * 4.4) > 0.1;
      structures.radioLamp.material.color.set(blink ? '#ff3b30' : '#4a1410');

      for (const sb of structures.sailboats) {
        const r = sb.route;
        const a = timeSec * r.speed + r.phase;
        const bx = r.cx + Math.cos(a) * r.rx;
        const bz = r.cz + Math.sin(a) * r.rz;
        const vx = -Math.sin(a) * r.rx * r.speed;
        const vz = Math.cos(a) * r.rz * r.speed;
        sb.group.position.set(bx, WATER_LEVEL + 0.8 + Math.sin(timeSec * 1.9 + r.phase) * 0.2, bz);
        sb.group.rotation.y = Math.atan2(-vx, -vz);
        sb.group.rotation.z = Math.sin(timeSec * 1.5 + r.phase) * 0.05;
      }

      // Live PAPI 4-light glideslope + synchronized emissive halo sprites
      const whiteCount = clamp(Math.round((glideslopeDeg - 1.5) / 1.1), 0, 4);
      structures.papiLamps.forEach((lamp, i) => {
        const isW = i < whiteCount;
        lamp.material.color.set(isW ? '#fff8df' : '#ff473a');
        structures.papiHalos[i].material.color.set(isW ? '#fff2c2' : '#ff5040');
      });
      if (camera) {
        for (const hs of structures.haloSprites) hs.quaternion.copy(camera.quaternion);
      }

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

      for (const d of dropSet.drops) {
        d.beacon.material.color.set(d.hit ? '#56e095' : '#5ee6e8');
        d.beacon.scale.setScalar(d.hit ? 0.88 : 0.96 + Math.sin(timeSec * 3.8 + d.index) * 0.08);
      }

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
