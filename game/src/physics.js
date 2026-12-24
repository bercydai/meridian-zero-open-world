// On-foot movement physics, Strider Hover-Rover dynamics, seamless mode switching, and dual-pole thermal mechanics.

import { PHYSICS, THERMAL, WATER_LEVEL, WORLD_HALF } from './config.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function shortestAngleDiff(from, to) {
  let diff = (to - from + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

export function createPhysicsState(terrain) {
  const startX = -1.5;
  const startZ = 248;
  const startY = terrain.surfaceHeight(startX, startZ);

  const roverX = 5.4;
  const roverZ = 242;
  const roverY = terrain.surfaceHeight(roverX, roverZ) + PHYSICS.roverHoverHeight;

  return {
    mode: 'foot', // 'foot' | 'rover'
    player: {
      x: startX,
      y: startY,
      z: startZ,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI, // facing north (-Z) toward the Viaduct & Convergence horizon
      grounded: true,
      speed: 0,
    },
    rover: {
      x: roverX,
      y: roverY,
      z: roverZ,
      yaw: Math.PI - 0.16,
      speed: 0,
      steerBank: 0,
      pitchTilt: 0,
      turbo: 100,
      boosting: false,
    },
    thermal: {
      value: 0, // -100 deep Sunward heat ... 0 balanced Seam ... +100 deep Nightward frost
      overdriveTimer: 0,
      zone: 'seam',
    },
    upgrades: {
      overdriveBonus: 1.0,
      heatShield: false,
      cryoStabilizer: false,
      turboCapacity: 100,
    },
    stats: {
      footDist: 0,
      roverDist: 0,
      topSpeedKmh: 0,
      overdriveTriggers: 0,
    },
  };
}

export function toggleVehicleMode(state, terrain, audio) {
  if (state.mode === 'foot') {
    const dist = Math.hypot(state.player.x - state.rover.x, state.player.z - state.rover.z);
    if (dist <= PHYSICS.roverInteractDist) {
      state.mode = 'rover';
      state.player.vx = 0;
      state.player.vz = 0;
      if (audio) audio.playModeSwitch(true);
      return { ok: true, mode: 'rover' };
    }
    return { ok: false, reason: 'too_far', dist };
  }

  // Exit hover-rover safely onto its left flank.
  state.mode = 'foot';
  state.rover.boosting = false;
  const sideX = Math.cos(state.rover.yaw);
  const sideZ = -Math.sin(state.rover.yaw);
  const exitX = clamp(state.rover.x - sideX * 3.8, -WORLD_HALF + 30, WORLD_HALF - 30);
  const exitZ = clamp(state.rover.z - sideZ * 3.8, -WORLD_HALF + 30, WORLD_HALF - 30);
  state.player.x = exitX;
  state.player.z = exitZ;
  state.player.y = terrain.surfaceHeight(exitX, exitZ);
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.vz = 0;
  state.player.yaw = state.rover.yaw;
  state.player.grounded = true;
  if (audio) audio.playModeSwitch(false);
  return { ok: true, mode: 'foot' };
}

export function recallRoverNearby(state, terrain, audio) {
  if (state.mode === 'rover') return false;
  const rightX = Math.cos(state.player.yaw);
  const rightZ = -Math.sin(state.player.yaw);
  const rx = clamp(state.player.x + rightX * 5.2, -WORLD_HALF + 40, WORLD_HALF - 40);
  const rz = clamp(state.player.z + rightZ * 5.2, -WORLD_HALF + 40, WORLD_HALF - 40);
  state.rover.x = rx;
  state.rover.z = rz;
  state.rover.y = terrain.surfaceHeight(rx, rz) + PHYSICS.roverHoverHeight;
  state.rover.yaw = state.player.yaw;
  state.rover.speed = 0;
  if (audio) audio.playPing();
  return true;
}

export function stepPhysics(state, input, cameraYaw, terrain, dt, audio) {
  const bound = WORLD_HALF - 35;
  const activePos = state.mode === 'rover' ? state.rover : state.player;
  const zone = terrain.zoneName(activePos.x, activePos.z);
  state.thermal.zone = zone;

  // Dual-pole thermal balance: venturing deep into Sunward or Nightward charges pole differential;
  // crossing back across the Twilight Seam converts stored thermal gradient into Thermal Overdrive!
  if (state.thermal.overdriveTimer > 0) {
    state.thermal.overdriveTimer = Math.max(0, state.thermal.overdriveTimer - dt);
  }
  if (zone === 'sun') {
    const rate = state.upgrades.heatShield ? THERMAL.heatRate * 0.65 : THERMAL.heatRate;
    state.thermal.value = clamp(state.thermal.value - rate * dt, -100, 100);
  } else if (zone === 'night') {
    const rate = state.upgrades.cryoStabilizer ? THERMAL.chillRate * 0.65 : THERMAL.chillRate;
    state.thermal.value = clamp(state.thermal.value + rate * dt, -100, 100);
  } else {
    if (Math.abs(state.thermal.value) >= 28 && state.thermal.overdriveTimer <= 0.1) {
      state.thermal.overdriveTimer = THERMAL.overdriveDuration * state.upgrades.overdriveBonus;
      state.rover.turbo = state.upgrades.turboCapacity;
      state.stats.overdriveTriggers++;
      if (audio) audio.playOverdrive();
    }
    const pull = Math.sign(state.thermal.value) * Math.min(Math.abs(state.thermal.value), THERMAL.seamBalanceRate * dt);
    state.thermal.value -= pull;
  }

  const overdriveMul = state.thermal.overdriveTimer > 0 ? THERMAL.overdriveSpeedMul : 1.0;

  if (state.mode === 'foot') {
    const p = state.player;
    const forward = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const strafe = (input.right ? 1 : 0) - (input.left ? 1 : 0);

    // Camera-relative ground movement basis.
    const camFwdX = -Math.sin(cameraYaw);
    const camFwdZ = -Math.cos(cameraYaw);
    const camRightX = Math.cos(cameraYaw);
    const camRightZ = -Math.sin(cameraYaw);

    let dirX = camFwdX * forward + camRightX * strafe;
    let dirZ = camFwdZ * forward + camRightZ * strafe;
    const mag = Math.hypot(dirX, dirZ);
    if (mag > 0.01) {
      dirX /= mag;
      dirZ /= mag;
    }

    const targetSpeed = (input.boost ? PHYSICS.footSprintSpeed : PHYSICS.footSpeed) * overdriveMul;
    const accel = p.grounded ? 11.5 : 4.2;
    p.vx += (dirX * targetSpeed - p.vx) * Math.min(1, accel * dt);
    p.vz += (dirZ * targetSpeed - p.vz) * Math.min(1, accel * dt);

    if (mag > 0.05) {
      const targetYaw = Math.atan2(dirX, dirZ);
      p.yaw += shortestAngleDiff(p.yaw, targetYaw) * Math.min(1, 12 * dt);
    }

    if (input.jump && p.grounded) {
      p.vy = PHYSICS.footJumpVelocity;
      p.grounded = false;
      if (audio) audio.playJump();
    }

    p.vy -= PHYSICS.gravity * dt;
    const prevX = p.x;
    const prevZ = p.z;
    p.x = clamp(p.x + p.vx * dt, -bound, bound);
    p.z = clamp(p.z + p.vz * dt, -bound, bound);
    p.y += p.vy * dt;

    const floorY = Math.max(WATER_LEVEL + 0.15, terrain.surfaceHeight(p.x, p.z));
    if (p.y <= floorY) {
      p.y = floorY;
      p.vy = 0;
      p.grounded = true;
    } else if (p.y - floorY < 0.45 && p.vy <= 0) {
      p.y = floorY;
      p.vy = 0;
      p.grounded = true;
    }

    const moved = Math.hypot(p.x - prevX, p.z - prevZ);
    p.speed = moved / Math.max(dt, 0.001);
    state.stats.footDist += moved;

    // Parked hover-rover gently coasts to rest.
    state.rover.speed *= Math.max(0, 1 - 4.5 * dt);
    state.rover.steerBank *= Math.max(0, 1 - 6 * dt);
    state.rover.pitchTilt *= Math.max(0, 1 - 6 * dt);
    state.rover.y = terrain.surfaceHeight(state.rover.x, state.rover.z) + PHYSICS.roverHoverHeight;
  } else {
    const r = state.rover;
    const throttle = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);

    const wantsBoost = (input.boost || input.jump) && throttle >= 0 && r.turbo > 3;
    r.boosting = wantsBoost;
    if (wantsBoost) {
      r.turbo = Math.max(0, r.turbo - 26 * dt);
    } else {
      r.turbo = Math.min(state.upgrades.turboCapacity, r.turbo + 14 * dt);
    }

    const maxSpd = (wantsBoost ? PHYSICS.roverBoostSpeed : PHYSICS.roverMaxSpeed) * overdriveMul;
    if (throttle > 0) {
      r.speed += (wantsBoost ? PHYSICS.roverAccel * 1.65 : PHYSICS.roverAccel) * dt;
    } else if (throttle < 0) {
      r.speed -= PHYSICS.roverBrake * dt;
    } else {
      r.speed *= Math.max(0, 1 - 1.75 * dt);
    }
    r.speed = clamp(r.speed, -22, maxSpd);

    const turnScale = 0.62 + 0.38 * clamp(Math.abs(r.speed) / 24, 0, 1);
    const revSign = r.speed < -1 ? -1 : 1;
    r.yaw += steer * PHYSICS.roverTurnRate * turnScale * revSign * dt;
    r.steerBank += (steer * clamp(r.speed / 30, -1, 1) - r.steerBank) * Math.min(1, 7 * dt);

    const prevX = r.x;
    const prevZ = r.z;
    const fwdX = Math.sin(r.yaw);
    const fwdZ = Math.cos(r.yaw);
    r.x = clamp(r.x + fwdX * r.speed * dt, -bound, bound);
    r.z = clamp(r.z + fwdZ * r.speed * dt, -bound, bound);

    // Smooth hover suspension gliding over ground, bridges, and water/ice lakes alike!
    const groundHere = Math.max(WATER_LEVEL + 0.35, terrain.surfaceHeight(r.x, r.z));
    const groundAhead = Math.max(WATER_LEVEL + 0.35, terrain.surfaceHeight(r.x + fwdX * 4, r.z + fwdZ * 4));
    const targetY = groundHere + PHYSICS.roverHoverHeight;
    r.y += (targetY - r.y) * Math.min(1, 11 * dt);

    const targetPitch = clamp(Math.atan2(groundHere - groundAhead, 4), -0.35, 0.35);
    r.pitchTilt += (targetPitch - r.pitchTilt) * Math.min(1, 8 * dt);

    // Keep player coords synced inside cockpit.
    state.player.x = r.x;
    state.player.y = r.y;
    state.player.z = r.z;
    state.player.yaw = r.yaw;

    const moved = Math.hypot(r.x - prevX, r.z - prevZ);
    state.stats.roverDist += moved;
    const kmh = Math.abs(r.speed) * 1.95;
    if (kmh > state.stats.topSpeedKmh) state.stats.topSpeedKmh = kmh;
  }
}
