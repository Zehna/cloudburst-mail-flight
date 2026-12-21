/**
 * Lightweight WebGL2 VFX pool: wingtip vortex vapor ribbons, exhaust/damage smoke,
 * golden ring-pass bursts, low-altitude sea spray, rain streaks, and parachute mail sacks.
 */
import * as THREE from '../vendor/three.module.min.js';
import { createSoftParticleTexture } from './textures.js';
import { createKelvinWakeMaterial } from './shaders.js';
import { WATER_LEVEL } from './config.js';

function createRibbon(maxPts, colorHex) {
  const positions = new Float32Array(maxPts * 2 * 3);
  const alphas = new Float32Array(maxPts * 2);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  const indices = [];
  for (let i = 0; i < maxPts - 1; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geom.setIndex(indices);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.36 },
    },
    vertexShader: /* glsl */ `
      attribute float aAlpha;
      varying float vAlpha;
      void main() {
        vAlpha = aAlpha;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float a = vAlpha * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.frustumCulled = false;
  return { mesh, mat, positions, alphas, history: [], maxPts };
}

function pushRibbon(ribbon, worldPt, halfWidth) {
  ribbon.history.unshift({ x: worldPt.x, y: worldPt.y, z: worldPt.z, w: halfWidth });
  if (ribbon.history.length > ribbon.maxPts) ribbon.history.pop();
  const arr = ribbon.positions;
  const al = ribbon.alphas;
  for (let i = 0; i < ribbon.maxPts; i++) {
    const p = ribbon.history[Math.min(i, ribbon.history.length - 1)];
    const t = 1 - i / Math.max(1, ribbon.maxPts - 1);
    const hw = p.w * (0.18 + 0.82 * t);
    const base = i * 6;
    arr[base] = p.x - hw;
    arr[base + 1] = p.y;
    arr[base + 2] = p.z;
    arr[base + 3] = p.x + hw;
    arr[base + 4] = p.y;
    arr[base + 5] = p.z;
    // Smooth quadratic fade-out along trail length (eliminates harsh cut-off bands!)
    const fade = t * t * Math.min(1, i / 2.2);
    al[i * 2] = fade;
    al[i * 2 + 1] = fade;
  }
  ribbon.mesh.geometry.attributes.position.needsUpdate = true;
  ribbon.mesh.geometry.attributes.aAlpha.needsUpdate = true;
}

export class FlightVFX {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);

    this.leftRibbon = createRibbon(28, '#fffdf7');
    this.rightRibbon = createRibbon(28, '#fffdf7');
    this.group.add(this.leftRibbon.mesh, this.rightRibbon.mesh);

    this.puffTex = createSoftParticleTexture();
    this.particles = [];
    this.pool = [];
    const puffGeom = new THREE.PlaneGeometry(1, 1);

    // Pre-allocate modest sprite pool for smooth SwiftShader frame rate
    for (let i = 0; i < 110; i++) {
      const m = new THREE.Mesh(
        puffGeom,
        new THREE.MeshBasicMaterial({
          map: this.puffTex,
          color: '#ffffff',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      m.visible = false;
      this.group.add(m);
      this.pool.push({ mesh: m, active: false, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, size: 1, grow: 1 });
    }

    // Seaplane Kelvin V-wake ribbon shown when skimming or planing on water
    this.pontoonWakeMat = createKelvinWakeMaterial();
    const pWakeG = new THREE.PlaneGeometry(16, 44, 1, 1);
    pWakeG.rotateX(-Math.PI * 0.5);
    pWakeG.translate(0, 0, 22);
    this.pontoonWake = new THREE.Mesh(pWakeG, this.pontoonWakeMat);
    this.pontoonWake.visible = false;
    this.group.add(this.pontoonWake);

    // Rain streak lines for Golden Squall sortie
    const rainCount = 260;
    const rPos = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const x = (Math.random() - 0.5) * 140;
      const y = (Math.random() - 0.5) * 90;
      const z = (Math.random() - 0.5) * 140;
      rPos[i * 6] = x;
      rPos[i * 6 + 1] = y;
      rPos[i * 6 + 2] = z;
      rPos[i * 6 + 3] = x - 1.2;
      rPos[i * 6 + 4] = y - 6.8;
      rPos[i * 6 + 5] = z;
    }
    const rGeom = new THREE.BufferGeometry();
    rGeom.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    this.rainLines = new THREE.LineSegments(
      rGeom,
      new THREE.LineBasicMaterial({ color: '#e8eef8', transparent: true, opacity: 0.34 })
    );
    this.rainLines.visible = false;
    this.group.add(this.rainLines);

    // Parcel mesh template group pool for Sortie 2 mail drops
    this.parcelMeshes = new Map();
    this.tmpL = new THREE.Vector3();
    this.tmpR = new THREE.Vector3();
  }

  seedTrails(aircraft) {
    aircraft.group.updateMatrixWorld(true);
    aircraft.leftTipAnchor.getWorldPosition(this.tmpL);
    aircraft.rightTipAnchor.getWorldPosition(this.tmpR);
    // Trail directly aft along aircraft local +Z axis so seeded ribbons always match heading!
    const aft = new THREE.Vector3(0, 0, 1).applyQuaternion(aircraft.group.quaternion).normalize();
    this.leftRibbon.history = [];
    this.rightRibbon.history = [];
    for (let i = 19; i >= 0; i--) {
      const dist = i * 1.45;
      pushRibbon(this.leftRibbon, { x: this.tmpL.x + aft.x * dist, y: this.tmpL.y + aft.y * dist, z: this.tmpL.z + aft.z * dist }, 0.26);
      pushRibbon(this.rightRibbon, { x: this.tmpR.x + aft.x * dist, y: this.tmpR.y + aft.y * dist, z: this.tmpR.z + aft.z * dist }, 0.26);
    }
  }

  spawnPuff(x, y, z, vx, vy, vz, size, grow, maxLife, colorHex) {
    const p = this.pool.find((item) => !item.active);
    if (!p) return;
    p.active = true;
    p.life = 0;
    p.maxLife = maxLife;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.size = size;
    p.grow = grow;
    p.mesh.visible = true;
    p.mesh.position.set(x, y, z);
    p.mesh.scale.setScalar(size);
    p.mesh.material.color.set(colorHex);
    p.mesh.material.opacity = 0.82;
  }

  burstRing(x, y, z) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      this.spawnPuff(
        x + Math.cos(a) * 14,
        y + Math.sin(a) * 14,
        z,
        Math.cos(a) * 14,
        Math.sin(a) * 14,
        (Math.random() - 0.5) * 6,
        3.6,
        4.2,
        0.78,
        i % 2 === 0 ? '#ffe078' : '#fff7dc'
      );
    }
  }

  burstSparks(x, y, z) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 8 + Math.random() * 18;
      this.spawnPuff(
        x, y, z,
        Math.cos(a) * spd,
        5 + Math.random() * 12,
        Math.sin(a) * spd,
        1.4,
        1.2,
        0.55,
        i % 2 === 0 ? '#ffe57f' : '#ff7b2e'
      );
    }
  }

  burstCrash(x, y, z, water = false) {
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 6 + Math.random() * 18;
      this.spawnPuff(
        x, y, z,
        Math.cos(a) * spd,
        8 + Math.random() * 14,
        Math.sin(a) * spd,
        water ? 4.8 : 4.2,
        9.0,
        1.1,
        water ? '#eef9ff' : i % 3 === 0 ? '#ff9848' : '#4a4a4e'
      );
    }
  }

  update(aircraft, state, sortie, camera, dt, timeSec, showRain) {
    // Wingtip vortex ribbons intensify during turns & ring boost
    aircraft.group.updateMatrixWorld(true);
    aircraft.leftTipAnchor.getWorldPosition(this.tmpL);
    aircraft.rightTipAnchor.getWorldPosition(this.tmpR);
    const trailW = state.boostTimer > 0 || state.boosting ? 0.52 : Math.abs(state.roll) > 0.35 ? 0.36 : 0.24;
    if (!state.onRunway && !state.ended) {
      pushRibbon(this.leftRibbon, this.tmpL, trailW);
      pushRibbon(this.rightRibbon, this.tmpR, trailW);
    }
    this.leftRibbon.mat.uniforms.uOpacity.value = state.boostTimer > 0 ? 0.48 : 0.28;
    this.rightRibbon.mat.uniforms.uOpacity.value = this.leftRibbon.mat.uniforms.uOpacity.value;

    // Progressive hull damage smoke (white steam < 60%, dark charcoal engine smoke < 40%)
    if (state.hull < 60 && !state.ended && Math.random() < dt * (state.hull < 40 ? 24 : 12)) {
      const dark = state.hull < 40;
      this.spawnPuff(
        state.x, state.y, state.z,
        (Math.random() - 0.5) * 2.5,
        dark ? 3.2 : 2.0,
        (Math.random() - 0.5) * 2.5,
        dark ? 2.2 : 1.5,
        dark ? 6.8 : 4.5,
        dark ? 1.05 : 0.78,
        dark ? '#2d2d34' : '#d6d8df'
      );
    }

    // Twin pontoon bow-spray & Kelvin V-wake when skimming low or floating/planing on water
    const skimming = !state.onRunway && !state.ended && (state.onWater || state.y < WATER_LEVEL + 9);
    this.pontoonWake.visible = skimming && state.speed > 6;
    if (this.pontoonWake.visible) {
      this.pontoonWakeMat.uniforms.uTime.value = timeSec;
      const proximity = state.onWater ? 1.0 : Math.max(0, 1 - (state.y - WATER_LEVEL) / 9);
      this.pontoonWakeMat.uniforms.uOpacity.value = 0.85 * proximity;
      this.pontoonWake.position.set(state.x, WATER_LEVEL + 0.35, state.z);
      this.pontoonWake.rotation.y = state.yaw;
      if (Math.random() < dt * (state.onWater ? 34 : 20)) {
        for (const side of [-1.7, 1.7]) {
          const sx = state.x + Math.cos(state.yaw) * side;
          const sz = state.z - Math.sin(state.yaw) * side;
          this.spawnPuff(sx, WATER_LEVEL + 0.5, sz, (Math.random() - 0.5) * 4.5, 3.6 + Math.random() * 2.5, (Math.random() - 0.5) * 4.5, 2.2, 5.4, 0.58, '#f4fcff');
        }
      }
    }

    // Update active puff particles & billboard toward camera
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(p.size + p.grow * t);
      p.mesh.material.opacity = (1 - t) * 0.78;
      p.mesh.quaternion.copy(camera.quaternion);
    }

    // Rain overlay centered around aircraft for Sortie 3 Golden Squall
    this.rainLines.visible = Boolean(showRain);
    if (this.rainLines.visible) {
      this.rainLines.position.set(state.x, state.y - ((timeSec * 85) % 45), state.z);
    }

    // Sync dropped strapped mail crates + 4 shroud lines + striped vermilion-cream parachutes
    const aliveIds = new Set();
    for (const p of state.activeParcels) {
      aliveIds.add(p);
      let m = this.parcelMeshes.get(p);
      if (!m) {
        m = new THREE.Group();
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 1.15, 1.5),
          new THREE.MeshStandardMaterial({ color: '#b87d44', roughness: 0.86 })
        );
        const strap = new THREE.Mesh(
          new THREE.BoxGeometry(1.58, 0.22, 1.58),
          new THREE.MeshStandardMaterial({ color: '#4d321c', roughness: 0.90 })
        );
        m.add(crate, strap);

        // 4 shroud cords connecting crate corners to parachute canopy rim
        const cordMat = new THREE.MeshBasicMaterial({ color: '#e8dfc8' });
        for (const [cx, cz] of [[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]]) {
          const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.6, 4), cordMat);
          cord.position.set(cx * 1.4, 2.1, cz * 1.4);
          cord.rotation.z = -cx * 0.42;
          cord.rotation.x = cz * 0.42;
          m.add(cord);
        }

        // Striped vermilion-cream ribbed parachute dome (6 gore panels)
        const redGore = new THREE.MeshStandardMaterial({ color: '#d8452c', side: THREE.DoubleSide, roughness: 0.78 });
        const creamGore = new THREE.MeshStandardMaterial({ color: '#fdf5e4', side: THREE.DoubleSide, roughness: 0.78 });
        const step = (Math.PI * 2) / 6;
        for (let g = 0; g < 6; g++) {
          const gore = new THREE.Mesh(
            new THREE.SphereGeometry(2.85, 5, 6, g * step, step, 0, Math.PI * 0.48),
            g % 2 === 0 ? redGore : creamGore
          );
          gore.position.y = 3.55;
          m.add(gore);
        }
        this.group.add(m);
        this.parcelMeshes.set(p, m);
      }
      m.position.set(p.x, p.y, p.z);
      m.rotation.z = Math.sin(timeSec * 4.5 + p.age * 2) * 0.16;
    }
    for (const [k, m] of this.parcelMeshes.entries()) {
      if (!aliveIds.has(k)) {
        this.group.remove(m);
        this.parcelMeshes.delete(k);
      }
    }
  }

  dispose() {
    this.scene.remove(this.group);
  }
}
