/**
 * Sunlit Tropical Archipelago World Builder for Cloudburst Mail (v6).
 * Eliminates smooth "bowl" islands using domain-warped coastlines, quantized volcanic cliff
 * terracing, carved lagoon coves, jagged volcanic horizon peaks, matte faceted foliage,
 * clumped low grass around landmarks, and focused golden wind-ring readability.
 */
import * as THREE from '../vendor/three.module.min.js';
import { FUEL_BUOY, ISLAND_SPECS, RUNWAY, SEA_ARCH, WATER_LEVEL } from './config.js';
import { clamp, createRng, fbm2D, lerp } from './random.js';
import {
  createApronTexture,
  createParisCobbleTextures,
  createRunwayTextures,
  createSoftParticleTexture,
  createTerrainGrainTextures,
} from './textures.js';
import {
  createAmbientParticles,
  createCloudMaterial,
  createKelvinWakeMaterial,
  createOceanMaterial,
  createSkyDomeMaterial,
} from './shaders.js';
import {
  buildCoastalLighthouseAsset,
  buildControlTowerAsset,
  buildCurvedPalmBatch,
  buildDropBargesAsset,
  buildFacetedBroadleafBatch,
  buildHarborPierAndFuelBuoyAsset,
  buildLowClumpedGrassBatch,
  buildSailboatAsset,
  buildSeaplaneHangarAsset,
  buildStiltCoralBungalowAsset,
  createSharedPbrMaterials,
  buildTerracedSeaArchAsset,
  buildTerracottaCottageAsset,
  buildWindBoostRingAsset,
} from './assets.js';
import { createJigsawWorldStreamer } from './catalog.js';
import {
  buildCliffWaterfallAndMist,
  buildCoastalWindmill,
  buildHarborCraneAndMarket,
  buildJumpingDolphinPod,
  buildSeagullFlock,
  buildVolcanoPeakAndSmoke,
} from './living.js';
import { createInstancedPropBatch } from './optimizer.js';
import { buildJapanBayWorld } from './maps/japan.js';
import { buildParisSeineWorld } from './maps/paris.js';
import { buildMetropolisFjordWorld } from './maps/fjord.js';

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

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

let activeMapId = 'tropics';

export function setActiveMapId(mapId) {
  activeMapId = mapId || 'tropics';
}

export function getActiveMapId() {
  return activeMapId;
}

/**
 * Single-source-of-truth terrain height branched cleanly by active World Map so every theater
 * has its own authentic geography (Tropics Archipelago, Japan Bay, Continental Paris Seine,
 * and U-shaped Glaciated Alpine Fjord) — ZERO shared template islands!
 */
