/**
 * Cloudburst Mail (v4) — Main entrypoint, Three.js WebGL2 renderer setup,
 * critically-damped 0.32s spring camera transitions, unified RWY 35 THR metrics,
 * cloud-pass mist / boost speed-lines / distant squall lightning, and deterministic ?shot= presets.
 */
import * as THREE from '../vendor/three.module.min.js';
import { getWorldMapSpec, RUNWAY, SORTIES, WEATHER_PRESETS } from './config.js';
import { AIRCRAFT_CATALOG, getAircraftSpec } from './fleet.js';
import { capRendererPixelRatio, readPerfBudget } from './optimizer.js';
import { createAircraft } from './aircraft.js';
import { buildWorld, runwayLocalToWorld } from './world.js';
import { createSkyDomeMaterial } from './shaders.js';
import { createInitialFlightState, stepFlight } from './physics.js';
import { FlightVFX } from './vfx.js';
import { FlightAudio } from './audio.js';
import { FlightHUD } from './hud.js';
import { clamp, damp } from './random.js';

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot'); // start | play | cockpit | approach | paris | end
const mapParam = params.get('map') || 'tropics'; // tropics | japan | paris | fjord
const planeParam = params.get('plane') || 'kestrel'; // kestrel | swallow | albatross | shinden | mirage | zephyr
const seedParam = Number(params.get('seed') ?? '1') || 1;

const canvas = document.getElementById('game');
const hudRoot = document.getElementById('hud');
const statusEl = document.getElementById('status');

// Detect software WebGL rasterizers (SwiftShader/llvmpipe) to optimize interactive play FPS
// while preserving crisp full 1280x720 quality during deterministic ?shot= captures!
function detectSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    return /swiftshader|llvmpipe|software|mesa/i.test(name);
  } catch {
    return false;
  }
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const isSoftwareGL = !shotParam && detectSoftwareRenderer(renderer.getContext());
capRendererPixelRatio(renderer, 1.5, isSoftwareGL);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.22, 4200);

const hemiLight = new THREE.HemisphereLight('#98d2ff', '#4e6f56', 1.15);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight('#fff2cf', 3.1);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(isSoftwareGL ? 512 : 1024, isSoftwareGL ? 512 : 1024);
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 650;
sunLight.shadow.camera.left = -190;
sunLight.shadow.camera.right = 190;
sunLight.shadow.camera.top = 190;
sunLight.shadow.camera.bottom = -190;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.04;
scene.add(sunLight);
scene.add(sunLight.target);

// Procedural Sky + Sun + Ocean PMREM IBL environment generator (zero external HDRI!)
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
let envRenderTarget = null;

function buildProceduralEnvMap(preset) {
  if (envRenderTarget) {
    envRenderTarget.dispose();
    envRenderTarget = null;
  }
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(
    new THREE.SphereGeometry(50, 24, 16),
    createSkyDomeMaterial(preset)
  );
  envScene.add(envSky);

  // Subtle warm-azure ocean bounce on lower hemisphere (avoids mint tint on wing undersides!)
  const bounceCol = new THREE.Color(preset.waterDeep).lerp(new THREE.Color('#7a8ea0'), 0.45);
  const oceanBounce = new THREE.Mesh(
    new THREE.CircleGeometry(48, 24),
    new THREE.MeshBasicMaterial({ color: bounceCol, side: THREE.DoubleSide })
  );
  oceanBounce.rotation.x = -Math.PI * 0.5;
  oceanBounce.position.y = -4;
  envScene.add(oceanBounce);

  // Bright directional sun reflector disc for crisp specular highlights on brass & aircraft paint
  const sunVec = new THREE.Vector3(...preset.sunDir).normalize().multiplyScalar(32);
  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(4.5, 12, 10),
    new THREE.MeshBasicMaterial({ color: preset.sunColor })
  );
  sunOrb.position.copy(sunVec);
  envScene.add(sunOrb);

  envRenderTarget = pmremGenerator.fromScene(envScene, 0.04);
  scene.environment = envRenderTarget.texture;
  scene.environmentIntensity = 0.92;
}

const aircraft = createAircraft();
scene.add(aircraft.group);
const vfx = new FlightVFX(scene);
const audio = new FlightAudio();

