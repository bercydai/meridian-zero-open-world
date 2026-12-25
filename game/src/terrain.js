// Continuous dual-biome heightfield, dynamic libration-aware terminator seam, road grading & rich biome coloring.
import { LANDMARK_SPECS, ROAD_EDGES, ROAD_NODES, WATER_LEVEL, WORLD_HALF } from './config.js';
import { fbm2D, ridgeNoise2D } from './rng.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, lenSq = dx * dx + dz * dz || 1;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / lenSq, 0, 1);
  return { dist: Math.hypot(px - (ax + dx * t), pz - (az + dz * t)), t };
}

export function createTerrain(seed) {
  const nodeMap = new Map(ROAD_NODES.map((n) => [n.id, n]));
  const roadSegments = ROAD_EDGES.map((e) => ({ a: nodeMap.get(e.a), b: nodeMap.get(e.b), kind: e.kind }));
  const seamPhase = ((seed % 997) / 997) * Math.PI * 0.16;
  let librationOffset = 0; // Dynamic planetary libration shift in meters [-48..+48] controlled by player [Z/C]!

  function setLibration(offset) { librationOffset = clamp(offset, -48, 48); }
  function getLibration() { return librationOffset; }
  function baseSeamX(z) { return Math.sin(z * 0.0054 + seamPhase) * 26 + Math.cos(z * 0.011) * 10; }
  function seamX(z) { return baseSeamX(z) + librationOffset; }
  function zoneBlend(x, z) { return clamp((x - seamX(z)) / 72, -1, 1); }
  function zoneName(x, z) { const d = x - seamX(z); return d < -34 ? 'sun' : d > 34 ? 'night' : 'seam'; }

  function baseProceduralHeight(x, z) {
    const dSeam = x - baseSeamX(z), absSeam = Math.abs(dSeam);
    const macro = fbm2D(x * 0.0022, z * 0.0022, seed, 4);
    const detail = fbm2D(x * 0.0085, z * 0.0085, seed + 51, 3);
    const ridges = ridgeNoise2D(x * 0.0034, z * 0.0034, seed + 109, 3);
    const sunH = 14 + macro * 18 + Math.round((detail * 0.5 + 0.5) * 4) * 2.1 + ridges * 14;
    const nightH = 12 + macro * 16 + ridges * 26 + detail * 4.5;
    let h = lerp(sunH, nightH, smooth((dSeam + 60) / 120));

    h -= Math.exp(-((z - 36) ** 2) / (64 * 64)) * Math.exp(-(absSeam ** 2) / (155 * 155)) * 22;
    const lakeD = Math.hypot((x - 196) * 0.85, (z - 16) * 1.15);
    if (lakeD < 92) h -= (1 - smooth(lakeD / 92)) * 16;
    const poolD = Math.hypot(x + 135, (z - 28) * 0.9);
    if (poolD < 70) h -= (1 - smooth(poolD / 70)) * 13;

    const corrX = Math.abs(x - baseSeamX(z) * 0.4);
    if (z > -380 && z < 230 && corrX < 92) {
      const cap = lerp(19, 13, clamp((230 - z) / 380, 0, 1));
      if (h > cap) h = lerp(h, cap, (1 - smooth(corrX / 92)) * 0.65);
    }
    const edge = Math.max(Math.abs(x), Math.abs(z));
    if (edge > WORLD_HALF - 190) h += smooth((edge - (WORLD_HALF - 190)) / 190) * (44 + ridges * 52);
    return h;
  }

  const nodeHeights = new Map();
  for (const n of ROAD_NODES) {
    const lm = n.landmarkId ? LANDMARK_SPECS.find((l) => l.id === n.landmarkId) : null;
    nodeHeights.set(n.id, lm ? lm.baseHeight : Math.max(WATER_LEVEL + 5.5, baseProceduralHeight(n.x, n.z)));
  }

  function roadProximity(x, z) {
    let bestDist = Infinity, bestTargetY = 0, bestKind = null;
    for (const seg of roadSegments) {
      const { dist, t } = distToSegment(x, z, seg.a.x, seg.a.z, seg.b.x, seg.b.z);
      if (dist < bestDist) {
        bestDist = dist;
        bestTargetY = lerp(nodeHeights.get(seg.a.id), nodeHeights.get(seg.b.id), t) + (seg.kind === 'bridge' ? Math.sin(t * Math.PI) * 1.4 : 0);
        bestKind = seg.kind;
      }
    }
    return { dist: bestDist, targetY: bestTargetY, kind: bestKind };
  }

  function groundHeight(x, z) {
    let h = baseProceduralHeight(x, z);
    for (const lm of LANDMARK_SPECS) {
      if (lm.id === 'viaduct') continue;
      const d = Math.hypot(x - lm.x, z - lm.z);
      if (d < lm.flatRadius + 38) h = lerp(h, lm.baseHeight, 1 - smooth((d - lm.flatRadius) / 38));
    }
    const road = roadProximity(x, z);
    if (road.kind !== 'bridge' && road.dist < 24) h = lerp(h, road.targetY, (1 - smooth((road.dist - 6.5) / 17.5)) * 0.92);
    return h;
  }

  function bridgeDeckHeight(x, z) {
    if (Math.abs(x - 2) > 9.5 || z < -34 || z > 98) return null;
    const t = clamp((z + 32) / 128, 0, 1);
    const yN = nodeHeights.get('viaduct_north'), yM = nodeHeights.get('viaduct'), yS = nodeHeights.get('viaduct_south');
    return t < 0.5 ? lerp(yN, yM, t * 2) + Math.sin(t * 2 * Math.PI) * 0.9 : lerp(yM, yS, (t - 0.5) * 2) + Math.sin((t - 0.5) * 2 * Math.PI) * 0.9;
  }

  function surfaceHeight(x, z) { const g = groundHeight(x, z), b = bridgeDeckHeight(x, z); return b !== null ? Math.max(g, b) : g; }

  // Vivid sunlit golden-ochre sandstone vs vibrant crisp glacial teal-snow & warm dirt expedition roads!
  function terrainColor(x, z, h, slope = 0) {
    const dSeam = x - baseSeamX(z), road = roadProximity(x, z), et = clamp((h - 6) / 42, 0, 1);
    const sHi = et > 0.55 ? [0.97, 0.80, 0.48] : [0.84, 0.44, 0.22];
    const nHi = et > 0.42 ? [0.76, 0.93, 1.00] : [0.16, 0.42, 0.62];
    const mixSide = smooth((dSeam + 54) / 108);
    let r = lerp(lerp(0.95, sHi[0], et), lerp(0.14, nHi[0], et), mixSide);
    let g = lerp(lerp(0.65, sHi[1], et), lerp(0.32, nHi[1], et), mixSide);
    let b = lerp(lerp(0.30, sHi[2], et), lerp(0.50, nHi[2], et), mixSide);

    const sb = Math.exp(-(dSeam * dSeam) / 680) * 0.34;
    r = lerp(r, 0.32, sb); g = lerp(g, 0.31, sb); b = lerp(b, 0.38, sb);
    const cliff = clamp((slope - 0.22) * 1.8, 0, 0.52);
    r *= 1 - cliff * 0.28; g *= 1 - cliff * 0.26; b *= 1 - cliff * 0.18;

    // Warm sunlit rutted expedition trail roadbed (distinct wheel-rutted ochre/slate contrast, never dull gray!).
    if (road.kind !== 'bridge' && road.dist < 8.8) {
      const rw = (1 - smooth((road.dist - 5.4) / 3.4)) * 0.9;
      const rut = Math.abs(road.dist - 2.3) < 0.75;
      const edge = road.dist > 4.6 && road.dist < 6.4;
      const rr = edge ? (dSeam < 0 ? 0.98 : 0.36) : rut ? 0.36 : (dSeam < 0 ? 0.68 : 0.32);
      const rg = edge ? (dSeam < 0 ? 0.72 : 0.88) : rut ? 0.31 : (dSeam < 0 ? 0.54 : 0.40);
      const rb = edge ? (dSeam < 0 ? 0.28 : 0.98) : rut ? 0.29 : (dSeam < 0 ? 0.38 : 0.52);
      r = lerp(r, rr, rw); g = lerp(g, rg, rw); b = lerp(b, rb, rw);
    }
    if (h < WATER_LEVEL + 2.2) {
      const wet = (1 - clamp((h - WATER_LEVEL) / 2.2, 0, 1)) * 0.52;
      r = lerp(r, dSeam < 0 ? 0.95 : 0.16, wet);
      g = lerp(g, dSeam < 0 ? 0.64 : 0.62, wet);
      b = lerp(b, dSeam < 0 ? 0.25 : 0.78, wet);
    }
    return [r, g, b];
  }

  return { seed, seamX, setLibration, getLibration, zoneBlend, zoneName, nodeHeights, roadSegments, roadProximity, groundHeight, bridgeDeckHeight, surfaceHeight, terrainColor };
}
