// Continuous dual-biome terrain heightfield, terminator seam curve, road flattening, and biome coloring.
// Shared identically by the 3D terrain mesh, physics collider, and 2D contour minimap/atlas.

import { LANDMARK_SPECS, ROAD_EDGES, ROAD_NODES, WATER_LEVEL, WORLD_HALF } from './config.js';
import { fbm2D, ridgeNoise2D } from './rng.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz || 1;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / lenSq, 0, 1);
  const cx = ax + dx * t;
  const cz = az + dz * t;
  return { dist: Math.hypot(px - cx, pz - cz), t };
}

export function createTerrain(seed) {
  const nodeMap = new Map(ROAD_NODES.map((n) => [n.id, n]));
  const roadSegments = ROAD_EDGES.map((e) => {
    const a = nodeMap.get(e.a);
    const b = nodeMap.get(e.b);
    return { a, b, kind: e.kind };
  });

  // Terminator seam meanders slightly north-south, passing cleanly beneath the Basalt Viaduct.
  const seamPhase = ((seed % 997) / 997) * Math.PI * 0.16;
  function seamX(z) {
    return Math.sin(z * 0.0054 + seamPhase) * 26 + Math.cos(z * 0.011) * 10;
  }

  // -1 = deep Sunward (left/west), 0 = Twilight Seam, +1 = deep Nightward (right/east)
  function zoneBlend(x, z) {
    return clamp((x - seamX(z)) / 72, -1, 1);
  }

  function zoneName(x, z) {
    const d = x - seamX(z);
    if (d < -34) return 'sun';
    if (d > 34) return 'night';
    return 'seam';
  }

  function baseProceduralHeight(x, z) {
    const dSeam = x - seamX(z);
    const absSeam = Math.abs(dSeam);
    const macro = fbm2D(x * 0.0022, z * 0.0022, seed, 4);
    const detail = fbm2D(x * 0.0085, z * 0.0085, seed + 51, 3);
    const ridges = ridgeNoise2D(x * 0.0034, z * 0.0034, seed + 109, 3);

    // Sunward (x < seam): stepped sandstone mesas; Nightward (x > seam): crisp glacier ridges.
    const sunTerrain = 14 + macro * 18 + Math.round((detail * 0.5 + 0.5) * 4) * 2.1 + ridges * 14;
    const nightTerrain = 12 + macro * 16 + ridges * 26 + detail * 4.5;
    const sideMix = smooth((dSeam + 60) / 120);
    let h = lerp(sunTerrain, nightTerrain, sideMix);

    // Carve the dramatic central Meridian Rift & mirror canyon around z = 36 (spanned by Basalt Viaduct).
    const riftDepth = Math.exp(-((z - 36) * (z - 36)) / (64 * 64)) * Math.exp(-(absSeam * absSeam) / (155 * 155));
    h -= riftDepth * 22;

    // Carve a scenic crystal ice lake under Glacier Prism Arch (right mid-ground).
    const lakeDist = Math.hypot((x - 238) * 0.85, (z - 24) * 1.15);
    if (lakeDist < 95) {
      h -= (1 - smooth(lakeDist / 95)) * 16;
    }

    // Carve an amber geothermal salt pool east of Conservatory Dome.
    const poolDist = Math.hypot((x + 150) * 1.0, (z - 35) * 0.9);
    if (poolDist < 72) {
      h -= (1 - smooth(poolDist / 72)) * 13;
    }

    // Keep the sightline corridor from Outpost (0, 248) toward the Viaduct & North Convergence dramatic and unobstructed.
    const corridorX = Math.abs(x - seamX(z) * 0.4);
    if (z > -380 && z < 230 && corridorX < 92) {
      const corridorMask = 1 - smooth(corridorX / 92);
      const slopeCap = lerp(19, 13, clamp((230 - z) / 380, 0, 1));
      if (h > slopeCap) h = lerp(h, slopeCap, corridorMask * 0.65);
    }

    // Outer perimeter mountain ring framing the horizon cleanly.
    const edgeDist = Math.max(Math.abs(x), Math.abs(z));
    if (edgeDist > WORLD_HALF - 190) {
      const rim = smooth((edgeDist - (WORLD_HALF - 190)) / 190);
      h += rim * (44 + ridges * 52);
    }

    return h;
  }

  // Precompute ground anchor heights for road nodes so roads connect smoothly to landmarks.
  const nodeHeights = new Map();
  for (const node of ROAD_NODES) {
    if (node.landmarkId) {
      const lm = LANDMARK_SPECS.find((l) => l.id === node.landmarkId);
      nodeHeights.set(node.id, lm ? lm.baseHeight : baseProceduralHeight(node.x, node.z));
    } else {
      nodeHeights.set(node.id, Math.max(WATER_LEVEL + 5.5, baseProceduralHeight(node.x, node.z)));
    }
  }

  function roadProximity(x, z) {
    let bestDist = Infinity;
    let bestTargetY = 0;
    let bestKind = null;
    for (const seg of roadSegments) {
      const { dist, t } = distToSegment(x, z, seg.a.x, seg.a.z, seg.b.x, seg.b.z);
      if (dist < bestDist) {
        bestDist = dist;
        const ya = nodeHeights.get(seg.a.id);
        const yb = nodeHeights.get(seg.b.id);
        bestTargetY = lerp(ya, yb, t);
        if (seg.kind === 'bridge') {
          bestTargetY += Math.sin(t * Math.PI) * 1.4;
        }
        bestKind = seg.kind;
      }
    }
    return { dist: bestDist, targetY: bestTargetY, kind: bestKind };
  }

  // Returns raw terrain elevation (underneath the viaduct deck when on bridge).
  function groundHeight(x, z) {
    let h = baseProceduralHeight(x, z);

    // Flatten landmark plazas smoothly.
    for (const lm of LANDMARK_SPECS) {
      if (lm.id === 'viaduct') continue; // Viaduct spans over the rift canyon!
      const d = Math.hypot(x - lm.x, z - lm.z);
      const outer = lm.flatRadius + 38;
      if (d < outer) {
        const w = 1 - smooth((d - lm.flatRadius) / 38);
        h = lerp(h, lm.baseHeight, w);
      }
    }

    // Smoothly grade road corridors (except elevated viaduct bridge span).
    const road = roadProximity(x, z);
    if (road.kind !== 'bridge' && road.dist < 24) {
      const w = 1 - smooth((road.dist - 6.5) / 17.5);
      h = lerp(h, road.targetY, w * 0.92);
    }

    return h;
  }

  // Returns bridge deck elevation if (x, z) lies on the Basalt Viaduct roadway, else null.
  function bridgeDeckHeight(x, z) {
    if (Math.abs(x - 2) > 9.5 || z < -34 || z > 98) return null;
    const t = clamp((z - -32) / (96 - -32), 0, 1);
    const yNorth = nodeHeights.get('viaduct_north');
    const yMid = nodeHeights.get('viaduct');
    const ySouth = nodeHeights.get('viaduct_south');
    const y = t < 0.5
      ? lerp(yNorth, yMid, t * 2) + Math.sin(t * 2 * Math.PI) * 0.9
      : lerp(yMid, ySouth, (t - 0.5) * 2) + Math.sin((t - 0.5) * 2 * Math.PI) * 0.9;
    return y;
  }

  // Walkable/drivable surface height (includes elevated Basalt Viaduct deck).
  function surfaceHeight(x, z) {
    const g = groundHeight(x, z);
    const b = bridgeDeckHeight(x, z);
    return b !== null ? Math.max(g, b) : g;
  }

  function surfaceNormal(x, z) {
    const e = 1.2;
    const hL = surfaceHeight(x - e, z);
    const hR = surfaceHeight(x + e, z);
    const hD = surfaceHeight(x, z - e);
    const hU = surfaceHeight(x, z + e);
    const nx = hL - hR;
    const ny = 2 * e;
    const nz = hD - hU;
    const inv = 1 / Math.hypot(nx, ny, nz);
    return { x: nx * inv, y: ny * inv, z: nz * inv };
  }

  // Rich dual-biome vertex/map color function strictly synchronized between 3D world and 2D contour atlas.
  function terrainColor(x, z, h, slope = 0) {
    const dSeam = x - seamX(z);
    const road = roadProximity(x, z);

    // Sunward palette: warm sandstone, ochre canyon rock, golden sunlit sand.
    const sunLow = [0.89, 0.58, 0.27];
    const sunMid = [0.76, 0.37, 0.21];
    const sunPeak = [0.95, 0.78, 0.52];

    // Nightward palette: deep indigo basalt, frost cyan snowfield, icy ridge highlights.
    const nightLow = [0.11, 0.24, 0.38];
    const nightMid = [0.16, 0.36, 0.54];
    const nightPeak = [0.68, 0.89, 0.99];

    // Seam palette: dark volcanic obsidian shot through with warm gold & cyan glow.
    const seamBase = [0.22, 0.23, 0.30];

    const elevT = clamp((h - 6) / 42, 0, 1);
    const sunCol = [
      lerp(sunLow[0], elevT > 0.55 ? sunPeak[0] : sunMid[0], elevT),
      lerp(sunLow[1], elevT > 0.55 ? sunPeak[1] : sunMid[1], elevT),
      lerp(sunLow[2], elevT > 0.55 ? sunPeak[2] : sunMid[2], elevT),
    ];
    const nightCol = [
      lerp(nightLow[0], elevT > 0.45 ? nightPeak[0] : nightMid[0], elevT),
      lerp(nightLow[1], elevT > 0.45 ? nightPeak[1] : nightMid[1], elevT),
      lerp(nightLow[2], elevT > 0.45 ? nightPeak[2] : nightMid[2], elevT),
    ];

    const sideMix = smooth((dSeam + 58) / 116);
    let r = lerp(sunCol[0], nightCol[0], sideMix);
    let g = lerp(sunCol[1], nightCol[1], sideMix);
    let b = lerp(sunCol[2], nightCol[2], sideMix);

    // Seam volcanic strip with luminous twilight edge.
    const seamBand = Math.exp(-(dSeam * dSeam) / (30 * 30));
    r = lerp(r, seamBase[0], seamBand * 0.55);
    g = lerp(g, seamBase[1], seamBand * 0.55);
    b = lerp(b, seamBase[2], seamBand * 0.55);

    // Subtle cliff darkening on steep slopes for crisp readable relief at distance.
    const cliff = clamp((slope - 0.22) * 1.8, 0, 0.55);
    r *= 1 - cliff * 0.35;
    g *= 1 - cliff * 0.32;
    b *= 1 - cliff * 0.24;

    // Carved survey road surface (crisp charcoal-slate roadbed with warm/cool edges).
    if (road.kind !== 'bridge' && road.dist < 8.5) {
      const roadW = 1 - smooth((road.dist - 5.2) / 3.3);
      const edgeGlow = road.dist > 4.4 && road.dist < 6.4 ? 1 : 0;
      const rr = edgeGlow ? (dSeam < 0 ? 0.96 : 0.32) : 0.16;
      const rg = edgeGlow ? (dSeam < 0 ? 0.68 : 0.84) : 0.19;
      const rb = edgeGlow ? (dSeam < 0 ? 0.26 : 0.96) : 0.24;
      r = lerp(r, rr, roadW * 0.88);
      g = lerp(g, rg, roadW * 0.88);
      b = lerp(b, rb, roadW * 0.88);
    }

    // Shoreline glow near water level.
    if (h < WATER_LEVEL + 2.2) {
      const wet = 1 - clamp((h - WATER_LEVEL) / 2.2, 0, 1);
      const wr = dSeam < 0 ? 0.92 : 0.14;
      const wg = dSeam < 0 ? 0.58 : 0.56;
      const wb = dSeam < 0 ? 0.22 : 0.72;
      r = lerp(r, wr, wet * 0.5);
      g = lerp(g, wg, wet * 0.5);
      b = lerp(b, wb, wet * 0.5);
    }

    return [r, g, b];
  }

  return {
    seed,
    seamX,
    zoneBlend,
    zoneName,
    nodeHeights,
    roadSegments,
    roadProximity,
    groundHeight,
    bridgeDeckHeight,
    surfaceHeight,
    surfaceNormal,
    terrainColor,
  };
}
