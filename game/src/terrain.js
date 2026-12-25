// Continuous dual-biome heightfield, planetary libration seam, strait & oasis basins, and painterly palette.
import { LANDMARK_SPECS, OASIS_LAKES, ROAD_EDGES, ROAD_NODES, VILLAGES, WATER_LEVEL, WORLD_HALF } from './config.js';
import { fbm2D, ridgeNoise2D } from './rng.js';

const { sin, exp, hypot, abs, max, round, PI } = Math;
const cl = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v), lp = (a, b, t) => a + (b - a) * t, sm = (t) => { const c = cl(t, 0, 1); return c * c * (3 - 2 * c); };

function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, t = cl(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return { dist: hypot(px - (ax + dx * t), pz - (az + dz * t)), t };
}

export function createTerrain(seed) {
  const nodeMap = new Map(ROAD_NODES.map((n) => [n.id, n])), roadSegments = ROAD_EDGES.map((e) => ({ a: nodeMap.get(e.a), b: nodeMap.get(e.b), kind: e.kind }));
  const seamPhase = ((seed % 997) / 997) * 0.14; let libration = 0;

  const setLibration = (o) => { libration = cl(o, -48, 48); }, getLibration = () => libration;
  const baseSeamX = (z) => sin((z - 208) * 0.0064 + seamPhase) * 14 + sin((z - 36) * 0.013) * 3.5 + 1.8;
  const seamX = (z) => baseSeamX(z) + libration, zoneBlend = (x, z) => cl((x - seamX(z)) / 68, -1, 1);
  const zoneName = (x, z) => { const d = x - seamX(z); return d < -30 ? 'sun' : d > 30 ? 'night' : 'seam'; };

  function oasisProximity(x, z) {
    let best = Infinity, kind = null;
    for (const lk of OASIS_LAKES) { const d = hypot((x - lk.x) / lk.rx, (z - lk.z) / lk.rz); if (d < best) { best = d; kind = lk.kind; } }
    return { normDist: best, kind };
  }

  function baseH(x, z) {
    const dSeam = x - baseSeamX(z), absS = abs(dSeam);
    const macro = fbm2D(x * 0.0022, z * 0.0022, seed, 4), detail = fbm2D(x * 0.0082, z * 0.0082, seed + 51, 3), ridges = ridgeNoise2D(x * 0.0034, z * 0.0034, seed + 109, 3);
    let h = lp(14.5 + macro * 17 + round((detail * 0.5 + 0.5) * 4) * 2 + ridges * 14, 12.5 + macro * 16 + ridges * 25 + detail * 4.2, sm((dSeam + 56) / 112));
    h -= exp(-((z - 34) ** 2) / 8836) * exp(-(absS ** 2) / 21904) * 27;
    h += exp(-((absS - 92) ** 2) / 1156) * exp(-((z - 12) ** 2) / 30625) * 9.5;
    for (const lk of OASIS_LAKES) { const nd = hypot((x - lk.x) / lk.rx, (z - lk.z) / lk.rz); if (nd < 1.25) h -= (1 - sm(nd / 1.25)) * lk.depth; }
    const corrX = abs(x - baseSeamX(z) * 0.35);
    if (z > -380 && z < 225 && corrX < 94) { const cap = lp(19, 13, cl((225 - z) / 380, 0, 1)); if (h > cap) h = lp(h, cap, (1 - sm(corrX / 94)) * 0.68); }
    const edge = max(abs(x), abs(z));
    if (edge > WORLD_HALF - 190) h += sm((edge - (WORLD_HALF - 190)) / 190) * (46 + ridges * 52);
    return h;
  }

  const nodeHeights = new Map();
  for (const n of ROAD_NODES) { const lm = n.landmarkId ? LANDMARK_SPECS.find((l) => l.id === n.landmarkId) : null; nodeHeights.set(n.id, lm ? lm.baseHeight : max(WATER_LEVEL + 6.2, baseH(n.x, n.z))); }

  function roadProximity(x, z) {
    let bestDist = Infinity, bestY = 0, bestKind = null;
    for (const s of roadSegments) {
      const { dist, t } = distSeg(x, z, s.a.x, s.a.z, s.b.x, s.b.z);
      if (dist < bestDist) { bestDist = dist; bestY = lp(nodeHeights.get(s.a.id), nodeHeights.get(s.b.id), t) + (s.kind === 'bridge' ? sin(t * PI) * 1.4 : 0); bestKind = s.kind; }
    }
    return { dist: bestDist, targetY: bestY, kind: bestKind };
  }

  function groundHeight(x, z) {
    let h = baseH(x, z);
    for (const lm of LANDMARK_SPECS) { if (lm.id === 'viaduct') continue; const d = hypot(x - lm.x, z - lm.z); if (d < lm.flatRadius + 38) h = lp(h, lm.baseHeight, 1 - sm((d - lm.flatRadius) / 38)); }
    for (const v of VILLAGES) { const d = hypot(x - v.x, z - v.z); if (d < 34) h = lp(h, max(WATER_LEVEL + 6.5, baseH(v.x, v.z)), (1 - sm((d - 14) / 20)) * 0.85); }
    const road = roadProximity(x, z);
    if (road.kind !== 'bridge' && road.dist < 24) h = lp(h, road.targetY, (1 - sm((road.dist - 6.5) / 17.5)) * 0.92);
    return h;
  }

  function bridgeDeckHeight(x, z) {
    if (abs(x - 2) > 9.5 || z < -34 || z > 98) return null;
    const t = cl((z + 32) / 128, 0, 1), yN = nodeHeights.get('viaduct_north'), yM = nodeHeights.get('viaduct'), yS = nodeHeights.get('viaduct_south');
    return t < 0.5 ? lp(yN, yM, t * 2) + sin(t * 2 * PI) * 0.9 : lp(yM, yS, (t - 0.5) * 2) + sin((t - 0.5) * 2 * PI) * 0.9;
  }

  const surfaceHeight = (x, z) => { const g = groundHeight(x, z), b = bridgeDeckHeight(x, z); return b !== null ? max(g, b) : g; };

  function terrainColor(x, z, h, slope = 0) {
    const dSeam = x - baseSeamX(z), road = roadProximity(x, z), elev = cl((h - 6) / 38, 0, 1), mixS = sm((dSeam + 18) / 36);
    let r = lp(lp(0.94, elev > 0.52 ? 0.96 : 0.84, elev), lp(0.28, elev > 0.34 ? 0.82 : 0.22, elev), mixS);
    let g = lp(lp(0.66, elev > 0.52 ? 0.78 : 0.48, elev), lp(0.56, elev > 0.34 ? 0.93 : 0.52, elev), mixS);
    let b = lp(lp(0.34, elev > 0.52 ? 0.48 : 0.24, elev), lp(0.74, elev > 0.34 ? 0.98 : 0.72, elev), mixS);

    const oa = oasisProximity(x, z);
    if (oa.normDist < 1.55 && h >= WATER_LEVEL - 0.4) {
      const gw = (1 - sm((oa.normDist - 0.82) / 0.72)) * (oa.kind === 'oasis' ? 0.78 : 0.36);
      r = lp(r, oa.kind === 'oasis' ? 0.28 : 0.26, gw); g = lp(g, oa.kind === 'oasis' ? 0.68 : 0.6, gw); b = lp(b, oa.kind === 'oasis' ? 0.36 : 0.54, gw);
    }
    const sd = exp(-(dSeam * dSeam) / 18) * 0.3; r = lp(r, 0.22, sd); g = lp(g, 0.25, sd); b = lp(b, 0.32, sd);
    const cf = cl((slope - 0.22) * 1.7, 0, 0.48); r *= 1 - cf * 0.26; g *= 1 - cf * 0.24; b *= 1 - cf * 0.16;

    if (road.kind !== 'bridge' && road.dist < 8.4) {
      const rw = (1 - sm((road.dist - 5.2) / 3.2)) * 0.86, rut = abs(road.dist - 2.3) < 0.68, edge = road.dist > 4.7 && road.dist < 6;
      r = lp(r, edge ? (dSeam < 0 ? 0.95 : 0.5) : rut ? 0.48 : (dSeam < 0 ? 0.8 : 0.52), rw);
      g = lp(g, edge ? (dSeam < 0 ? 0.74 : 0.86) : rut ? 0.42 : (dSeam < 0 ? 0.64 : 0.62), rw);
      b = lp(b, edge ? (dSeam < 0 ? 0.38 : 0.94) : rut ? 0.38 : (dSeam < 0 ? 0.44 : 0.74), rw);
    }
    if (h < WATER_LEVEL + 2.4) {
      const wet = (1 - cl((h - WATER_LEVEL) / 2.4, 0, 1)) * 0.52;
      r = lp(r, oa.kind === 'oasis' ? 0.34 : dSeam < 0 ? 0.92 : 0.4, wet);
      g = lp(g, oa.kind === 'oasis' ? 0.76 : dSeam < 0 ? 0.74 : 0.76, wet);
      b = lp(b, oa.kind === 'oasis' ? 0.58 : dSeam < 0 ? 0.44 : 0.86, wet);
    }
    return [r, g, b];
  }

  return { seed, seamX, baseSeamX, setLibration, getLibration, zoneBlend, zoneName, oasisProximity, nodeHeights, roadSegments, roadProximity, groundHeight, bridgeDeckHeight, surfaceHeight, terrainColor };
}
