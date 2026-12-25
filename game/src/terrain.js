// Continuous dual-biome heightfield, centered terminator seam, canyon carving, oasis lakes & lush biome coloring.
import { LANDMARK_SPECS, OASIS_LAKES, ROAD_EDGES, ROAD_NODES, VILLAGES, WATER_LEVEL, WORLD_HALF } from './config.js';
import { fbm2D, ridgeNoise2D } from './rng.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return { dist: Math.hypot(px - (ax + dx * t), pz - (az + dz * t)), t };
}

export function createTerrain(seed) {
  const nodeMap = new Map(ROAD_NODES.map((n) => [n.id, n])), roadSegments = ROAD_EDGES.map((e) => ({ a: nodeMap.get(e.a), b: nodeMap.get(e.b), kind: e.kind }));
  const seamPhase = ((seed % 997) / 997) * 0.14; let lib = 0;
  const setLibration = (o) => { lib = clamp(o, -48, 48); }, getLibration = () => lib;
  const baseSeamX = (z) => Math.sin((z - 224) * 0.0068 + seamPhase) * 16 + Math.sin((z - 36) * 0.015) * 4.5 + 1.2;
  const seamX = (z) => baseSeamX(z) + lib, zoneBlend = (x, z) => clamp((x - seamX(z)) / 68, -1, 1);
  const zoneName = (x, z) => { const d = x - seamX(z); return d < -30 ? 'sun' : d > 30 ? 'night' : 'seam'; };

  function oasisProximity(x, z) {
    let best = Infinity, kind = null;
    for (const l of OASIS_LAKES) { const d = Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz); if (d < best) { best = d; kind = l.kind; } }
    return { normDist: best, kind };
  }

  function baseH(x, z) {
    const dS = x - baseSeamX(z), aS = Math.abs(dS), mac = fbm2D(x * 0.0022, z * 0.0022, seed, 4), det = fbm2D(x * 0.0085, z * 0.0085, seed + 51, 3), rdg = ridgeNoise2D(x * 0.0034, z * 0.0034, seed + 109, 3);
    let h = lerp(14 + mac * 18 + Math.round((det * 0.5 + 0.5) * 4) * 2.2 + rdg * 15, 12 + mac * 16 + rdg * 26 + det * 4.5, smooth((dS + 54) / 108));
    h -= Math.exp(-((z - 28) ** 2) / 8464) * Math.exp(-(aS * aS) / 4624) * 22;
    h += Math.exp(-((aS - 62) ** 2) / 676) * Math.exp(-((z - 16) ** 2) / 24025) * 11.5;
    for (const l of OASIS_LAKES) { const nd = Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz); if (nd < 1.25) h -= (1 - smooth(nd / 1.25)) * l.depth; }
    const cx = Math.abs(x - baseSeamX(z) * 0.4);
    if (z > -380 && z < 230 && cx < 88) { const cap = lerp(19.5, 13.5, clamp((230 - z) / 380, 0, 1)); if (h > cap) h = lerp(h, cap, (1 - smooth(cx / 88)) * 0.62); }
    const edge = Math.max(Math.abs(x), Math.abs(z)); if (edge > WORLD_HALF - 190) h += smooth((edge - (WORLD_HALF - 190)) / 190) * (46 + rdg * 52);
    return h;
  }

  const nodeHeights = new Map();
  for (const n of ROAD_NODES) { const lm = n.landmarkId ? LANDMARK_SPECS.find((l) => l.id === n.landmarkId) : null; nodeHeights.set(n.id, lm ? lm.baseHeight : Math.max(WATER_LEVEL + 5.5, baseH(n.x, n.z))); }

  function roadProximity(x, z) {
    let bestDist = Infinity, bestTargetY = 0, bestKind = null;
    for (const seg of roadSegments) {
      const { dist, t } = distSeg(x, z, seg.a.x, seg.a.z, seg.b.x, seg.b.z);
      if (dist < bestDist) { bestDist = dist; bestTargetY = lerp(nodeHeights.get(seg.a.id), nodeHeights.get(seg.b.id), t) + (seg.kind === 'bridge' ? Math.sin(t * Math.PI) * 1.4 : 0); bestKind = seg.kind; }
    }
    return { dist: bestDist, targetY: bestTargetY, kind: bestKind };
  }

  function groundHeight(x, z) {
    let h = baseH(x, z);
    for (const lm of LANDMARK_SPECS) if (lm.id !== 'viaduct') { const d = Math.hypot(x - lm.x, z - lm.z); if (d < lm.flatRadius + 36) h = lerp(h, lm.baseHeight, 1 - smooth((d - lm.flatRadius) / 36)); }
    for (const v of VILLAGES) { const d = Math.hypot(x - v.x, z - v.z); if (d < 34) h = lerp(h, Math.max(WATER_LEVEL + 6.5, baseH(v.x, v.z)), (1 - smooth((d - 14) / 20)) * 0.85); }
    const road = roadProximity(x, z); if (road.kind !== 'bridge' && road.dist < 24) h = lerp(h, road.targetY, (1 - smooth((road.dist - 6.5) / 17.5)) * 0.92);
    return h;
  }

  function bridgeDeckHeight(x, z) {
    if (Math.abs(x - 2) > 9.5 || z < -34 || z > 98) return null;
    const t = clamp((z + 32) / 128, 0, 1), yN = nodeHeights.get('viaduct_north'), yM = nodeHeights.get('viaduct'), yS = nodeHeights.get('viaduct_south');
    return t < 0.5 ? lerp(yN, yM, t * 2) + Math.sin(t * 2 * Math.PI) * 0.9 : lerp(yM, yS, (t - 0.5) * 2) + Math.sin((t - 0.5) * 2 * Math.PI) * 0.9;
  }
  const surfaceHeight = (x, z) => { const g = groundHeight(x, z), b = bridgeDeckHeight(x, z); return b !== null ? Math.max(g, b) : g; };

  function terrainColor(x, z, h, slope = 0) {
    const dS = x - baseSeamX(z), road = roadProximity(x, z), et = clamp((h - 6) / 40, 0, 1), mixS = smooth((dS + 28) / 56);
    const sHi = et > 0.52 ? [0.97, 0.78, 0.44] : [0.88, 0.46, 0.21], nHi = et > 0.38 ? [0.76, 0.93, 1] : [0.16, 0.46, 0.68];
    let r = lerp(lerp(0.95, sHi[0], et), lerp(0.14, nHi[0], et), mixS), g = lerp(lerp(0.62, sHi[1], et), lerp(0.35, nHi[1], et), mixS), b = lerp(lerp(0.28, sHi[2], et), lerp(0.56, nHi[2], et), mixS);
    const oa = oasisProximity(x, z);
    if (oa.normDist < 1.55 && h >= WATER_LEVEL - 0.4) { const gw = (1 - smooth((oa.normDist - 0.85) / 0.7)) * (oa.kind === 'oasis' ? 0.78 : 0.42); r = lerp(r, oa.kind === 'oasis' ? 0.24 : 0.2, gw); g = lerp(g, oa.kind === 'oasis' ? 0.68 : 0.58, gw); b = lerp(b, oa.kind === 'oasis' ? 0.32 : 0.52, gw); }
    const sb = Math.exp(-(dS * dS) / 96) * 0.55; r = lerp(r, 0.18, sb); g = lerp(g, 0.17, sb); b = lerp(b, 0.24, sb);
    const cl = clamp((slope - 0.22) * 1.8, 0, 0.55); r *= 1 - cl * 0.28; g *= 1 - cl * 0.26; b *= 1 - cl * 0.18;
    if (road.kind !== 'bridge' && road.dist < 8.6) {
      const rw = (1 - smooth((road.dist - 5.2) / 3.4)) * 0.88, rut = Math.abs(road.dist - 2.3) < 0.75, ed = road.dist > 4.6 && road.dist < 6.3;
      r = lerp(r, ed ? (dS < 0 ? 0.98 : 0.36) : rut ? 0.36 : (dS < 0 ? 0.68 : 0.3), rw); g = lerp(g, ed ? (dS < 0 ? 0.72 : 0.88) : rut ? 0.31 : (dS < 0 ? 0.52 : 0.4), rw); b = lerp(b, ed ? (dS < 0 ? 0.28 : 0.98) : rut ? 0.29 : (dS < 0 ? 0.36 : 0.54), rw);
    }
    if (h < WATER_LEVEL + 2) { const w = (1 - clamp((h - WATER_LEVEL) / 2, 0, 1)) * 0.48; r = lerp(r, oa.kind === 'oasis' ? 0.16 : dS < 0 ? 0.92 : 0.14, w); g = lerp(g, oa.kind === 'oasis' ? 0.74 : dS < 0 ? 0.64 : 0.64, w); b = lerp(b, oa.kind === 'oasis' ? 0.54 : dS < 0 ? 0.28 : 0.82, w); }
    return [r, g, b];
  }
  return { seed, seamX, baseSeamX, setLibration, getLibration, zoneBlend, zoneName, oasisProximity, nodeHeights, roadSegments, roadProximity, groundHeight, bridgeDeckHeight, surfaceHeight, terrainColor };
}
