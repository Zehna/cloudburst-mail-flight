/**
 * Cloudburst Mail — Main entrypoint, Three.js WebGL2 renderer setup, camera rig,
 * keyboard + optional drag yoke input, fixed-timestep loop, and deterministic ?shot= presets.
 */
import * as THREE from '../vendor/three.module.min.js';
import { RUNWAY, SORTIES, WEATHER_PRESETS } from './config.js';
import { createAircraft } from './aircraft.js';
import { buildWorld, runwayLocalToWorld } from './world.js';
import { createInitialFlightState, stepFlight } from './physics.js';
import { FlightVFX } from './vfx.js';
import { FlightAudio } from './audio.js';
import { FlightHUD } from './hud.js';
import { clamp, damp } from './random.js';

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot'); // start | play | cockpit | approach | storm | end
const seedParam = Number(params.get('seed') ?? '1') || 1;

const canvas = document.getElementById('game');
const hudRoot = document.getElementById('hud');
const statusEl = document.getElementById('status');

// Renderer configured for crisp sunlit WebGL2 + reliable SwiftShader headless screenshots
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.25, 4200);

// Lighting rig (re-tuned per sortie weather preset)
const hemiLight = new THREE.HemisphereLight('#98d2ff', '#4e6f56', 1.15);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight('#fff2cf', 3.1);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 650;
sunLight.shadow.camera.left = -190;
sunLight.shadow.camera.right = 190;
sunLight.shadow.camera.top = 190;
sunLight.shadow.camera.bottom = -190;
sunLight.shadow.bias = -0.0008;
scene.add(sunLight);
scene.add(sunLight.target);

const aircraft = createAircraft();
scene.add(aircraft.group);
const vfx = new FlightVFX(scene);
const audio = new FlightAudio();

let sortieIndex = 0;
let currentSortie = SORTIES[0];
let currentPreset = WEATHER_PRESETS[currentSortie.weather];
let world = null;
let state = createInitialFlightState(currentSortie);
let screen = 'start'; // start | play | end
let cameraMode = 'chase'; // chase | cockpit | wing
let timeSec = 0;
let forcedShot = false;
let shotCamOverride = null;

// Smooth camera rig trackers
const camPosSmooth = new THREE.Vector3(50, 96, 380);
const camLookSmooth = new THREE.Vector3(42, 86, 340);

// Input state (keyboard + optional mouse-drag virtual yoke)
const keys = new Set();
const pointerDrag = { active: false, x: 0, y: 0, pitch: 0, roll: 0 };
const inputState = { pitch: 0, roll: 0, yaw: 0, throttleDelta: 0, boost: false, brake: false, dropParcel: false };

function announce(msg) {
  statusEl.textContent = msg;
}

function applyLighting(preset) {
  scene.fog = new THREE.Fog(preset.fogColor, preset.fogNear, preset.fogFar);
  renderer.toneMappingExposure = preset.exposure;
  hemiLight.color.set(preset.hemiSky);
  hemiLight.groundColor.set(preset.hemiGround);
  hemiLight.intensity = preset.hemiIntensity;
  sunLight.color.set(preset.sunColor);
  sunLight.intensity = preset.sunIntensity;
}

function loadSortie(idx, goPlay = false) {
  sortieIndex = (idx + SORTIES.length) % SORTIES.length;
  currentSortie = SORTIES[sortieIndex];
  currentPreset = WEATHER_PRESETS[currentSortie.weather];
  if (world) world.dispose();
  applyLighting(currentPreset);
  world = buildWorld(scene, currentPreset, currentSortie, seedParam);
  state = createInitialFlightState(currentSortie);
  forcedShot = false;
  shotCamOverride = null;
  cameraMode = 'chase';
  screen = goPlay ? 'play' : 'start';
  aircraft.update(state, 0.2, cameraMode, true);
  vfx.seedTrails(aircraft);
  syncCameraImmediate();
  announce(`${currentSortie.title} ready.`);
}

function cycleCamera() {
  const order = ['chase', 'cockpit', 'wing'];
  cameraMode = order[(order.indexOf(cameraMode) + 1) % order.length];
  audio.playClick();
  announce(`Camera switched to ${cameraMode}`);
}