let sortieIndex = 0;
let currentMapSpec = getWorldMapSpec(mapParam);
let currentPlaneSpec = getAircraftSpec(planeParam);
let currentSortie = SORTIES[0];
let currentPreset = WEATHER_PRESETS[currentMapSpec.weather] || WEATHER_PRESETS[currentSortie.weather];
let world = null;
let state = createInitialFlightState(currentSortie, currentPlaneSpec);
let screen = 'start'; // start | play | end
let cameraMode = 'chase'; // chase | cockpit | wing
let timeSec = 0;
let forcedShot = false;
let shotCamOverride = null;

// Smooth camera rig & 0.32s Chase <-> Cockpit spring transition trackers
const camPosSmooth = new THREE.Vector3(50, 96, 380);
const camLookSmooth = new THREE.Vector3(42, 86, 340);
const camUpSmooth = new THREE.Vector3(0, 1, 0);
const camBlend = { active: false, t: 1, dur: 0.32, startPos: new THREE.Vector3(), startLook: new THREE.Vector3(), startUp: new THREE.Vector3(0, 1, 0), startFov: 56 };

// Screen-space atmospheric FX state
const fxState = { boostAlpha: 0, cloudMist: 0, lightningAlpha: 0 };

// Input state (keyboard + optional mouse-drag virtual yoke + double-tap R guard)
const keys = new Set();
const pointerDrag = { active: false, x: 0, y: 0, pitch: 0, roll: 0 };
const inputState = { pitch: 0, roll: 0, yaw: 0, throttleDelta: 0, boost: false, brake: false, dropParcel: false };
let lastResetTapAt = 0;

function announce(msg) {
  statusEl.textContent = msg;
}

function applyLighting(preset) {
  scene.fog = new THREE.Fog(preset.fogColor, preset.fogNear, preset.fogFar);
  renderer.toneMappingExposure = preset.exposure;
  hemiLight.color.set(preset.hemiSky);
  hemiLight.groundColor.set(preset.hemiGround);
  hemiLight.intensity = preset.hemiIntensity * 0.85;
  sunLight.color.set(preset.sunColor);
  sunLight.intensity = preset.sunIntensity;
  buildProceduralEnvMap(preset);
}

function loadSortie(idx, goPlay = false, mapOverride = null, planeOverride = null) {
  sortieIndex = (idx + SORTIES.length) % SORTIES.length;
  currentSortie = SORTIES[sortieIndex];
  if (mapOverride) currentMapSpec = getWorldMapSpec(mapOverride);
  if (planeOverride) currentPlaneSpec = getAircraftSpec(planeOverride);
  aircraft.setAircraftId(currentPlaneSpec.id);
  const weatherKey = currentMapSpec.id === 'tropics' ? currentSortie.weather : currentMapSpec.weather;
  currentPreset = WEATHER_PRESETS[weatherKey] || WEATHER_PRESETS.golden;
  if (world) world.dispose();
  applyLighting(currentPreset);
  world = buildWorld(scene, currentPreset, currentSortie, seedParam, currentMapSpec.id);
  state = createInitialFlightState(currentSortie, currentPlaneSpec);
  forcedShot = false;
  shotCamOverride = null;
  cameraMode = 'chase';
  camBlend.active = false;
  screen = goPlay ? 'play' : 'start';
  aircraft.update(state, 0.2, cameraMode, true);
  vfx.seedTrails(aircraft);
  syncCameraImmediate();
  announce(`${currentMapSpec.name} · ${currentPlaneSpec.name} ready.`);
}

function cycleCamera() {
  const order = ['chase', 'cockpit', 'wing'];
  // Capture current camera pose for smooth 0.32s spring transition!
  camBlend.startPos.copy(camera.position);
  camBlend.startLook.copy(camLookSmooth);
  camBlend.startUp.copy(camera.up);
  camBlend.startFov = camera.fov;
  camBlend.t = 0;
  camBlend.active = true;
  cameraMode = order[(order.indexOf(cameraMode) + 1) % order.length];
  audio.playClick();
  announce(`Camera switched to ${cameraMode}`);
}

