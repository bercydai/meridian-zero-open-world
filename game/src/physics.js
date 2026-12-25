// Tri-modal physics: On-Foot, Strider Sail-Rover, Thermal Glider updraft flight & dual-pole thermal balance.
import { PHYSICS as P, THERMAL as T, THERMAL_VENTS, WATER_LEVEL, WORLD_HALF } from './config.js';

const { sin, cos, atan2, hypot, max, min, abs, sign, PI } = Math;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const angDiff = (a, b) => { const d = (b - a + PI) % (PI * 2); return (d < 0 ? d + PI * 2 : d) - PI; };

export function createPhysicsState(terrain) {
  const sx = -2.8, sz = 204, rx = 5.4, rz = 201.4;
  return {
    mode: 'foot',
    player: { x: sx, y: terrain.surfaceHeight(sx, sz), z: sz, vx: 0, vy: 0, vz: 0, yaw: PI + 0.12, grounded: true, speed: 0, gliderBank: 0 },
    rover: { x: rx, y: terrain.surfaceHeight(rx, rz) + P.roverHoverHeight, z: rz, yaw: PI - 0.52, speed: 0, steerBank: 0, pitchTilt: 0, turbo: 100, boosting: false },
    thermal: { value: 0, overdriveTimer: 0, zone: 'seam', inUpdraft: false },
    upgrades: { overdriveBonus: 1, heatShield: false, cryoStabilizer: false, turboCapacity: 100 },
    stats: { footDist: 0, roverDist: 0, gliderDist: 0, topSpeedKmh: 0, overdriveTriggers: 0 },
  };
}

export function toggleVehicleMode(state, terrain, audio) {
  if (state.mode === 'glider') { state.mode = 'foot'; audio?.playModeSwitch(false); return { ok: true, mode: 'foot' }; }
  if (state.mode === 'foot') {
    const d = hypot(state.player.x - state.rover.x, state.player.z - state.rover.z);
    if (d <= P.roverInteractDist) { state.mode = 'rover'; state.player.vx = state.player.vz = 0; audio?.playModeSwitch(true); return { ok: true, mode: 'rover' }; }
    return { ok: false, reason: 'too_far', dist: d };
  }
  state.mode = 'foot'; state.rover.boosting = false;
  const ex = clamp(state.rover.x - cos(state.rover.yaw) * 3.8, -WORLD_HALF + 30, WORLD_HALF - 30);
  const ez = clamp(state.rover.z + sin(state.rover.yaw) * 3.8, -WORLD_HALF + 30, WORLD_HALF - 30);
  Object.assign(state.player, { x: ex, z: ez, y: terrain.surfaceHeight(ex, ez), vx: 0, vy: 0, vz: 0, yaw: state.rover.yaw, grounded: true });
  audio?.playModeSwitch(false); return { ok: true, mode: 'foot' };
}

export function toggleGliderMode(state, terrain, audio) {
  if (state.mode === 'glider') { state.mode = 'foot'; state.player.gliderBank = 0; audio?.playModeSwitch(false); return { ok: true, mode: 'foot' }; }
  if (state.mode === 'rover') toggleVehicleMode(state, terrain, null);
  const fy = terrain.surfaceHeight(state.player.x, state.player.z);
  state.mode = 'glider'; state.player.grounded = false;
  if (state.player.y < fy + 4) { state.player.y = fy + 4.5; state.player.vy = 12.5; } else state.player.vy = max(state.player.vy, 3.5);
  audio?.playOverdrive(); return { ok: true, mode: 'glider' };
}

export function recallRoverNearby(state, terrain, audio) {
  if (state.mode === 'rover') return false;
  const rx = clamp(state.player.x + cos(state.player.yaw) * 5.2, -WORLD_HALF + 40, WORLD_HALF - 40);
  const rz = clamp(state.player.z - sin(state.player.yaw) * 5.2, -WORLD_HALF + 40, WORLD_HALF - 40);
  Object.assign(state.rover, { x: rx, z: rz, y: terrain.surfaceHeight(rx, rz) + P.roverHoverHeight, yaw: state.player.yaw, speed: 0 });
  audio?.playPing(); return true;
}

