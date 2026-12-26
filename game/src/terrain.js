// Dual-biome heightfield, sweeping Rift Strait river gorge, libration ice-bridges & painterly palette.
import { LANDMARK_SPECS, LIGHTHOUSES, OASIS_LAKES, ROAD_EDGES, ROAD_NODES, VILLAGES, WATER_LEVEL, WORLD_HALF } from './config.js';
import { fbm2D, ridgeNoise2D } from './rng.js';

const { sin, cos, exp, hypot, abs, max, round, PI } = Math;
const cl = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v), lp = (a, b, t) => a + (b - a) * t, sm = (t) => { const c = cl(t, 0, 1); return c * c * (3 - 2 * c); };

function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, t = cl(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return { dist: hypot(px - (ax + dx * t), pz - (az + dz * t)), t };
}

export function createTerrain(seed) {
  const nMap = new Map(ROAD_NODES.map((n) => [n.id, n])), roadSegments = ROAD_EDGES.map((e) => ({ a: nMap.get(e.a), b: nMap.get(e.b), kind: e.kind }));
  const ph = ((seed % 997) / 997) * 0.14; let lib = 0, maxL = 48;

  const setMaxLibration = (m) => { maxL = m; lib = cl(lib, -maxL, maxL); }, setLibration = (o) => { lib = cl(o, -maxL, maxL); }, getLibration = () => lib;
  const baseSeamX = (z) => sin((z - 208) * 0.0064 + ph) * 14 + sin((z - 36) * 0.013) * 3.5 + 1.8;
  const seamX = (z) => baseSeamX(z) + lib, zoneBlend = (x, z) => cl((x - seamX(z)) / 68, -1, 1);
  const zoneName = (x, z) => { const d = x - seamX(z); return d < -30 ? 'sun' : d > 30 ? 'night' : 'seam'; };
  const straitCenterZ = (x) => 34 + sin(x * 0.0075) * 26 + cos(x * 0.015) * 8;
  const straitState = () => (lib <= -16 ? 'frozen' : lib >= 16 ? 'solar_surge' : 'balanced');

  function oasisProximity(x, z) {
    let best = Infinity, kind = null;
    for (const l of OASIS_LAKES) { const d = hypot((x - l.x) / l.rx, (z - l.z) / l.rz); if (d < best) { best = d; kind = l.kind; } }
    return { normDist: best, kind };
  }

  function baseH(x, z) {
    const dS = x - baseSeamX(z), aS = abs(dS), m = fbm2D(x * 0.0022, z * 0.0022, seed, 4), dt = fbm2D(x * 0.0082, z * 0.0082, seed + 51, 3), rg = ridgeNoise2D(x * 0.0034, z * 0.0034, seed + 109, 3);
    let h = lp(14.5 + m * 17 + round((dt * 0.5 + 0.5) * 4) * 2 + rg * 14, 12.5 + m * 16 + rg * 25 + dt * 4.2, sm((dS + 56) / 112));
    const dzS = abs(z - straitCenterZ(x)), sW = 36 + exp(-(aS * aS) / 14000) * 24 + sin(x * 0.022) * 5, xT = 1 - sm((abs(x) - 340) / 180);
    if (dzS < sW * 2.1 && xT > 0.01) h -= exp(-((dzS / sW) ** 2) * 1.45) * 25.5 * xT;
    h += exp(-((aS - 102) ** 2) / 1350) * exp(-((z - 14) ** 2) / 28000) * 8.5;
    for (const l of OASIS_LAKES) { const nd = hypot((x - l.x) / l.rx, (z - l.z) / l.rz); if (nd < 1.28) h -= (1 - sm(nd / 1.28)) * l.depth; }
    const cX = abs(x - baseSeamX(z) * 0.35);
    if (z > -380 && z < 225 && cX < 94) { const cap = lp(19, 13, cl((225 - z) / 380, 0, 1)); if (h > cap) h = lp(h, cap, (1 - sm(cX / 94)) * 0.68); }
    const ed = max(abs(x), abs(z)); if (ed > WORLD_HALF - 190) h += sm((ed - (WORLD_HALF - 190)) / 190) * (46 + rg * 52);
    return h;
  }

  const nodeHeights = new Map();
  for (const n of ROAD_NODES) { const lm = n.landmarkId ? LANDMARK_SPECS.find((l) => l.id === n.landmarkId) : null; nodeHeights.set(n.id, lm ? lm.baseHeight : max(WATER_LEVEL + 6.4, baseH(n.x, n.z))); }

  function roadProximity(x, z) {
    let bD = Infinity, bY = 0, bK = null;
    for (const s of roadSegments) {
      const { dist, t } = distSeg(x, z, s.a.x, s.a.z, s.b.x, s.b.z);
      if (dist < bD) { bD = dist; bY = lp(nodeHeights.get(s.a.id), nodeHeights.get(s.b.id), t) + (s.kind === 'bridge' ? sin(t * PI) * 1.4 : 0); bK = s.kind; }
    }
    return { dist: bD, targetY: bY, kind: bK };
  }

  function groundHeight(x, z) {
    let h = baseH(x, z);
    for (const lm of LANDMARK_SPECS) { if (lm.id === 'viaduct') continue; const d = hypot(x - lm.x, z - lm.z); if (d < lm.flatRadius + 38) h = lp(h, lm.baseHeight, 1 - sm((d - lm.flatRadius) / 38)); }
    for (const v of VILLAGES) { const d = hypot(x - v.x, z - v.z); if (d < 34) h = lp(h, max(WATER_LEVEL + 7.2, baseH(v.x, v.z)), (1 - sm((d - 14) / 20)) * 0.85); }
    for (const l of LIGHTHOUSES) { const d = hypot(x - l.x, z - l.z); if (d < 22) h = lp(h, max(WATER_LEVEL + 6.5, h), 1 - sm((d - 8) / 14)); }
    const rd = roadProximity(x, z); if (rd.kind !== 'bridge' && rd.dist < 24) h = lp(h, rd.targetY, (1 - sm((rd.dist - 6.5) / 17.5)) * 0.92);
    return h;
  }

  function bridgeDeckHeight(x, z) {
    if (abs(x - 2) > 9.5 || z < -34 || z > 98) return null;
    const t = cl((z + 32) / 128, 0, 1), yN = nodeHeights.get('viaduct_north'), yM = nodeHeights.get('viaduct'), yS = nodeHeights.get('viaduct_south');
    return t < 0.5 ? lp(yN, yM, t * 2) + sin(t * 2 * PI) * 0.9 : lp(yM, yS, (t - 0.5) * 2) + sin((t - 0.5) * 2 * PI) * 0.9;
  }
  const iceBridgeHeight = (x, z) => (lib <= -16 && abs(z - straitCenterZ(x)) < 56 && abs(x) < 280 ? WATER_LEVEL + 0.42 : null);
  const surfaceHeight = (x, z) => { let h = groundHeight(x, z); const b = bridgeDeckHeight(x, z), i = iceBridgeHeight(x, z); return max(h, b ?? -99, i ?? -99); };

  function terrainColor(x, z, h, slope = 0) {
    const dS = x - baseSeamX(z), rd = roadProximity(x, z), ev = cl((h - 6) / 38, 0, 1), mS = sm((dS + 18) / 36), st = 0.95 + 0.06 * sin(h * 1.15);
    let r = lp(lp(0.93, ev > 0.52 ? 0.96 : 0.84, ev) * st, lp(0.3, ev > 0.34 ? 0.84 : 0.24, ev), mS);
    let g = lp(lp(0.65, ev > 0.52 ? 0.78 : 0.49, ev) * st, lp(0.58, ev > 0.34 ? 0.94 : 0.54, ev), mS);
    let b = lp(lp(0.35, ev > 0.52 ? 0.48 : 0.24, ev), lp(0.76, ev > 0.34 ? 0.99 : 0.74, ev), mS);
    const oa = oasisProximity(x, z);
    if (oa.normDist < 1.55 && h >= WATER_LEVEL - 0.4) { const gw = (1 - sm((oa.normDist - 0.82) / 0.72)) * (oa.kind === 'oasis' ? 0.78 : 0.36); r = lp(r, oa.kind === 'oasis' ? 0.28 : 0.26, gw); g = lp(g, oa.kind === 'oasis' ? 0.68 : 0.6, gw); b = lp(b, oa.kind === 'oasis' ? 0.36 : 0.54, gw); }
    const sd = exp(-(dS * dS) / 18) * 0.26; r = lp(r, 0.24, sd); g = lp(g, 0.27, sd); b = lp(b, 0.34, sd);
    const cf = cl((slope - 0.2) * 1.8, 0, 0.52); r *= 1 - cf * 0.24; g *= 1 - cf * 0.22; b *= 1 - cf * 0.14;
    if (rd.kind !== 'bridge' && rd.dist < 8.4) {
      const rw = (1 - sm((rd.dist - 5.2) / 3.2)) * 0.86, rt = abs(rd.dist - 2.3) < 0.68, eg = rd.dist > 4.7 && rd.dist < 6;
      r = lp(r, eg ? (dS < 0 ? 0.95 : 0.5) : rt ? 0.48 : (dS < 0 ? 0.8 : 0.52), rw); g = lp(g, eg ? (dS < 0 ? 0.74 : 0.86) : rt ? 0.42 : (dS < 0 ? 0.64 : 0.62), rw); b = lp(b, eg ? (dS < 0 ? 0.38 : 0.94) : rt ? 0.38 : (dS < 0 ? 0.44 : 0.74), rw);
    }
    if (h < WATER_LEVEL + 2.6) { const wt = (1 - cl((h - WATER_LEVEL) / 2.6, 0, 1)) * 0.58; r = lp(r, oa.kind === 'oasis' ? 0.36 : dS < 0 ? 0.92 : 0.44, wt); g = lp(g, oa.kind === 'oasis' ? 0.78 : dS < 0 ? 0.76 : 0.78, wt); b = lp(b, oa.kind === 'oasis' ? 0.6 : dS < 0 ? 0.48 : 0.88, wt); }
    return [r, g, b];
  }

  return { seed, seamX, baseSeamX, setLibration, getLibration, setMaxLibration, straitCenterZ, straitState, zoneBlend, zoneName, oasisProximity, nodeHeights, roadSegments, roadProximity, groundHeight, bridgeDeckHeight, iceBridgeHeight, surfaceHeight, terrainColor };
}
