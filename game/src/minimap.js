// Synchronized circular topographic minimap showing all 3 diverging routes, oasis/lakes, villages & full Atlas.
import { LIGHTHOUSES, ROAD_EDGES, ROAD_NODES, THERMAL_VENTS, VILLAGES, WATER_LEVEL, WORLD_HALF, WORLD_SIZE } from './config.js';

const { hypot, atan2, sin, cos, min, abs, PI } = Math;

export function createMapRenderer(terrain, worldData, miniCv, atlasCv, onSelect) {
  const mCtx = miniCv.getContext('2d'), nodeMap = new Map(ROAD_NODES.map((n) => [n.id, n]));
  const S = 300, bake = document.createElement('canvas'); bake.width = bake.height = S;
  const bCtx = bake.getContext('2d'), img = bCtx.createImageData(S, S), px = img.data;

  for (let y = 0; y < S; y++) {
    const wz = (y / (S - 1) - 0.5) * WORLD_SIZE;
    for (let x = 0; x < S; x++) {
      const wx = (x / (S - 1) - 0.5) * WORLD_SIZE, h = terrain.groundHeight(wx, wz), i = (y * S + x) * 4;
      if (h < WATER_LEVEL) {
        const oa = terrain.oasisProximity(wx, wz), c = oa.kind === 'oasis' && oa.normDist < 1.3 ? [44, 186, 174] : wx < terrain.baseSeamX(wz) ? [62, 168, 176] : [42, 144, 198];
        px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
      } else {
        const [r, g, b] = terrain.terrainColor(wx, wz, h, 0.14), k = abs(((h % 5.5) + 5.5) % 5.5 - 2.75) > 2.52 ? 213 : 260;
        px[i] = min(255, r * k); px[i + 1] = min(255, g * k); px[i + 2] = min(255, b * k);
      }
      px[i + 3] = 255;
    }
  }
  bCtx.putImageData(img, 0, 0);

  const w2b = (x, z) => [((x + WORLD_HALF) / WORLD_SIZE) * S, ((z + WORLD_HALF) / WORLD_SIZE) * S];
  bCtx.save(); bCtx.lineCap = 'round';
  for (const e of ROAD_EDGES) {
    const a = nodeMap.get(e.a), b = nodeMap.get(e.b), [ax, ay] = w2b(a.x, a.z), [bx, by] = w2b(b.x, b.z);
    bCtx.strokeStyle = e.kind === 'bridge' ? 'rgba(255,228,140,.92)' : 'rgba(240,244,252,.48)'; bCtx.lineWidth = e.kind === 'bridge' ? 3 : 1.7;
    bCtx.beginPath(); bCtx.moveTo(ax, ay); bCtx.lineTo(bx, by); bCtx.stroke();
  }
  bCtx.strokeStyle = 'rgba(255,246,196,.85)'; bCtx.lineWidth = 1.6; bCtx.setLineDash([4, 4]); bCtx.beginPath();
  for (let z = -WORLD_HALF; z <= WORLD_HALF; z += 20) { const [sx, sy] = w2b(terrain.baseSeamX(z), z); z === -WORLD_HALF ? bCtx.moveTo(sx, sy) : bCtx.lineTo(sx, sy); }
  bCtx.stroke(); bCtx.setLineDash([]);
  for (const v of VILLAGES) { const [vx, vy] = w2b(v.x, v.z); bCtx.fillStyle = '#ffe5a3'; bCtx.fillRect(vx - 2.2, vy - 2.2, 4.4, 4.4); }
  for (const l of LIGHTHOUSES) { const [lx, ly] = w2b(l.x, l.z); bCtx.fillStyle = l.zone === 'sun' ? '#ff9d42' : '#5ef2ff'; bCtx.beginPath(); bCtx.arc(lx, ly, 2.3, 0, 6.283); bCtx.fill(); }
  bCtx.restore();

  const drawLine = (ctx, pts, toC, col, w, dash = false) => {
    if (!pts || pts.length < 2) return;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash([4, 3]);
    ctx.beginPath(); pts.forEach((p, i) => { const [x, y] = toC(p.x, p.z); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.stroke(); ctx.restore();
  };
  const drawRoutes = (ctx, sum, toC, wA, wM) => {
    const cols = { fastest: '#ffd868', sun: '#ff9638', night: '#48e8ff' };
    if (sum.routeOptions) for (const p of ['fastest', 'sun', 'night']) if (p !== sum.routePreference) drawLine(ctx, sum.routeOptions[p]?.samples, toC, cols[p], wA, true);
    drawLine(ctx, sum.route?.samples, toC, '#ffe46b', wM);
  };
  const drawPin = (ctx, x, y, lm, act, big) => {
    const r = big ? 7.6 : 4.8; ctx.save(); ctx.translate(x, y);
    if (act) { ctx.strokeStyle = '#ffe580'; ctx.lineWidth = big ? 2.4 : 1.8; ctx.beginPath(); ctx.arc(0, 0, r + (big ? 4.4 : 3), 0, 6.283); ctx.stroke(); }
    ctx.fillStyle = lm.calibrated ? '#56f59a' : lm.color; ctx.strokeStyle = '#0c1320'; ctx.lineWidth = 1.5; ctx.beginPath();
    if (lm.isFinalGate) { ctx.moveTo(0, -r * 1.25); ctx.lineTo(r * 1.15, 0); ctx.lineTo(0, r * 1.25); ctx.lineTo(-r * 1.15, 0); ctx.closePath(); }
    else if (lm.id === 'outpost') ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
    else ctx.arc(0, 0, r, 0, 6.283);
    ctx.fill(); ctx.stroke(); ctx.restore();
  };
  const drawArrow = (ctx, x, y, yaw, mode, sc = 1) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(atan2(cos(yaw), sin(yaw)));
    ctx.fillStyle = mode === 'rover' ? '#45f0ff' : mode === 'glider' ? '#ffe47a' : '#fff'; ctx.strokeStyle = '#09101d'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(8.5 * sc, 0); ctx.lineTo(-5.8 * sc, -5.2 * sc); ctx.lineTo(-3 * sc, 0); ctx.lineTo(-5.8 * sc, 5.2 * sc); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  };

  function renderMinimap(state, sum) {
    const w = miniCv.width, c = w * 0.5, rad = w * 0.48, pos = state.mode === 'rover' ? state.rover : state.player, sc = w / 740;
    const toM = (wx, wz) => [c + (wx - pos.x) * sc, c + (wz - pos.z) * sc];
    mCtx.clearRect(0, 0, w, w); mCtx.save(); mCtx.beginPath(); mCtx.arc(c, c, rad, 0, 6.283); mCtx.clip();
    mCtx.fillStyle = '#0c1524'; mCtx.fillRect(0, 0, w, w);
    const [tx, ty] = toM(-WORLD_HALF, -WORLD_HALF); mCtx.drawImage(bake, tx, ty, WORLD_SIZE * sc, WORLD_SIZE * sc);
    drawRoutes(mCtx, sum, toM, 2.2, 3.6);
    for (const v of THERMAL_VENTS) { const [vx, vy] = toM(v.x, v.z); mCtx.strokeStyle = v.zone === 'sun' ? 'rgba(255,204,84,.65)' : 'rgba(90,242,255,.65)'; mCtx.lineWidth = 1.2; mCtx.beginPath(); mCtx.arc(vx, vy, 3.2, 0, 6.283); mCtx.stroke(); }
    for (const lm of worldData.landmarks) {
      let [lx, ly] = toM(lm.x, lm.z), act = sum.activeTarget?.id === lm.id, dd = hypot(lx - c, ly - c);
      if (dd > rad - 10) { if (!act) continue; lx = c + ((lx - c) / dd) * (rad - 10); ly = c + ((ly - c) / dd) * (rad - 10); }
      drawPin(mCtx, lx, ly, lm, act, false);
    }
    if (state.mode !== 'rover') { const [rx, ry] = toM(state.rover.x, state.rover.z); mCtx.fillStyle = '#45f0ff'; mCtx.strokeStyle = '#09111f'; mCtx.lineWidth = 1.4; mCtx.fillRect(rx - 4, ry - 4, 8, 8); mCtx.strokeRect(rx - 4, ry - 4, 8, 8); }
    drawArrow(mCtx, c, c, pos.yaw, state.mode, 1); mCtx.restore();

    mCtx.lineWidth = 3; mCtx.strokeStyle = '#f5be58'; mCtx.beginPath(); mCtx.arc(c, c, rad, PI * 0.5, PI * 1.5); mCtx.stroke();
    mCtx.strokeStyle = '#52e4ff'; mCtx.beginPath(); mCtx.arc(c, c, rad, -PI * 0.5, PI * 0.5); mCtx.stroke();
    mCtx.fillStyle = '#0c1422'; mCtx.beginPath(); mCtx.arc(c, 10, 9.5, 0, 6.283); mCtx.fill();
    mCtx.strokeStyle = '#f5cc70'; mCtx.lineWidth = 1.5; mCtx.stroke();
    mCtx.fillStyle = '#ffe294'; mCtx.font = '900 10px system-ui'; mCtx.textAlign = 'center'; mCtx.fillText('N', c, 13.5);
  }

  function renderAtlasTo(cv, state, sum, compact = false) {
    const ctx = cv.getContext('2d'), w = cv.width, pad = compact ? 10 : 16, mw = w - pad * 2;
    const toA = (wx, wz) => [pad + ((wx + WORLD_HALF) / WORLD_SIZE) * mw, pad + ((wz + WORLD_HALF) / WORLD_SIZE) * mw];
    ctx.clearRect(0, 0, w, w); ctx.fillStyle = '#0a101c'; ctx.fillRect(0, 0, w, w); ctx.drawImage(bake, pad, pad, mw, mw);
    ctx.save(); ctx.font = compact ? '800 9px system-ui' : '800 10.5px system-ui';
    const bW = compact ? 126 : 206;
    ctx.fillStyle = 'rgba(10,16,28,.84)'; ctx.fillRect(pad + 6, pad + 6, bW, 18); ctx.fillRect(w - pad - bW - 6, pad + 6, bW, 18);
    ctx.fillStyle = '#ffd57a'; ctx.textAlign = 'left'; ctx.fillText('SUNWARD OASIS', pad + 11, pad + 18);
    ctx.fillStyle = '#7bf2ff'; ctx.textAlign = 'right'; ctx.fillText('AURORA GLACIER', w - pad - 11, pad + 18); ctx.restore();

    const gate = worldData.landmarks.find((l) => l.isFinalGate);
    for (const lm of worldData.landmarks) if (lm.calibratable && lm.calibrated) drawLine(ctx, [{ x: lm.x, z: lm.z }, { x: gate.x, z: gate.z }], toA, lm.zone === 'sun' ? 'rgba(255,204,88,.82)' : 'rgba(84,244,255,.82)', compact ? 2.2 : 2.6, true);
    drawRoutes(ctx, sum, toA, compact ? 2 : 2.6, compact ? 3.2 : 4.2);

    ctx.font = compact ? '800 8.5px system-ui' : '700 11px system-ui'; ctx.textAlign = 'center';
    for (const lm of worldData.landmarks) {
      const [lx, ly] = toA(lm.x, lm.z), act = sum.activeTarget?.id === lm.id; drawPin(ctx, lx, ly, lm, act, !compact);
      const lbl = lm.shortName + (lm.calibrated ? ' ✓' : ''), tw = ctx.measureText(lbl).width + 7, oy = lm.id === 'convergence' ? 20 : -14;
      ctx.fillStyle = act ? 'rgba(255,200,72,.94)' : 'rgba(10,17,30,.86)'; ctx.fillRect(lx - tw * 0.5, ly + oy - 8.5, tw, 13.5);
      ctx.fillStyle = act ? '#0a101b' : '#f2f5fb'; ctx.fillText(lbl, lx, ly + oy + 1);
    }
    const pos = state.mode === 'rover' ? state.rover : state.player, [px2, py2] = toA(pos.x, pos.z);
    drawArrow(ctx, px2, py2, pos.yaw, state.mode, compact ? 1 : 1.25);
  }

  atlasCv.addEventListener('click', (ev) => {
    const r = atlasCv.getBoundingClientRect(), pad = 16;
    const wx = ((((ev.clientX - r.left) / r.width) * atlasCv.width - pad) / (atlasCv.width - pad * 2)) * WORLD_SIZE - WORLD_HALF;
    const wz = ((((ev.clientY - r.top) / r.height) * atlasCv.height - pad) / (atlasCv.height - pad * 2)) * WORLD_SIZE - WORLD_HALF;
    let best = null, bd = 115;
    for (const lm of worldData.landmarks) { const dd = hypot(lm.x - wx, lm.z - wz); if (dd < bd) { bd = dd; best = lm; } }
    if (best && onSelect) onSelect(best.id);
  });

  return { renderMinimap, renderAtlas: (s, sum) => renderAtlasTo(atlasCv, s, sum, false), renderAtlasTo };
}
