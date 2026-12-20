/**
 * Arcade-sim flight physics, wind gusts, swept ring-pass collision, mail drop ballistics,
 * fuel & hull damage loop, and runway touchdown / crash telemetry.
 */
import { AIRCRAFT, FUEL_BUOY, RUNWAY, WATER_LEVEL } from './config.js';
import { clamp, damp, wrapAngle } from './random.js';
import { getTerrainHeight, worldToRunwayLocal } from './world.js';

export function createInitialFlightState(sortie) {
  // Spawn over turquoise southern reef lined up toward Ring 1 and Beacon Bluff lighthouse
  return {
    x: 42,
    y: 86,
    z: 350,
    yaw: 0.24,      // facing toward Ring 1 & Beacon Bluff
    pitch: -0.02,
    roll: -0.06,
    speed: 58,      // m/s (~113 kt)
    throttle: AIRCRAFT.defaultThrottle,
    boosting: false,
    boostTimer: 0,
    fuel: sortie.startFuel,
    hull: 100,
    score: 0,
    combo: 1,
    comboTimer: 0,
    elapsed: 0,
    ringsCleared: 0,
    dropsHit: 0,
    activeParcels: [],
    pitchInput: 0,
    rollInput: 0,
    yawInput: 0,
    braking: false,
    stallWarning: false,
    lowAltWarning: false,
    refueling: false,
    onRunway: false,
    ended: false,
    paused: false,
    endReason: null,
    endTitle: null,
    endBadge: null,
    telemetry: null,
    shake: 0,
    vy: 0,
  };
}

/**
 * Advance aircraft physics by fixed dt (seconds).
 * Emits event list so audio/VFX can trigger crisp sounds & bursts cleanly.
 */
