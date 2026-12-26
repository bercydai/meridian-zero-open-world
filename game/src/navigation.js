// Road-network Dijkstra pathfinder, 3-way biome route comparison with live libration-aware ETA, and 3D sampler.
import { ROAD_EDGES, ROAD_NODES } from './config.js';
const { hypot, max, ceil, round } = Math;

export function createNavigator(ter) {
  const nM = new Map(ROAD_NODES.map((n) => [n.id, n])), adj = new Map(ROAD_NODES.map((n) => [n.id, []]));
  for (const e of ROAD_EDGES) { const a = nM.get(e.a), b = nM.get(e.b), d = hypot(b.x - a.x, b.z - a.z); adj.get(e.a).push({ to: e.b, d, k: e.kind }); adj.get(e.b).push({ to: e.a, d, k: e.kind }); }
  const nearestNode = (x, z) => ROAD_NODES.reduce((b, n) => { const d = hypot(n.x - x, n.z - z); return d < b.d ? { n, d } : b; }, { n: ROAD_NODES[0], d: Infinity }).n;

  function shortestNodePath(sId, gId, pref = 'fastest') {
    const dist = new Map([[sId, 0]]), prev = new Map(), vis = new Set(), q = [{ id: sId, c: 0 }];
    while (q.length) {
      q.sort((a, b) => a.c - b.c); const { id } = q.shift(); if (vis.has(id)) continue; vis.add(id); if (id === gId) break;
      for (const e of adj.get(id) || []) {
        const m = pref === 'fastest' ? (e.k === 'seam' || e.k === 'bridge' ? 0.85 : 1) : pref === 'sun' ? (e.k === 'sun' ? 0.28 : e.k === 'seam' ? 4.2 : e.k === 'night' ? 5.5 : 1) : (e.k === 'night' ? 0.28 : e.k === 'seam' ? 4.2 : e.k === 'sun' ? 5.5 : 1);
        const c = dist.get(id) + e.d * m; if (c < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, c); prev.set(e.to, id); q.push({ id: e.to, c }); }
      }
    }
    const p = []; for (let cur = gId; cur; cur = cur === sId ? null : prev.get(cur)) p.push(nM.get(cur)); p.reverse();
    return p.length && p[0].id === sId ? p : [nM.get(sId), nM.get(gId)];
  }

  function computeRoute(px, pz, tgt, pref = 'fastest') {
    const st = nearestNode(px, pz), gl = tgt.id && nM.has(tgt.id) ? nM.get(tgt.id) : nearestNode(tgt.x, tgt.z);
    const gp = shortestNodePath(st.id, gl.id, pref), raw = [{ x: px, z: pz }];
    gp.forEach((n, i) => { if (!(i === 0 && pref === 'fastest' && gp.length > 1 && hypot(gp[1].x - px, gp[1].z - pz) < hypot(gp[1].x - n.x, gp[1].z - n.z) * 0.92)) raw.push({ x: n.x, z: n.z }); });
    const l = raw[raw.length - 1]; if (hypot(l.x - tgt.x, l.z - tgt.z) > 6) raw.push({ x: tgt.x, z: tgt.z });
    const samples = []; let totalDistance = 0;
    for (let i = 0; i < raw.length - 1; i++) {
      const a = raw[i], b = raw[i + 1], n = max(2, ceil(hypot(b.x - a.x, b.z - a.z) / 12));
      for (let s = i ? 1 : 0; s < n; s++) {
        const t = s / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        if (samples.length) totalDistance += hypot(x - samples[samples.length - 1].x, z - samples[samples.length - 1].z);
        samples.push({ x, y: ter.surfaceHeight(x, z), z, dist: totalDistance });
      }
    }
    if (samples.length) totalDistance += hypot(tgt.x - samples[samples.length - 1].x, tgt.z - samples[samples.length - 1].z);
    samples.push({ x: tgt.x, y: ter.surfaceHeight(tgt.x, tgt.z), z: tgt.z, dist: totalDistance });
    const ss = ter.straitState ? ter.straitState() : 'balanced', sp = pref === 'fastest' ? 12.2 : pref === 'sun' ? (ss === 'solar_surge' ? 13.5 : 10.6) : (ss === 'frozen' ? 13.5 : 10.6);
    return { targetId: tgt.id || 'custom', targetName: tgt.name || 'Waypoint', preference: pref, nodes: gp.map((n) => n.id), samples, totalDistance, etaSec: max(4, round(totalDistance / sp)) };
  }
  return { nearestNode, shortestNodePath, computeRoute, computeAllRoutes: (px, pz, t) => ({ fastest: computeRoute(px, pz, t, 'fastest'), sun: computeRoute(px, pz, t, 'sun'), night: computeRoute(px, pz, t, 'night') }) };
}