export function getTerrainHeight(x, z, mapOverride = null) {
  const mode = mapOverride || activeMapId;
  const { u, v } = worldToRunwayLocal(x, z);

  // ── MAP 02: JAPAN BAY & KYOTO COAST (Suruga Bay + Crescent Kyoto Peninsula + Outer Shrine Isle) ──
  if (mode === 'japan') {
    let h = -6.5;
    const warp = (fbm2D(x * 0.0045 + 3.2, z * 0.0045 - 6.1, 3, 71) - 0.5) * 42;
    // Main Kyoto Crescent Peninsula (v <= 108; open calm bay on South v > 108 for Floating O-Torii!)
    const penDistU = Math.max(0, Math.abs(u + 15) - (132 + warp * 0.55));
    const penDistV = v > 106 ? (v - 106) : Math.max(0, (-275 - v));
    const penR = Math.hypot(penDistU, penDistV);
    if (penR < 58) {
      const cliff = 1 - smoothstep(0, 52, penR);
      const hill = fbm2D(x * 0.007, z * 0.007, 3, 91);
      // Terraced Kyoto hills rise gently behind the bay in NW & NE, stay flat across harbor runway & Machiya terrace
      const backLift = smoothstep(-35, -165, v) * 26 + smoothstep(62, 128, Math.abs(u)) * 12;
      let ph = lerp(-6.5, RUNWAY.elevation + backLift * (0.6 + hill * 0.6), smoothstep(0.05, 0.36, cliff));
      // Engineer flat RWY 35 + Higashiyama Machiya terrace + Pagoda stone terrace
      if (Math.abs(u) < 92 && v > -135 && v < 102) {
        const flatMask = (1 - smoothstep(72, 92, Math.abs(u))) * (1 - smoothstep(88, 102, v)) * (1 - smoothstep(-115, -135, v));
        ph = lerp(ph, RUNWAY.elevation - 0.16, flatMask);
      }
      if (ph > h) h = ph;
    }

    // Outer Eastern Volcanic Shrine Island (u in [+325, +545]) anchoring East end of Red Bay Suspension Bridge!
    const eastU = (u - 435) / 115;
    const eastV = (v - 40) / 145;
    const eastR = Math.hypot(eastU, eastV) + (fbm2D(x * 0.006, z * 0.006, 2, 131) - 0.5) * 0.22;
    if (eastR < 1.15) {
      const f = clamp(1 - eastR / 1.12, 0, 1);
      const s = f * f * (3 - 2 * f);
      const eh = lerp(-6.5, 48 + fbm2D(x * 0.01, z * 0.01, 3, 41) * 18, s);
      if (eh > h) h = eh;
    }

    // Western rocky Kyoto headland flanking outer harbor bay (u < -265)
    const westU = (u + 340) / 120;
    const westV = (v - 25) / 160;
    const westR = Math.hypot(westU, westV);
    if (westR < 1.15) {
      const f = clamp(1 - westR / 1.12, 0, 1);
      const wh = lerp(-6.5, 44 * f * f * (3 - 2 * f), smoothstep(0.04, 0.35, f));
      if (wh > h) h = wh;
    }
    return h;
  }

  // ── MAP 03: PARIS SEINE HORIZON (Continuous Flat Urban Limestone Plateau + Winding River Seine!) ──
  if (mode === 'paris') {
    // Graceful winding River Seine curving along the West bank (-148m) and sweeping behind Champ de Mars (v ~ -235m)
    const westRiverCenterU = -148 + Math.sin(v * 0.0045) * 34;
    const dWestRiver = Math.abs(u - westRiverCenterU);
    const northRiverCenterV = -235 + Math.sin(u * 0.0038) * 28;
    const dNorthRiver = Math.abs(v - northRiverCenterV);

    // Carved vertical limestone quay embankments dropping cleanly into River Seine (width ~92m)
    const inWestRiver = 1 - smoothstep(42, 54, dWestRiver);
    const inNorthRiver = 1 - smoothstep(44, 58, dNorthRiver);
    let riverCut = Math.max(inWestRiver, inNorthRiver);

    // Île de la Cité — elongated stone-walled river island right inside the Seine for Notre-Dame!
    const ileU = (u - (westRiverCenterU + 2)) / 24;
    const ileV = (v - 12) / 68;
    if (Math.hypot(ileU, ileV) < 1.0) {
      riverCut *= smoothstep(0.82, 1.0, Math.hypot(ileU, ileV));
    }

    // Continuous flat Parisian urban datum (y = 28m everywhere on land -> ZERO buildings sinking into hills!)
    let h = lerp(RUNWAY.elevation - 0.16, -4.2, riverCut);

    // Distant Montmartre northern hilltop rising gently far north of the Seine (v < -410)
    const montR = Math.hypot((u + 120) / 210, (v + 560) / 180);
    if (montR < 1.0 && riverCut < 0.05) {
      const mf = 1 - montR;
      h += mf * mf * (3 - 2 * mf) * 34;
    }
    return h;
  }

  // ── MAP 04: COASTAL METROPOLIS & ALPINE FJORD (Deep U-Shaped Fjord + Flat Concrete Peninsula + Glacial West Wall) ──
  if (mode === 'fjord') {
    // Deep U-shaped sapphire Fjord channel occupies u in [-192, -34] and curves across the north narrows (v < -126)
    const eastEdge = -34 + Math.sin(v * 0.006) * 8;
    const westEdge = -196 + Math.sin(v * 0.005 + 1.2) * 18;
    const northNarrows = -126 + Math.sin(u * 0.007) * 10;

    // East Harbor & Metropolis Peninsula (flat engineered concrete city datum y = 28m, crisp edge at u = -32!)
    const onEastPen = smoothstep(-36, -28, u) * smoothstep(-122, -110, v);
    let h = lerp(-7.5, RUNWAY.elevation - 0.16, onEastPen);

    // Subtle rising pine foothills far behind downtown (u > 235)
    if (u > 235 && onEastPen > 0.5) {
      const ridge = fbm2D(x * 0.006, z * 0.006, 3, 61);
      h += smoothstep(235, 420, u) * (58 + ridge * 64);
    }

    // Towering West Glaciated Alpine Fjord Wall rising crisply behind dam & bridge (u < -220)
    if (u < -206) {
      const cliffRise = smoothstep(-206, -285, u);
      const ridgeNoise = fbm2D(x * 0.0082 + 4.1, z * 0.0082 - 2.3, 4, 83);
      const crag = Math.pow(1.0 - Math.abs(ridgeNoise * 2.0 - 1.0), 1.45);
      const westH = lerp(-7.5, 92 + crag * 125, cliffRise);
      if (westH > h) h = westH;
    }

    // Distant Northern Fjord Headland pushed far back behind Orange Bridge (v < -430) so sharp Alpine peaks shine cleanly!
    if (v < -430) {
      const northRise = smoothstep(-430, -565, v);
      const nNoise = fbm2D(x * 0.0075, z * 0.0075, 4, 107);
      const nCrag = Math.pow(1.0 - Math.abs(nNoise * 2.0 - 1.0), 1.35);
      const northH = lerp(-7.5, 98 + nCrag * 135, northRise);
      if (northH > h) h = northH;
    }
    return h;
  }

  // ── MAP 01: SUNLIT CORAL ARCHIPELAGO (Original Beacon Bluff Volcanic Islands) ──
  let h = -8;
  // Shared low-frequency domain warp breaks smooth elliptical island outlines into dramatic headlands
  const warpX = (fbm2D(x * 0.0055 + 7.1, z * 0.0055 - 3.4, 3, 55) - 0.5) * 0.34;
  const warpZ = (fbm2D(x * 0.0055 - 9.2, z * 0.0055 + 5.8, 3, 89) - 0.5) * 0.34;

  for (let i = 0; i < ISLAND_SPECS.length; i++) {
    const isl = ISLAND_SPECS[i];
    const ca = Math.cos(isl.angle);
    const sa = Math.sin(isl.angle);
    const dx = x - isl.x;
    const dz = z - isl.z;
    const lx = (dx * ca - dz * sa) / isl.rx + warpX * (isl.plateau ? 0.55 : 0.95);
    const lz = (dx * sa + dz * ca) / isl.rz + warpZ * (isl.plateau ? 0.55 : 0.95);
    const r = Math.sqrt(lx * lx + lz * lz);
    if (r >= 1.28) continue;

    const falloff = clamp(1 - r / 1.12, 0, 1);
    const smooth = falloff * falloff * (3 - 2 * falloff);
    const ridge = fbm2D(x * 0.0095 + 11.3, z * 0.0095 - 4.7, 4, 42 + i * 7);
    const angularRidge = 1.0 - Math.abs(ridge * 2.0 - 1.0); // sharp volcanic ridge crests
    let rawH = -5 + smooth * (isl.height * (0.58 + angularRidge * 0.68));

    // Quantized volcanic cliff terrace stepping on slopes above beach level!
    if (rawH > 3.2) {
      const step = 7.4;
      const q = rawH / step;
      const stepped = (Math.floor(q) + smoothstep(0.24, 0.88, q - Math.floor(q))) * step;
      const terraceAmt = isl.plateau ? 0.55 : 0.72;
      rawH = lerp(rawH, stepped, terraceAmt);
    }

    let ih = rawH;
    if (isl.plateau) {
      // Crisp stepped cliffside mesa framing Beacon Bluff RWY 35
      const cliff = smoothstep(0.16, 0.42, smooth);
      ih = lerp(-5, RUNWAY.elevation + (angularRidge - 0.5) * 10, cliff);
      if (ih > 3.0 && ih < RUNWAY.elevation - 1.5) {
        const q = ih / 6.5;
        ih = lerp(ih, (Math.floor(q) + smoothstep(0.20, 0.84, q - Math.floor(q))) * 6.5, 0.65);
      }

      const halfW = RUNWAY.width * 0.5 + 24;
      const halfL = RUNWAY.length * 0.5 + 26;
      const bu = Math.max(0, Math.abs(u) - halfW);
      const bv = Math.max(0, Math.abs(v) - halfL);
      const bd = Math.sqrt(bu * bu + bv * bv);
      if (bd < 44) {
        const blend = 1 - clamp(bd / 44, 0, 1);
        ih = lerp(ih, RUNWAY.elevation - 0.18, blend * blend * (3 - 2 * blend));
      }

      // Cove 1: Western Harbor Pier turquoise lagoon cove
      const cov1 = Math.hypot(x - FUEL_BUOY.x, z - FUEL_BUOY.z);
      if (cov1 < 98) {
        const cb = 1 - clamp(cov1 / 98, 0, 1);
        ih = lerp(ih, -4.8, cb * cb);
      }
      // Cove 2: Eastern rocky sea inlet carving dramatic notch in Beacon Bluff coastline
      const eastCove = runwayLocalToWorld(142, -18);
      const cov2 = Math.hypot(x - eastCove.x, z - eastCove.z);
      if (cov2 < 72) {
        const cb2 = 1 - clamp(cov2 / 72, 0, 1);
        ih = lerp(ih, -4.4, cb2 * cb2);
      }
    }
    if (ih > h) h = ih;
  }
  return h;
}

