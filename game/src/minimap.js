// Synchronized circular dual-biome contour minimap, interactive full-world Atlas & completion-card map.
import { ROAD_EDGES, ROAD_NODES, THERMAL_VENTS, WATER_LEVEL, WORLD_HALF, WORLD_SIZE } from './config.js';

export function createMapRenderer(terrain, worldData, minimapCanvas, atlasCanvas, onSelectLandmark) {
  const miniCtx = minimapCanvas.getContext('2d'), nodeMap = new Map(ROAD_NODES.map((n) => [n.id, n]));
  const bakeSize = 300, bakeCanvas = document.createElement('canvas');
  bakeCanvas.width = bakeCanvas.height = bakeSize;
  const bCtx = bakeCanvas.getContext('2d'), img = bCtx.createImageData(bakeSize, bakeSize), d = img.data;

  for (let py = 0; py < bakeSize; py++) {
    const wz = ((py / (bakeSize - 1)) - 0.5) * WORLD_SIZE;
    for (let px = 0; px < bakeSize; px++) {
      const wx = ((px / (bakeSize - 1)) - 0.5) * WORLD_SIZE, h = terrain.groundHeight(wx, wz), i = (py * bakeSize + px) * 4;
      if (h < WATER_LEVEL) {
        const s = wx < terrain.seamX(wz);
        d[i] = s ? 196 : 26; d[i + 1] = s ? 116 : 124; d[i + 2] = s ? 52 : 172; d[i + 3] = 255;
      } else {
        const [r, g, b] = terrain.terrainColor(wx, wz, h, 0.14);
        const c = (Math.abs(((h % 6) + 6) % 6 - 3) > 2.74 ? 0.8 : 1) * 268;
        d[i] = Math.min(255, Math.round(r * c)); d[i + 1] = Math.min(255, Math.round(g * c)); d[i + 2] = Math.min(255, Math.round(b * c)); d[i + 3] = 255;
      }
    }
  }
  bCtx.putImageData(img, 0, 0);

  const w2b = (wx, wz) => [((wx + WORLD_HALF) / WORLD_SIZE) * bakeSize, ((wz + WORLD_HALF) / WORLD_SIZE) * bakeSize];
  bCtx.save(); bCtx.lineCap = 'round';
  for (const e of ROAD_EDGES) {
    const a = nodeMap.get(e.a), b = nodeMap.get(e.b), [ax, ay] = w2b(a.x, a.z), [bx, by] = w2b(b.x, b.z);
    bCtx.strokeStyle = e.kind === 'bridge' ? 'rgba(255,226,132,.94)' : 'rgba(235,240,250,.48)';
    bCtx.lineWidth = e.kind === 'bridge' ? 3.2 : 1.9;
    bCtx.beginPath(); bCtx.moveTo(ax, ay); bCtx.lineTo(bx, by); bCtx.stroke();
  }
  bCtx.strokeStyle = 'rgba(255,248,206,.82)'; bCtx.lineWidth = 1.6; bCtx.setLineDash([5, 4]); bCtx.beginPath();
  for (let z = -WORLD_HALF; z <= WORLD_HALF; z += 20) { const [sx, sy] = w2b(terrain.seamX(z), z); z === -WORLD_HALF ? bCtx.moveTo(sx, sy) : bCtx.lineTo(sx, sy); }
  bCtx.stroke(); bCtx.restore();

  function drawPin(ctx, x, y, lm, act, big) {
    const r = big ? 7.8 : 4.8; ctx.save(); ctx.translate(x, y);
    if (act) { ctx.strokeStyle = '#ffe580'; ctx.lineWidth = big ? 2.4 : 1.8; ctx.beginPath(); ctx.arc(0, 0, r + (big ? 4.5 : 3), 0, 6.283); ctx.stroke(); }
    ctx.fillStyle = lm.calibrated ? '#56f59a' : lm.color; ctx.strokeStyle = '#0c1320'; ctx.lineWidth = 1.5; ctx.beginPath();
    if (lm.isFinalGate) { ctx.moveTo(0, -r * 1.25); ctx.lineTo(r * 1.15, 0); ctx.lineTo(0, r * 1.25); ctx.lineTo(-r * 1.15, 0); ctx.closePath(); }
    else if (lm.id === 'outpost') ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
    else ctx.arc(0, 0, r, 0, 6.283);
    ctx.fill(); ctx.stroke();
    if (lm.calibrated && big) { ctx.strokeStyle = '#062014'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-3.2, 0); ctx.lineTo(-0.7, 2.7); ctx.lineTo(3.8, -2.8); ctx.stroke(); }
    ctx.restore();
  }

  function drawArrow(ctx, x, y, yaw, mode, sc = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(Math.cos(yaw), Math.sin(yaw)));
    ctx.fillStyle = mode === 'rover' ? '#45f0ff' : mode === 'glider' ? '#ffe47a' : '#fff'; ctx.strokeStyle = '#09101d'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(8.5 * sc, 0); ctx.lineTo(-5.8 * sc, -5.2 * sc); ctx.lineTo(-3 * sc, 0); ctx.lineTo(-5.8 * sc, 5.2 * sc); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.restore();
  }

  function renderMinimap(state, sum) {
    const w = minimapCanvas.width, cx = w * 0.5, rad = w * 0.48, pos = state.mode === 'rover' ? state.rover : state.player, sc = w / 780;
    const toM = (wx, wz) => [cx + (wx - pos.x) * sc, cx + (wz - pos.z) * sc];
    miniCtx.clearRect(0, 0, w, w); miniCtx.save();
    miniCtx.beginPath(); miniCtx.arc(cx, cx, rad, 0, 6.283); miniCtx.clip();
    miniCtx.fillStyle = '#0b1220'; miniCtx.fillRect(0, 0, w, w);
    const [tx, ty] = toM(-WORLD_HALF, -WORLD_HALF); miniCtx.drawImage(bakeCanvas, tx, ty, WORLD_SIZE * sc, WORLD_SIZE * sc);
    miniCtx.strokeStyle = 'rgba(255,255,255,.16)'; miniCtx.lineWidth = 1; miniCtx.beginPath(); miniCtx.arc(cx, cx, rad * 0.52, 0, 6.283); miniCtx.stroke();

    if (sum.route?.samples.length > 1) {
      miniCtx.save(); miniCtx.strokeStyle = '#ffd55e'; miniCtx.lineWidth = 3.2; miniCtx.lineCap = miniCtx.lineJoin = 'round';
      miniCtx.shadowColor = '#ffa826'; miniCtx.shadowBlur = 7; miniCtx.beginPath();
      sum.route.samples.forEach((p, i) => { const [mx, my] = toM(p.x, p.z); i ? miniCtx.lineTo(mx, my) : miniCtx.moveTo(mx, my); });
      miniCtx.stroke(); miniCtx.restore();
    }
    for (const v of THERMAL_VENTS) {
      const [vx, vy] = toM(v.x, v.z); miniCtx.strokeStyle = v.zone === 'sun' ? 'rgba(255,204,84,.75)' : 'rgba(90,242,255,.75)';
      miniCtx.lineWidth = 1.4; miniCtx.beginPath(); miniCtx.arc(vx, vy, 3.6, 0, 6.283); miniCtx.stroke();
    }
    for (const lm of worldData.landmarks) {
      let [lx, ly] = toM(lm.x, lm.z), act = sum.activeTarget?.id === lm.id, dd = Math.hypot(lx - cx, ly - cx);
      if (dd > rad - 10) { if (!act) continue; lx = cx + ((lx - cx) / dd) * (rad - 10); ly = cx + ((ly - cx) / dd) * (rad - 10); }
      drawPin(miniCtx, lx, ly, lm, act, false);
    }
    if (state.mode !== 'rover') {
      const [rx, ry] = toM(state.rover.x, state.rover.z);
      miniCtx.fillStyle = '#45f0ff'; miniCtx.strokeStyle = '#09111f'; miniCtx.lineWidth = 1.4; miniCtx.fillRect(rx - 4, ry - 4, 8, 8); miniCtx.strokeRect(rx - 4, ry - 4, 8, 8);
    }
    drawArrow(miniCtx, cx, cx, pos.yaw, state.mode, 1); miniCtx.restore();

    miniCtx.lineWidth = 3.2; miniCtx.strokeStyle = '#ffbe47'; miniCtx.beginPath(); miniCtx.arc(cx, cx, rad, Math.PI * 0.5, Math.PI * 1.5); miniCtx.stroke();
    miniCtx.strokeStyle = '#45f0ff'; miniCtx.beginPath(); miniCtx.arc(cx, cx, rad, -Math.PI * 0.5, Math.PI * 0.5); miniCtx.stroke();
    miniCtx.fillStyle = '#0c1322'; miniCtx.beginPath(); miniCtx.arc(cx, 10, 9.5, 0, 6.283); miniCtx.fill();
    miniCtx.strokeStyle = '#ffcf66'; miniCtx.lineWidth = 1.5; miniCtx.stroke();
    miniCtx.fillStyle = '#ffde82'; miniCtx.font = '900 10px system-ui,sans-serif'; miniCtx.textAlign = 'center'; miniCtx.fillText('N', cx, 13.5);
  }

  function renderAtlasTo(cv, state, sum, compact = false) {
    const ctx = cv.getContext('2d'), w = cv.width, pad = compact ? 10 : 16, mw = w - pad * 2;
    const toA = (wx, wz) => [pad + ((wx + WORLD_HALF) / WORLD_SIZE) * mw, pad + ((wz + WORLD_HALF) / WORLD_SIZE) * mw];
    ctx.clearRect(0, 0, w, w); ctx.fillStyle = '#0a101c'; ctx.fillRect(0, 0, w, w); ctx.drawImage(bakeCanvas, pad, pad, mw, mw);

    ctx.save(); ctx.font = compact ? '800 9px system-ui,sans-serif' : '800 10.5px system-ui,sans-serif';
    const bL = compact ? 120 : 212, bR = compact ? 132 : 226;
    ctx.fillStyle = 'rgba(10,16,28,.86)'; ctx.fillRect(pad + 6, pad + 6, bL, 18); ctx.fillRect(w - pad - bR - 6, pad + 6, bR, 18);
    ctx.fillStyle = '#ffd57a'; ctx.textAlign = 'left'; ctx.fillText(compact ? 'SUNWARD TERRACES' : 'SUNWARD TERRACES · SOLAR HEAT', pad + 11, pad + 18);
    ctx.fillStyle = '#7bf2ff'; ctx.textAlign = 'right'; ctx.fillText(compact ? 'AURORA GLACIER' : 'AURORA FROST · NIGHTWARD GLACIER', w - pad - 11, pad + 18);
    ctx.restore();

    const gate = worldData.landmarks.find((l) => l.isFinalGate), [gx, gy] = toA(gate.x, gate.z);
    for (const lm of worldData.landmarks) {
      if (!lm.calibratable || !lm.calibrated) continue;
      const [lx, ly] = toA(lm.x, lm.z);
      ctx.save(); ctx.strokeStyle = lm.zone === 'sun' ? 'rgba(255,204,88,.82)' : 'rgba(84,244,255,.82)';
      ctx.lineWidth = compact ? 2.2 : 2.6; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(gx, gy); ctx.stroke(); ctx.restore();
    }
    if (sum.route?.samples.length > 1) {
      ctx.save(); ctx.strokeStyle = '#ffcf52'; ctx.lineWidth = compact ? 3.2 : 4.2; ctx.lineCap = ctx.lineJoin = 'round';
      ctx.shadowColor = '#ffa62b'; ctx.shadowBlur = 9; ctx.beginPath();
      sum.route.samples.forEach((p, i) => { const [ax, ay] = toA(p.x, p.z); i ? ctx.lineTo(ax, ay) : ctx.moveTo(ax, ay); });
      ctx.stroke(); ctx.restore();
    }
    for (const sh of worldData.shrines) { const [sx, sy] = toA(sh.x, sh.z); ctx.save(); ctx.translate(sx, sy); ctx.rotate(0.785); ctx.fillStyle = sh.discovered ? '#63f5ff' : 'rgba(255,255,255,.3)'; ctx.fillRect(-3, -3, 6, 6); ctx.restore(); }
    for (const sh of worldData.shards) { if (sh.collected) continue; const [sx, sy] = toA(sh.x, sh.z); ctx.fillStyle = sh.zone === 'sun' ? '#ffda78' : '#73f5ff'; ctx.beginPath(); ctx.arc(sx, sy, 2, 0, 6.283); ctx.fill(); }

    const cNames = { outpost: 'OUTPOST', viaduct: 'VIADUCT', conservatory: 'DOME', prism_arch: 'PRISM', helio_tower: 'HELIO', zenith_dish: 'ZENITH', convergence: 'CONVERGENCE' };
    ctx.font = compact ? '800 8.5px system-ui,sans-serif' : '700 11px system-ui,sans-serif'; ctx.textAlign = 'center';
    for (const lm of worldData.landmarks) {
      const [lx, ly] = toA(lm.x, lm.z), act = sum.activeTarget?.id === lm.id;
      drawPin(ctx, lx, ly, lm, act, !compact);
      const lbl = (compact ? (cNames[lm.id] || lm.shortName) : lm.shortName) + (lm.calibrated ? ' ✓' : ''), tw = ctx.measureText(lbl).width + (compact ? 6 : 8);
      let ox = 0, oy = compact ? -12 : -15;
      if (compact) {
        if (lm.id === 'convergence') oy = -13; else if (lm.id === 'viaduct' || lm.id === 'outpost') oy = 17;
        else if (lm.id === 'conservatory' || lm.id === 'helio_tower') ox = -16; else if (lm.id === 'prism_arch' || lm.id === 'zenith_dish') ox = 16;
      } else if (lm.id === 'convergence') oy = 22;
      ctx.fillStyle = act ? 'rgba(255,200,72,.94)' : 'rgba(10,17,30,.88)'; ctx.fillRect(lx + ox - tw * 0.5, ly + oy - 8.5, tw, compact ? 12.5 : 14);
      ctx.fillStyle = act ? '#0a101b' : '#f2f5fb'; ctx.fillText(lbl, lx + ox, ly + oy + 1);
    }
    const pos = state.mode === 'rover' ? state.rover : state.player, [px, py] = toA(pos.x, pos.z);
    drawArrow(ctx, px, py, pos.yaw, state.mode, compact ? 1 : 1.25);
  }

  atlasCanvas.addEventListener('click', (ev) => {
    const r = atlasCanvas.getBoundingClientRect(), pad = 16;
    const wx = ((((ev.clientX - r.left) / r.width) * atlasCanvas.width - pad) / (atlasCanvas.width - pad * 2)) * WORLD_SIZE - WORLD_HALF;
    const wz = ((((ev.clientY - r.top) / r.height) * atlasCanvas.height - pad) / (atlasCanvas.height - pad * 2)) * WORLD_SIZE - WORLD_HALF;
    let best = null, bd = 115;
    for (const lm of worldData.landmarks) { const dd = Math.hypot(lm.x - wx, lm.z - wz); if (dd < bd) { bd = dd; best = lm; } }
    if (best && onSelectLandmark) onSelectLandmark(best.id);
  });

  return { renderMinimap, renderAtlas: (s, sum) => renderAtlasTo(atlasCanvas, s, sum, false), renderAtlasTo };
}
