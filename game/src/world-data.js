// Procedural open-world population (landmarks, hidden shrines, meridian shards, biome props)
// and deterministic graph connectivity verifier ensuring every landmark and route is reachable.

import { LANDMARK_SPECS, ROAD_EDGES, ROAD_NODES, WATER_LEVEL } from './config.js';
import { createRng } from './rng.js';

const SHRINE_NAMES = [
  'Sundial Cairn',
  'Shattered Heliostat',
  'Ochre Wind Arch',
  'Thermal Vent Well',
  'Obsidian Boundary Marker',
  'Aurora Echo Monolith',
  'Cryo Relay Pod',
  'Polar Star Compass',
];

// Verifies via BFS that every landmark node and road vertex is mutually reachable from the origin outpost.
export function verifyWorldConnectivity(nodes = ROAD_NODES, edges = ROAD_EDGES) {
  const adj = new Map(nodes.map((n) => [n.id, []]));
  for (const edge of edges) {
    if (adj.has(edge.a) && adj.has(edge.b)) {
      adj.get(edge.a).push(edge.b);
      adj.get(edge.b).push(edge.a);
    }
  }
  const visited = new Set(['outpost']);
  const queue = ['outpost'];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const next of adj.get(cur) || []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  const unreachable = nodes.filter((n) => !visited.has(n.id)).map((n) => n.id);
  const landmarksConnected = LANDMARK_SPECS.every((lm) => visited.has(lm.id));
  return {
    connected: unreachable.length === 0 && landmarksConnected,
    visitedCount: visited.size,
    totalNodes: nodes.length,
    edgeCount: edges.length,
    unreachable,
  };
}

export function generateWorldData(terrain, seed) {
  const rng = createRng(seed ^ 0x51a7c3);
  const connectivity = verifyWorldConnectivity(ROAD_NODES, ROAD_EDGES);

  // Hydrate landmarks with live terrain surface height.
  const landmarks = LANDMARK_SPECS.map((spec) => ({
    ...spec,
    y: terrain.surfaceHeight(spec.x, spec.z),
    calibrated: false,
    discovered: spec.id === 'outpost' || spec.id === 'viaduct',
  }));

  // Generate 8 hidden survey shrines distributed across Sunward, Seam, and Nightward zones.
  const shrineAnchors = [
    { x: -135, z: 188, zone: 'sun' },
    { x: -340, z: 112, zone: 'sun' },
    { x: -322, z: -168, zone: 'sun' },
    { x: -92, z: -190, zone: 'seam' },
    { x: 64, z: -92, zone: 'seam' },
    { x: 142, z: 174, zone: 'night' },
    { x: 336, z: -64, zone: 'night' },
    { x: 118, z: -320, zone: 'night' },
  ];

  const shrines = shrineAnchors.map((anchor, idx) => {
    const jitterX = rng.range(-18, 18);
    const jitterZ = rng.range(-18, 18);
    const x = anchor.x + jitterX;
    const z = anchor.z + jitterZ;
    return {
      id: `shrine_${idx + 1}`,
      name: SHRINE_NAMES[idx],
      zone: anchor.zone,
      x,
      z,
      y: terrain.surfaceHeight(x, z),
      discovered: false,
    };
  });

  // Generate 18 collectible Meridian Shards placed along scenic vistas, bridges, and off-road ridges.
  const shards = [];
  const scenicCoords = [
    [0, 188],
    [-46, 134],
    [48, 128],
    [2, 54],
    [-124, 96],
    [-212, 82],
    [-272, -32],
    [-250, -162],
    [-148, -210],
    [130, 88],
    [206, 62],
    [268, -46],
    [252, -178],
    [152, -216],
    [0, -96],
    [-72, -280],
    [76, -288],
    [0, -342],
  ];

  scenicCoords.forEach(([bx, bz], idx) => {
    const x = bx + rng.range(-8, 8);
    const z = bz + rng.range(-8, 8);
    const y = Math.max(WATER_LEVEL + 1.5, terrain.surfaceHeight(x, z));
    shards.push({
      id: `shard_${idx + 1}`,
      x,
      z,
      y: y + 1.8,
      zone: terrain.zoneName(x, z),
      collected: false,
      phase: rng.range(0, Math.PI * 2),
    });
  });

  // Generate scattered biome props (sandstone arches/cacti-pillars on Sun side, ice spires on Night side, relay pylons along roads).
  const props = [];
  let attempts = 0;
  while (props.length < 210 && attempts < 1200) {
    attempts++;
    const x = rng.range(-560, 560);
    const z = rng.range(-480, 390);
    const h = terrain.groundHeight(x, z);
    if (h < WATER_LEVEL + 1.4) continue;
    if (terrain.roadProximity(x, z).dist < 14) continue;
    let tooClose = false;
    for (const lm of landmarks) {
      if (Math.hypot(x - lm.x, z - lm.z) < lm.flatRadius + 10) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    const zone = terrain.zoneName(x, z);
    props.push({
      x,
      y: h,
      z,
      zone,
      scale: rng.range(0.75, 2.35),
      rotY: rng.range(0, Math.PI * 2),
      variant: rng.int(0, 2),
    });
  }

  return {
    seed,
    connectivity,
    landmarks,
    shrines,
    shards,
    props,
  };
}