export function getTerrainNormal(x, z) {
  const e = 2.4;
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
    { id: 'lighthouse', label: 'Beacon Lighthouse', kind: 'cylinder', x: lh.x, z: lh.z, yMin: RUNWAY.elevation - 2, yMax: RUNWAY.elevation + 49, radius: 7.4 },
    { id: 'tower', label: 'Control Tower', kind: 'cylinder', x: tw.x, z: tw.z, yMin: RUNWAY.elevation - 2, yMax: RUNWAY.elevation + 25, radius: 6.2 },
    { id: 'hangar', label: 'Seaplane Hangar', kind: 'cylinder', x: hg.x, z: hg.z, yMin: RUNWAY.elevation - 2, yMax: RUNWAY.elevation + 15, radius: 12.2 },
    { id: 'radio', label: 'Radio Beacon Mast', kind: 'cylinder', x: radio.x, z: radio.z, yMin: RUNWAY.elevation - 2, yMax: RUNWAY.elevation + 26, radius: 2.5 },
    { id: 'arch-left', label: 'Sea Arch Pillar', kind: 'cylinder', x: archLeft.x, z: archLeft.z, yMin: -4, yMax: 37, radius: SEA_ARCH.pillarRadius },
    { id: 'arch-right', label: 'Sea Arch Pillar', kind: 'cylinder', x: archRight.x, z: archRight.z, yMin: -4, yMax: 37, radius: SEA_ARCH.pillarRadius },
  ];
}

/**
 * Strictly MATTE Terrain Material (roughness: 0.96, envMapIntensity: 0.25) with onBeforeCompile
 * world-space volcanic cliff strata, wet tide darkening, mottled meadow grain, & cloud shadows.
 */
