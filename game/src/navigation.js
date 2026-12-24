// Road-network Dijkstra pathfinder, alternate route planner, and 3D spline route sampler.

import { ROAD_EDGES, ROAD_NODES } from './config.js';

export function createNavigator(terrain) {
  const nodeMap = new Map(ROAD_NODES.map((n) => [n.id, n]));
  const adj = new Map(ROAD_NODES.map((n) => [n.id, []]));

  for (const e of ROAD_EDGES) {
    const a = nodeMap.get(e.a);
    const b = nodeMap.get(e.b);
    const dist = Math.hypot(b.x - a.x, b.z - a.z);
    adj.get(e.a).push({ to: e.b, dist, kind: e.kind });
    adj.get(e.b).push({ to: e.a, dist, kind: e.kind });
  }

  function nearestNode(x, z) {
    let best = ROAD_NODES[0];
    let bestDist = Infinity;
    for (const n of ROAD_NODES) {
      const d = Math.hypot(n.x - x, n.z - z);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  }

  // Dijkstra with optional biome preference ('fastest' | 'sun' | 'night') so players can choose scenic routes.
  function shortestNodePath(startId, goalId, preference = 'fastest') {
    const dist = new Map([[startId, 0]]);
    const prev = new Map();
    const visited = new Set();
    const queue = [{ id: startId, cost: 0 }];

    while (queue.length > 0) {
      queue.sort((a, b) => a.cost - b.cost);
      const { id } = queue.shift();
      if (visited.has(id)) continue;
      visited.add(id);
      if (id === goalId) break;

      for (const edge of adj.get(id) || []) {
        let weight = edge.dist;
        if (preference === 'sun' && edge.kind === 'night') weight *= 1.65;
        if (preference === 'night' && edge.kind === 'sun') weight *= 1.65;
        const cand = dist.get(id) + weight;
        if (cand < (dist.get(edge.to) ?? Infinity)) {
          dist.set(edge.to, cand);
          prev.set(edge.to, id);
          queue.push({ id: edge.to, cost: cand });
        }
      }
    }

    const path = [];
    let cur = goalId;
    while (cur) {
      path.push(nodeMap.get(cur));
      if (cur === startId) break;
      cur = prev.get(cur);
    }
    path.reverse();
    return path.length > 0 && path[0].id === startId ? path : [nodeMap.get(startId), nodeMap.get(goalId)];
  }

  // Computes a smooth 3D ground-hugging waypoint route from player (px, pz) to target (tx, tz).
  function computeRoute(px, pz, target, preference = 'fastest') {
    const startNode = nearestNode(px, pz);
    const goalNode = target.id && nodeMap.has(target.id) ? nodeMap.get(target.id) : nearestNode(target.x, target.z);
    const graphPath = shortestNodePath(startNode.id, goalNode.id, preference);

    const rawPts = [{ x: px, z: pz }];
    for (let i = 0; i < graphPath.length; i++) {
      const n = graphPath[i];
      // Skip the very first node if player is already closer to the second node on the same leg.
      if (i === 0 && graphPath.length > 1) {
        const dPlayerToNext = Math.hypot(graphPath[1].x - px, graphPath[1].z - pz);
        const dNodeToNext = Math.hypot(graphPath[1].x - n.x, graphPath[1].z - n.z);
        if (dPlayerToNext < dNodeToNext * 0.92) continue;
      }
      rawPts.push({ x: n.x, z: n.z });
    }
    const last = rawPts[rawPts.length - 1];
    if (Math.hypot(last.x - target.x, last.z - target.z) > 6) {
      rawPts.push({ x: target.x, z: target.z });
    }

    // Densify and gently smooth vertices onto real terrain/bridge elevation.
    const samples = [];
    let totalDistance = 0;
    for (let i = 0; i < rawPts.length - 1; i++) {
      const a = rawPts[i];
      const b = rawPts[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.z - a.z);
      const steps = Math.max(2, Math.ceil(segLen / 12));
      for (let s = 0; s < steps; s++) {
        if (i > 0 && s === 0) continue;
        const t = s / steps;
        const x = a.x + (b.x - a.x) * t;
        const z = a.z + (b.z - a.z) * t;
        const y = terrain.surfaceHeight(x, z);
        if (samples.length > 0) {
          const p = samples[samples.length - 1];
          totalDistance += Math.hypot(x - p.x, z - p.z);
        }
        samples.push({ x, y, z, dist: totalDistance });
      }
    }
    const endY = terrain.surfaceHeight(target.x, target.z);
    if (samples.length > 0) {
      const p = samples[samples.length - 1];
      totalDistance += Math.hypot(target.x - p.x, target.z - p.z);
    }
    samples.push({ x: target.x, y: endY, z: target.z, dist: totalDistance });

    return {
      targetId: target.id || 'custom',
      targetName: target.name || 'Custom Waypoint',
      preference,
      nodes: graphPath.map((n) => n.id),
      samples,
      totalDistance,
    };
  }

  return {
    nearestNode,
    shortestNodePath,
    computeRoute,
  };
}
