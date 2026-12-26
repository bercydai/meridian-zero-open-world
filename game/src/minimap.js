// Synchronized circular minimap & 1:5000 topographic contour Atlas with live shifted seam, 6 districts & 3 routes.
import { DISTRICTS, LIGHTHOUSES, ROAD_EDGES, ROAD_NODES, THERMAL_VENTS, VILLAGES, WATER_LEVEL, WORLD_HALF, WORLD_SIZE } from './config.js';

const { hypot, atan2, sin, cos, min, abs, PI } = Math;

export function createMapRenderer(ter, wd, miniCv, atlasCv, onSel) {
  const mC = miniCv.getContext('2d'), nM = new Map(ROAD_NODES.map((n) => [n.id, n])), S = 440, bk = document.createElement('canvas');
  bk.width = bk.height = S; const bC = bk.getContext('2d'), im = bC.createImageData(S, S), px = im.data;

  for (let y = 0; y < S; y++) {
    const wz = (y / (S - 1) - 0.5) * WORLD_SIZE;
    for (let x = 0; x < S; x++) {
      const wx = (x / (S - 1) - 0.5) * WORLD_SIZE, h = ter.groundHeight(wx, wz), i = (y * S + x) * 4;
      if (h < WATER_LEVEL) {
        const d = WATER_LEVEL - h, oa = ter.oasisProximity(wx, wz), c = d < 1.1 ? [138, 224, 226] : oa.kind === 'oasis' && oa.normDist < 1.3 ? [42, 182, 174] : wx < ter.baseSeamX(wz) ? [48, 158, 174] : [34, 134, 192];
        px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
      } else {
        const [r, g, b] = ter.terrainColor(wx, wz, h, 0.14), k = abs(((h % 5) + 5) % 5 - 2.5) > 2.28 ? 208 : 260;
        px[i] = min(255, r * k); px[i + 1] = min(255, g * k); px[i + 2] = min(255, b * k);
      }
      px[i + 3] = 255;
    }
  }
  bC.putImageData(im, 0, 0);

  const w2b = (x, z) => [((x + WORLD_HALF) / WORLD_SIZE) * S, ((z + WORLD_HALF) / WORLD_SIZE) * S];
  bC.save(); bC.lineCap = 'round';
  for (const e of ROAD_EDGES) { const a = nM.get(e.a), b = nM.get(e.b), [ax, ay] = w2b(a.x, a.z), [bx, by] = w2b(b.x, b.z); bC.strokeStyle = e.kind === 'bridge' ? '#ffe48ceb' : '#f0f4fc80'; bC.lineWidth = e.kind === 'bridge' ? 3 : 1.7; bC.beginPath(); bC.moveTo(ax, ay); bC.lineTo(bx, by); bC.stroke(); }
  for (const v of VILLAGES) { const [vx, vy] = w2b(v.x, v.z); bC.fillStyle = '#ffe5a3'; bC.fillRect(vx - 2.3, vy - 2.3, 4.6, 4.6); }
  for (const l of LIGHTHOUSES) { const [lx, ly] = w2b(l.x, l.z); bC.fillStyle = l.zone === 'sun' ? '#ff9d42' : '#5ef2ff'; bC.beginPath(); bC.arc(lx, ly, 2.4, 0, 6.283); bC.fill(); }
  bC.restore();

  const dLn = (c, pts, toC, col, w, dsh = false) => {
    if (!pts || pts.length < 2) return;
    c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; if (dsh) c.setLineDash([4, 3]);
    c.beginPath(); pts.forEach((p, i) => { const [x, y] = toC(p.x, p.z); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); c.restore();
  };
  const dSm = (c, toC, w) => {
    const l = ter.getLibration(); c.save(); c.strokeStyle = l < -12 ? '#78f4ff' : l > 12 ? '#ffd262' : '#fff6c4e0'; c.lineWidth = w; c.setLineDash([5, 4]); c.beginPath();
    for (let z = -WORLD_HALF; z <= WORLD_HALF; z += 24) { const [sx, sy] = toC(ter.seamX(z), z); z === -WORLD_HALF ? c.moveTo(sx, sy) : c.lineTo(sx, sy); } c.stroke(); c.restore();
  };
  const dRt = (c, sum, toC, wA, wM) => {
    const cols = { fastest: '#ffd868', sun: '#ff9638', night: '#48e8ff' };
    if (sum.routeOptions) for (const p of ['fastest', 'sun', 'night']) if (p !== sum.routePreference) dLn(c, sum.routeOptions[p]?.samples, toC, cols[p], wA, true);
    dLn(c, sum.route?.samples, toC, '#ffe46b', wM);
  };
  const dPin = (c, x, y, lm, act, big) => {
    const r = big ? 7.4 : 4.8; c.save(); c.translate(x, y);
    if (act) { c.strokeStyle = '#ffe580'; c.lineWidth = big ? 2.4 : 1.8; c.beginPath(); c.arc(0, 0, r + (big ? 4.2 : 3), 0, 6.283); c.stroke(); }
    c.fillStyle = lm.calibrated ? '#56f59a' : lm.color; c.strokeStyle = '#0c1320'; c.lineWidth = 1.5; c.beginPath();
    if (lm.isFinalGate) { c.moveTo(0, -r * 1.25); c.lineTo(r * 1.15, 0); c.lineTo(0, r * 1.25); c.lineTo(-r * 1.15, 0); c.closePath(); }
    else if (lm.id === 'outpost') c.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7); else c.arc(0, 0, r, 0, 6.283);
    c.fill(); c.stroke(); c.restore();
  };
  const dArr = (c, x, y, yaw, m, sc = 1) => {
    c.save(); c.translate(x, y); c.rotate(atan2(cos(yaw), sin(yaw))); c.fillStyle = m === 'rover' ? '#45f0ff' : m === 'glider' ? '#ffe47a' : '#fff'; c.strokeStyle = '#09101d'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(8.5 * sc, 0); c.lineTo(-5.8 * sc, -5.2 * sc); c.lineTo(-3 * sc, 0); c.lineTo(-5.8 * sc, 5.2 * sc); c.closePath(); c.fill(); c.stroke(); c.restore();
  };

  function renderMinimap(st, sum) {
    const w = 196, sc2 = miniCv.width / w, c = w * 0.5, rad = w * 0.48, pos = st.mode === 'rover' ? st.rover : st.player, sc = w / 740, toM = (wx, wz) => [c + (wx - pos.x) * sc, c + (wz - pos.z) * sc];
    mC.setTransform(sc2, 0, 0, sc2, 0, 0); mC.clearRect(0, 0, w, w); mC.save(); mC.beginPath(); mC.arc(c, c, rad, 0, 6.283); mC.clip();
    mC.fillStyle = '#0c1524'; mC.fillRect(0, 0, w, w); const [tx, ty] = toM(-WORLD_HALF, -WORLD_HALF); mC.drawImage(bk, tx, ty, WORLD_SIZE * sc, WORLD_SIZE * sc);
    dSm(mC, toM, 1.8); dRt(mC, sum, toM, 2.2, 3.6);
    for (const v of THERMAL_VENTS) { const [vx, vy] = toM(v.x, v.z); mC.strokeStyle = v.zone === 'sun' ? '#ffcc54a6' : '#5af2ffa6'; mC.lineWidth = 1.2; mC.beginPath(); mC.arc(vx, vy, 3.2, 0, 6.283); mC.stroke(); }
    for (const lm of wd.landmarks) { let [lx, ly] = toM(lm.x, lm.z), act = sum.activeTarget?.id === lm.id, dd = hypot(lx - c, ly - c); if (dd > rad - 10) { if (!act) continue; lx = c + ((lx - c) / dd) * (rad - 10); ly = c + ((ly - c) / dd) * (rad - 10); } dPin(mC, lx, ly, lm, act, false); }
    if (st.mode !== 'rover') { const [rx, ry] = toM(st.rover.x, st.rover.z); mC.fillStyle = '#45f0ff'; mC.strokeStyle = '#09111f'; mC.lineWidth = 1.4; mC.fillRect(rx - 4, ry - 4, 8, 8); mC.strokeRect(rx - 4, ry - 4, 8, 8); }
    dArr(mC, c, c, pos.yaw, st.mode, 1); mC.restore();
    mC.lineWidth = 3; mC.strokeStyle = '#f5be58'; mC.beginPath(); mC.arc(c, c, rad, PI * 0.5, PI * 1.5); mC.stroke();
    mC.strokeStyle = '#52e4ff'; mC.beginPath(); mC.arc(c, c, rad, -PI * 0.5, PI * 0.5); mC.stroke();
    mC.fillStyle = '#060c18'; mC.beginPath(); mC.arc(c, 11, 11, 0, 6.283); mC.fill(); mC.strokeStyle = '#ffd574'; mC.lineWidth = 1.8; mC.stroke();
    mC.fillStyle = '#fff0b2'; mC.font = '900 13px system-ui'; mC.textAlign = 'center'; mC.fillText('N', c, 15.5);
  }

  function renderAtlasTo(cv, st, sum, cmp = false) {
    const c = cv.getContext('2d'), w = cmp ? 340 : 520, sc2 = cv.width / w, pad = cmp ? 10 : 14, mw = w - pad * 2, toA = (wx, wz) => [pad + ((wx + WORLD_HALF) / WORLD_SIZE) * mw, pad + ((wz + WORLD_HALF) / WORLD_SIZE) * mw];
    c.setTransform(sc2, 0, 0, sc2, 0, 0); c.clearRect(0, 0, w, w); c.fillStyle = '#060c18'; c.fillRect(0, 0, w, w); c.drawImage(bk, pad, pad, mw, mw);
    c.save(); c.strokeStyle = '#ffffff1c'; c.lineWidth = 1;
    for (let k = 1; k < 6; k++) { const g = pad + (mw * k) / 6; c.beginPath(); c.moveTo(g, pad); c.lineTo(g, pad + mw); c.moveTo(pad, g); c.lineTo(pad + mw, g); c.stroke(); }
    if (!cmp) { c.font = 'italic 900 13px system-ui'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 3.2; c.strokeStyle = '#050a14f2'; for (const d of DISTRICTS) { const [dx, dy] = toA(d.lx, d.lz); c.strokeText(d.name.toUpperCase(), dx, dy); c.fillStyle = d.zone === 'sun' ? '#fff4d1' : d.zone === 'night' ? '#dcfeff' : '#fff'; c.fillText(d.name.toUpperCase(), dx, dy); } }
    c.font = cmp ? '900 10px system-ui' : '900 13px system-ui'; const bW = cmp ? 136 : 230, bH = cmp ? 19 : 23;
    c.fillStyle = '#050a14f2'; c.fillRect(pad + 6, pad + 6, bW, bH); c.fillRect(w - pad - bW - 6, pad + 6, bW, bH);
    c.fillStyle = '#ffe394'; c.textAlign = 'left'; c.fillText('SUNWARD · 1:5000 ATLAS', pad + 12, pad + (cmp ? 19 : 22));
    c.fillStyle = '#a0f8ff'; c.textAlign = 'right'; c.fillText(ter.straitState() === 'frozen' ? 'STRAIT: ICE-BRIDGE OPEN' : 'AURORA GLACIER POLE', w - pad - 12, pad + (cmp ? 19 : 22)); c.restore();
    dSm(c, toA, cmp ? 1.8 : 2.5);
    const gate = wd.landmarks.find((l) => l.isFinalGate);
    for (const lm of wd.landmarks) if (lm.calibratable && lm.calibrated) dLn(c, [{ x: lm.x, z: lm.z }, { x: gate.x, z: gate.z }], toA, lm.zone === 'sun' ? '#ffcc58d1' : '#54f4ffd1', cmp ? 2 : 2.5, true);
    dRt(c, sum, toA, cmp ? 2 : 2.5, cmp ? 3.2 : 4);
    for (const sh of wd.shrines) { const [sx, sy] = toA(sh.x, sh.z); c.fillStyle = sh.discovered ? '#58f59d' : '#ffffffb8'; c.beginPath(); c.arc(sx, sy, cmp ? 2 : 3, 0, 6.283); c.fill(); }
    c.font = cmp ? '900 9.5px system-ui' : '900 13.5px system-ui'; c.textAlign = 'center';
    for (const lm of wd.landmarks) {
      const [lx, ly] = toA(lm.x, lm.z), act = sum.activeTarget?.id === lm.id; dPin(c, lx, ly, lm, act, !cmp);
      const lbl = lm.shortName + (lm.calibrated ? ' ✓' : ''), tw = c.measureText(lbl).width + 12, oy = lm.id === 'convergence' ? -18 : lm.id === 'outpost' ? 25 : lm.id === 'viaduct' ? 22 : -17;
      c.fillStyle = act ? '#ffd052' : '#050a14f2'; c.fillRect(lx - tw * 0.5, ly + oy - 11.5, tw, 18); c.fillStyle = act ? '#060c18' : '#fff'; c.fillText(lbl, lx, ly + oy + 2.5);
    }
    const pos = st.mode === 'rover' ? st.rover : st.player, [px2, py2] = toA(pos.x, pos.z); dArr(c, px2, py2, pos.yaw, st.mode, cmp ? 1 : 1.25);
    if (!cmp) { c.fillStyle = '#050a14f2'; c.fillRect(pad + 6, w - pad - 29, 200, 23); c.fillStyle = '#fff'; c.font = '900 12.8px system-ui'; c.textAlign = 'left'; c.fillText('SCALE 1:5000 · ━━ 200m', pad + 12, w - pad - 13); }
  }

  atlasCv.addEventListener('click', (ev) => {
    const r = atlasCv.getBoundingClientRect(), p = 14, wx = ((((ev.clientX - r.left) / r.width) * 520 - p) / (520 - p * 2)) * WORLD_SIZE - WORLD_HALF, wz = ((((ev.clientY - r.top) / r.height) * 520 - p) / (520 - p * 2)) * WORLD_SIZE - WORLD_HALF;
    let best = null, bd = 115; for (const lm of wd.landmarks) { const dd = hypot(lm.x - wx, lm.z - wz); if (dd < bd) { bd = dd; best = lm; } } if (best && onSel) onSel(best.id);
  });
  return { renderMinimap, renderAtlas: (s, sum) => renderAtlasTo(atlasCv, s, sum, false), renderAtlasTo };
}
