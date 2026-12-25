// Road-network Dijkstra pathfinder, 3-way diverging biome route comparison (Seam / Sunward / Frost), and 3D ground sampler.
import { ROAD_EDGES, ROAD_NODES } from './config.js';

const { hypot, max, ceil } = Math;

export function createNavigator(terrain) {
  const nodeMap = new Map(ROAD_NODES.map((n) => [n.id, n])), adj = new Map(ROAD_NODES.map((n) => [n.id, []]));
  for (const e of ROAD_EDGES) {
    const a = nodeMap.get(e.a), b = nodeMap.get(e.b), dist = hypot(b.x - a.x, b.z - a.z);
    adj.get(e.a).push({ to: e.b, dist, kind: e.kind }); adj.get(e.b).push({ to: e.a, dist, kind: e.kind });
  }

  function nearestNode(x, z) {
    let best = ROAD_NODES[0], bd = Infinity;
    for (const n of ROAD_NODES) { const d = hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n; } }
    return best;
  }

  function shortestNodePath(startId, goalId, pref = 'fastest') {
    const dist = new Map([[startId, 0]]), prev = new Map(), vis = new Set(), q = [{ id: startId, cost: 0 }];
    while (q.length) {
      q.sort((a, b) => a.cost - b.cost);
      const { id } = q.shift(); if (vis.has(id)) continue; vis.add(id); if (id === goalId) break;
      for (const e of adj.get(id) || []) {
        const mul = pref === 'fastest' ? (e.kind === 'seam' || e.kind === 'bridge' ? 0.85 : 1)
          : pref === 'sun' ? (e.kind === 'sun' ? 0.28 : e.kind === 'seam' ? 4.2 : e.kind === 'night' ? 5.5 : 1)
            : (e.kind === 'night' ? 0.28 : e.kind === 'seam' ? 4.2 : e.kind === 'sun' ? 5.5 : 1);
        const cand = dist.get(id) + e.dist * mul;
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
    const graphPath = shortestNodePath(start.id, goal.id, pref), raw = [{ x: px, z: pz }];
    graphPath.forEach((n, i) => {
      if (i === 0 && pref === 'fastest' && graphPath.length > 1 && hypot(graphPath[1].x - px, graphPath[1].z - pz) < hypot(graphPath[1].x - n.x, graphPath[1].z - n.z) * 0.92) return;
      raw.push({ x: n.x, z: n.z });
    });
    const last = raw[raw.length - 1];
    if (hypot(last.x - target.x, last.z - target.z) > 6) raw.push({ x: target.x, z: target.z });

    const samples = []; let totalDistance = 0;
    for (let i = 0; i < raw.length - 1; i++) {
      const a = raw[i], b = raw[i + 1], steps = max(2, ceil(hypot(b.x - a.x, b.z - a.z) / 12));
      for (let s = i ? 1 : 0; s < steps; s++) {
        const t = s / steps, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        if (samples.length) totalDistance += hypot(x - samples[samples.length - 1].x, z - samples[samples.length - 1].z);
        samples.push({ x, y: terrain.surfaceHeight(x, z), z, dist: totalDistance });
      }
    }
    if (samples.length) totalDistance += hypot(target.x - samples[samples.length - 1].x, target.z - samples[samples.length - 1].z);
    samples.push({ x: target.x, y: terrain.surfaceHeight(target.x, target.z), z: target.z, dist: totalDistance });
    return { targetId: target.id || 'custom', targetName: target.name || 'Waypoint', preference: pref, nodes: graphPath.map((n) => n.id), samples, totalDistance };
  }

  return {
    nearestNode, shortestNodePath, computeRoute,
    computeAllRoutes: (px, pz, t) => ({ fastest: computeRoute(px, pz, t, 'fastest'), sun: computeRoute(px, pz, t, 'sun'), night: computeRoute(px, pz, t, 'night') }),
  };
}