const hud = new FlightHUD(hudRoot, {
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

// Keyboard events
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  audio.unlock();
  keys.add(e.code);
  if (e.code === 'KeyC') cycleCamera();
  if (e.code === 'KeyM') audio.setMuted(!audio.muted);
  if (e.code === 'KeyR' && screen !== 'start') loadSortie(sortieIndex, true);
  if (e.code === 'KeyP' && screen === 'play') state.paused = !state.paused;
  if ((e.code === 'KeyF' || e.code === 'Enter') && screen === 'play' && !state.ended) {
    inputState.dropParcel = true;
  }
  if (e.code === 'Digit1') loadSortie(0, screen === 'play');
  if (e.code === 'Digit2') loadSortie(1, screen === 'play');
  if (e.code === 'Digit3') loadSortie(2, screen === 'play');
  if (e.code === 'Enter' && screen === 'start') {
    screen = 'play';
    audio.playClick();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

// Optional drag virtual yoke (never traps cursor!)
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
  if (keys.has('KeyW') || keys.has('ArrowUp')) pitch -= 1;   // nose down / dive
  if (keys.has('KeyS') || keys.has('ArrowDown')) pitch += 1; // nose up / climb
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
  inputState.boost = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Space');
  inputState.brake = keys.has('KeyB');
}

function getActiveTarget() {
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
  const rwThresh = runwayLocalToWorld(0, RUNWAY.length * 0.35);
  return {
    kind: 'runway',
    label: RUNWAY.label,
    x: rwThresh.x,
    y: RUNWAY.elevation + 6,
    z: rwThresh.z,
    dist: Math.hypot(rwThresh.x - state.x, RUNWAY.elevation - state.y, rwThresh.z - state.z),
  };
}

function computeGlideslopeDeg() {
  const rwThresh = runwayLocalToWorld(0, RUNWAY.length * 0.35);
  const horiz = Math.max(12, Math.hypot(rwThresh.x - state.x, rwThresh.z - state.z));
  const dy = Math.max(0.5, state.y - RUNWAY.elevation);
  return clamp((Math.atan2(dy, horiz) * 180) / Math.PI, 0.5, 14);
}

function projectWaypoint(target) {
  if (!target) return null;
  const v = new THREE.Vector3(target.x, target.y, target.z);
  v.project(camera);
  // Keep off-screen indicators pinned gracefully near screen edge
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

function syncCameraImmediate() {
  aircraft.group.updateMatrixWorld(true);
  if (shotCamOverride) {
    camera.fov = shotCamOverride.fov;
    camera.updateProjectionMatrix();
    camera.position.copy(shotCamOverride.pos);
    camera.lookAt(shotCamOverride.look);
    return;
  }
  if (cameraMode === 'cockpit') {
    camera.fov = 62;
    camera.updateProjectionMatrix();
    const eye = new THREE.Vector3(0, 1.48, 0.62).applyMatrix4(aircraft.group.matrixWorld);
    const look = new THREE.Vector3(0, 1.12, -18).applyMatrix4(aircraft.group.matrixWorld);
    camera.up.set(0, 1, 0).applyQuaternion(aircraft.group.quaternion);
    camera.position.copy(eye);
    camera.lookAt(look);
    return;
  }
  const offset = new THREE.Vector3(2.8, 3.8, 14.5).applyMatrix4(aircraft.group.matrixWorld);
  const look = new THREE.Vector3(0, 0.6, -24).applyMatrix4(aircraft.group.matrixWorld);
  camera.up.set(0, 1, 0);
  camera.position.copy(offset);
  camera.lookAt(look);
  camPosSmooth.copy(offset);
  camLookSmooth.copy(look);
}

function updateCamera(dt) {
  aircraft.group.updateMatrixWorld(true);

  if (shotCamOverride) {
    camera.fov = shotCamOverride.fov;
    camera.updateProjectionMatrix();
    camera.up.set(0, 1, 0);
    if (shotCamOverride.rollUp) {
      camera.up.copy(shotCamOverride.rollUp);
    }
    camera.position.copy(shotCamOverride.pos);
    camera.lookAt(shotCamOverride.look);
    return;
  }

  if (screen === 'start') {
    // Graceful title-screen golden orbit showcasing Kestrel M-4 + Beacon Bluff Lighthouse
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

  if (cameraMode === 'cockpit') {
    const targetFov = state.boosting || state.boostTimer > 0 ? 68 : 62;
    camera.fov = damp(camera.fov, targetFov, 5, dt);
    camera.updateProjectionMatrix();
    const eyeLocal = new THREE.Vector3(0, 1.48, 0.62);
    if (state.shake > 0.01) {
      eyeLocal.x += (Math.random() - 0.5) * state.shake * 0.05;
      eyeLocal.y += (Math.random() - 0.5) * state.shake * 0.05;
    }
    const eye = eyeLocal.applyMatrix4(aircraft.group.matrixWorld);
    const look = new THREE.Vector3(0, 1.12, -18).applyMatrix4(aircraft.group.matrixWorld);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(aircraft.group.quaternion);
    camera.up.copy(up);
    camera.position.copy(eye);
    camera.lookAt(look);
    return;
  }

  // Dynamic Chase or Wingtip camera with velocity-lag damping and FOV surge on boost
  const isWing = cameraMode === 'wing';
  const targetFov = state.boosting || state.boostTimer > 0 ? 64 : 56;
  camera.fov = damp(camera.fov, targetFov, 4.5, dt);
  camera.updateProjectionMatrix();

  const localOff = isWing ? new THREE.Vector3(9.2, 2.2, 5.2) : new THREE.Vector3(2.4, 3.8, 14.2);
  const desiredPos = localOff.applyMatrix4(aircraft.group.matrixWorld);
  desiredPos.y = Math.max(desiredPos.y, 6.5); // never clip under waves

  const desiredLook = new THREE.Vector3(0, 0.8, -26).applyMatrix4(aircraft.group.matrixWorld);
  camPosSmooth.lerp(desiredPos, 1 - Math.exp(-6.5 * dt));
  camLookSmooth.lerp(desiredLook, 1 - Math.exp(-10.0 * dt));

  if (state.shake > 0.01) {
    camPosSmooth.x += (Math.random() - 0.5) * state.shake * 0.4;
    camPosSmooth.y += (Math.random() - 0.5) * state.shake * 0.4;
  }
  camera.up.set(0, 1, 0);
  camera.position.copy(camPosSmooth);
  camera.lookAt(camLookSmooth);
}

/** Configure exact deterministic screenshot presets triggered by ?shot=... query. */
function applyShotPreset(shot) {
  forcedShot = true;
  if (shot === 'start') {
    loadSortie(0, false);
    forcedShot = true;
    timeSec = 1.4;
    // Poster hero orbit: Lighthouse & full runway RWY 35 cleanly LEFT, banking Kestrel biplane cleanly RIGHT-CENTER
    state.x = 228;
    state.y = 84;
    state.z = -126;
    state.yaw = 0.88;
    state.pitch = 0.05;
    state.roll = 0.24;
    state.speed = 62;
    state.throttle = 0.80;
    aircraft.update(state, timeSec, 'chase', true);
    vfx.seedTrails(aircraft);
    aircraft.group.updateMatrixWorld(true);
    shotCamOverride = {
      fov: 50,
      pos: new THREE.Vector3(208, 86, -46),
      look: new THREE.Vector3(162, 56, -210),
    };
    return;
  }

  if (shot === 'play') {
    loadSortie(0, true);
    forcedShot = true;
    timeSec = 2.8;
    // Mark first 10 rings cleared so cover shot shows Ring 11 -> Ring 12 -> Beacon Bluff Lighthouse & RWY 35 straight ahead!
    world.rings.forEach((r, i) => { if (i < 10) r.cleared = true; });
    state.ringsCleared = 10;
    state.score = 4850;
    state.combo = 4;
    state.comboTimer = 8.0;
    state.fuel = 84;
    state.hull = 100;
    state.elapsed = 58.2;
    state.speed = 68; // ~132 kt
    state.throttle = 0.86;
    state.boostTimer = 1.2;
    // Framed behind Ring 11 looking cleanly through Ring 11 -> Ring 12 -> Beacon Bluff Lighthouse & RWY 35!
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
      pos: new THREE.Vector3(3.6, 3.8, 13.8).applyMatrix4(aircraft.group.matrixWorld),
      look: new THREE.Vector3(-2, -1.2, -55).applyMatrix4(aircraft.group.matrixWorld),
    };
    return;
  }

  if (shot === 'cockpit') {
    loadSortie(0, true);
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
    state.speed = 66; // ~128 kt
    state.throttle = 0.80;
    // Placed right behind final Ring 12 lining straight onto Beacon Bluff Runway 35 + Lighthouse!
    const pos = runwayLocalToWorld(-2, 265);
    state.x = pos.x;
    state.y = 56;
    state.z = pos.z;
    state.yaw = RUNWAY.headingRad;
    state.pitch = -0.04;
    state.roll = 0.03;
    aircraft.update(state, timeSec, 'cockpit', true);
    aircraft.group.updateMatrixWorld(true);
    shotCamOverride = {
      fov: 62,
      pos: new THREE.Vector3(0, 1.48, 0.62).applyMatrix4(aircraft.group.matrixWorld),
      look: new THREE.Vector3(0, 1.12, -18).applyMatrix4(aircraft.group.matrixWorld),
      rollUp: new THREE.Vector3(0, 1, 0).applyQuaternion(aircraft.group.quaternion),
    };
    return;
  }

  if (shot === 'approach') {
    loadSortie(2, true); // Dramatic golden-hour sunset squall final approach!
    forcedShot = true;
    timeSec = 6.0;
    // All 12 rings cleared -> Final Approach straight into RWY 35 past Ring 12!
    world.rings.forEach((r) => { r.cleared = true; });
    world.rings[11].group.visible = false; // clean unobstructed view past final gate
    state.ringsCleared = 12;
    state.score = 7240;
    state.combo = 5;
    state.fuel = 48;
    state.hull = 88;
    state.elapsed = 96.5;
    state.speed = 46; // ~89 kt approach speed
    state.throttle = 0.52;
    // Positioned at ideal 3.2 deg glideslope right on RWY 35 threshold (2 white / 2 red PAPI!)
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
    loadSortie(0, true);
    forcedShot = true;
    screen = 'end';
    state.ringsCleared = 12;
    state.score = 7950;
    state.ended = true;
    state.endBadge = 'PERFECT TOUCHDOWN';
    state.endTitle = 'Mail Delivered!';
    state.endReason = 'Beacon Bluff RWY 35 secured with 12/12 rings.';
    state.telemetry = {
      rating: 'PERFECT',
      sinkFpm: 215,
      centerlineM: '1.8',
      pitchDeg: '3.2',
      speedKt: 62,
      timeSec: '88.4',
      fuelPct: 54,
      hullPct: 100,
      score: 7950,
      fuelBonus: 432,
      hullBonus: 600,
    };
  }
}

// Initial world load
if (shotParam) applyShotPreset(shotParam);
else loadSortie(0, false);

// Fixed-timestep simulation loop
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
        const events = stepFlight(state, inputState, currentSortie, world.rings, world.drops, FIXED_DT, timeSec);
        for (const ev of events) {
          if (ev.type === 'ring') {
            audio.playRing(ev.combo);
            vfx.burstRing(ev.x, ev.y, ev.z);
          } else if (ev.type === 'drop') {
            audio.playDrop();
          } else if (ev.type === 'dropHit') {
            audio.playDropHit();
            vfx.burstRing(ev.x, ev.y, ev.z);
          } else if (ev.type === 'refuel') {
            audio.playRefuel();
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
  }

  aircraft.update(state, timeSec, cameraMode, forcedShot);
  updateCamera(rawDt);
  updateSunShadowAnchor();

  const activeTarget = getActiveTarget();
  const activeRingIdx = world.rings.find((r) => !r.cleared)?.index ?? -1;
  const rwyDistM = Math.hypot(RUNWAY.x - state.x, RUNWAY.z - state.z);
  const glideslopeDeg = computeGlideslopeDeg();

  world.update(timeSec, currentSortie, activeRingIdx, glideslopeDeg);
  vfx.update(aircraft, state, currentSortie, camera, forcedShot ? 0.016 : rawDt, timeSec, currentPreset.rain);
  audio.updateContinuous(state, screen === 'play');

  const wpScreen = screen === 'play' ? projectWaypoint(activeTarget) : null;
  hud.update(screen, state, currentSortie, cameraMode, audio.muted, activeTarget, wpScreen, rwyDistM, glideslopeDeg);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Expose read-only diagnostic hook for automated headless screenshot QA
window.__CLOUDBURST__ = {
  ready: true,
  getState: () => ({
    screen,
    shot: shotParam,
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
  }),
};

requestAnimationFrame(tick);