const hud = new FlightHUD(hudRoot, {
  onSelectMap(mapId) {
    audio.unlock();
    audio.playClick();
    loadSortie(sortieIndex, false, mapId, currentPlaneSpec.id);
  },
  onSelectAircraft(planeId) {
    audio.unlock();
    audio.playClick();
    loadSortie(sortieIndex, false, currentMapSpec.id, planeId);
  },
  onSelectSortie(id) {
    audio.unlock();
    audio.playClick();
    loadSortie(id, false);
  },
  onStart() {
    audio.unlock();
    audio.playClick();
    screen = 'play';
    announce(`Sortie started: ${currentSortie.title}`);
  },
  onCycleCamera() {
    audio.unlock();
    cycleCamera();
  },
  onToggleMute() {
    audio.unlock();
    audio.setMuted(!audio.muted);
  },
  onRestart() {
    audio.unlock();
    audio.playClick();
    loadSortie(sortieIndex, true);
  },
  onMenu() {
    audio.unlock();
    audio.playClick();
    loadSortie(sortieIndex, false);
  },
  onNextSortie() {
    audio.unlock();
    audio.playClick();
    loadSortie(sortieIndex + 1, true);
  },
});

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  audio.unlock();
  keys.add(e.code);
  if (e.code === 'KeyC') cycleCamera();
  if (e.code === 'KeyM') audio.setMuted(!audio.muted);
  if (e.code === 'KeyR' && screen === 'end') {
    loadSortie(sortieIndex, true);
  } else if (e.code === 'KeyR' && screen === 'play') {
    const nowMs = performance.now();
    if (nowMs - lastResetTapAt < 1500) {
      lastResetTapAt = 0;
      loadSortie(sortieIndex, true);
    } else {
      lastResetTapAt = nowMs;
      state.bannerText = 'PRESS R AGAIN TO RESTART SORTIE';
      state.bannerTimer = 1.6;
    }
  }
  if (e.code === 'KeyP' && screen === 'play') state.paused = !state.paused;
  if (e.code === 'Enter' && screen === 'end') {
    loadSortie(sortieIndex, true);
  } else if ((e.code === 'KeyF' || e.code === 'Enter') && screen === 'play' && !state.ended) {
    inputState.dropParcel = true;
  }
  if (e.code >= 'Digit1' && e.code <= 'Digit6') {
    const idx = Number(e.code.slice(5)) - 1;
    const spec = AIRCRAFT_CATALOG[idx];
    if (spec) {
      currentPlaneSpec = aircraft.setAircraftId(spec.id);
      if (screen === 'start') loadSortie(sortieIndex, false, currentMapSpec.id, spec.id);
      else {
        state.cargoMax = spec.cargoSlots;
        state.cargoCount = Math.min(state.cargoCount ?? spec.cargoSlots, spec.cargoSlots);
        state.fuelCap = spec.fuelCap;
        state.bannerText = `AIRCRAFT: ${spec.name.toUpperCase()} (${spec.maxSpeedKt} KT)`;
        state.bannerTimer = 2.0;
      }
    }
  }
  if (e.code === 'Enter' && screen === 'start') {
    screen = 'play';
    audio.playClick();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  pointerDrag.active = true;
  pointerDrag.x = e.clientX;
  pointerDrag.y = e.clientY;
});
window.addEventListener('pointermove', (e) => {
  if (!pointerDrag.active) return;
  const dx = clamp((e.clientX - pointerDrag.x) / 110, -1, 1);
  const dy = clamp((e.clientY - pointerDrag.y) / 90, -1, 1);
  pointerDrag.roll = dx;
  pointerDrag.pitch = dy;
});
window.addEventListener('pointerup', () => {
  pointerDrag.active = false;
  pointerDrag.roll = 0;
  pointerDrag.pitch = 0;
});

function readInputs() {
  let pitch = 0;
  let roll = 0;
  let yaw = 0;
  let throttleDelta = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) pitch -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) pitch += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) roll -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) roll += 1;
  if (keys.has('KeyQ')) yaw += 1;
  if (keys.has('KeyE')) yaw -= 1;
  if (keys.has('Equal') || keys.has('KeyU')) throttleDelta += 1;
  if (keys.has('Minus') || keys.has('KeyJ')) throttleDelta -= 1;

  inputState.pitch = clamp(pitch + pointerDrag.pitch, -1, 1);
  inputState.roll = clamp(roll + pointerDrag.roll, -1, 1);
  inputState.yaw = yaw;
  inputState.throttleDelta = throttleDelta;
  inputState.boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
  inputState.brake = keys.has('Space') || keys.has('KeyB');
}

/** Single-source threshold coordinates & distance shared by 3D waypoint & lower-right PAPI card. */
function getRunwayThresholdMetrics() {
  const thresh = runwayLocalToWorld(0, RUNWAY.length * 0.35);
  const horiz = Math.max(12, Math.hypot(thresh.x - state.x, thresh.z - state.z));
  const dist3d = Math.hypot(thresh.x - state.x, RUNWAY.elevation - state.y, thresh.z - state.z);
  const dy = Math.max(0.5, state.y - RUNWAY.elevation);
  const glideslopeDeg = clamp((Math.atan2(dy, horiz) * 180) / Math.PI, 0.5, 14);
  return { thresh, distM: dist3d, glideslopeDeg };
}

