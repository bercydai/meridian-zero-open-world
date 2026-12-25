// Tri-modal physics: On-Foot, Strider Sail-Rover, Thermal Glider updraft flight & dual-pole thermal balance.
import { PHYSICS, THERMAL, THERMAL_VENTS, WATER_LEVEL, WORLD_HALF } from './config.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const angDiff = (a, b) => { let d = (b - a + Math.PI) % (Math.PI * 2); return (d < 0 ? d + Math.PI * 2 : d) - Math.PI; };

export function createPhysicsState(terrain) {
  const sx = -3.4, sz = 225, rx = 4.8, rz = 222;
  return {
    mode: 'foot',
    player: { x: sx, y: terrain.surfaceHeight(sx, sz), z: sz, vx: 0, vy: 0, vz: 0, yaw: Math.PI + 0.14, grounded: true, speed: 0, gliderBank: 0 },
    rover: { x: rx, y: terrain.surfaceHeight(rx, rz) + PHYSICS.roverHoverHeight, z: rz, yaw: Math.PI - 0.36, speed: 0, steerBank: 0, pitchTilt: 0, turbo: 100, boosting: false },
    thermal: { value: 0, overdriveTimer: 0, zone: 'seam', inUpdraft: false },
    upgrades: { overdriveBonus: 1, heatShield: false, cryoStabilizer: false, turboCapacity: 100 },
    stats: { footDist: 0, roverDist: 0, gliderDist: 0, topSpeedKmh: 0, overdriveTriggers: 0 },
  };
}

export function toggleVehicleMode(state, terrain, audio) {
  if (state.mode === 'glider') { state.mode = 'foot'; if (audio) audio.playModeSwitch(false); return { ok: true, mode: 'foot' }; }
  if (state.mode === 'foot') {
    const d = Math.hypot(state.player.x - state.rover.x, state.player.z - state.rover.z);
    if (d <= PHYSICS.roverInteractDist) { state.mode = 'rover'; state.player.vx = state.player.vz = 0; if (audio) audio.playModeSwitch(true); return { ok: true, mode: 'rover' }; }
    return { ok: false, reason: 'too_far', dist: d };
  }
  state.mode = 'foot'; state.rover.boosting = false;
  const ex = clamp(state.rover.x - Math.cos(state.rover.yaw) * 3.8, -WORLD_HALF + 30, WORLD_HALF - 30);
  const ez = clamp(state.rover.z + Math.sin(state.rover.yaw) * 3.8, -WORLD_HALF + 30, WORLD_HALF - 30);
  Object.assign(state.player, { x: ex, z: ez, y: terrain.surfaceHeight(ex, ez), vx: 0, vy: 0, vz: 0, yaw: state.rover.yaw, grounded: true });
  if (audio) audio.playModeSwitch(false);
  return { ok: true, mode: 'foot' };
}

export function toggleGliderMode(state, terrain, audio) {
  if (state.mode === 'glider') { state.mode = 'foot'; state.player.gliderBank = 0; if (audio) audio.playModeSwitch(false); return { ok: true, mode: 'foot' }; }
  if (state.mode === 'rover') toggleVehicleMode(state, terrain, null);
  const fy = terrain.surfaceHeight(state.player.x, state.player.z);
  state.mode = 'glider'; state.player.grounded = false;
  if (state.player.y < fy + 4) { state.player.y = fy + 4.5; state.player.vy = 12.5; } else state.player.vy = Math.max(state.player.vy, 3.5);
  if (audio) audio.playOverdrive();
  return { ok: true, mode: 'glider' };
}

export function recallRoverNearby(state, terrain, audio) {
  if (state.mode === 'rover') return false;
  const rx = clamp(state.player.x + Math.cos(state.player.yaw) * 5.2, -WORLD_HALF + 40, WORLD_HALF - 40);
  const rz = clamp(state.player.z - Math.sin(state.player.yaw) * 5.2, -WORLD_HALF + 40, WORLD_HALF - 40);
  Object.assign(state.rover, { x: rx, z: rz, y: terrain.surfaceHeight(rx, rz) + PHYSICS.roverHoverHeight, yaw: state.player.yaw, speed: 0 });
  if (audio) audio.playPing();
  return true;
}

