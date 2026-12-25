// Road-network Dijkstra pathfinder, biome route preferences, and 3D ground-hugging route sampler.
import { ROAD_EDGES, ROAD_NODES } from './config.js';

export function createNavigator(terrain) {
  const nodeMap = new Map(ROAD_NODES.map((n) => [n.id, n])), adj = new Map(ROAD_NODES.map((n) => [n.id, []]));
  for (const e of ROAD_EDGES) {
    const a = nodeMap.get(e.a), b = nodeMap.get(e.b), dist = Math.hypot(b.x - a.x, b.z - a.z);
    adj.get(e.a).push({ to: e.b, dist, kind: e.kind }); adj.get(e.b).push({ to: e.a, dist, kind: e.kind });
  }
  const nearestNode = (x, z) => ROAD_NODES.reduce((b, n) => (Math.hypot(n.x - x, n.z - z) < Math.hypot(b.x - x, b.z - z) ? n : b), ROAD_NODES[0]);

  function shortestNodePath(startId, goalId, pref = 'fastest') {
    const dist = new Map([[startId, 0]]), prev = new Map(), vis = new Set(), q = [{ id: startId, cost: 0 }];
    while (q.length) {
      q.sort((a, b) => a.cost - b.cost);
      const { id } = q.shift();
      if (vis.has(id)) continue;
      vis.add(id); if (id === goalId) break;
      for (const e of adj.get(id) || []) {
        let w = e.dist * ((pref === 'sun' && e.kind === 'night') || (pref === 'night' && e.kind === 'sun') ? 1.65 : 1);
        const cand = dist.get(id) + w;
        if (cand < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, cand); prev.set(e.to, id); q.push({ id: e.to, cost: cand }); }
      }
    }
    const path = [];
    for (let cur = goalId; cur; cur = cur === startId ? null : prev.get(cur)) path.push(nodeMap.get(cur));
    path.reverse();
    return path.length && path[0].id === startId ? path : [nodeMap.get(startId), nodeMap.get(goalId)];
  }

  function computeRoute(px, pz, target, pref = 'fastest') {
    const start = nearestNode(px, pz), goal = target.id && nodeMap.has(target.id) ? nodeMap.get(target.id) : nearestNode(target.x, target.z);
    const gp = shortestNodePath(start.id, goal.id, pref), raw = [{ x: px, z: pz }];
    gp.forEach((n, i) => {
      if (i === 0 && gp.length > 1 && Math.hypot(gp[1].x - px, gp[1].z - pz) < Math.hypot(gp[1].x - n.x, gp[1].z - n.z) * 0.92) return;
      raw.push({ x: n.x, z: n.z });
    });
    const last = raw[raw.length - 1];
    if (Math.hypot(last.x - target.x, last.z - target.z) > 6) raw.push({ x: target.x, z: target.z });
    const samples = []; let totalDistance = 0;
    for (let i = 0; i < raw.length - 1; i++) {
      const a = raw[i], b = raw[i + 1], steps = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 12));
      for (let s = i > 0 ? 1 : 0; s < steps; s++) {
        const t = s / steps, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        if (samples.length) totalDistance += Math.hypot(x - samples[samples.length - 1].x, z - samples[samples.length - 1].z);
        samples.push({ x, y: terrain.surfaceHeight(x, z), z, dist: totalDistance });
      }
    }
    if (samples.length) totalDistance += Math.hypot(target.x - samples[samples.length - 1].x, target.z - samples[samples.length - 1].z);
    samples.push({ x: target.x, y: terrain.surfaceHeight(target.x, target.z), z: target.z, dist: totalDistance });
    return { targetId: target.id || 'custom', targetName: target.name || 'Waypoint', preference: pref, nodes: gp.map((n) => n.id), samples, totalDistance };
  }

  return { nearestNode, shortestNodePath, computeRoute };
}