function getActiveTarget(rwMetrics) {
  if (currentSortie.mode === 'drop') {
    const nextDrop = world.drops.find((d) => !d.hit);
    if (nextDrop) {
      return {
        kind: 'drop',
        label: nextDrop.label,
        x: nextDrop.x,
        y: nextDrop.y + 8,
        z: nextDrop.z,
        dist: Math.hypot(nextDrop.x - state.x, nextDrop.y - state.y, nextDrop.z - state.z),
      };
    }
  }
  const nextRing = world.rings.find((r) => !r.cleared);
  if (nextRing) {
    return {
      kind: 'ring',
      label: `RING ${nextRing.index + 1}`,
      x: nextRing.x,
      y: nextRing.y,
      z: nextRing.z,
      dist: Math.hypot(nextRing.x - state.x, nextRing.y - state.y, nextRing.z - state.z),
    };
  }
  return {
    kind: 'runway',
    label: `${RUNWAY.label} THR`,
    x: rwMetrics.thresh.x,
    y: RUNWAY.elevation + 5,
    z: rwMetrics.thresh.z,
    dist: rwMetrics.distM,
  };
}

function projectWaypoint(target) {
  if (!target) return null;
  const v = new THREE.Vector3(target.x, target.y, target.z);
  v.project(camera);
  let nx = v.x;
  let ny = v.y;
  if (v.z > 1) {
    nx = -nx;
    ny = -ny;
  }
  const sx = clamp((nx * 0.5 + 0.5) * window.innerWidth, 90, window.innerWidth - 90);
  const sy = clamp((-ny * 0.5 + 0.5) * window.innerHeight, 92, window.innerHeight - 92);
  return { x: sx, y: sy };
}

function updateSunShadowAnchor() {
  const dir = new THREE.Vector3(...currentPreset.sunDir).normalize();
  sunLight.target.position.set(state.x, state.y - 12, state.z);
  sunLight.position.copy(sunLight.target.position).addScaledVector(dir, 320);
}

function getCameraGoalPose(mode) {
  aircraft.group.updateMatrixWorld(true);
  if (mode === 'cockpit') {
    const pos = new THREE.Vector3(0, 1.52, 0.66).applyMatrix4(aircraft.group.matrixWorld);
    const look = new THREE.Vector3(0, 1.03, -18).applyMatrix4(aircraft.group.matrixWorld);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(aircraft.group.quaternion);
    return { pos, look, up, fov: state.boosting || state.boostTimer > 0 ? 68 : 62 };
  }
  const isWing = mode === 'wing';
  const localOff = isWing ? new THREE.Vector3(9.2, 2.4, 5.2) : new THREE.Vector3(2.4, 3.9, 14.4);
  const pos = localOff.applyMatrix4(aircraft.group.matrixWorld);
  pos.y = Math.max(pos.y, 5.2);
  const look = new THREE.Vector3(0, 0.8, -26).applyMatrix4(aircraft.group.matrixWorld);
  const up = new THREE.Vector3(0, 1, 0);
  return { pos, look, up, fov: state.boosting || state.boostTimer > 0 ? 64 : 56 };
}

function syncCameraImmediate() {
  aircraft.group.updateMatrixWorld(true);
  if (shotCamOverride) {
    camera.fov = shotCamOverride.fov;
    camera.updateProjectionMatrix();
    camera.up.copy(shotCamOverride.rollUp || new THREE.Vector3(0, 1, 0));
    camera.position.copy(shotCamOverride.pos);
    camera.lookAt(shotCamOverride.look);
    camPosSmooth.copy(shotCamOverride.pos);
    camLookSmooth.copy(shotCamOverride.look);
    return;
  }
  const goal = getCameraGoalPose(cameraMode);
  camera.fov = goal.fov;
  camera.updateProjectionMatrix();
  camera.up.copy(goal.up);
  camera.position.copy(goal.pos);
  camera.lookAt(goal.look);
  camPosSmooth.copy(goal.pos);
  camLookSmooth.copy(goal.look);
  camUpSmooth.copy(goal.up);
}

