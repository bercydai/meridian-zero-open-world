// Tri-modal physics: Foot, Sail-Rover, Thermal Glider, Workshop upgrades, weather tailwinds & frozen ice-bridges.
import { PHYSICS as P, THERMAL as T, THERMAL_VENTS, WATER_LEVEL, WEATHER_PHASES, WORLD_HALF } from './config.js';
const { sin, cos, atan2, hypot, max, min, abs, sign, PI } = Math;
const cl = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v), ad = (a, b) => { const d = (b - a + PI) % (PI * 2); return (d < 0 ? d + PI * 2 : d) - PI; };

export function createPhysicsState(ter) {
  const sx = -2.8, sz = 204, rx = 5.4, rz = 201.4;
  return {
    mode: 'foot',
    player: { x: sx, y: ter.surfaceHeight(sx, sz), z: sz, vx: 0, vy: 0, vz: 0, yaw: PI + 0.12, grounded: true, speed: 0, gliderBank: 0 },
    rover: { x: rx, y: ter.surfaceHeight(rx, rz) + P.roverHoverHeight, z: rz, yaw: PI - 0.52, speed: 0, steerBank: 0, pitchTilt: 0, turbo: 100, boosting: false },
    thermal: { value: 0, overdriveTimer: 0, zone: 'seam', inUpdraft: false },
    upgrades: { overdriveBonus: 1, heatShield: false, cryoStabilizer: false, turboCapacity: 100, roverSpeedMul: 1, gliderLiftMul: 1, librationResonator: false },
    boughtUpgrades: new Set(), shardsSpent: 0, weather: { index: 0, ...WEATHER_PHASES[0], timer: 42 },
    stats: { footDist: 0, roverDist: 0, gliderDist: 0, topSpeedKmh: 0, overdriveTriggers: 0, librationShifts: 0, iceCrossings: 0 },
  };
}
export function toggleVehicleMode(st, ter, aud) {
  if (st.mode === 'glider') { st.mode = 'foot'; aud?.playModeSwitch(false); return { ok: true, mode: 'foot' }; }
  if (st.mode === 'foot') {
    const d = hypot(st.player.x - st.rover.x, st.player.z - st.rover.z);
    if (d <= P.roverInteractDist) { st.mode = 'rover'; st.player.vx = st.player.vz = 0; aud?.playModeSwitch(true); return { ok: true, mode: 'rover' }; }
    return { ok: false, reason: 'too_far', dist: d };
  }
  st.mode = 'foot'; st.rover.boosting = false;
  const ex = cl(st.rover.x - cos(st.rover.yaw) * 3.8, -WORLD_HALF + 30, WORLD_HALF - 30), ez = cl(st.rover.z + sin(st.rover.yaw) * 3.8, -WORLD_HALF + 30, WORLD_HALF - 30);
  Object.assign(st.player, { x: ex, z: ez, y: ter.surfaceHeight(ex, ez), vx: 0, vy: 0, vz: 0, yaw: st.rover.yaw, grounded: true });
  aud?.playModeSwitch(false); return { ok: true, mode: 'foot' };
}
export function toggleGliderMode(st, ter, aud) {
  if (st.mode === 'glider') { st.mode = 'foot'; st.player.gliderBank = 0; aud?.playModeSwitch(false); return { ok: true, mode: 'foot' }; }
  if (st.mode === 'rover') toggleVehicleMode(st, ter, null);
  const fy = ter.surfaceHeight(st.player.x, st.player.z); st.mode = 'glider'; st.player.grounded = false;
  if (st.player.y < fy + 4) { st.player.y = fy + 4.5; st.player.vy = 12.5; } else st.player.vy = max(st.player.vy, 3.5);
  aud?.playOverdrive(); return { ok: true, mode: 'glider' };
}
export function recallRoverNearby(st, ter, aud) {
  if (st.mode === 'rover') return false;
  const rx = cl(st.player.x + cos(st.player.yaw) * 5.2, -WORLD_HALF + 40, WORLD_HALF - 40), rz = cl(st.player.z - sin(st.player.yaw) * 5.2, -WORLD_HALF + 40, WORLD_HALF - 40);
  Object.assign(st.rover, { x: rx, z: rz, y: ter.surfaceHeight(rx, rz) + P.roverHoverHeight, yaw: st.player.yaw, speed: 0 }); aud?.playPing(); return true;
}
export function stepPhysics(st, inp, yaw, ter, dt, aud) {
  const bnd = WORLD_HALF - 35, act = st.mode === 'rover' ? st.rover : st.player, th = st.thermal, up = st.upgrades, zn = ter.zoneName(act.x, act.z);
  th.zone = zn; th.inUpdraft = false; if (th.overdriveTimer > 0) th.overdriveTimer = max(0, th.overdriveTimer - dt);
  if ((st.weather.timer -= dt) <= 0) { st.weather.index = (st.weather.index + 1) % WEATHER_PHASES.length; Object.assign(st.weather, WEATHER_PHASES[st.weather.index], { timer: 42 }); }
  const wB = (st.weather.id === 'solar_flare' && zn === 'sun') || (st.weather.id === 'aurora_gale' && zn === 'night') ? 1.12 : 1;
  if (zn === 'sun') th.value = cl(th.value - (up.heatShield ? T.heatRate * 0.6 : T.heatRate) * dt, -100, 100);
  else if (zn === 'night') th.value = cl(th.value + (up.cryoStabilizer ? T.chillRate * 0.6 : T.chillRate) * dt, -100, 100);
  else {
    if (abs(th.value) >= 28 && th.overdriveTimer <= 0.1) { th.overdriveTimer = T.overdriveDuration * up.overdriveBonus; st.rover.turbo = up.turboCapacity; st.stats.overdriveTriggers++; aud?.playOverdrive(); }
    th.value -= sign(th.value) * min(abs(th.value), T.seamBalanceRate * dt);
  }
  const oM = (th.overdriveTimer > 0 ? T.overdriveSpeedMul : 1) * wB;
  if (ter.iceBridgeHeight(act.x, act.z) !== null && abs(act.x) > 16) st.stats.iceCrossings++;

  if (st.mode === 'glider') {
    const p = st.player, s = (inp.left ? 1 : 0) - (inp.right ? 1 : 0), spd = (inp.boost ? P.gliderBoostSpeed : P.gliderForwardSpeed) * oM * (up.gliderLiftMul > 1 ? 1.18 : 1);
    p.yaw += s * P.gliderTurnRate * dt; p.gliderBank += (s - p.gliderBank) * min(1, 6 * dt); p.vx = sin(p.yaw) * spd; p.vz = cos(p.yaw) * spd;
    let lft = -P.gliderSinkRate; const fM = (st.weather.id === 'solar_flare' ? 1.25 : 1) * up.gliderLiftMul;
    for (const v of THERMAL_VENTS) if (hypot(p.x - v.x, p.z - v.z) <= v.radius && p.y < ter.surfaceHeight(v.x, v.z) + v.topHeight) { lft = P.gliderUpdraftLift * fM; th.inUpdraft = true; st.rover.turbo = min(up.turboCapacity, st.rover.turbo + 30 * dt); break; }
    if (!th.inUpdraft && ter.straitState() === 'solar_surge' && abs(p.z - ter.straitCenterZ(p.x)) < 46 && p.y < 82) { lft = P.gliderUpdraftLift * 0.9 * fM; th.inUpdraft = true; }
    p.vy += (lft - p.vy) * min(1, 3.8 * dt); const px = p.x, pz = p.z; p.x = cl(p.x + p.vx * dt, -bnd, bnd); p.z = cl(p.z + p.vz * dt, -bnd, bnd); p.y += p.vy * dt;
    const fy = max(WATER_LEVEL + 0.25, ter.surfaceHeight(p.x, p.z)); if (p.y <= fy + 0.35 && p.vy <= 0) { p.y = fy; p.vy = 0; p.grounded = true; p.gliderBank = 0; st.mode = 'foot'; }
    const mv = hypot(p.x - px, p.z - pz); p.speed = mv / max(dt, 1e-3); st.stats.gliderDist += mv; st.rover.y = ter.surfaceHeight(st.rover.x, st.rover.z) + P.roverHoverHeight;
  } else if (st.mode === 'foot') {
    const p = st.player, fw = (inp.forward ? 1 : 0) - (inp.backward ? 1 : 0), sr = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    let dx = -sin(yaw) * fw + cos(yaw) * sr, dz = -cos(yaw) * fw - sin(yaw) * sr; const mg = hypot(dx, dz); if (mg > 0.01) { dx /= mg; dz /= mg; }
    const tS = (inp.boost ? P.footSprintSpeed : P.footSpeed) * oM, ac = min(1, (p.grounded ? 11.5 : 4.2) * dt);
    p.vx += (dx * tS - p.vx) * ac; p.vz += (dz * tS - p.vz) * ac; if (mg > 0.05) p.yaw += ad(p.yaw, atan2(dx, dz)) * min(1, 12 * dt);
    if (inp.jump && p.grounded) { p.vy = P.footJumpVelocity; p.grounded = false; aud?.playJump(); }
    p.vy -= P.gravity * dt; const px = p.x, pz = p.z; p.x = cl(p.x + p.vx * dt, -bnd, bnd); p.z = cl(p.z + p.vz * dt, -bnd, bnd); p.y += p.vy * dt;
    const fy = max(WATER_LEVEL + 0.15, ter.surfaceHeight(p.x, p.z)); if (p.y <= fy || (p.y - fy < 0.45 && p.vy <= 0)) { p.y = fy; p.vy = 0; p.grounded = true; }
    const mv = hypot(p.x - px, p.z - pz); p.speed = mv / max(dt, 1e-3); st.stats.footDist += mv;
    st.rover.speed *= max(0, 1 - 4.5 * dt); st.rover.steerBank *= max(0, 1 - 6 * dt); st.rover.pitchTilt *= max(0, 1 - 6 * dt); st.rover.y = ter.surfaceHeight(st.rover.x, st.rover.z) + P.roverHoverHeight;
  } else {
    const r = st.rover, thr = (inp.forward ? 1 : 0) - (inp.backward ? 1 : 0), s = (inp.left ? 1 : 0) - (inp.right ? 1 : 0);
    r.boosting = (inp.boost || inp.jump) && thr >= 0 && r.turbo > 3; r.turbo = r.boosting ? max(0, r.turbo - 25 * dt) : min(up.turboCapacity, r.turbo + 15 * dt);
    const maxS = (r.boosting ? P.roverBoostSpeed : P.roverMaxSpeed) * oM * up.roverSpeedMul;
    r.speed = cl(thr > 0 ? r.speed + (r.boosting ? P.roverAccel * 1.65 : P.roverAccel) * dt : thr < 0 ? r.speed - P.roverBrake * dt : r.speed * max(0, 1 - 1.75 * dt), -22, maxS);
    r.yaw += s * P.roverTurnRate * (0.62 + 0.38 * cl(abs(r.speed) / 24, 0, 1)) * (r.speed < -1 ? -1 : 1) * dt; r.steerBank += (s * cl(r.speed / 30, -1, 1) - r.steerBank) * min(1, 7 * dt);
    const px = r.x, pz = r.z, fx = sin(r.yaw), fz = cos(r.yaw); r.x = cl(r.x + fx * r.speed * dt, -bnd, bnd); r.z = cl(r.z + fz * r.speed * dt, -bnd, bnd);
    const g0 = max(WATER_LEVEL + 0.35, ter.surfaceHeight(r.x, r.z)), g1 = max(WATER_LEVEL + 0.35, ter.surfaceHeight(r.x + fx * 4, r.z + fz * 4));
    r.y += (g0 + P.roverHoverHeight - r.y) * min(1, 11 * dt); r.pitchTilt += (cl(atan2(g0 - g1, 4), -0.35, 0.35) - r.pitchTilt) * min(1, 8 * dt);
    Object.assign(st.player, { x: r.x, y: r.y, z: r.z, yaw: r.yaw }); const mv = hypot(r.x - px, r.z - pz); st.stats.roverDist += mv; st.stats.topSpeedKmh = max(st.stats.topSpeedKmh, abs(r.speed) * 1.95);
  }
}
