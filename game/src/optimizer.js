/**
 * Zero-Lag WebGL2 Performance Optimizer & LOD Utilities for Cloudburst Mail (v8).
 * Enforces smooth 60 FPS across mobile browsers, desktops, and headless SwiftShader:
 *  - DPR cap (max 1.5x hardware, 1.0x software)
 *  - Single-draw-call InstancedMesh prop batching with deterministic matrix packing
 *  - Multi-tier Distance LOD assembly
 *  - Spatial chunk frustum/radius visibility culling
 *  - Live draw-call / triangle budget telemetry (target <= 120 draw calls)
 */
import * as THREE from '../vendor/three.module.min.js';

/**
 * Clamp renderer pixel ratio so high-DPI mobile screens never over-shade fill rate.
 */
export function capRendererPixelRatio(renderer, maxDpr = 1.5, isSoftware = false) {
  const nativeDpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
  const clamped = isSoftware ? 1.0 : Math.min(nativeDpr, maxDpr);
  renderer.setPixelRatio(clamped);
  return clamped;
}

/**
 * Pack N repeated static props (trees, buildings, lamps, containers) into a single InstancedMesh
 * draw call. Each transform entry supports { x, y, z, rx?, ry?, rz?, sx?, sy?, sz?, color? }.
 */
export function createInstancedPropBatch(geometry, material, transforms, opts = {}) {
  const count = transforms.length;
  if (count === 0) return new THREE.Group();

  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.castShadow = Boolean(opts.castShadow);
  mesh.receiveShadow = opts.receiveShadow !== false;

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  let hasColor = false;

  for (let i = 0; i < count; i++) {
    const t = transforms[i];
    dummy.position.set(t.x || 0, t.y || 0, t.z || 0);
    dummy.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0);
    const sx = t.sx ?? t.s ?? 1;
    const sy = t.sy ?? t.s ?? 1;
    const sz = t.sz ?? t.s ?? 1;
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (t.color) {
      hasColor = true;
      tmpColor.set(t.color);
      mesh.setColorAt(i, tmpColor);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (hasColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

/**
 * Build a multi-distance THREE.LOD object from [{ object, distance }, ...].
 */
export function createDistanceLOD(levels) {
  const lod = new THREE.LOD();
  for (const lvl of levels) {
    if (lvl && lvl.object) lod.addLevel(lvl.object, lvl.distance || 0);
  }
  return lod;
}

/**
 * Coarse 2D grid chunk manager that hides distant detail props outside activeRadius chunks
 * while keeping monumental horizon landmarks untouched.
 */
export function createSpatialChunkManager(chunkSize = 360, activeRadiusChunks = 3) {
  const buckets = new Map();

  function keyOf(cx, cz) {
    return `${cx},${cz}`;
  }

  function register(object3D, wx, wz) {
    const cx = Math.floor(wx / chunkSize);
    const cz = Math.floor(wz / chunkSize);
    const k = keyOf(cx, cz);
    let bucket = buckets.get(k);
    if (!bucket) {
      bucket = { cx, cz, items: [] };
      buckets.set(k, bucket);
    }
    bucket.items.push(object3D);
  }

  function updateVisibility(camX, camZ) {
    const ccx = Math.floor(camX / chunkSize);
    const ccz = Math.floor(camZ / chunkSize);
    for (const bucket of buckets.values()) {
      const visible =
        Math.abs(bucket.cx - ccx) <= activeRadiusChunks &&
        Math.abs(bucket.cz - ccz) <= activeRadiusChunks;
      for (let i = 0; i < bucket.items.length; i++) {
        bucket.items[i].visible = visible;
      }
    }
  }

  return { register, updateVisibility, size: () => buckets.size };
}

/**
 * Snapshot live WebGL2 draw-call, triangle, and texture counts for QA budget enforcement.
 */
export function readPerfBudget(renderer) {
  const r = renderer?.info?.render || {};
  const m = renderer?.info?.memory || {};
  return {
    calls: r.calls || 0,
    triangles: r.triangles || 0,
    geometries: m.geometries || 0,
    textures: m.textures || 0,
    withinBudget: (r.calls || 0) <= 120,
  };
}

/**
 * Shared Geometry & Material Deduplication Cache (reduces WebGL program & VBO swaps).
 */
export function createResourceCache() {
  const geometries = new Map();
  const materials = new Map();

  function getGeometry(key, factory) {
    let g = geometries.get(key);
    if (!g) {
      g = factory();
      geometries.set(key, g);
    }
    return g;
  }

  function getMaterial(key, factory) {
    let m = materials.get(key);
    if (!m) {
      m = factory();
      materials.set(key, m);
    }
    return m;
  }

  function dispose() {
    for (const g of geometries.values()) g.dispose();
    for (const m of materials.values()) m.dispose();
    geometries.clear();
    materials.clear();
  }

  return { getGeometry, getMaterial, dispose, counts: () => ({ geometries: geometries.size, materials: materials.size }) };
}