function updateCamera(dt) {
  aircraft.group.updateMatrixWorld(true);

  if (shotCamOverride) {
    camera.fov = shotCamOverride.fov;
    camera.updateProjectionMatrix();
    camera.up.copy(shotCamOverride.rollUp || new THREE.Vector3(0, 1, 0));
    camera.position.copy(shotCamOverride.pos);
    camera.lookAt(shotCamOverride.look);
    return;
  }

  if (screen === 'start') {
    const a = 0.55 + timeSec * 0.14;
    state.x = RUNWAY.x - 105 + Math.cos(a) * 155;
    state.z = RUNWAY.z + 95 + Math.sin(a) * 135;
    state.y = 76 + Math.sin(a * 1.5) * 6;
    state.yaw = -a;
    state.pitch = 0.04;
    state.roll = 0.24;
    aircraft.update(state, timeSec, 'chase', false);

    const camPos = new THREE.Vector3(-12, 5.2, 16.5).applyMatrix4(aircraft.group.matrixWorld);
    const look = new THREE.Vector3(38, 52, -195);
    camera.fov = 52;
    camera.updateProjectionMatrix();
    camera.up.set(0, 1, 0);
    camera.position.copy(camPos);
    camera.lookAt(look.lerp(aircraft.group.position, 0.72));
    return;
  }

  const goal = getCameraGoalPose(cameraMode);

  // Smooth 0.32s spring transition when toggling Chase <-> Cockpit <-> Wingtip
  if (camBlend.active) {
    camBlend.t = Math.min(1, camBlend.t + dt / camBlend.dur);
    const ease = 1 - Math.pow(1 - camBlend.t, 3);
    camPosSmooth.lerpVectors(camBlend.startPos, goal.pos, ease);
    camLookSmooth.lerpVectors(camBlend.startLook, goal.look, ease);
    camUpSmooth.lerpVectors(camBlend.startUp, goal.up, ease).normalize();
    camera.fov = camBlend.startFov + (goal.fov - camBlend.startFov) * ease;
    camera.updateProjectionMatrix();
    camera.up.copy(camUpSmooth);
    camera.position.copy(camPosSmooth);
    camera.lookAt(camLookSmooth);
    if (camBlend.t >= 1) camBlend.active = false;
    return;
  }

  if (cameraMode === 'cockpit') {
    camera.fov = damp(camera.fov, goal.fov, 5, dt);
    camera.updateProjectionMatrix();
    if (state.shake > 0.01) {
      goal.pos.x += (Math.random() - 0.5) * state.shake * 0.06;
      goal.pos.y += (Math.random() - 0.5) * state.shake * 0.06;
    }
    camPosSmooth.copy(goal.pos);
    camLookSmooth.copy(goal.look);
    camUpSmooth.copy(goal.up);
    camera.up.copy(camUpSmooth);
    camera.position.copy(camPosSmooth);
    camera.lookAt(camLookSmooth);
    return;
  }

  camera.fov = damp(camera.fov, goal.fov, 4.5, dt);
  camera.updateProjectionMatrix();
  camPosSmooth.lerp(goal.pos, 1 - Math.exp(-6.5 * dt));
  camLookSmooth.lerp(goal.look, 1 - Math.exp(-10.0 * dt));
  camUpSmooth.lerp(goal.up, 1 - Math.exp(-8.0 * dt)).normalize();
  if (state.shake > 0.01) {
    camPosSmooth.x += (Math.random() - 0.5) * state.shake * 0.4;
    camPosSmooth.y += (Math.random() - 0.5) * state.shake * 0.4;
  }
  camera.up.copy(camUpSmooth);
  camera.position.copy(camPosSmooth);
  camera.lookAt(camLookSmooth);
}

/** Update screen-space VFX overlays (boost radial lines, cloud-pass mist, squall lightning). */
function updateScreenFX(dt) {
  const boostTarget = state.boosting || state.boostTimer > 0 ? 0.65 : 0;
  fxState.boostAlpha = damp(fxState.boostAlpha, boostTarget, 6.5, dt);

  let inCloud = 0;
  if (world && world.cloudCenters) {
    for (const c of world.cloudCenters) {
      const d = Math.hypot(state.x - c.x, state.y - c.y, state.z - c.z);
      if (d < c.r) {
        inCloud = Math.max(inCloud, clamp(1 - d / c.r, 0, 1));
      }
    }
  }
  fxState.cloudMist = damp(fxState.cloudMist, inCloud * 0.85, 5.0, dt);

  // Subtle distant storm-break lightning pulse in Sortie 03 Golden Squall
  if (currentPreset.rain && !forcedShot) {
    const wave = Math.sin(timeSec * 0.9) * Math.sin(timeSec * 3.7);
    fxState.lightningAlpha = wave > 0.93 ? (wave - 0.93) * 8.5 : damp(fxState.lightningAlpha, 0, 10, dt);
  } else {
    fxState.lightningAlpha = 0;
  }
}