export function stepPhysics(state, input, camYaw, terrain, dt, audio) {
  const bound = WORLD_HALF - 35, act = state.mode === 'rover' ? state.rover : state.player, zone = terrain.zoneName(act.x, act.z);
  state.thermal.zone = zone; state.thermal.inUpdraft = false;
  if (state.thermal.overdriveTimer > 0) state.thermal.overdriveTimer = Math.max(0, state.thermal.overdriveTimer - dt);

  if (zone === 'sun') state.thermal.value = clamp(state.thermal.value - (state.upgrades.heatShield ? THERMAL.heatRate * 0.65 : THERMAL.heatRate) * dt, -100, 100);
  else if (zone === 'night') state.thermal.value = clamp(state.thermal.value + (state.upgrades.cryoStabilizer ? THERMAL.chillRate * 0.65 : THERMAL.chillRate) * dt, -100, 100);
  else {
    if (Math.abs(state.thermal.value) >= 28 && state.thermal.overdriveTimer <= 0.1) {
      state.thermal.overdriveTimer = THERMAL.overdriveDuration * state.upgrades.overdriveBonus;
      state.rover.turbo = state.upgrades.turboCapacity; state.stats.overdriveTriggers++;
      if (audio) audio.playOverdrive();
    }
    state.thermal.value -= Math.sign(state.thermal.value) * Math.min(Math.abs(state.thermal.value), THERMAL.seamBalanceRate * dt);
  }
  const oMul = state.thermal.overdriveTimer > 0 ? THERMAL.overdriveSpeedMul : 1;

  if (state.mode === 'glider') {
    const p = state.player, steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    p.yaw += steer * PHYSICS.gliderTurnRate * dt; p.gliderBank += (steer - p.gliderBank) * Math.min(1, 6 * dt);
    const spd = (input.boost ? PHYSICS.gliderBoostSpeed : PHYSICS.gliderForwardSpeed) * oMul;
    p.vx = Math.sin(p.yaw) * spd; p.vz = Math.cos(p.yaw) * spd;
    let lift = -PHYSICS.gliderSinkRate;
    for (const v of THERMAL_VENTS) {
      if (Math.hypot(p.x - v.x, p.z - v.z) <= v.radius && p.y < terrain.surfaceHeight(v.x, v.z) + v.topHeight) {
        lift = PHYSICS.gliderUpdraftLift; state.thermal.inUpdraft = true;
        state.rover.turbo = Math.min(state.upgrades.turboCapacity, state.rover.turbo + 30 * dt); break;
      }
    }
    p.vy += (lift - p.vy) * Math.min(1, 3.8 * dt);
    const px = p.x, pz = p.z;
    p.x = clamp(p.x + p.vx * dt, -bound, bound); p.z = clamp(p.z + p.vz * dt, -bound, bound); p.y += p.vy * dt;
    const fy = Math.max(WATER_LEVEL + 0.25, terrain.surfaceHeight(p.x, p.z));
    if (p.y <= fy + 0.35 && p.vy <= 0) { p.y = fy; p.vy = 0; p.grounded = true; p.gliderBank = 0; state.mode = 'foot'; }
    const mv = Math.hypot(p.x - px, p.z - pz); p.speed = mv / Math.max(dt, 0.001); state.stats.gliderDist += mv;
    state.rover.y = terrain.surfaceHeight(state.rover.x, state.rover.z) + PHYSICS.roverHoverHeight;
  } else if (state.mode === 'foot') {
    const p = state.player, fwd = (input.forward ? 1 : 0) - (input.backward ? 1 : 0), str = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let dx = -Math.sin(camYaw) * fwd + Math.cos(camYaw) * str, dz = -Math.cos(camYaw) * fwd - Math.sin(camYaw) * str, mag = Math.hypot(dx, dz);
    if (mag > 0.01) { dx /= mag; dz /= mag; }
    const tSpd = (input.boost ? PHYSICS.footSprintSpeed : PHYSICS.footSpeed) * oMul, acc = Math.min(1, (p.grounded ? 11.5 : 4.2) * dt);
    p.vx += (dx * tSpd - p.vx) * acc; p.vz += (dz * tSpd - p.vz) * acc;
    if (mag > 0.05) p.yaw += angDiff(p.yaw, Math.atan2(dx, dz)) * Math.min(1, 12 * dt);
    if (input.jump && p.grounded) { p.vy = PHYSICS.footJumpVelocity; p.grounded = false; if (audio) audio.playJump(); }
    p.vy -= PHYSICS.gravity * dt;
    const px = p.x, pz = p.z;
    p.x = clamp(p.x + p.vx * dt, -bound, bound); p.z = clamp(p.z + p.vz * dt, -bound, bound); p.y += p.vy * dt;
    const fy = Math.max(WATER_LEVEL + 0.15, terrain.surfaceHeight(p.x, p.z));
    if (p.y <= fy || (p.y - fy < 0.45 && p.vy <= 0)) { p.y = fy; p.vy = 0; p.grounded = true; }
    const mv = Math.hypot(p.x - px, p.z - pz); p.speed = mv / Math.max(dt, 0.001); state.stats.footDist += mv;
    state.rover.speed *= Math.max(0, 1 - 4.5 * dt); state.rover.steerBank *= Math.max(0, 1 - 6 * dt); state.rover.pitchTilt *= Math.max(0, 1 - 6 * dt);
    state.rover.y = terrain.surfaceHeight(state.rover.x, state.rover.z) + PHYSICS.roverHoverHeight;
  } else {
    const r = state.rover, thr = (input.forward ? 1 : 0) - (input.backward ? 1 : 0), st = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    r.boosting = (input.boost || input.jump) && thr >= 0 && r.turbo > 3;
    r.turbo = r.boosting ? Math.max(0, r.turbo - 26 * dt) : Math.min(state.upgrades.turboCapacity, r.turbo + 14 * dt);
    const maxS = (r.boosting ? PHYSICS.roverBoostSpeed : PHYSICS.roverMaxSpeed) * oMul;
    if (thr > 0) r.speed += (r.boosting ? PHYSICS.roverAccel * 1.65 : PHYSICS.roverAccel) * dt;
    else if (thr < 0) r.speed -= PHYSICS.roverBrake * dt;
    else r.speed *= Math.max(0, 1 - 1.75 * dt);
    r.speed = clamp(r.speed, -22, maxS);
    r.yaw += st * PHYSICS.roverTurnRate * (0.62 + 0.38 * clamp(Math.abs(r.speed) / 24, 0, 1)) * (r.speed < -1 ? -1 : 1) * dt;
    r.steerBank += (st * clamp(r.speed / 30, -1, 1) - r.steerBank) * Math.min(1, 7 * dt);
    const px = r.x, pz = r.z, fx = Math.sin(r.yaw), fz = Math.cos(r.yaw);
    r.x = clamp(r.x + fx * r.speed * dt, -bound, bound); r.z = clamp(r.z + fz * r.speed * dt, -bound, bound);
    const g0 = Math.max(WATER_LEVEL + 0.35, terrain.surfaceHeight(r.x, r.z)), g1 = Math.max(WATER_LEVEL + 0.35, terrain.surfaceHeight(r.x + fx * 4, r.z + fz * 4));
    r.y += (g0 + PHYSICS.roverHoverHeight - r.y) * Math.min(1, 11 * dt);
    r.pitchTilt += (clamp(Math.atan2(g0 - g1, 4), -0.35, 0.35) - r.pitchTilt) * Math.min(1, 8 * dt);
    Object.assign(state.player, { x: r.x, y: r.y, z: r.z, yaw: r.yaw });
    const mv = Math.hypot(r.x - px, r.z - pz); state.stats.roverDist += mv;
    state.stats.topSpeedKmh = Math.max(state.stats.topSpeedKmh, Math.abs(r.speed) * 1.95);
  }
}
