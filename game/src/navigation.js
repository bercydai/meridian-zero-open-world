// Road-network Dijkstra pathfinder, biome route preferences, and 3D ground-hugging route sampler.
import { ROAD_EDGES, ROAD_NODES } from './config.js';

export function createNavigator(terrain) {
  const nodeMap = new Map(ROAD_NODES.map((n) => [n.id, n]));
  const adj = new Map(ROAD_NODES.map((n) => [n.id, []]));
  for (const e of ROAD_EDGES) {
    const a = nodeMap.get(e.a), b = nodeMap.get(e.b), dist = Math.hypot(b.x - a.x, b.z - a.z);
    adj.get(e.a).push({ to: e.b, dist, kind: e.kind });
    adj.get(e.b).push({ to: e.a, dist, kind: e.kind });
  }

  function nearestNode(x, z) {
    let best = ROAD_NODES[0], bestDist = Infinity;
    for (const n of ROAD_NODES) { const d = Math.hypot(n.x - x, n.z - z); if (d < bestDist) { bestDist = d; best = n; } }
    return best;
  }

  function shortestNodePath(startId, goalId, preference = 'fastest') {
    const dist = new Map([[startId, 0]]), prev = new Map(), visited = new Set(), queue = [{ id: startId, cost: 0 }];
    while (queue.length > 0) {
      queue.sort((a, b) => a.cost - b.cost);
      const { id } = queue.shift();
      if (visited.has(id)) continue;
      visited.add(id);
      if (id === goalId) break;
      for (const edge of adj.get(id) || []) {
        let w = edge.dist;
        if (preference === 'sun' && edge.kind === 'night') w *= 1.65;
        if (preference === 'night' && edge.kind === 'sun') w *= 1.65;
        const cand = dist.get(id) + w;
        if (cand < (dist.get(edge.to) ?? Infinity)) { dist.set(edge.to, cand); prev.set(edge.to, id); queue.push({ id: edge.to, cost: cand }); }
      }
    }
    const path = [];
    for (let cur = goalId; cur; cur = cur === startId ? null : prev.get(cur)) path.push(nodeMap.get(cur));
    path.reverse();
    return path.length > 0 && path[0].id === startId ? path : [nodeMap.get(startId), nodeMap.get(goalId)];
  }

  function computeRoute(px, pz, target, preference = 'fastest') {
    const startNode = nearestNode(px, pz);
    const goalNode = target.id && nodeMap.has(target.id) ? nodeMap.get(target.id) : nearestNode(target.x, target.z);
    const graphPath = shortestNodePath(startNode.id, goalNode.id, preference);
    const rawPts = [{ x: px, z: pz }];
    for (let i = 0; i < graphPath.length; i++) {
      const n = graphPath[i];
      if (i === 0 && graphPath.length > 1 && Math.hypot(graphPath[1].x - px, graphPath[1].z - pz) < Math.hypot(graphPath[1].x - n.x, graphPath[1].z - n.z) * 0.92) continue;
      rawPts.push({ x: n.x, z: n.z });
    }
    const last = rawPts[rawPts.length - 1];
    if (Math.hypot(last.x - target.x, last.z - target.z) > 6) rawPts.push({ x: target.x, z: target.z });

    const samples = [];
    let totalDistance = 0;
    for (let i = 0; i < rawPts.length - 1; i++) {
      const a = rawPts[i], b = rawPts[i + 1], steps = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 12));
      for (let s = i > 0 ? 1 : 0; s < steps; s++) {
        const t = s / steps, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        if (samples.length) totalDistance += Math.hypot(x - samples[samples.length - 1].x, z - samples[samples.length - 1].z);
        samples.push({ x, y: terrain.surfaceHeight(x, z), z, dist: totalDistance });
      }
    }
    if (samples.length) totalDistance += Math.hypot(target.x - samples[samples.length - 1].x, target.z - samples[samples.length - 1].z);
    samples.push({ x: target.x, y: terrain.surfaceHeight(target.x, target.z), z: target.z, dist: totalDistance });
    return { targetId: target.id || 'custom', targetName: target.name || 'Waypoint', preference, nodes: graphPath.map((n) => n.id), samples, totalDistance };
  }

  return { nearestNode, shortestNodePath, computeRoute };
}