/** Configure exact deterministic screenshot presets triggered by ?shot=... query. */
function applyShotPreset(shot) {
  forcedShot = true;
  if (shot === 'start') {
    loadSortie(0, false);
    forcedShot = true;
    timeSec = 1.4;
    state.x = 202;
    state.y = 76;
    state.z = -106;
    state.yaw = 0.78;
    state.pitch = 0.06;
    state.roll = 0.25;
    state.speed = 62;
    state.throttle = 0.80;
    aircraft.update(state, timeSec, 'chase', true);
    vfx.seedTrails(aircraft);
    aircraft.group.updateMatrixWorld(true);
    shotCamOverride = {
      fov: 50,
      pos: new THREE.Vector3(198, 80, -48),
      look: new THREE.Vector3(160, 56, -210),
    };
    return;
  }

  if (shot === 'play') {
    loadSortie(0, true);
    forcedShot = true;
    timeSec = 3.1;
    world.rings.forEach((r, i) => { if (i < 10) r.cleared = true; });
    state.ringsCleared = 10;
    state.cargoCount = 6;
    state.score = 4850;
    state.combo = 4;
    state.comboTimer = 8.0;
    state.fuel = 84;
    state.hull = 100;
    state.elapsed = 58.2;
    state.speed = 68; // ~132 kt
    state.throttle = 0.86;
    state.boostTimer = 1.2;
    fxState.boostAlpha = 0.35;
    const pos = runwayLocalToWorld(18, 455);
    state.x = pos.x;
    state.y = 76;
    state.z = pos.z;
    state.yaw = 0.25;
    state.pitch = -0.03;
    state.roll = -0.10;
    aircraft.update(state, timeSec, 'chase', true);
    vfx.seedTrails(aircraft);
    aircraft.group.updateMatrixWorld(true);
    shotCamOverride = {
      fov: 54,
      pos: new THREE.Vector3(3.6, 3.9, 14.0).applyMatrix4(aircraft.group.matrixWorld),
      look: new THREE.Vector3(-2, -1.2, -55).applyMatrix4(aircraft.group.matrixWorld),
    };
    return;
  }

  if (shot === 'cockpit') {
    loadSortie(0, true, mapParam || 'japan', planeParam || 'shinden');
    forcedShot = true;
    timeSec = 4.2;
    cameraMode = 'cockpit';
    world.rings.forEach((r, i) => { if (i < 11) r.cleared = true; });
    state.ringsCleared = 11;
    state.score = 5650;
    state.combo = 4;
    state.fuel = 72;
    state.hull = 94;
    state.elapsed = 78.4;
    state.speed = 68; // ~132 kt
    state.throttle = 0.82;
    // Panoramic open brass cockpit framing Giant Floating O-Torii + Ring 12 past Torii + Unobstructed Mt. Fuji!
    const isJapan = currentMapSpec.id === 'japan';
    if (isJapan && world.rings[11]) {
      const r12 = runwayLocalToWorld(-2, 92);
      world.rings[11].x = r12.x;
      world.rings[11].y = 44;
      world.rings[11].z = r12.z;
      world.rings[11].group.position.set(r12.x, 44, r12.z);
    }
    const pos = isJapan ? runwayLocalToWorld(-2, 304) : runwayLocalToWorld(-2, 265);
    state.x = pos.x;
    state.y = isJapan ? 42.2 : 56;
    state.z = pos.z;
    state.yaw = RUNWAY.headingRad;
    state.pitch = isJapan ? -0.045 : -0.04;
    state.roll = 0.02;
    aircraft.update(state, timeSec, 'cockpit', true);
    aircraft.group.updateMatrixWorld(true);
    shotCamOverride = {
      fov: 62,
      pos: new THREE.Vector3(0, 1.52, 0.66).applyMatrix4(aircraft.group.matrixWorld),
      look: new THREE.Vector3(0, isJapan ? 1.04 : 1.03, -18).applyMatrix4(aircraft.group.matrixWorld),
      rollUp: new THREE.Vector3(0, 1, 0).applyQuaternion(aircraft.group.quaternion),
    };
    return;
  }

  if (shot === 'paris') {
    loadSortie(2, true, 'paris', planeParam || 'mirage');
    forcedShot = true;
    timeSec = 5.4;
    world.rings.forEach((r) => { r.cleared = true; });
    world.rings[11].group.visible = false;
    state.ringsCleared = 12;
    state.score = 7840;
    state.combo = 5;
    state.fuel = 68;
    state.hull = 96;
    state.elapsed = 92.5;
    state.speed = 54; // ~105 kt approach speed
    state.throttle = 0.62;
    // Paris Seine Horizon Golden Dusk final approach in Sculpted Twin-Boom Mirage-36!
    // Exact 3.5 deg glideslope (2W/2R PAPI) looking down Champ de Mars toward curved Eiffel Tower & Arc de Triomphe!
    const pos = runwayLocalToWorld(-2, 166);
    state.x = pos.x;
    state.y = 33.7;
    state.z = pos.z;
    state.yaw = RUNWAY.headingRad - 0.015;
    state.pitch = -0.056;
    state.roll = -0.045;
    aircraft.update(state, timeSec, 'chase', true);
    vfx.seedTrails(aircraft);
    aircraft.group.updateMatrixWorld(true);
    shotCamOverride = {
      fov: 54,
      pos: new THREE.Vector3(-3.6, 4.6, 15.0).applyMatrix4(aircraft.group.matrixWorld),
      look: new THREE.Vector3(4.5, 4.4, -108).applyMatrix4(aircraft.group.matrixWorld),
    };
    return;
  }

  if (shot === 'approach') {
    loadSortie(2, true);
    forcedShot = true;
    timeSec = 6.0;
    world.rings.forEach((r) => { r.cleared = true; });
    world.rings[11].group.visible = false;
    state.ringsCleared = 12;
    state.score = 7240;
    state.combo = 5;
    state.fuel = 48;
    state.hull = 88;
    state.elapsed = 96.5;
    state.speed = 46; // ~89 kt approach speed
    state.throttle = 0.52;
    // Exact 3.5 deg glideslope (2 white / 2 red PAPI) with unified RWY 35 THR distance!
    const pos = runwayLocalToWorld(-2, 162);
    state.x = pos.x;
    state.y = 33.4;
    state.z = pos.z;
    state.yaw = RUNWAY.headingRad - 0.02;
    state.pitch = -0.056;
    state.roll = -0.04;
    aircraft.update(state, timeSec, 'chase', true);
    vfx.seedTrails(aircraft);
    aircraft.group.updateMatrixWorld(true);
    shotCamOverride = {
      fov: 52,
      pos: new THREE.Vector3(-2.8, 4.4, 14.2).applyMatrix4(aircraft.group.matrixWorld),
      look: new THREE.Vector3(4.5, -1.6, -75).applyMatrix4(aircraft.group.matrixWorld),
    };
    return;
  }

  if (shot === 'end') {
    // Shot 4: World Fleet Courier Flight Log Debrief on Map 04 (Coastal Metropolis & Alpine Fjord)
    // Parked Albatross C-9 Twin-Prop Flying Boat on RWY 35 facing the 260m Orange Bridge, Art-Deco Towers & Fjord Peaks!
    loadSortie(0, true, mapParam || 'fjord', planeParam || 'albatross');
    forcedShot = true;
    timeSec = 4.6;
    screen = 'end';
    world.rings.forEach((r) => {
      r.cleared = true;
      r.group.visible = false;
    });
    const parkPos = runwayLocalToWorld(-8, 56);
    state.x = parkPos.x;
    state.y = RUNWAY.elevation + (currentPlaneSpec.id === 'albatross' ? 1.45 : 2.15);
    state.z = parkPos.z;
    state.yaw = RUNWAY.headingRad - 2.35;
    state.pitch = 0.02;
    state.roll = 0;
    state.speed = 0;
    state.throttle = 0.24;
    state.cargoCount = 4;
    state.onRunway = true;
    state.ringsCleared = 12;
    state.score = 9680;
    state.fuel = 118;
    state.hull = 96;
    state.elapsed = 102.4;
    state.ended = true;
    state.endBadge = 'WORLD FLEET LOG · RANK S';
    state.endTitle = 'Mail Delivered!';
    state.endReason = 'Fjord Coastal RWY 35 secured · All 4 World Maps stamped.';
    state.telemetry = {
      rating: 'PERFECT',
      grade: 'S',
      sinkFpm: 216,
      centerlineM: '0.4',
      pitchDeg: '3.1',
      speedKt: 58,
      timeSec: '102.4',
      fuelPct: 81,
      hullPct: 96,
      score: 9680,
      fuelBonus: 480,
      hullBonus: 576,
      stampsCompleted: 4,
    };
    aircraft.update(state, timeSec, 'chase', true);
    aircraft.group.updateMatrixWorld(true);
    const camPos = runwayLocalToWorld(-20, 86);
    const lookPt = runwayLocalToWorld(26, -34);
    shotCamOverride = {
      fov: 52,
      pos: new THREE.Vector3(camPos.x, RUNWAY.elevation + 6.4, camPos.z),
      look: new THREE.Vector3(lookPt.x, RUNWAY.elevation + 15.2, lookPt.z),
    };
    return;
  }
}