export function stepFlight(state, input, sortie, rings, drops, dt, timeSec) {
  const events = [];
  if (state.paused || state.ended) return events;

  state.elapsed += dt;
  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - dt);
    if (state.comboTimer === 0) state.combo = 1;
  }
  if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
  state.shake = Math.max(0, state.shake - dt * 2.8);

  // Smooth control surface responses
  const targetPitch = input.pitch;
  const targetRoll = input.roll;
  const targetYaw = input.yaw;
  state.pitchInput = damp(state.pitchInput, targetPitch, 9.0, dt);
  state.rollInput = damp(state.rollInput, targetRoll, 10.0, dt);
  state.yawInput = damp(state.yawInput, targetYaw, 9.0, dt);
  state.braking = Boolean(input.brake);

  // Throttle adjustment & overdrive boost
  if (input.throttleDelta !== 0) {
    state.throttle = clamp(state.throttle + input.throttleDelta * dt * 0.65, AIRCRAFT.idleThrottle, 1.0);
  }
  state.boosting = Boolean(input.boost) && state.fuel > 0.5;

  // Fuel consumption scales with throttle & boost
  const burnRate = state.fuel > 0
    ? (state.boosting ? AIRCRAFT.fuelBurnBoost : AIRCRAFT.fuelBurnCruise * state.throttle)
    : 0;
  state.fuel = clamp(state.fuel - burnRate * 100 * dt, 0, 100);
  if (state.fuel <= 0.1) {
    state.throttle = damp(state.throttle, 0, 2.0, dt);
    state.boosting = false;
  }

  // Attitude integration: gentle auto-level when roll input released so aircraft feels rock-solid
  const rollRate = state.rollInput * AIRCRAFT.rollRate;
  state.roll = clamp(state.roll - rollRate * dt, -AIRCRAFT.maxRollRad, AIRCRAFT.maxRollRad);
  if (Math.abs(state.rollInput) < 0.04 && !state.onRunway) {
    state.roll = damp(state.roll, 0, 2.2, dt);
  }

  state.pitch = clamp(state.pitch + state.pitchInput * AIRCRAFT.pitchRate * dt, -AIRCRAFT.maxPitchRad, AIRCRAFT.maxPitchRad);
  if (Math.abs(state.pitchInput) < 0.04 && !state.onRunway) {
    state.pitch = damp(state.pitch, 0.01, 1.25, dt);
  }

  // Coordinated bank-to-turn yaw plus independent rudder yaw
  const bankTurn = Math.sin(state.roll) * AIRCRAFT.turnRate * (58 / Math.max(36, state.speed));
  state.yaw = wrapAngle(state.yaw + (bankTurn + state.yawInput * AIRCRAFT.rudderRate) * dt);

  // Energy-conserving airspeed dynamics (dive gains knots, climb trades knots for height)
  const targetMax = state.boosting || state.boostTimer > 0 ? AIRCRAFT.boostSpeed : AIRCRAFT.maxSpeed;
  const thrustAccel = state.fuel > 0
    ? (state.throttle * (state.boosting ? 26 : 18))
    : 0;
  const drag = 0.0046 * state.speed * state.speed + (state.braking && state.onRunway ? 18 : 0);
  const gravitySlope = -Math.sin(state.pitch) * 16.5;
  const boostPush = state.boostTimer > 0 ? 18 : 0;
  state.speed = clamp(state.speed + (thrustAccel + gravitySlope + boostPush - drag) * dt, 10, targetMax);

  // Arcade stall protection: gentle nose drop & buffet if airspeed gets too low airborne
  state.stallWarning = !state.onRunway && state.speed < AIRCRAFT.stallSpeed;
  if (state.stallWarning) {
    state.pitch = damp(state.pitch, -0.22, 1.8, dt);
    state.shake = Math.max(state.shake, 0.28);
  }

  // Wind drift + gentle turbulence gusts (stronger in Golden Squall)
  const windRad = (sortie.windDirDeg * Math.PI) / 180;
  const gust = Math.sin(timeSec * 0.75) * sortie.gustStrength * 2.2;
  const windMs = sortie.windSpeedKt * 0.5144;
  const windX = Math.sin(windRad) * (windMs + gust) * 0.45;
  const windZ = Math.cos(windRad) * (windMs + gust) * 0.45;

  // World position integration
  const prevX = state.x;
  const prevY = state.y;
  const prevZ = state.z;

  const fx = -Math.sin(state.yaw) * Math.cos(state.pitch);
  const fy = Math.sin(state.pitch);
  const fz = -Math.cos(state.yaw) * Math.cos(state.pitch);

  state.vy = fy * state.speed;
  state.x += (fx * state.speed + windX) * dt;
  state.y += state.vy * dt;
  state.z += (fz * state.speed + windZ) * dt;

  // Keep player softly turned within archipelago airspace
  const distFromCenter = Math.hypot(state.x, state.z);
  if (distFromCenter > 1350) {
    const toCenter = Math.atan2(-state.x, -state.z);
    state.yaw = damp(state.yaw, toCenter + Math.PI, 1.4, dt);
  }
  state.y = Math.min(state.y, 420);

  // ── Swept check against Golden Wind Rings ──
  for (const r of rings) {
    if (r.cleared) continue;
    const dx = state.x - r.x;
    const dy = state.y - r.y;
    const dz = state.z - r.z;
    const dNow = Math.hypot(dx, dy, dz);
    const dMid = Math.hypot((prevX + state.x) * 0.5 - r.x, (prevY + state.y) * 0.5 - r.y, (prevZ + state.z) * 0.5 - r.z);
    if (Math.min(dNow, dMid) <= r.radius + 4.5) {
      r.cleared = true;
      state.ringsCleared += 1;
      const pts = 250 * state.combo;
      state.score += pts;
      state.combo = Math.min(6, state.combo + 1);
      state.comboTimer = 11.0;
      state.boostTimer = 2.0;
      state.fuel = Math.min(100, state.fuel + 6);
      state.shake = 0.25;
      events.push({ type: 'ring', x: r.x, y: r.y, z: r.z, combo: state.combo - 1, pts });
    }
  }

  // ── Mail Drop parcel launch & ballistics (Sortie 2) ──
  if (input.dropParcel && sortie.mode === 'drop') {
    input.dropParcel = false;
    state.activeParcels.push({
      x: state.x,
      y: state.y - 2.0,
      z: state.z,
      vx: fx * state.speed * 0.45 + windX * 0.65,
      vy: -6,
      vz: fz * state.speed * 0.45 + windZ * 0.65,
      age: 0,
      done: false,
    });
    events.push({ type: 'drop', x: state.x, y: state.y - 2.0, z: state.z });
  }
  for (const p of state.activeParcels) {
    if (p.done) continue;
    p.age += dt;
    p.vy = damp(p.vy, -14.5, 1.4, dt);
    p.vx = damp(p.vx, windX * 0.9, 1.1, dt);
    p.vz = damp(p.vz, windZ * 0.9, 1.1, dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    if (p.y <= WATER_LEVEL + 2.0) {
      p.done = true;
      let hitAny = false;
      for (const target of drops) {
        if (target.hit) continue;
        if (Math.hypot(p.x - target.x, p.z - target.z) <= target.radius) {
          target.hit = true;
          hitAny = true;
          state.dropsHit += 1;
          state.score += 500;
          state.combo = Math.min(6, state.combo + 1);
          state.comboTimer = 12.0;
          events.push({ type: 'dropHit', x: target.x, y: WATER_LEVEL + 3, z: target.z });
          break;
        }
      }
      if (!hitAny) events.push({ type: 'splash', x: p.x, y: WATER_LEVEL + 0.5, z: p.z });
    }
  }
  state.activeParcels = state.activeParcels.filter((p) => !p.done && p.age < 16);

  // ── Harbor Fuel Buoy low-pass refueling ──
  const distFuel = Math.hypot(state.x - FUEL_BUOY.x, state.z - FUEL_BUOY.z);
  state.refueling = distFuel < FUEL_BUOY.radius && state.y < 32 && state.y > WATER_LEVEL + 2;
  if (state.refueling) {
    const prev = Math.floor(state.fuel / 15);
    state.fuel = Math.min(100, state.fuel + 34 * dt);
    if (Math.floor(state.fuel / 15) > prev) events.push({ type: 'refuel' });
  }

  // ── Terrain, Water & Runway 27 Touchdown / Crash checks ──
  const groundY = getTerrainHeight(state.x, state.z);
  const surfY = Math.max(WATER_LEVEL, groundY);
  const agl = state.y - surfY;
  state.lowAltWarning = !state.onRunway && agl < 18 && state.vy < -2.5;

  const rwLoc = worldToRunwayLocal(state.x, state.z);
  const overRunway = Math.abs(rwLoc.u) <= RUNWAY.width * 0.5 + 4 && Math.abs(rwLoc.v) <= RUNWAY.length * 0.5 + 6;
  const floatBottom = state.y - 2.15;

  if (overRunway && floatBottom <= RUNWAY.elevation + 0.25 && state.y >= RUNWAY.elevation - 3) {
    const sinkFpm = Math.abs(state.vy) * 196.85;
    const bankDeg = Math.abs((state.roll * 180) / Math.PI);
    const pitchDeg = (state.pitch * 180) / Math.PI;
    const centerlineErr = Math.abs(rwLoc.u);
    const missionDone = sortie.mode === 'drop'
      ? state.dropsHit >= drops.length && state.ringsCleared >= Math.floor(rings.length * 0.5)
      : state.ringsCleared >= rings.length;

    if (!state.onRunway && (sinkFpm > 1250 || bankDeg > 28)) {
      // Hard crash landing
      state.hull = Math.max(0, state.hull - 100);
      state.ended = true;
      state.endBadge = 'CRASH';
      state.endTitle = 'Hard Impact on RWY 27';
      state.endReason = bankDeg > 28
        ? `Excessive wing bank (${bankDeg.toFixed(0)}°) clipped the pontoon.`
        : `High sink rate (${Math.round(sinkFpm)} fpm) collapsed the struts.`;
      state.telemetry = buildTelemetry(sinkFpm, centerlineErr, pitchDeg, state, 'CRASH');
      state.shake = 1.0;
      events.push({ type: 'crash', x: state.x, y: RUNWAY.elevation + 1, z: state.z });
      return events;
    }

    // Clamp smoothly onto runway surface
    state.y = RUNWAY.elevation + 2.2;
    state.pitch = damp(state.pitch, 0.04, 8, dt);
    state.roll = damp(state.roll, 0, 10, dt);

    if (!state.onRunway) {
      state.onRunway = true;
      const rating = sinkFpm < 360 && centerlineErr < 5 ? 'PERFECT' : sinkFpm < 680 ? 'SMOOTH' : 'FIRM';
      const dmg = rating === 'FIRM' ? 14 : 0;
      state.hull = Math.max(0, state.hull - dmg);
      if (rating === 'PERFECT') state.score += 750;
      else if (rating === 'SMOOTH') state.score += 450;
      else state.score += 220;

      // Full sortie completion if objectives met, otherwise refuel/repair turnaround!
      if (missionDone) {
        const fuelBonus = Math.round(state.fuel * 8);
        const hullBonus = Math.round(state.hull * 6);
        state.score += fuelBonus + hullBonus;
        state.ended = true;
        state.endBadge = rating === 'PERFECT' ? 'PERFECT TOUCHDOWN' : `${rating} LANDING`;
        state.endTitle = 'Mail Delivered!';
        state.endReason = `Beacon Bluff ${RUNWAY.label} secured with ${state.ringsCleared}/${rings.length} rings${sortie.mode === 'drop' ? ` and ${state.dropsHit}/${drops.length} drops` : ''}.`;
        state.telemetry = buildTelemetry(sinkFpm, centerlineErr, pitchDeg, state, rating, fuelBonus, hullBonus);
        events.push({ type: 'success', x: state.x, y: state.y, z: state.z });
      } else {
        state.fuel = 100;
        state.hull = Math.min(100, state.hull + 35);
        events.push({ type: 'refuel' });
      }
    } else if (state.speed > 44 && state.pitch > 0.14) {
      // Smooth takeoff back into the air
      state.onRunway = false;
    }
  } else {
    state.onRunway = false;
    if (floatBottom <= WATER_LEVEL + 0.05 && groundY < WATER_LEVEL) {
      const sinkFpm = Math.abs(state.vy) * 196.85;
      const bankDeg = Math.abs((state.roll * 180) / Math.PI);
      if (sinkFpm < 480 && bankDeg < 18 && state.speed < 66) {
        // Gentle pontoon skim / bounce off turquoise lagoon!
        state.y = WATER_LEVEL + 2.6;
        state.pitch = Math.max(0.08, state.pitch);
        state.hull = Math.max(0, state.hull - 8);
        state.shake = 0.35;
        events.push({ type: 'splash', x: state.x, y: WATER_LEVEL + 0.5, z: state.z });
      } else {
        state.hull = Math.max(0, state.hull - 100);
        state.ended = true;
        state.endBadge = 'WATER DITCH';
        state.endTitle = 'Seaplane Ditched';
        state.endReason = `Struck the lagoon at ${Math.round(sinkFpm)} fpm and ${Math.round(state.speed * 1.94384)} kt.`;
        state.telemetry = buildTelemetry(sinkFpm, 0, (state.pitch * 180) / Math.PI, state, 'DITCH');
        state.shake = 1.0;
        events.push({ type: 'crash', x: state.x, y: WATER_LEVEL + 1, z: state.z, water: true });
      }
    } else if (floatBottom <= groundY + 0.6 && groundY >= WATER_LEVEL) {
      const dmg = state.speed > 42 ? 100 : 35;
      state.hull = Math.max(0, state.hull - dmg);
      if (state.hull <= 0) {
        state.ended = true;
        state.endBadge = 'CRASH';
        state.endTitle = 'Terrain Impact';
        state.endReason = `Airframe struck island cliffs at ${Math.round(state.speed * 1.94384)} kt.`;
        state.telemetry = buildTelemetry(Math.abs(state.vy) * 196.85, 0, (state.pitch * 180) / Math.PI, state, 'CRASH');
        state.shake = 1.0;
        events.push({ type: 'crash', x: state.x, y: groundY + 1, z: state.z });
      } else {
        state.y = groundY + 4.8;
        state.pitch = 0.22;
        state.shake = 0.65;
        events.push({ type: 'damage', x: state.x, y: state.y, z: state.z });
      }
    }
  }

  return events;
}

function buildTelemetry(sinkFpm, centerlineErr, pitchDeg, state, rating, fuelBonus = 0, hullBonus = 0) {
  return {
    rating,
    sinkFpm: Math.round(sinkFpm),
    centerlineM: centerlineErr.toFixed(1),
    pitchDeg: pitchDeg.toFixed(1),
    speedKt: Math.round(state.speed * 1.94384),
    timeSec: state.elapsed.toFixed(1),
    fuelPct: Math.round(state.fuel),
    hullPct: Math.round(state.hull),
    score: state.score,
    fuelBonus,
    hullBonus,
  };
}