export function stepPhysics(state, input, camYaw, terrain, dt, audio) {
  const bound = WORLD_HALF - 35, act = state.mode === 'rover' ? state.rover : state.player, th = state.thermal, up = state.upgrades;
  const zone = terrain.zoneName(act.x, act.z); th.zone = zone; th.inUpdraft = false;
  if (th.overdriveTimer > 0) th.overdriveTimer = max(0, th.overdriveTimer - dt);

  if (zone === 'sun') th.value = clamp(th.value - (up.heatShield ? T.heatRate * 0.65 : T.heatRate) * dt, -100, 100);
  else if (zone === 'night') th.value = clamp(th.value + (up.cryoStabilizer ? T.chillRate * 0.65 : T.chillRate) * dt, -100, 100);
  else {
    if (abs(th.value) >= 28 && th.overdriveTimer <= 0.1) { th.overdriveTimer = T.overdriveDuration * up.overdriveBonus; state.rover.turbo = up.turboCapacity; state.stats.overdriveTriggers++; audio?.playOverdrive(); }
    th.value -= sign(th.value) * min(abs(th.value), T.seamBalanceRate * dt);
  }
  const oMul = th.overdriveTimer > 0 ? T.overdriveSpeedMul : 1;

  if (state.mode === 'glider') {
    const p = state.player, st = (input.left ? 1 : 0) - (input.right ? 1 : 0), spd = (input.boost ? P.gliderBoostSpeed : P.gliderForwardSpeed) * oMul;
    p.yaw += st * P.gliderTurnRate * dt; p.gliderBank += (st - p.gliderBank) * min(1, 6 * dt); p.vx = sin(p.yaw) * spd; p.vz = cos(p.yaw) * spd;
    let lift = -P.gliderSinkRate;
    for (const v of THERMAL_VENTS) if (hypot(p.x - v.x, p.z - v.z) <= v.radius && p.y < terrain.surfaceHeight(v.x, v.z) + v.topHeight) { lift = P.gliderUpdraftLift; th.inUpdraft = true; state.rover.turbo = min(up.turboCapacity, state.rover.turbo + 30 * dt); break; }
    p.vy += (lift - p.vy) * min(1, 3.8 * dt);
    const px = p.x, pz = p.z; p.x = clamp(p.x + p.vx * dt, -bound, bound); p.z = clamp(p.z + p.vz * dt, -bound, bound); p.y += p.vy * dt;
    const fy = max(WATER_LEVEL + 0.25, terrain.surfaceHeight(p.x, p.z));
    if (p.y <= fy + 0.35 && p.vy <= 0) { p.y = fy; p.vy = 0; p.grounded = true; p.gliderBank = 0; state.mode = 'foot'; }
    const mv = hypot(p.x - px, p.z - pz); p.speed = mv / max(dt, 1e-3); state.stats.gliderDist += mv;
    state.rover.y = terrain.surfaceHeight(state.rover.x, state.rover.z) + P.roverHoverHeight;
  } else if (state.mode === 'foot') {
    const p = state.player, fwd = (input.forward ? 1 : 0) - (input.backward ? 1 : 0), str = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let dx = -sin(camYaw) * fwd + cos(camYaw) * str, dz = -cos(camYaw) * fwd - sin(camYaw) * str;
    const mag = hypot(dx, dz); if (mag > 0.01) { dx /= mag; dz /= mag; }
    const tSpd = (input.boost ? P.footSprintSpeed : P.footSpeed) * oMul, acc = min(1, (p.grounded ? 11.5 : 4.2) * dt);
    p.vx += (dx * tSpd - p.vx) * acc; p.vz += (dz * tSpd - p.vz) * acc;
    if (mag > 0.05) p.yaw += angDiff(p.yaw, atan2(dx, dz)) * min(1, 12 * dt);
    if (input.jump && p.grounded) { p.vy = P.footJumpVelocity; p.grounded = false; audio?.playJump(); }
    p.vy -= P.gravity * dt;
    const px = p.x, pz = p.z; p.x = clamp(p.x + p.vx * dt, -bound, bound); p.z = clamp(p.z + p.vz * dt, -bound, bound); p.y += p.vy * dt;
    const fy = max(WATER_LEVEL + 0.15, terrain.surfaceHeight(p.x, p.z));
    if (p.y <= fy || (p.y - fy < 0.45 && p.vy <= 0)) { p.y = fy; p.vy = 0; p.grounded = true; }
    const mv = hypot(p.x - px, p.z - pz); p.speed = mv / max(dt, 1e-3); state.stats.footDist += mv;
    state.rover.speed *= max(0, 1 - 4.5 * dt); state.rover.steerBank *= max(0, 1 - 6 * dt); state.rover.pitchTilt *= max(0, 1 - 6 * dt);
    state.rover.y = terrain.surfaceHeight(state.rover.x, state.rover.z) + P.roverHoverHeight;
  } else {
    const r = state.rover, thr = (input.forward ? 1 : 0) - (input.backward ? 1 : 0), st = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    r.boosting = (input.boost || input.jump) && thr >= 0 && r.turbo > 3;
    r.turbo = r.boosting ? max(0, r.turbo - 26 * dt) : min(up.turboCapacity, r.turbo + 14 * dt);
    const maxS = (r.boosting ? P.roverBoostSpeed : P.roverMaxSpeed) * oMul;
    r.speed = clamp(thr > 0 ? r.speed + (r.boosting ? P.roverAccel * 1.65 : P.roverAccel) * dt : thr < 0 ? r.speed - P.roverBrake * dt : r.speed * max(0, 1 - 1.75 * dt), -22, maxS);
    r.yaw += st * P.roverTurnRate * (0.62 + 0.38 * clamp(abs(r.speed) / 24, 0, 1)) * (r.speed < -1 ? -1 : 1) * dt;
    r.steerBank += (st * clamp(r.speed / 30, -1, 1) - r.steerBank) * min(1, 7 * dt);
    const px = r.x, pz = r.z, fx = sin(r.yaw), fz = cos(r.yaw);
    r.x = clamp(r.x + fx * r.speed * dt, -bound, bound); r.z = clamp(r.z + fz * r.speed * dt, -bound, bound);
    const g0 = max(WATER_LEVEL + 0.35, terrain.surfaceHeight(r.x, r.z)), g1 = max(WATER_LEVEL + 0.35, terrain.surfaceHeight(r.x + fx * 4, r.z + fz * 4));
    r.y += (g0 + P.roverHoverHeight - r.y) * min(1, 11 * dt); r.pitchTilt += (clamp(atan2(g0 - g1, 4), -0.35, 0.35) - r.pitchTilt) * min(1, 8 * dt);
    Object.assign(state.player, { x: r.x, y: r.y, z: r.z, yaw: r.yaw });
    const mv = hypot(r.x - px, r.z - pz); state.stats.roverDist += mv; state.stats.topSpeedKmh = max(state.stats.topSpeedKmh, abs(r.speed) * 1.95);
  }
}