if (shotParam) applyShotPreset(shotParam);
else loadSortie(0, false);

let lastNow = performance.now();
let accum = 0;
const FIXED_DT = 1 / 60;

function tick(now) {
  requestAnimationFrame(tick);
  const rawDt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;

  if (!forcedShot) {
    timeSec += rawDt;
    if (screen === 'play' && !state.ended) {
      readInputs();
      accum += rawDt;
      while (accum >= FIXED_DT) {
        const events = stepFlight(state, inputState, currentSortie, world.rings, world.drops, world.colliders, FIXED_DT, timeSec, currentPlaneSpec);
        for (const ev of events) {
          if (ev.type === 'ring') {
            audio.playRing(ev.combo);
            vfx.burstRing(ev.x, ev.y, ev.z);
          } else if (ev.type === 'archBonus') {
            audio.playArchFanfare();
            vfx.burstRing(ev.x, ev.y, ev.z);
          } else if (ev.type === 'drop') {
            audio.playDrop();
          } else if (ev.type === 'dropHit') {
            audio.playDropHit();
            vfx.burstRing(ev.x, ev.y, ev.z);
          } else if (ev.type === 'refuel') {
            audio.playRefuel();
          } else if (ev.type === 'splash') {
            audio.playSplash();
          } else if (ev.type === 'spark') {
            audio.playSpark();
            vfx.burstSparks(ev.x, ev.y, ev.z);
          } else if (ev.type === 'damage') {
            audio.playDamage();
          } else if (ev.type === 'success') {
            audio.playSuccess();
            screen = 'end';
          } else if (ev.type === 'crash') {
            audio.playDamage();
            vfx.burstCrash(ev.x, ev.y, ev.z, ev.water);
            screen = 'end';
          }
        }
        accum -= FIXED_DT;
      }
    }
    updateScreenFX(rawDt);
  }

  aircraft.update(state, timeSec, cameraMode, forcedShot);
  updateCamera(rawDt);
  updateSunShadowAnchor();

  const rwMetrics = getRunwayThresholdMetrics();
  const activeTarget = getActiveTarget(rwMetrics);
  const activeRingIdx = world.rings.find((r) => !r.cleared)?.index ?? -1;

  world.update(timeSec, currentSortie, activeRingIdx, rwMetrics.glideslopeDeg, camera);
  vfx.update(aircraft, state, currentSortie, camera, forcedShot ? 0.016 : rawDt, timeSec, currentPreset.rain);
  audio.updateContinuous(state, screen === 'play');

  const wpScreen = screen === 'play' ? projectWaypoint(activeTarget) : null;
  hud.update(
    screen,
    state,
    currentSortie,
    world.rings,
    world.drops,
    cameraMode,
    audio.muted,
    activeTarget,
    wpScreen,
    rwMetrics.distM,
    rwMetrics.glideslopeDeg,
    fxState,
    timeSec,
    currentMapSpec,
    currentPlaneSpec
  );

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.__CLOUDBURST__ = {
  ready: true,
  getState: () => ({
    screen,
    shot: shotParam,
    map: currentMapSpec.id,
    plane: currentPlaneSpec.id,
    cameraMode,
    sortie: currentSortie.title,
    x: Math.round(state.x),
    y: Math.round(state.y),
    z: Math.round(state.z),
    spdKt: Math.round(state.speed * 1.94384),
    rings: state.ringsCleared,
    score: state.score,
    fuel: Math.round(state.fuel),
    hull: Math.round(state.hull),
    colliders: world?.colliders?.length ?? 0,
    perf: readPerfBudget(renderer),
  }),
};

requestAnimationFrame(tick);