function createTerrainMaterial(terrainTex, cloudTimeUniform) {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: terrainTex.map,
    bumpMap: terrainTex.bumpMap,
    bumpScale: 0.65,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.25,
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
         // Sculpted volcanic basalt & warm ochre cliff strata on steep faces (normal.y < 0.78)
         float cliffMask = smoothstep(0.84, 0.58, vTerrainWNorm.y) * smoothstep(1.2, 3.6, vTerrainWPos.y);
         float cliffWarp = tNoise(vTerrainWPos.xz * 0.032) * 3.8 + tNoise(vTerrainWPos.xz * 0.095) * 1.4;
         float strata = sin(vTerrainWPos.y * 0.46 + cliffWarp) * 0.5 + 0.5;
         float microRock = tNoise(vTerrainWPos.xz * 0.18 + vTerrainWPos.y * 0.22);
         float cragPatch = tNoise(vTerrainWPos.xz * 0.045 + 7.3);
         vec3 rockCol = mix(vec3(0.39, 0.30, 0.24), vec3(0.64, 0.49, 0.37), strata * 0.38 + microRock * 0.34 + cragPatch * 0.28);
         diffuseColor.rgb = mix(diffuseColor.rgb, rockCol, cliffMask * 0.88);

         // Dappled painterly meadow variation on terraced plateaus
         float meadowVar = tNoise(vTerrainWPos.xz * 0.048) * 0.65 + tNoise(vTerrainWPos.xz * 0.17) * 0.35;
         float grassZone = smoothstep(3.2, 5.5, vTerrainWPos.y) * (1.0 - cliffMask);
         diffuseColor.rgb *= mix(1.0, 0.85 + meadowVar * 0.28, grassZone);

         // Wet sand darkening along shoreline tide line (y < 1.8)
         float wetMask = 1.0 - smoothstep(-0.2, 1.85, vTerrainWPos.y);
         diffuseColor.rgb *= mix(1.0, 0.72, wetMask);

         // Soft moving cumulus cloud shadows dappled across island hills
         vec2 cUv = vTerrainWPos.xz * 0.0055 + vec2(uCloudTime * 0.008, -uCloudTime * 0.005);
         float cMask = tNoise(cUv) * 0.65 + tNoise(cUv * 2.3 + 4.1) * 0.35;
         float cloudShade = smoothstep(0.56, 0.84, cMask);
         diffuseColor.rgb *= mix(1.0, 0.80, cloudShade * 0.72);`
      );
  };
  return mat;
}

function buildIslandMesh(isl, terrainMat) {
  const sizeX = isl.rx * 2.55;
  const sizeZ = isl.rz * 2.55;
  const seg = isl.plateau ? 82 : 56;
  const geom = new THREE.PlaneGeometry(sizeX, sizeZ, seg, seg);
  geom.rotateX(-Math.PI * 0.5);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();

  const cWetSand = new THREE.Color('#c8ae82');
  const cBeach = new THREE.Color('#f4e2b2');
  const cGrassWarm = new THREE.Color('#64a84b');
  const cGrassDeep = new THREE.Color('#428243');
  const cMossPeak = new THREE.Color('#779e4b');
  const cStrataA = new THREE.Color('#bc8052');
  const cStrataB = new THREE.Color('#7a5e4c');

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
      const strataWave = Math.sin(wy * 0.95 + patch * 3.0) * 0.5 + 0.5;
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
          col.lerp(cBeach, (1 - dPath / 5.8) * 0.72);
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

/** Build organic distant volcanic caldera ridges (misty atmospheric silhouettes, never pointy cones). */
function buildJaggedHorizonIslands(preset, rng) {
  const group = new THREE.Group();
  const farColor = new THREE.Color('#5a7e8a').lerp(new THREE.Color(preset.fogColor), 0.56);
  const matFar = new THREE.MeshStandardMaterial({
    color: farColor,
    roughness: 0.98,
    metalness: 0.0,
    flatShading: true,
    envMapIntensity: 0.14,
  });

  function makeVolcanicRidge(topR, botR, h, seed) {
    const g = new THREE.CylinderGeometry(topR, botR, h, 9, 2);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const vx = p.getX(k);
      const vy = p.getY(k);
      const vz = p.getZ(k);
      const ang = Math.atan2(vz, vx);
      const ridge = Math.sin(ang * 2.0 + seed) * 0.24 + Math.cos(ang * 3.0 - seed * 1.3) * 0.14;
      const topMask = clamp((vy + h * 0.5) / h, 0, 1);
      p.setXYZ(k, vx * (1 + ridge * 0.35), vy + ridge * h * 0.28 * topMask, vz * (1 - ridge * 0.22));
    }
    g.computeVertexNormals();
    return g;
  }

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.16;
    const d = 1420 + rng() * 340;
    const ig = new THREE.Group();
    ig.position.set(Math.cos(a) * d, -12, Math.sin(a) * d);

    // Broad volcanic caldera ridge + flanking headland shoulders
    const mainR = 145 + rng() * 115;
    const mainH = 44 + rng() * 44;
    const mainPeak = new THREE.Mesh(makeVolcanicRidge(mainR * 0.28, mainR, mainH, i * 1.7), matFar);
    mainPeak.position.y = mainH * 0.44;
    mainPeak.scale.set(1.45, 1.0, 0.78);
    mainPeak.rotation.y = rng() * Math.PI;
    ig.add(mainPeak);

    for (const side of [-1, 1]) {
      const subR = mainR * (0.58 + rng() * 0.26);
      const subH = mainH * (0.42 + rng() * 0.28);
      const sub = new THREE.Mesh(makeVolcanicRidge(subR * 0.34, subR, subH, i * 2.3 + side), matFar);
      sub.position.set(side * mainR * 0.85, subH * 0.38, (rng() - 0.5) * 55);
      sub.scale.set(1.3, 1.0, 0.82);
      ig.add(sub);
    }
    group.add(ig);
  }
  return group;
}

/** Scatter palms, faceted matte broadleaf trees, faceted cliff crags, and clumped landmark grass. */
function buildEcosystem(rng, mats, cottagePositions) {
  const group = new THREE.Group();
  const palmSpots = [];
  const broadleafSpots = [];
  const rockSpots = [];
  const grassSpots = [];

  for (const isl of ISLAND_SPECS) {
    const count = isl.plateau ? 92 : 62;
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 0.20 + rng() * 0.80;
      const x = isl.x + Math.cos(ang) * isl.rx * rad;
      const z = isl.z + Math.sin(ang) * isl.rz * rad;
      const y = getTerrainHeight(x, z);

      if (y > -1.2 && y < 3.6) {
        if (isl.plateau) {
          const { u, v } = worldToRunwayLocal(x, z);
          if (Math.abs(u) < 46 && v > 68) continue;
        }
        rockSpots.push({ x, y: Math.max(-0.5, y - 0.6), z, sx: 2.8 + rng() * 4.5, sy: 1.8 + rng() * 3.0, sz: 2.4 + rng() * 4.0, rot: rng() * Math.PI * 2 });
        continue;
      }
      if (y < 3.4) continue;
      const n = getTerrainNormal(x, z);
      if (n.ny < 0.72) {
        if (isl.plateau) {
          const { u, v } = worldToRunwayLocal(x, z);
          if (Math.abs(u) < 46 && v > 68) continue;
        }
        rockSpots.push({ x, y: y - 1.2, z, sx: 4.4 + rng() * 5.6, sy: 3.8 + rng() * 4.8, sz: 4.0 + rng() * 4.8, rot: rng() * Math.PI * 2 });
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
      else broadleafSpots.push({ x, y, z, s: 0.85 + rng() * 0.66, rot: rng() * Math.PI * 2 });
    }
  }

  // Faceted terraced crags framing Beacon Bluff outer headlands (south approach kept 100% open!)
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

  // Clumped low Ghibli grass tufts ONLY near cottages, crag bases, lighthouse plinth, & apron edges
  // (Eliminates sparse dark vertical pins in open foreground ahead of RWY 35!)
  const grassAnchors = [
    ...cottagePositions.map((c) => ({ x: c.x, z: c.z, rMin: 7, rMax: 16, n: 18 })),
    { ...runwayLocalToWorld(36, -RUNWAY.length * 0.34), rMin: 11, rMax: 22, n: 26 }, // Lighthouse base
    { ...runwayLocalToWorld(27, 12), rMin: 7, rMax: 15, n: 16 }, // Control Tower base
    { ...runwayLocalToWorld(44, 46), rMin: 6, rMax: 16, n: 18 }, // Hangar east edge
    { ...runwayLocalToWorld(-22, 42), rMin: 3, rMax: 12, n: 14 }, // Windsock base
  ];
  for (const anc of grassAnchors) {
    for (let i = 0; i < anc.n; i++) {
      const a = rng() * Math.PI * 2;
      const dist = anc.rMin + rng() * (anc.rMax - anc.rMin);
      const gx = anc.x + Math.cos(a) * dist;
      const gz = anc.z + Math.sin(a) * dist;
      const { u, v } = worldToRunwayLocal(gx, gz);
      if (Math.abs(u) < RUNWAY.width * 0.5 + 3.5 && Math.abs(v) < RUNWAY.length * 0.5 + 4) continue;
      if (u > 14 && u < 44 && v > 26 && v < 62) continue;
      const gy = getTerrainHeight(gx, gz);
      if (gy < 5 || gy > 36) continue;
      grassSpots.push({ x: gx, y: gy - 0.08, z: gz, s: 0.75 + rng() * 0.65, rot: rng() * Math.PI * 2 });
    }
  }

  group.add(buildCurvedPalmBatch(palmSpots, mats));
  group.add(buildFacetedBroadleafBatch(broadleafSpots, mats));
  group.add(buildLowClumpedGrassBatch(grassSpots));

  if (rockSpots.length > 0) {
    const rockG = new THREE.DodecahedronGeometry(1, 0);
    const rocks = new THREE.InstancedMesh(rockG, mats.cliff, rockSpots.length);
    rocks.receiveShadow = true;
    rocks.castShadow = true;
    const d = new THREE.Object3D();
    rockSpots.forEach((r, idx) => {
      d.position.set(r.x, r.y, r.z);
      d.rotation.set(r.rot * 0.35, r.rot, r.rot * 0.25);
      d.scale.set(r.sx, r.sy, r.sz);
      d.updateMatrix();
      rocks.setMatrixAt(idx, d.matrix);
    });
    group.add(rocks);
  }

  return group;
}

function buildBeaconBluffStructures(mats, isTropics = true) {
  const group = new THREE.Group();
  const rwGroup = new THREE.Group();
  rwGroup.position.set(RUNWAY.x, RUNWAY.elevation, RUNWAY.z);
  rwGroup.rotation.y = RUNWAY.headingRad;

  // Correlated Asphalt Albedo + Bump Runway 35
  const rwTex = createRunwayTextures();
  const rwMat = new THREE.MeshStandardMaterial({
    map: rwTex.map,
    bumpMap: rwTex.bumpMap,
    bumpScale: 0.18,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.30,
  });
  const rwMesh = new THREE.Mesh(new THREE.PlaneGeometry(RUNWAY.width, RUNWAY.length), rwMat);
  rwMesh.rotation.x = -Math.PI * 0.5;
  rwMesh.receiveShadow = true;
  rwGroup.add(rwMesh);

  // Hangar Apron & Taxiway with yellow parking bay lines
  const apronMat = new THREE.MeshStandardMaterial({
    map: createApronTexture(),
    bumpMap: rwTex.bumpMap,
    bumpScale: 0.14,
    roughness: 0.90,
    metalness: 0.0,
    envMapIntensity: 0.28,
  });
  const apronMesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), apronMat);
  apronMesh.rotation.x = -Math.PI * 0.5;
  apronMesh.position.set(27, -0.02, 46);
  apronMesh.receiveShadow = true;
  rwGroup.add(apronMesh);

  const taxiMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), apronMat);
  taxiMesh.rotation.x = -Math.PI * 0.5;
  taxiMesh.position.set(12, -0.03, 46);
  taxiMesh.receiveShadow = true;
  rwGroup.add(taxiMesh);

  // Compact Low-Profile Hooded Runway Edge Lights + Soft Additive Glow Halos (No oversized white dots!)
  const glowTex = createSoftParticleTexture();
  const haloGeom = new THREE.PlaneGeometry(3.2, 3.2);
  const haloSprites = [];
  const matBulbW = new THREE.MeshBasicMaterial({ color: '#ffefc8' });
  const matBulbG = new THREE.MeshBasicMaterial({ color: '#4ff59a' });
  const bulbGeom = new THREE.SphereGeometry(0.28, 7, 7);
  const hoodGeom = new THREE.CylinderGeometry(0.32, 0.44, 0.42, 6);
  for (let i = -5; i <= 5; i++) {
    const zPos = (i / 5) * (RUNWAY.length * 0.46);
    const isThresh = Math.abs(i) === 5;
    for (const side of [-1, 1]) {
      const bx = side * (RUNWAY.width * 0.5 + 1.4);
      const hood = new THREE.Mesh(hoodGeom, mats.iron);
      hood.position.set(bx, 0.22, zPos);
      rwGroup.add(hood);
      const bulb = new THREE.Mesh(bulbGeom, isThresh ? matBulbG : matBulbW);
      bulb.position.set(bx, 0.52, zPos);
      rwGroup.add(bulb);
      const halo = new THREE.Mesh(
        haloGeom,
        new THREE.MeshBasicMaterial({
          map: glowTex,
          color: isThresh ? '#58ffaa' : '#ffd98e',
          transparent: true,
          opacity: isThresh ? 0.56 : 0.30,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.position.set(bx, 0.65, zPos);
      rwGroup.add(halo);
      haloSprites.push(halo);
    }
  }

  // PAPI 4-Light Glideslope Array + Emissive Halos
  const papiLamps = [];
  const papiHalos = [];
  for (let i = 0; i < 4; i++) {
    const px = -RUNWAY.width * 0.5 - 6.5 - i * 2.8;
    const pz = RUNWAY.length * 0.34;
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, 1.3), mats.iron);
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
      new THREE.MeshBasicMaterial({ map: glowTex, color: i < 2 ? '#fff2c2' : '#ff5040', transparent: true, opacity: 0.60, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pHalo.position.set(px, 1.0, pz + 0.85);
    rwGroup.add(pHalo);
    papiHalos.push(pHalo);
    haloSprites.push(pHalo);
  }

  // Precision Modular Assets: Lighthouse, Control Tower, Seaplane Hangar (Tropics primary base)
  let lighthouse = null;
  let tower = null;
  let radioLamp = null;
  if (isTropics) {
    lighthouse = buildCoastalLighthouseAsset(mats);
    lighthouse.group.position.set(36, 0, -RUNWAY.length * 0.34);
    rwGroup.add(lighthouse.group);

    tower = buildControlTowerAsset(mats);
    tower.group.position.set(27, 0, 12);
    rwGroup.add(tower.group);

    const hangar = buildSeaplaneHangarAsset(mats);
    hangar.position.set(30, 0, 46);
    rwGroup.add(hangar);
  }

  // Weathered wooden fuel-crate & barrel cargo pad beside RWY 35 threshold (Sheet #04)
  const thrPad = new THREE.Group();
  thrPad.position.set(22, 0, 92);
  const deckPlank = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.55, 6.2), mats.wood);
  deckPlank.position.y = 0.25;
  deckPlank.receiveShadow = true;
  thrPad.add(deckPlank);
  for (const [cx, cy, cz, cs] of [[-2.0, 1.35, -0.8, 1.85], [0.1, 1.35, -1.1, 1.65], [-1.0, 2.95, -0.9, 1.45]]) {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(cs, cs, cs), mats.crate);
    cr.position.set(cx, cy, cz);
    cr.castShadow = true;
    thrPad.add(cr);
  }
  for (const [bx, bz] of [[2.3, 0.8], [2.5, -1.0]]) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.75, 10), mats.barrel);
    br.position.set(bx, 1.35, bz);
    br.castShadow = true;
    thrPad.add(br);
  }
  rwGroup.add(thrPad);

  if (isTropics) {
    // Red-and-white Radio Beacon Mast with blinking obstruction lamp
    const radioGroup = new THREE.Group();
    radioGroup.position.set(46, 0, -24);
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65 - i * 0.12, 0.85 - i * 0.12, 6.2, 6),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#d83f2b' : '#f6efe0', roughness: 0.55, metalness: 0.25 })
      );
      seg.position.y = 3.1 + i * 6.2;
      radioGroup.add(seg);
    }
    radioLamp = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff3b30' }));
    radioLamp.position.y = 25.5;
    radioGroup.add(radioLamp);
    rwGroup.add(radioGroup);
  }

  // Striped Windsock
  const wsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 12, 8), mats.wood);
  wsPole.position.set(-22, 6, 42);
  rwGroup.add(wsPole);
  const windsockPivot = new THREE.Group();
  windsockPivot.position.set(-22, 11.4, 42);
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85 - i * 0.14, 0.95 - i * 0.14, 1.8, 10, 1, true),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#eb5234' : '#f8f2e4', side: THREE.DoubleSide, roughness: 0.82 })
    );
    seg.rotation.z = Math.PI * 0.5;
    seg.position.x = 1.0 + i * 1.8;
    windsockPivot.add(seg);
  }
  rwGroup.add(windsockPivot);

  group.add(rwGroup);

  const cottagePositions = [];
  if (isTropics) {
    // Beacon Bluff Grounded Coastal Village (5 Detailed Terracotta Cottages)
    const cottageSpecs = [
      { u: -44, v: 62, rot: 0.35, s: 1.05 },
      { u: -56, v: 42, rot: 0.82, s: 0.92 },
      { u: -48, v: 18, rot: 0.15, s: 1.00 },
      { u: 56, v: 26, rot: -0.9, s: 0.95 },
      { u: 52, v: -6, rot: -1.35, s: 1.08 },
    ];
    cottageSpecs.forEach((cs, idx) => {
      const wp = runwayLocalToWorld(cs.u, cs.v);
      const wy = getTerrainHeight(wp.x, wp.z);
      if (wy > 6) {
        const c = buildTerracottaCottageAsset(cs.s, mats, idx);
        c.position.set(wp.x, wy - 0.9, wp.z);
        c.rotation.y = cs.rot;
        group.add(c);
        cottagePositions.push(wp);
      }
    });

    // Outer Archipelago Hillside Settlements on flanking Amber Spire (right) & Sunfin Atoll (left) so 1-cover-chase feels lived-in!
    const outerSpots = [
      { x: 356, z: -32, rot: -1.1, s: 1.02 },
      { x: 372, z: -68, rot: -0.7, s: 0.94 },
      { x: -182, z: -42, rot: 0.65, s: 0.98 },
      { x: -206, z: -76, rot: 0.42, s: 0.92 },
    ];
    outerSpots.forEach((os, idx) => {
      const wy = getTerrainHeight(os.x, os.z, 'tropics');
      if (wy > 5) {
        const c = buildTerracottaCottageAsset(os.s, mats, idx + 5);
        c.position.set(os.x, wy - 1.1, os.z);
        c.rotation.y = os.rot;
        group.add(c);
      }
    });
    // Old Stone Coastal Watchtower crowning Sunfin Atoll left ridge!
    const wtY = getTerrainHeight(-216, -54, 'tropics');
    if (wtY > 10) {
      const wt = new THREE.Group();
      wt.position.set(-216, wtY - 1.5, -54);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.4, 15, 8), mats.cliff);
      shaft.position.y = 7.5;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(4.4, 3.8, 8), mats.roofTerra);
      cap.position.y = 16.5;
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 8), mats.warmGlow);
      beacon.position.y = 14.2;
      wt.add(shaft, cap, beacon);
      group.add(wt);
    }
  }

  // Harbor Pier + Cargo Crates + Fuel Buoy + Over-Water Stilt Coral Bungalows (Tropics only!)
  const pierAndBuoy = isTropics ? buildHarborPierAndFuelBuoyAsset(mats) : null;
  if (pierAndBuoy) group.add(pierAndBuoy.group);

  if (isTropics) {
    // 3 Over-Water Stilt Coral Bungalows cleanly placed in calm turquoise lagoon cove (Board 1 precision!)
    const stiltSpots = [
      { x: FUEL_BUOY.x + 24, z: FUEL_BUOY.z + 42, ry: -0.65, s: 1.05 },
      { x: FUEL_BUOY.x + 48, z: FUEL_BUOY.z + 52, ry: -0.95, s: 0.96 },
      { x: FUEL_BUOY.x + 6, z: FUEL_BUOY.z + 64, ry: -0.45, s: 1.02 },
    ];
    for (const st of stiltSpots) {
      if (getTerrainHeight(st.x, st.z, 'tropics') < 0.8) {
        const bung = buildStiltCoralBungalowAsset(mats, st.s);
        bung.position.set(st.x, WATER_LEVEL, st.z);
        bung.rotation.y = st.ry;
        group.add(bung);
      }
    }
  }

  // 3 Cruising Lagoon Sailboats & Red-Striped Catamarans with Kelvin V-Wakes (Tropics lagoon fleet)
  const wakeMat = createKelvinWakeMaterial();
  const wakeGeom = new THREE.PlaneGeometry(26, 60, 1, 1);
  wakeGeom.rotateX(-Math.PI * 0.5);
  wakeGeom.translate(0, 0, 34);
  const boatRoutes = isTropics
    ? [
        { cx: 55, cz: 30, rx: 115, rz: 95, speed: 0.14, phase: 0.4, hullCol: '#f7f1e3', sailCol: '#fff8ea', isCatamaran: true },
        { cx: -120, cz: -140, rx: 68, rz: 74, speed: -0.17, phase: 2.1, hullCol: '#d94834', sailCol: '#fff4da', isCatamaran: false },
        { cx: 265, cz: -165, rx: 90, rz: 105, speed: 0.12, phase: 4.3, hullCol: '#f4f6fa', sailCol: '#fffbf0', isCatamaran: true },
      ]
    : [];
  const sailboats = boatRoutes.map((route) => {
    const sb = buildSailboatAsset(route, mats, wakeMat, wakeGeom);
    group.add(sb.group);
    return sb;
  });

  return {
    group,
    cottagePositions,
    beamPivot: lighthouse ? lighthouse.beamPivot : null,
    beamMat: lighthouse ? lighthouse.beamMat : null,
    portholeMats: lighthouse ? lighthouse.portholeMats : null,
    lanternMat: lighthouse ? lighthouse.lanternMat : null,
    radarPivot: tower ? tower.radarPivot : null,
    windsockPivot,
    papiLamps,
    papiHalos,
    haloSprites,
    fuelHalo: pierAndBuoy ? pierAndBuoy.fuelHalo : null,
    fuelGroup: pierAndBuoy ? pierAndBuoy.fuelGroup : null,
    buoyBeaconMat: pierAndBuoy ? pierAndBuoy.buoyBeaconMat : null,
    radioLamp,
    sailboats,
    wakeMat,
  };
}

/**
 * Dedicated Regional Terrain Mesh Builder (v9) — builds completely distinct geography,
 * material textures, and biome vertex colors for Japan Bay, Continental Paris Seine, and Alpine Fjord.
 */
function buildRegionalTerrainMesh(mapId, terrainTex) {
  const span = 1950;
  const seg = 112;
  const geom = new THREE.PlaneGeometry(span, span, seg, seg);
  geom.rotateX(-Math.PI * 0.5);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();

  // Regional biome palettes (zero shared tropical colors!)
  const pParisStone = new THREE.Color('#cfc3ad');
  const pParisQuay = new THREE.Color('#9a8f7d');
  const pParisPark = new THREE.Color('#5a7e4a');
  const pParisMont = new THREE.Color('#688454');

  const pJapanStone = new THREE.Color('#77726a');
  const pJapanMoss = new THREE.Color('#4c7b48');
  const pJapanCedar = new THREE.Color('#345e3c');
  const pJapanCliff = new THREE.Color('#5a534d');

  const pFjordConcrete = new THREE.Color('#646d78');
  const pFjordWall = new THREE.Color('#3c4754');
  const pFjordMoss = new THREE.Color('#335742');
  const pFjordSnow = new THREE.Color('#eef4f9');

  for (let i = 0; i < pos.count; i++) {
    const wx = RUNWAY.x + pos.getX(i);
    const wz = RUNWAY.z + pos.getZ(i);
    const wy = getTerrainHeight(wx, wz, mapId);
    pos.setXYZ(i, wx, wy, wz);

    const { u, v } = worldToRunwayLocal(wx, wz);
    const patch = fbm2D(wx * 0.018, wz * 0.018, 3, 29);

    if (mapId === 'paris') {
      if (wy < 22) {
        // Carved limestone Seine river quay embankment walls
        col.copy(pParisQuay).multiplyScalar(0.85 + patch * 0.22);
      } else if (wy > 34) {
        // Distant Montmartre green garden slope
        col.copy(pParisMont).lerp(pParisStone, 0.28);
      } else if (Math.abs(u) > 20 && Math.abs(u) < 40 && v > -135 && v < 85) {
        // Formal manicured Champ de Mars parterre strips flanking central avenue
        col.copy(pParisPark).multiplyScalar(0.92 + patch * 0.14);
      } else {
        // Continuous Parisian limestone cobblestone boulevards & city blocks
        col.copy(pParisStone).multiplyScalar(0.92 + patch * 0.14);
      }
    } else if (mapId === 'fjord') {
      if (wy < 16) {
        col.copy(pFjordWall).multiplyScalar(0.85 + patch * 0.20);
      } else if (wy > 125) {
        // Snow-dusted glaciated upper fjord ridges
        const sn = smoothstep(125, 185, wy + (patch - 0.5) * 35);
        col.copy(pFjordWall).lerp(pFjordSnow, sn);
      } else if (u > 18 && u < 245 && v > -122 && v < 195 && wy < 32) {
        // Engineered Harbor & Downtown concrete city terrace (ZERO green grass under skyscrapers!)
        col.copy(pFjordConcrete).multiplyScalar(0.90 + patch * 0.16);
      } else if (wy > 42) {
        col.copy(pFjordWall).lerp(pFjordMoss, 0.45 * patch);
      } else {
        col.copy(pFjordMoss).lerp(pFjordWall, 0.25);
      }
    } else {
      // Japan Bay & Kyoto Coast: stepped Edo ishigaki coastal granite + Kyoto cedar-moss hills
      const n = getTerrainNormal(wx, wz);
      if (wy < 6.0 || n.ny < 0.78) {
        col.copy(pJapanCliff).lerp(pJapanStone, patch);
      } else if (Math.abs(u) < 76 && v > -115 && v < 96) {
        col.copy(pJapanStone).lerp(pJapanMoss, 0.45 + patch * 0.25);
      } else {
        col.copy(pJapanCedar).lerp(pJapanMoss, patch);
      }
    }

    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();

  // Use organic matte rock grain on Fjord & Japan terrain (zero concrete grid tiles on mountains!);
  // Paris uses authentic Parisian cobblestone paving across its flat city plateau!
  const mapPair = mapId === 'paris' ? createParisCobbleTextures() : terrainTex;

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: mapPair.map,
    bumpMap: mapPair.bumpMap,
    bumpScale: mapId === 'paris' ? 0.35 : 0.48,
    roughness: 0.94,
    metalness: 0.0,
    flatShading: mapId === 'fjord',
    envMapIntensity: 0.22,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

function buildClouds(preset, rng, altBoost = 0) {
  const group = new THREE.Group();
  const matCloud = createCloudMaterial(preset);
  const puffGeom = new THREE.IcosahedronGeometry(1, 2);
  const cloudCenters = [];
  const puffTransforms = [];

  const decks = [
    { dist: 520, alt: 148 + altBoost, spread: 22, count: 8, scale: 0.85 },
    { dist: 880, alt: 242 + altBoost, spread: 34, count: 9, scale: 1.15 },
    { dist: 1280, alt: 315 + altBoost, spread: 40, count: 9, scale: 1.38 },
  ];
  for (const r of decks) {
    for (let i = 0; i < r.count; i++) {
      const a = (i / r.count) * Math.PI * 2 + (rng() - 0.5) * 0.34;
      const d = r.dist + (rng() - 0.5) * 150;
      const cx = Math.cos(a) * d;
      const cy = r.alt + (rng() - 0.5) * r.spread;
      const cz = Math.sin(a) * d;
      const puffs = 5 + Math.floor(rng() * 3);
      for (let p = 0; p < puffs; p++) {
        const isCenter = p === 0;
        const sx = (isCenter ? 38 : 24 + rng() * 24) * r.scale;
        const sy = (isCenter ? 24 : 14 + rng() * 14) * r.scale;
        const sz = (isCenter ? 34 : 22 + rng() * 22) * r.scale;
        puffTransforms.push({
          x: cx + (isCenter ? 0 : (rng() - 0.5) * 62 * r.scale),
          y: cy + (isCenter ? 4 * r.scale : rng() * 6 * r.scale),
          z: cz + (isCenter ? 0 : (rng() - 0.5) * 48 * r.scale),
          sx,
          sy,
          sz,
        });
      }
      cloudCenters.push({ x: cx, y: cy + 8 * r.scale, z: cz, r: 52 * r.scale });
    }
  }
  // Pack all ~175 cloud puffs into ONE InstancedMesh draw call (Zero-Lag Optimizer!)
  group.add(createInstancedPropBatch(puffGeom, matCloud, puffTransforms, { castShadow: false, receiveShadow: false }));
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
  const rings = picked.map((pt, idx) => {
    const ring = buildWindBoostRingAsset(pt, idx, sortie);
    group.add(ring.group);
    return ring;
  });
  return { group, rings };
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
      group: b, lw, rw,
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

export function buildWorld(scene, preset, sortie, seed = 1, mapId = 'tropics') {
  setActiveMapId(mapId);
  const isTropics = mapId === 'tropics';
  const rng = createRng(seed * 7919 + sortie.id * 97 + 13);
  const root = new THREE.Group();

  const terrainTex = createTerrainGrainTextures();
  const cloudTimeUniform = { value: 0 };
  const terrainMat = createTerrainMaterial(terrainTex, cloudTimeUniform);
  const mats = createSharedPbrMaterials();

  const skyMat = createSkyDomeMaterial(preset);
  root.add(new THREE.Mesh(new THREE.SphereGeometry(2800, 32, 20), skyMat));

  // Only Tropics passes ISLAND_SPECS into ocean foam halos (zero phantom beach rings in Seine/Fjord/Kyoto!)
  const oceanIslands = isTropics
    ? ISLAND_SPECS
    : Array.from({ length: 8 }, () => ({ x: 99999, z: 99999, rx: 1, rz: 1 }));
  const oceanMat = createOceanMaterial(oceanIslands, preset);
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200, 56, 56), oceanMat);
  ocean.rotation.x = -Math.PI * 0.5;
  ocean.position.y = WATER_LEVEL;
  root.add(ocean);

  if (isTropics) {
    for (const isl of ISLAND_SPECS) {
      root.add(buildIslandMesh(isl, terrainMat));
    }
    root.add(buildJaggedHorizonIslands(preset, rng));
  } else {
    root.add(buildRegionalTerrainMesh(mapId, terrainTex));
  }

  const structures = buildBeaconBluffStructures(mats, isTropics);
  root.add(structures.group);

  let volcano = null;
  let windmill = null;
  let waterfall = null;
  let harborLife = null;
  let dolphinPod = null;
  let regionalWorld = null;
  const colliders = isTropics ? buildObstacleColliders() : [];

  if (isTropics) {
    // Map 01: Sunlit Coral Archipelago — Volcano, Sea Arch, Windmill, Waterfall, Harbor Market, Dolphins & Tropical Ecosystem
    volcano = buildVolcanoPeakAndSmoke(preset);
    volcano.group.position.set(275, -8, -1040);
    root.add(volcano.group);

    root.add(buildTerracedSeaArchAsset(mats));

    windmill = buildCoastalWindmill(mats);
    const wmPos = runwayLocalToWorld(-56, -74);
    const wmY = getTerrainHeight(wmPos.x, wmPos.z);
    windmill.group.position.set(wmPos.x, Math.max(20, wmY - 0.8), wmPos.z);
    windmill.group.rotation.y = RUNWAY.headingRad + 0.32;
    root.add(windmill.group);

    waterfall = buildCliffWaterfallAndMist(mats);
    const wfPos = runwayLocalToWorld(-118, -30);
    waterfall.group.position.set(wfPos.x, WATER_LEVEL, wfPos.z);
    waterfall.group.rotation.y = -1.12;
    root.add(waterfall.group);

    harborLife = buildHarborCraneAndMarket(mats);
    const hlX = FUEL_BUOY.x + 56;
    const hlZ = FUEL_BUOY.z + 6;
    harborLife.group.position.set(hlX, Math.max(WATER_LEVEL + 1.4, getTerrainHeight(hlX, hlZ) - 0.5), hlZ);
    harborLife.group.rotation.y = -0.75;
    root.add(harborLife.group);

    dolphinPod = buildJumpingDolphinPod();
    dolphinPod.group.position.set(-76, WATER_LEVEL, -64);
    root.add(dolphinPod.group);

    root.add(buildEcosystem(rng, mats, structures.cottagePositions));

    colliders.push({
      label: 'Coastal Windmill',
      type: 'cylinder',
      x: wmPos.x,
      z: wmPos.z,
      yMin: Math.max(18, wmY - 2),
      yMax: Math.max(20, wmY) + 21,
      radius: 7.2,
    });
  } else if (mapId === 'japan') {
    regionalWorld = buildJapanBayWorld(mats, preset, rng, { runwayLocalToWorld, getTerrainHeight });
    root.add(regionalWorld.group);
    colliders.push(...regionalWorld.colliders);
  } else if (mapId === 'paris') {
    regionalWorld = buildParisSeineWorld(mats, preset, rng, { runwayLocalToWorld, getTerrainHeight });
    root.add(regionalWorld.group);
    colliders.push(...regionalWorld.colliders);
  } else if (mapId === 'fjord') {
    regionalWorld = buildMetropolisFjordWorld(mats, preset, rng, { runwayLocalToWorld, getTerrainHeight });
    root.add(regionalWorld.group);
    colliders.push(...regionalWorld.colliders);
  }

  // Deterministic Minecraft-Style Jigsaw Outer World Streamer (never overlaps hero core!)
  const jigsawStreamer = createJigsawWorldStreamer({
    biome: mapId,
    worldSeed: 20261221 + seed * 131,
    chunkSize: 180,
    viewRadius: 3,
    getTerrainHeight,
    mats,
    excludedCircles: [
      { x: RUNWAY.x, z: RUNWAY.z, r: 385 },
      { x: SEA_ARCH.x, z: SEA_ARCH.z, r: 95 },
      { x: FUEL_BUOY.x, z: FUEL_BUOY.z, r: 105 },
    ],
  });
  root.add(jigsawStreamer.group);

  // Single-draw-call GPU ambient particle field (Sakura petals, Paris twilight gold, Fjord snow, Tropics motes)
  const ambientParticles = createAmbientParticles(mapId, RUNWAY.x, RUNWAY.elevation, RUNWAY.z, seed);
  root.add(ambientParticles.points);

  // Articulated 9-Bird Coastal Seagull Flock soaring across every coastal theater!
  const seagullFlock = buildSeagullFlock(9);
  seagullFlock.group.position.set(62, 0, -105);
  root.add(seagullFlock.group);

  const cloudAltBoost = mapId === 'fjord' ? 95 : mapId === 'paris' ? 68 : mapId === 'japan' ? 42 : 0;
  const clouds = buildClouds(preset, rng, cloudAltBoost);
  root.add(clouds.group);

  const ringSet = buildRings(sortie);
  root.add(ringSet.group);

  const dropSet = buildDropBargesAsset(sortie, mats);
  root.add(dropSet.group);

  const birdSet = buildSeabirds(rng);
  root.add(birdSet.group);

  scene.add(root);

  const duskFactor = preset.duskFactor ?? 0.35;

  return {
    root,
    mapId,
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

      const warmTint = new THREE.Color('#dfe4ea').lerp(new THREE.Color('#ffda7a'), Math.max(0.32, duskFactor));
      mats.warmGlow.color.copy(warmTint);

      if (structures.beamPivot) structures.beamPivot.rotation.y = timeSec * 0.62;
      if (structures.beamMat) structures.beamMat.uniforms.uDuskFactor.value = duskFactor;
      if (structures.portholeMats) {
        for (const pm of structures.portholeMats) pm.color.copy(warmTint);
      }
      if (structures.radarPivot) structures.radarPivot.rotation.y = timeSec * 1.45;

      const windRad = (sortieObj.windDirDeg * Math.PI) / 180;
      const windTilt = clamp(sortieObj.windSpeedKt / 16, 0.25, 1.0);
      structures.windsockPivot.rotation.y = windRad + Math.sin(timeSec * 4.5) * 0.12;
      structures.windsockPivot.rotation.z = -(1 - windTilt) * 0.45 + Math.sin(timeSec * 6.2) * 0.08;

      if (structures.fuelHalo) structures.fuelHalo.rotation.z = timeSec * 0.9;
      if (structures.fuelGroup) {
        structures.fuelGroup.position.y = WATER_LEVEL + 1.45 + Math.sin(timeSec * 2.1) * 0.35;
        structures.fuelGroup.rotation.z = Math.sin(timeSec * 1.6) * 0.06;
      }
      if (structures.buoyBeaconMat) {
        const buoyPulse = Math.sin(timeSec * 3.8) > -0.15;
        structures.buoyBeaconMat.color.set(buoyPulse ? '#ffd452' : '#6e4516');
      }

      // Deterministic updates for active theater landmarks & wildlife
      if (volcano) volcano.update(timeSec, Math.sin(windRad) * 0.9, Math.cos(windRad) * 0.5);
      if (waterfall) waterfall.update(timeSec, camera);
      if (windmill) windmill.update(timeSec, sortieObj.windSpeedKt, duskFactor);
      if (harborLife) harborLife.update(timeSec, duskFactor);
      if (dolphinPod) dolphinPod.update(timeSec);
      if (regionalWorld) regionalWorld.update(timeSec);
      if (jigsawStreamer && camera) jigsawStreamer.update(camera.position.x, camera.position.z);
      if (ambientParticles) ambientParticles.update(timeSec, camera?.position);
      seagullFlock.update(timeSec);

      if (structures.radioLamp) {
        const blink = Math.sin(timeSec * 4.4) > 0.1;
        structures.radioLamp.material.color.set(blink ? '#ff3b30' : '#4a1410');
      }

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
        if (sb.sailRig) sb.sailRig.rotation.y = Math.sin(timeSec * 1.8 + r.phase) * 0.08;
      }

      const whiteCount = clamp(Math.round((glideslopeDeg - 1.5) / 1.1), 0, 4);
      structures.papiLamps.forEach((lamp, i) => {
        const isW = i < whiteCount;
        lamp.material.color.set(isW ? '#fff8df' : '#ff473a');
        structures.papiHalos[i].material.color.set(isW ? '#fff2c2' : '#ff5040');
      });
      if (camera) {
        for (const hs of structures.haloSprites) hs.quaternion.copy(camera.quaternion);
      }

      // Active Ring Focus vs Subtle Dimmed Non-Active / Cleared Rings (eliminates sky donut clutter!)
      for (const r of ringSet.rings) {
        r.spinner.rotation.z = timeSec * (r.cleared ? 0.3 : 1.5);
        if (r.cleared) {
          r.outer.material.color.set('#56d690');
          r.outer.material.emissive.set('#229b5b');
          r.outer.material.emissiveIntensity = 0.16;
          r.outer.material.opacity = 0.24;
          r.inner.material.opacity = 0.06;
          r.chevronMat.opacity = 0.16;
          r.group.scale.setScalar(0.86);
        } else if (r.index === activeRingIdx) {
          const pulse = 0.88 + Math.sin(timeSec * 5.0) * 0.18;
          r.outer.material.color.set('#ffe27a');
          r.outer.material.emissive.set('#ffa61f');
          r.outer.material.emissiveIntensity = 0.88 * pulse;
          r.outer.material.opacity = 1.0;
          r.inner.material.color.set('#fff3b0');
          r.inner.material.opacity = 0.44;
          r.chevronMat.opacity = 1.0;
          r.group.scale.setScalar(1.0);
        } else if (r.index === activeRingIdx + 1) {
          r.outer.material.color.set('#f5be48');
          r.outer.material.emissive.set('#e08a18');
          r.outer.material.emissiveIntensity = 0.42;
          r.outer.material.opacity = 0.68;
          r.inner.material.opacity = 0.22;
          r.chevronMat.opacity = 0.65;
          r.group.scale.setScalar(0.95);
        } else {
          r.outer.material.color.set('#e5b04a');
          r.outer.material.emissive.set('#b87218');
          r.outer.material.emissiveIntensity = 0.18;
          r.outer.material.opacity = 0.28;
          r.inner.material.opacity = 0.08;
          r.chevronMat.opacity = 0.24;
          r.group.scale.setScalar(0.88);
        }
      }

      for (const d of dropSet.drops) {
        d.beacon.material.color.set(d.hit ? '#56e095' : '#5ee6e8');
        d.beacon.scale.setScalar(d.hit ? 0.88 : 0.96 + Math.sin(timeSec * 3.8 + d.index) * 0.08);
      }

      for (const b of birdSet.birds) {
        const a = timeSec * b.speed + b.phase;
        b.group.position.set(b.cx + Math.cos(a) * b.rad, b.alt + Math.sin(a * 2.0) * 3.0, b.cz + Math.sin(a) * b.rad);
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
