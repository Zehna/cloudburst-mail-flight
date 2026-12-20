/**
 * Arcade-sim flight physics (v4): energy trading, coordinated bank + adverse yaw,
 * bank lift-loss, ground-effect flare cushion, +-PI-safe dampAngle, 3D obstacle colliders,
 * Sea Arch "Thread The Needle" bonus, physical glancing bounce + hitstop, seaplane water
 * landing & sea takeoff, and S/A/B/C landing debrief telemetry.
 */
import { AIRCRAFT, FUEL_BUOY, RUNWAY, SEA_ARCH, WATER_LEVEL } from './config.js';
import { clamp, damp, dampAngle, wrapAngle } from './random.js';
import { getTerrainHeight, getTerrainNormal, worldToRunwayLocal } from './world.js';

export function createInitialFlightState(sortie, planeSpec = null) {
  const fuelCap = planeSpec?.fuelCap ?? 100;
  const startFuel = Math.min(fuelCap, (sortie.startFuel / 100) * fuelCap);
  const cargoMax = planeSpec?.cargoSlots ?? 6;
  return {
    x: 42,
    y: 86,
    z: 350,
    yaw: 0.24,
    pitch: -0.02,
    roll: -0.06,
    speed: 58,      // m/s (~113 kt)
    throttle: AIRCRAFT.defaultThrottle,
    boosting: false,
    boostTimer: 0,
    fuel: startFuel,
    fuelCap,
    hull: 100,
    score: 0,
    combo: 1,
    comboTimer: 0,
    elapsed: 0,
    ringsCleared: 0,
    dropsHit: 0,
    cargoCount: cargoMax,
    cargoMax,
    archBonusEarned: false,
    activeParcels: [],
    pitchInput: 0,
    rollInput: 0,
    prevRollInput: 0,
    yawInput: 0,
    braking: false,
    stallWarning: false,
    lowAltWarning: false,
    refueling: false,
    groundEffect: 0,
    onRunway: false,
    onWater: false,
    hitstop: 0,
    bannerText: '',
    bannerTimer: 0,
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
 * Emits event list so audio/VFX can trigger crisp sounds, sparks, splashes, and bursts.
 */
export function stepFlight(state, input, sortie, rings, drops, colliders, dt, timeSec, planeSpec = null) {
  const events = [];
  if (state.paused || state.ended) return events;

  const KT_TO_MS = 0.514444;
  const specMaxMs = planeSpec ? planeSpec.maxSpeedKt * KT_TO_MS : AIRCRAFT.maxSpeed;
  const specBoostMs = planeSpec ? planeSpec.boostSpeedKt * KT_TO_MS : AIRCRAFT.boostSpeed;
  const specStallMs = planeSpec ? planeSpec.stallKt * KT_TO_MS : AIRCRAFT.stallSpeed;
  const specClimbMult = planeSpec?.climbMult ?? 1.0;
  const specRollMult = planeSpec?.rollMult ?? 1.0;
  const specWindResist = planeSpec?.crosswindResist ?? 0.25;
  const fuelMax = state.fuelCap ?? 100;

  // Brief impact hitstop freeze-frame (60 ms) for visceral glancing hits
  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - dt);
    return events;
  }

  state.elapsed += dt;
  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - dt);
    if (state.comboTimer === 0) state.combo = 1;
  }
  if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
  if (state.bannerTimer > 0) {
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (state.bannerTimer === 0) state.bannerText = '';
  }
  state.shake = Math.max(0, state.shake - dt * 2.8);

  // Smooth control surface responses + roll acceleration for subtle adverse yaw
  state.prevRollInput = state.rollInput;
  state.pitchInput = damp(state.pitchInput, input.pitch, 9.5, dt);
  state.rollInput = damp(state.rollInput, input.roll, 10.5, dt);
  state.yawInput = damp(state.yawInput, input.yaw, 9.0, dt);
  state.braking = Boolean(input.brake);
  const rollRateDelta = (state.rollInput - state.prevRollInput) / Math.max(dt, 0.001);

  // Throttle & overdrive boost
  if (input.throttleDelta !== 0) {
    state.throttle = clamp(state.throttle + input.throttleDelta * dt * 0.65, AIRCRAFT.idleThrottle, 1.0);
  }
  state.boosting = Boolean(input.boost) && state.fuel > 0.5;

  // Fuel consumption scales with throttle & boost
  const burnRate = state.fuel > 0
    ? (state.boosting ? AIRCRAFT.fuelBurnBoost : AIRCRAFT.fuelBurnCruise * state.throttle)
    : 0;
  state.fuel = clamp(state.fuel - burnRate * 100 * dt, 0, fuelMax);
  if (state.fuel <= 0.1) {
    state.throttle = damp(state.throttle, 0, 2.0, dt);
    state.boosting = false;
  }

  // Attitude integration + fleet profile + weight-shedding agility (-70 kg/crate -> +18% climb, +16% roll)
  const grounded = state.onRunway || state.onWater;
  const cargoMax = Math.max(1, state.cargoMax ?? 6);
  const shedFrac = clamp((cargoMax - (state.cargoCount ?? cargoMax)) / cargoMax, 0, 1);
  const rollAgility = (1 + shedFrac * 0.16) * specRollMult;
  const climbAgility = (1 + shedFrac * 0.18) * specClimbMult;
  const hullRollPull = !grounded && state.hull < 70 ? 0.075 * (1 - state.hull / 70) : 0;

  const rollSpeedScale = clamp(state.speed / 48, 0.45, 1.15);
  state.roll = clamp(
    state.roll + (-state.rollInput * AIRCRAFT.rollRate * rollSpeedScale * rollAgility + hullRollPull) * dt,
    -AIRCRAFT.maxRollRad,
    AIRCRAFT.maxRollRad
  );
  if (Math.abs(state.rollInput) < 0.04 && !grounded) {
    state.roll = damp(state.roll, 0, 2.1, dt);
  }

  // Steep bank lift loss (cos(roll) drop): banking past ~30 deg gently lowers nose unless pilot pulls back
  const bankAbs = Math.abs(state.roll);
  const bankLiftDrop = !grounded && bankAbs > 0.52 ? (1 - Math.cos(state.roll)) * 0.34 : 0;

  // Ground-effect aerodynamic cushion below 18m (~1.5x wingspan) makes flaring silky
  const preGroundY = Math.max(WATER_LEVEL, getTerrainHeight(state.x, state.z));
  const altAboveSurface = Math.max(0, state.y - preGroundY);
  state.groundEffect = !grounded && altAboveSurface < AIRCRAFT.groundEffectAlt
    ? 1 - altAboveSurface / AIRCRAFT.groundEffectAlt
    : 0;
  const gePitchCushion = state.groundEffect * 0.14 * clamp(-state.pitch, 0, 0.4);

  state.pitch = clamp(
    state.pitch + (state.pitchInput * AIRCRAFT.pitchRate * climbAgility - bankLiftDrop + gePitchCushion) * dt,
    -AIRCRAFT.maxPitchRad,
    AIRCRAFT.maxPitchRad
  );
  if (Math.abs(state.pitchInput) < 0.04 && !grounded) {
    state.pitch = damp(state.pitch, 0.01, 1.15, dt);
  }

  // Coordinated bank-to-turn yaw (tan(roll) calibrated by airspeed) + subtle adverse yaw + rudder
  const tanRoll = Math.tan(clamp(state.roll, -0.95, 0.95));
  const bankTurn = tanRoll * AIRCRAFT.turnRate * (52 / Math.max(34, state.speed));
  const adverseYaw = -clamp(rollRateDelta * 0.015, -0.35, 0.35) * AIRCRAFT.adverseYaw;
  const yawRate = grounded ? state.yawInput * 0.85 : bankTurn + adverseYaw + state.yawInput * AIRCRAFT.rudderRate;
  state.yaw = wrapAngle(state.yaw + yawRate * dt);

  // Energy-trading airspeed physics + fleet max/boost envelope + damaged engine sputter (<40% hull)
  const targetMax = state.boosting || state.boostTimer > 0 ? specBoostMs : specMaxMs;
  const sputterFactor = state.hull < 40 ? (Math.sin(timeSec * 29.0) > 0.2 ? 0.94 : 0.62) : 1.0;
  const speedRatio = specMaxMs / AIRCRAFT.maxSpeed;
  const thrustAccel = state.fuel > 0
    ? state.throttle * (state.boosting ? 25.6 : 19.2) * speedRatio * (state.boosting ? 1.12 : 1.0) * (1 + shedFrac * 0.09) * sputterFactor
    : 0;
  const geDragFactor = 1 - state.groundEffect * 0.18;
  const surfaceDrag = state.onWater ? 0.012 * state.speed * state.speed : 0;
  const brakeDrag = state.braking ? (grounded ? 19.5 : 8.5) : 0;
  const airDrag = 0.0045 * state.speed * state.speed * geDragFactor;
  const energyGravity = -Math.sin(state.pitch) * 14.5;
  const boostPush = state.boostTimer > 0 ? 18.5 : 0;
  state.speed = clamp(
    state.speed + (thrustAccel + energyGravity + boostPush - airDrag - surfaceDrag - brakeDrag) * dt,
    grounded ? 0 : 12,
    targetMax
  );

  // Arcade stall protection scaled to active fleet aircraft stall speed
  state.stallWarning = !grounded && state.speed < specStallMs;
  if (state.stallWarning) {
    state.pitch = damp(state.pitch, -0.22, 1.85, dt);
    state.shake = Math.max(state.shake, 0.26);
  }

  // Wind drift + gusts attenuated by aircraft crosswind stability (Mirage-36 shines in storms!)
  const windRad = (sortie.windDirDeg * Math.PI) / 180;
  const gust = Math.sin(timeSec * 0.75) * sortie.gustStrength * 2.2;
  const windMs = sortie.windSpeedKt * 0.5144;
  const windFactor = (grounded ? 0.1 : 0.45) * (1 - specWindResist * 0.55);
  const windX = Math.sin(windRad) * (windMs + gust) * windFactor;
  const windZ = Math.cos(windRad) * (windMs + gust) * windFactor;

  const prevX = state.x;
  const prevY = state.y;
  const prevZ = state.z;

  const fx = -Math.sin(state.yaw) * Math.cos(state.pitch);
  const fy = Math.sin(state.pitch);
  const fz = -Math.cos(state.yaw) * Math.cos(state.pitch);

  // Ground-effect lift softens vertical descent rate just before flare touchdown
  const geLift = state.groundEffect > 0 && fy < 0 ? 0.18 * state.groundEffect * Math.abs(fy * state.speed) : 0;
  state.vy = fy * state.speed + geLift;
  state.x += (fx * state.speed + windX) * dt;
  state.y += state.vy * dt;
  state.z += (fz * state.speed + windZ) * dt;

  // Smooth +-PI-safe turn-back guard at archipelago airspace edge
  const distFromCenter = Math.hypot(state.x, state.z);
  if (distFromCenter > 1350) {
    const toCenterYaw = Math.atan2(state.x, state.z); // facing (-sin, -cos) toward origin
    state.yaw = dampAngle(state.yaw, toCenterYaw, 1.8, dt);
  }
  state.y = Math.min(state.y, 440);

  // ── Swept check against Golden Wind Rings ──
  for (const r of rings) {
    if (r.cleared) continue;
    const dNow = Math.hypot(state.x - r.x, state.y - r.y, state.z - r.z);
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

  // ── Sea Arch "THREAD THE NEEDLE" fly-through bonus check ──
  if (!state.archBonusEarned) {
    const dxA = state.x - SEA_ARCH.x;
    const dzA = state.z - SEA_ARCH.z;
    const dArch = Math.hypot(dxA, dzA);
    if (dArch < SEA_ARCH.spanRadius - SEA_ARCH.pillarRadius + 3 && state.y > 4 && state.y < SEA_ARCH.archHeight - 3) {
      state.archBonusEarned = true;
      state.score += 500;
      state.boostTimer = 2.2;
      state.bannerText = 'THREAD THE NEEDLE! +500';
      state.bannerTimer = 3.2;
      events.push({ type: 'archBonus', x: state.x, y: state.y, z: state.z });
    }
  }

  // ── Mail Drop parcel launch & ballistics (sheds -70 kg crate per drop from belly rack) ──
  if (input.dropParcel) {
    input.dropParcel = false;
    if ((state.cargoCount ?? 0) > 0) {
      state.cargoCount = Math.max(0, (state.cargoCount ?? 6) - 1);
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
  state.refueling = distFuel < FUEL_BUOY.radius && state.y < 32 && state.y > WATER_LEVEL + 1.5;
  if (state.refueling) {
    const prev = Math.floor(state.fuel / 15);
    state.fuel = Math.min(100, state.fuel + 34 * dt);
    if (Math.floor(state.fuel / 15) > prev) events.push({ type: 'refuel' });
  }

  // ── 3D Structure & Sea Arch Pillar Colliders (Lighthouse, Tower, Hangar, Radio, Arch Piers) ──
  const planeRadius = 4.2;
  for (const col of colliders) {
    if (state.y + 1.8 < col.yMin || state.y - 2.2 > col.yMax) continue;
    const dx = state.x - col.x;
    const dz = state.z - col.z;
    const dist = Math.hypot(dx, dz);
    const minDist = col.radius + planeRadius;
    if (dist < minDist) {
      const nx = dist > 0.001 ? dx / dist : 1;
      const nz = dist > 0.001 ? dz / dist : 0;
      const headOn = -(fx * nx + fz * nz); // 1 = direct strike, 0 = grazing rub
      const dmg = Math.round(clamp((headOn * 0.85 + 0.25) * (state.speed / 44) * 78, 18, 100));
      state.hull = Math.max(0, state.hull - dmg);
      state.x = col.x + nx * (minDist + 1.4);
      state.z = col.z + nz * (minDist + 1.4);
      if (state.hull <= 0) {
        state.ended = true;
        state.endBadge = 'CRASH';
        state.endTitle = `Struck ${col.label}`;
        state.endReason = `Airframe collided with ${col.label} at ${Math.round(state.speed * 1.94384)} kt.`;
        state.telemetry = buildTelemetry(Math.abs(state.vy) * 196.85, 0, (state.pitch * 180) / Math.PI, state, 'CRASH', 'C');
        state.shake = 1.0;
        events.push({ type: 'crash', x: state.x, y: state.y, z: state.z });
        return events;
      }
      // Physical glancing bounce deflecting heading smoothly along outward normal
      const reflectX = fx + 1.65 * Math.max(0.2, headOn) * nx;
      const reflectZ = fz + 1.65 * Math.max(0.2, headOn) * nz;
      state.yaw = Math.atan2(-reflectX, -reflectZ);
      state.speed = Math.max(24, state.speed * 0.72);
      state.roll = clamp(state.roll + (nx > 0 ? -0.35 : 0.35), -0.9, 0.9);
      state.hitstop = 0.06;
      state.shake = 0.72;
      state.bannerText = `GLANCING HIT · ${col.label.toUpperCase()} (-${dmg}% HULL)`;
      state.bannerTimer = 2.0;
      events.push({ type: 'spark', x: state.x, y: state.y, z: state.z });
    }
  }

  // ── Terrain, Water Seaplane Splashdown & Runway 35 Touchdown / Crash Checks ──
  const groundY = getTerrainHeight(state.x, state.z);
  const surfY = Math.max(WATER_LEVEL, groundY);
  const agl = state.y - surfY;
  state.lowAltWarning = !grounded && agl < 16 && state.vy < -2.8;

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
      state.hull = 0;
      state.ended = true;
      state.endBadge = 'CRASH';
      state.endTitle = 'Hard Impact on RWY 35';
      state.endReason = bankDeg > 28
        ? `Excessive wing bank (${bankDeg.toFixed(0)}°) clipped the pontoon.`
        : `High sink rate (${Math.round(sinkFpm)} fpm) collapsed the struts.`;
      state.telemetry = buildTelemetry(sinkFpm, centerlineErr, pitchDeg, state, 'CRASH', 'C');
      state.shake = 1.0;
      events.push({ type: 'crash', x: state.x, y: RUNWAY.elevation + 1, z: state.z });
      return events;
    }

    state.y = RUNWAY.elevation + 2.2;
    state.pitch = damp(state.pitch, 0.04, 8, dt);
    state.roll = damp(state.roll, 0, 10, dt);
    state.onWater = false;

    if (!state.onRunway) {
      state.onRunway = true;
      const rating = sinkFpm < 360 && centerlineErr < 5 ? 'PERFECT' : sinkFpm < 680 ? 'SMOOTH' : 'FIRM';
      const grade = rating === 'PERFECT' && state.hull >= 80 ? 'S' : rating !== 'FIRM' ? 'A' : 'B';
      const dmg = rating === 'FIRM' ? 14 : 0;
      state.hull = Math.max(0, state.hull - dmg);
      if (rating === 'PERFECT') state.score += 750;
      else if (rating === 'SMOOTH') state.score += 450;
      else state.score += 220;

      if (missionDone) {
        const fuelBonus = Math.round(state.fuel * 8);
        const hullBonus = Math.round(state.hull * 6);
        state.score += fuelBonus + hullBonus;
        state.ended = true;
        state.endBadge = `RANK ${grade} · ${rating} TOUCHDOWN`;
        state.endTitle = 'Mail Delivered!';
        state.endReason = `Beacon Bluff ${RUNWAY.label} secured with ${state.ringsCleared}/${rings.length} rings${sortie.mode === 'drop' ? ` and ${state.dropsHit}/${drops.length} drops` : ''}.`;
        state.telemetry = buildTelemetry(sinkFpm, centerlineErr, pitchDeg, state, rating, grade, fuelBonus, hullBonus);
        events.push({ type: 'success', x: state.x, y: state.y, z: state.z });
      } else {
        state.fuel = 100;
        state.hull = Math.min(100, state.hull + 35);
        state.bannerText = 'RWY 35 REFUEL & REPAIR · FULL THROTTLE TO TAKE OFF';
        state.bannerTimer = 2.6;
        events.push({ type: 'refuel' });
      }
    } else if (state.speed > 40 && state.pitch > 0.12) {
      state.onRunway = false;
    }
  } else {
    state.onRunway = false;

    // ── Seaplane Water Landing & Sea Takeoff on Turquoise Lagoon ──
    if (floatBottom <= WATER_LEVEL + 0.15 && groundY < WATER_LEVEL) {
      const sinkFpm = Math.abs(state.vy) * 196.85;
      const bankDeg = Math.abs((state.roll * 180) / Math.PI);
      const speedKt = state.speed * 1.94384;

      if (state.onWater || (sinkFpm < 520 && bankDeg < 20 && speedKt < 68)) {
        if (!state.onWater) {
          state.onWater = true;
          state.shake = 0.24;
          state.bannerText = 'WATER SPLASHDOWN · FULL THROTTLE + S TO TAKE OFF';
          state.bannerTimer = 2.5;
          events.push({ type: 'splash', x: state.x, y: WATER_LEVEL + 0.5, z: state.z });
        }
        state.y = WATER_LEVEL + 2.25;
        state.roll = damp(state.roll, 0, 7.5, dt);
        state.pitch = damp(state.pitch, clamp(state.pitch, 0.02, 0.24), 5.0, dt);

        // Smooth seaplane takeoff back off the waves once speed & nose-up reach lift-off
        if (state.speed > 34 && (state.pitchInput > 0.25 || state.pitch > 0.14)) {
          state.onWater = false;
          state.y = WATER_LEVEL + 2.85;
          state.pitch = Math.max(0.14, state.pitch);
        }
      } else {
        state.hull = 0;
        state.ended = true;
        state.endBadge = 'RANK C · WATER CRASH';
        state.endTitle = 'Hard Water Impact';
        state.endReason = `Struck the lagoon at ${Math.round(sinkFpm)} fpm, ${bankDeg.toFixed(0)}° bank, and ${Math.round(speedKt)} kt.`;
        state.telemetry = buildTelemetry(sinkFpm, 0, (state.pitch * 180) / Math.PI, state, 'DITCH', 'C');
        state.shake = 1.0;
        events.push({ type: 'crash', x: state.x, y: WATER_LEVEL + 1, z: state.z, water: true });
      }
    } else {
      state.onWater = false;

      // ── Island Terrain Physical Glancing Bounce vs Crash ──
      if (floatBottom <= groundY + 0.5 && groundY >= WATER_LEVEL) {
        const n = getTerrainNormal(state.x, state.z);
        const dotIn = -(fx * n.nx + fy * n.ny + fz * n.nz);
        const impactSeverity = clamp(dotIn * (state.speed / 44), 0.2, 1.5);
        const dmg = impactSeverity > 0.78 ? 100 : Math.round(clamp(impactSeverity * 52, 16, 65));
        state.hull = Math.max(0, state.hull - dmg);

        if (state.hull <= 0) {
          state.ended = true;
          state.endBadge = 'RANK C · CRASH';
          state.endTitle = 'Terrain Impact';
          state.endReason = `Airframe struck island cliffs at ${Math.round(state.speed * 1.94384)} kt.`;
          state.telemetry = buildTelemetry(Math.abs(state.vy) * 196.85, 0, (state.pitch * 180) / Math.PI, state, 'CRASH', 'C');
          state.shake = 1.0;
          events.push({ type: 'crash', x: state.x, y: groundY + 1, z: state.z });
        } else {
          // Physical surface-normal glancing bounce (no vertical teleport!)
          const rvx = fx + 1.5 * Math.max(0.25, dotIn) * n.nx;
          const rvy = Math.max(0.22, fy + 1.5 * Math.max(0.25, dotIn) * n.ny);
          const rvz = fz + 1.5 * Math.max(0.25, dotIn) * n.nz;
          const rLen = Math.hypot(rvx, rvy, rvz) || 1;
          state.yaw = Math.atan2(-rvx / rLen, -rvz / rLen);
          state.pitch = clamp(Math.asin(clamp(rvy / rLen, -0.4, 0.55)), 0.14, 0.45);
          state.y = groundY + 2.65;
          state.speed = Math.max(25, state.speed * 0.74);
          state.hitstop = 0.06;
          state.shake = 0.75;
          state.bannerText = `TERRAIN GRAZE (-${dmg}% HULL)`;
          state.bannerTimer = 1.9;
          events.push({ type: 'spark', x: state.x, y: groundY + 1.2, z: state.z });
        }
      }
    }
  }

  return events;
}

function buildTelemetry(sinkFpm, centerlineErr, pitchDeg, state, rating, grade, fuelBonus = 0, hullBonus = 0) {
  return {
    rating,
    grade,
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
