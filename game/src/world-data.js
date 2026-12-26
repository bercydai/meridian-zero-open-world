// Procedural world population: 6 districts, 24 named sites, 10 shrines, 30 shards, props & BFS connectivity.
import { DISTRICTS, LANDMARK_SPECS, LIGHTHOUSES, ROAD_EDGES, ROAD_NODES, THERMAL_VENTS, VILLAGES, WATCHTOWERS, WATER_LEVEL } from './config.js';
import { createRng } from './rng.js';

const SN = ['Sundial Cairn', 'Shattered Heliostat', 'Ochre Wind Arch', 'Thermal Vent Well', 'Obsidian Seam Marker', 'Aurora Echo Monolith', 'Cryo Relay Pod', 'Polar Star Compass', 'Oasis Solarium Altar', 'Glacier Fjord Obelisk'];
export const getDistrictAt = (x, z) => DISTRICTS.reduce((b, d) => { const dd = Math.hypot(x - d.cx, z - d.cz); return dd < b.dd ? { d, dd } : b; }, { d: DISTRICTS[0], dd: Infinity }).d;
export function verifyWorldConnectivity(ns = ROAD_NODES, es = ROAD_EDGES) {
  const a = new Map(ns.map((n) => [n.id, []])); for (const e of es) if (a.has(e.a) && a.has(e.b)) { a.get(e.a).push(e.b); a.get(e.b).push(e.a); }
  const v = new Set(['outpost']), q = ['outpost']; while (q.length) for (const nx of a.get(q.shift()) || []) if (!v.has(nx)) { v.add(nx); q.push(nx); }
  const un = ns.filter((n) => !v.has(n.id)).map((n) => n.id);
  return { connected: un.length === 0 && LANDMARK_SPECS.every((l) => v.has(l.id)), visitedCount: v.size, totalNodes: ns.length, edgeCount: es.length, unreachable: un };
}

export function generateWorldData(ter, seed) {
  const rng = createRng(seed ^ 0x51a7c3), connectivity = verifyWorldConnectivity(ROAD_NODES, ROAD_EDGES);
  const landmarks = LANDMARK_SPECS.map((s) => ({ ...s, y: ter.surfaceHeight(s.x, s.z), calibrated: false, discovered: s.id === 'outpost' || s.id === 'viaduct' }));
  const districts = DISTRICTS.map((d) => ({ ...d, visited: d.id === 'outpost_terrace' }));
  const totalNamedSites = landmarks.length + VILLAGES.length + WATCHTOWERS.length + LIGHTHOUSES.length + THERMAL_VENTS.length;

  const shrines = [[-135, 188, 'sun'], [-336, 112, 'sun'], [-320, -168, 'sun'], [-92, -190, 'seam'], [64, -92, 'seam'], [142, 174, 'night'], [334, -64, 'night'], [118, -318, 'night'], [-166, 94, 'sun'], [166, 86, 'night']]
    .map(([ax, az, zone], i) => { const x = ax + rng.range(-10, 10), z = az + rng.range(-10, 10); return { id: `shrine_${i + 1}`, name: SN[i], zone, distId: getDistrictAt(x, z).id, x, z, y: Math.max(WATER_LEVEL + 1.2, ter.surfaceHeight(x, z)), discovered: false }; });

  const shards = [[0, 152], [-48, 134], [48, 128], [2, 54], [-124, 96], [-212, 82], [-272, -32], [-250, -162], [-148, -210], [130, 88], [206, 62], [268, -46], [252, -178], [152, -216], [0, -96], [-72, -280], [76, -288], [0, -342], [-86, 158], [88, 152], [-152, 46], [156, 40], [-74, 34], [84, 34], [-134, -92], [134, -84], [-218, -124], [218, -132], [-44, -220], [46, -224]]
    .map(([bx, bz], i) => { const x = bx + rng.range(-6, 6), z = bz + rng.range(-6, 6); return { id: `shard_${i + 1}`, x, z, y: Math.max(WATER_LEVEL + 1.6, ter.surfaceHeight(x, z)) + 1.8, zone: ter.zoneName(x, z), distId: getDistrictAt(x, z).id, collected: false, phase: rng.range(0, 6.283) }; });

  const props = [];
  for (let t = 0; t < 1200 && props.length < 165; t++) {
    const x = rng.range(-560, 560), z = rng.range(-480, 380), h = ter.groundHeight(x, z);
    if (h < WATER_LEVEL + 1.6 || ter.roadProximity(x, z).dist < 16 || (z > 165 && Math.abs(x) < 48)) continue;
    if (landmarks.some((lm) => Math.hypot(x - lm.x, z - lm.z) < lm.flatRadius + 10) || VILLAGES.some((v) => Math.hypot(x - v.x, z - v.z) < 28)) continue;
    props.push({ x, y: h, z, zone: ter.zoneName(x, z), scale: rng.range(0.75, 2), rotY: rng.range(0, 6.283), variant: rng.int(0, 2) });
  }
  return { seed, connectivity, districts, totalNamedSites, landmarks, shrines, shards, props };
}
