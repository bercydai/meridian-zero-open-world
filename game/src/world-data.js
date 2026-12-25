// Procedural world population (landmarks, shrines, shards, biome props) & BFS connectivity verifier.
import { LANDMARK_SPECS, ROAD_EDGES, ROAD_NODES, VILLAGES, WATER_LEVEL } from './config.js';
import { createRng } from './rng.js';

const SHRINE_NAMES = [
  'Sundial Cairn', 'Shattered Heliostat', 'Ochre Wind Arch', 'Thermal Vent Well',
  'Obsidian Boundary Marker', 'Aurora Echo Monolith', 'Cryo Relay Pod', 'Polar Star Compass',
];

export function verifyWorldConnectivity(nodes = ROAD_NODES, edges = ROAD_EDGES) {
  const adj = new Map(nodes.map((n) => [n.id, []]));
  for (const e of edges) if (adj.has(e.a) && adj.has(e.b)) { adj.get(e.a).push(e.b); adj.get(e.b).push(e.a); }
  const visited = new Set(['outpost']), queue = ['outpost'];
  while (queue.length) {
    const cur = queue.shift();
    for (const nxt of adj.get(cur) || []) if (!visited.has(nxt)) { visited.add(nxt); queue.push(nxt); }
  }
  const unreachable = nodes.filter((n) => !visited.has(n.id)).map((n) => n.id);
  return { connected: unreachable.length === 0 && LANDMARK_SPECS.every((lm) => visited.has(lm.id)), visitedCount: visited.size, totalNodes: nodes.length, edgeCount: edges.length, unreachable };
}

export function generateWorldData(terrain, seed) {
  const rng = createRng(seed ^ 0x51a7c3);
  const connectivity = verifyWorldConnectivity(ROAD_NODES, ROAD_EDGES);
  const landmarks = LANDMARK_SPECS.map((s) => ({ ...s, y: terrain.surfaceHeight(s.x, s.z), calibrated: false, discovered: s.id === 'outpost' || s.id === 'viaduct' }));

  const shrineCoords = [
    [-135, 188, 'sun'], [-340, 112, 'sun'], [-322, -168, 'sun'], [-92, -190, 'seam'],
    [64, -92, 'seam'], [142, 174, 'night'], [336, -64, 'night'], [118, -320, 'night'],
  ];
  const shrines = shrineCoords.map(([ax, az, zone], i) => {
    const x = ax + rng.range(-16, 16), z = az + rng.range(-16, 16);
    return { id: `shrine_${i + 1}`, name: SHRINE_NAMES[i], zone, x, z, y: terrain.surfaceHeight(x, z), discovered: false };
  });

  const shardCoords = [
    [0, 188], [-46, 134], [48, 128], [2, 54], [-124, 96], [-212, 82], [-272, -32], [-250, -162], [-148, -210],
    [130, 88], [206, 62], [268, -46], [252, -178], [152, -216], [0, -96], [-72, -280], [76, -288], [0, -342],
  ];
  const shards = shardCoords.map(([bx, bz], i) => {
    const x = bx + rng.range(-8, 8), z = bz + rng.range(-8, 8);
    return { id: `shard_${i + 1}`, x, z, y: Math.max(WATER_LEVEL + 1.5, terrain.surfaceHeight(x, z)) + 1.8, zone: terrain.zoneName(x, z), collected: false, phase: rng.range(0, Math.PI * 2) };
  });

  const props = [];
  for (let t = 0; t < 1200 && props.length < 190; t++) {
    const x = rng.range(-560, 560), z = rng.range(-480, 390), h = terrain.groundHeight(x, z);
    if (h < WATER_LEVEL + 1.4 || terrain.roadProximity(x, z).dist < 13) continue;
    if (landmarks.some((lm) => Math.hypot(x - lm.x, z - lm.z) < lm.flatRadius + 10)) continue;
    if (VILLAGES.some((v) => Math.hypot(x - v.x, z - v.z) < 28)) continue;
    props.push({ x, y: h, z, zone: terrain.zoneName(x, z), scale: rng.range(0.75, 2.2), rotY: rng.range(0, Math.PI * 2), variant: rng.int(0, 2) });
  }
  return { seed, connectivity, landmarks, shrines, shards, props };
}
